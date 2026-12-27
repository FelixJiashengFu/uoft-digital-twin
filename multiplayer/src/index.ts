import { DurableObject } from "cloudflare:workers";
import {
	catalogue,
	canCross,
	canSit,
	inBounds,
	validDestination,
	roomAt,
	atStop,
	passportStop,
} from "./places";
import type { Location, Seat } from "./places";

const ORIGIN = "https://felixjiashengfu.github.io";
const MAX_PLAYERS = 24;
const PROTOCOL = "campus-v1";
const INDOOR = "campus-v2";
const ROOM = /^room-(PLAZA|[A-HJ-NP-Z2-9]{10})$/;
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);
const MAX_SPEED = 6;

type Pose = Location & { yaw: number; speed: number };
type Player = Pose & {
	id: string;
	name: string;
	avatar: number;
	to: string;
	guide?: Pose;
	seat?: Seat;
	following?: string;
	badge?: number;
	voice?: boolean;
	mic?: boolean;
};
type Session = {
	id: string;
	v2: boolean;
	plaza: boolean;
	scene?: string;
	stamps?: Array<string>;
	rally?: string;
	stampAt?: number;
	rallyAt?: number;
	sceneAt?: number;
	slide?: { room: string; page: number; vote?: number; ink?: Array<string> };
	slideAt?: number;
	voiceAt?: number;
	signals?: number;
	signalWindow?: number;
	lastSocial?: number;
	pingAt?: number;
	transitionAt?: number;
	player?: Player;
	joined: number;
	// The counters are part of the attachment so hibernation never resets them.
	window: number;
	messages: number;
	moves?: number;
	chatAt: number;
	waveAt: number;
	meetAt: number;
	routeAt: number;
	movementAt: number;
	metres: number;
};
type Packet = {
	seq?: unknown;
	space?: unknown;
	badge?: unknown;
	index?: unknown;
	room?: unknown;
	gesture?: unknown;
	type?: unknown;
	id?: unknown;
	name?: unknown;
	avatar?: unknown;
	text?: unknown;
	to?: unknown;
	x?: unknown;
	z?: unknown;
	yaw?: unknown;
	speed?: unknown;
	guide?: unknown;
	arrived?: unknown;
	preset?: unknown;
	page?: unknown;
	vote?: unknown;
	action?: unknown;
	active?: unknown;
	mic?: unknown;
	nearby?: unknown;
	sdp?: unknown;
	stroke?: unknown;
};
// Only this class creates attachments. Drop incompatible sessions instead of
// treating a stale layout from a different deployment as rate-limit state.
function isSession(value: unknown): value is Session {
	return (
		!!value &&
		typeof value === "object" &&
		"id" in value &&
		typeof value.id === "string" &&
		"metres" in value &&
		finite(value.metres) &&
		"window" in value &&
		finite(value.window) &&
		"messages" in value &&
		finite(value.messages)
	);
}

function finite(n: unknown): n is number {
	return typeof n === "number" && Number.isFinite(n);
}
function validPose(p: Packet): Pose | undefined {
	const { x, z, yaw, speed } = p;
	const space = p.space === undefined ? "" : p.space;
	if (
		!finite(x) ||
		!finite(z) ||
		!finite(yaw) ||
		!finite(speed) ||
		typeof space !== "string" ||
		!inBounds(space, x, z) ||
		Math.abs(yaw) > 3.15 ||
		speed < 0 ||
		speed > MAX_SPEED
	) {
		return;
	}
	return { x, z, yaw, speed, space };
}
function clean(value: unknown, n: number) {
	if (typeof value !== "string") {
		return "";
	}
	const text = value
		.normalize("NFC")
		.replaceAll(/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069\u200b\u200e\u200f\ufeff]/gu, " ")
		.replaceAll(/\s+/gu, " ")
		.trim();
	return Array.from(text).slice(0, n).join("");
}
function read(data: string): Packet | null {
	try {
		const packet: unknown = JSON.parse(data);
		if (packet && typeof packet === "object" && !Array.isArray(packet)) {
			return packet;
		}
	} catch {
		return null;
	}
	return null;
}
function send(socket: WebSocket, payload: string) {
	if (socket.readyState === WebSocket.OPEN) {
		try {
			socket.send(payload);
		} catch {
			socket.close(1011, "Write failed");
		}
	}
}
function allowedOrigin(request: Request, url: URL) {
	const origin = request.headers.get("Origin") || "";
	if (origin === ORIGIN) {
		return true;
	}
	if (!LOCAL.has(url.hostname) || !URL.canParse(origin)) {
		return false;
	}
	const source = new URL(origin);
	return LOCAL.has(source.hostname) && ["http:", "https:"].includes(source.protocol);
}

// Room codes live in the invitation fragment and in a second WebSocket
// subprotocol offer, never in query strings, analytics or HTTP access paths.
export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === "/health" && request.method === "GET") {
			return Response.json(
				{
					service: "uoft-campus-walk",
					protocol: 2,
					capacity: MAX_PLAYERS,
					indoor: true,
					catalogue,
				},
				{ headers: { "Cache-Control": "no-store" } },
			);
		}
		const v2 = url.pathname === "/v2/walk";
		if (!v2 && url.pathname !== "/v1/walk") {
			return new Response("Not found", { status: 404 });
		}
		if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
			return new Response("WebSocket required", { status: 426 });
		}
		if (!allowedOrigin(request, url)) {
			return new Response("Origin denied", { status: 403 });
		}
		const offers =
			request.headers
				.get("Sec-WebSocket-Protocol")
				?.split(",")
				.map((v) => v.trim()) || [];
		const name = offers[1];
		if (
			offers.length !== (v2 ? 3 : 2) ||
			offers[0] !== (v2 ? INDOOR : PROTOCOL) ||
			!ROOM.test(name) ||
			(v2 && !/^member-[a-f0-9-]{36}$/.test(offers[2]))
		) {
			return new Response("Invalid room", { status: 400 });
		}
		const key = request.headers.get("CF-Connecting-IP");
		if (key && !(await env.CONNECTIONS.limit({ key })).success) {
			return new Response("Too many connections", { status: 429 });
		}
		// Opaque, per-room identity derived from a random in-memory reconnect
		// credential. No client-specified id can displace an unrelated player.
		const headers = new Headers(request.headers);
		headers.delete("X-Resume");
		headers.delete("X-Plaza");
		if (v2) {
			const hash = await crypto.subtle.digest(
				"SHA-256",
				new TextEncoder().encode(name + "/" + offers[2]),
			);
			headers.set(
				"X-Resume",
				Array.from(new Uint8Array(hash))
					.slice(0, 16)
					.map((n) => n.toString(16).padStart(2, "0"))
					.join(""),
			);
			headers.set("X-Plaza", String(name === "room-PLAZA"));
			headers.set("Sec-WebSocket-Protocol", INDOOR);
		}
		return ctx.exports.CampusRoom.getByName(v2 ? "v2-" + name : name).fetch(
			new Request(request, { headers }),
		);
	},
} satisfies ExportedHandler<Env>;

// Each room has its own coordination object. Only a live socket carries a
// player's identity and pose. There is no database of accounts or chat history.
export class CampusRoom extends DurableObject<Env> {
	private readonly sessions = new Map<WebSocket, Session>();

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
		for (const ws of ctx.getWebSockets()) {
			const session: unknown = ws.deserializeAttachment();
			if (isSession(session) && ws.readyState === WebSocket.OPEN) {
				this.sessions.set(ws, session);
			} else if (ws.readyState === WebSocket.OPEN) {
				ws.close(1012, "Reconnect");
			}
		}
	}

	override fetch(request: Request): Response {
		const [client, ws] = Object.values(new WebSocketPair());
		const now = Date.now();
		const resume = request.headers.get("X-Resume");
		for (const [s, m] of this.sessions) {
			if (
				s.readyState !== WebSocket.OPEN ||
				(!m.player && now - m.joined > 12_000) ||
				m.id === resume
			) {
				this.remove(s);
				s.close(1008, "Expired");
			}
		}
		this.ctx.acceptWebSocket(ws);
		if (this.sessions.size >= MAX_PLAYERS) {
			// Some WebSocket proxies do not forward a Close frame sent during
			// the upgrade. Deliver the reason as an application frame too.
			ws.send(JSON.stringify({ type: "full" }));
			ws.close(4004, "Room full");
		} else {
			const state: Session = {
				id: resume || crypto.randomUUID(),
				v2: !!resume,
				plaza: request.headers.get("X-Plaza") === "true",
				joined: now,
				window: now,
				messages: 0,
				chatAt: 0,
				waveAt: 0,
				meetAt: 0,
				routeAt: 0,
				movementAt: now,
				metres: 2,
			};
			ws.serializeAttachment(state);
			this.sessions.set(ws, state);
		}
		return new Response(null, {
			status: 101,
			webSocket: client,
			headers: { "Sec-WebSocket-Protocol": resume ? INDOOR : PROTOCOL },
		});
	}

	private players(): Array<Player> {
		return Array.from(this.sessions.values()).flatMap((v) => (v.player ? [v.player] : []));
	}
	private host() {
		return Array.from(this.sessions.values())
			.filter((s) => s.player)
			.sort((a, b) => a.joined - b.joined || a.id.localeCompare(b.id))[0];
	}
	private projection(room: string) {
		const counts = [0, 0, 0];
		const watching = Array.from(this.sessions.entries()).filter(([, s]) => s.slide?.room === room);
		for (const [, s] of watching) {
			const v = s.slide?.vote;
			if (v !== undefined) {
				counts[v]++;
			}
		}
		for (const [socket, s] of watching) {
			send(
				socket,
				JSON.stringify({
					type: "projection",
					room,
					counts,
					page: s.slide?.page || 0,
					choice: s.slide?.vote ?? -1,
				}),
			);
		}
	}
	private draw(room: string, packet: object) {
		const data = JSON.stringify(packet);
		for (const [ws, member] of this.sessions) {
			if (member.slide?.room === room) {
				send(ws, data);
			}
		}
	}
	private leaveScreen(s: Session) {
		if (!s.slide) {
			return;
		}
		const old = s.slide;
		delete s.slide;
		if (old.ink?.length) {
			this.draw(old.room, { type: "ink", room: old.room, action: "clear", id: s.id });
		}
		if (old.vote !== undefined) {
			this.projection(old.room);
		}
	}
	private unwatch(s: Session) {
		if (s.slide && s.player && roomAt(s.player)?.key !== s.slide.room) {
			this.leaveScreen(s);
		}
	}
	private emit(value: object, except?: WebSocket) {
		const content = JSON.stringify(value);
		for (const [ws, s] of this.sessions) {
			if (s.player && ws !== except) {
				send(ws, content);
			}
		}
	}
	private remove(ws: WebSocket) {
		const s = this.sessions.get(ws);
		this.sessions.delete(ws);
		if (s?.player) {
			this.leaveScreen(s);
			this.emit({ type: "leave", id: s.id, host: this.host()?.id });
		}
	}

	override webSocketClose(ws: WebSocket, code: number) {
		this.remove(ws);
		if (code !== 1006) {
			ws.close();
		}
	}
	override webSocketError(ws: WebSocket) {
		this.remove(ws);
		ws.close(1011, "Connection ended");
	}

	override webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
		const s = this.sessions.get(ws);
		if (!s) {
			return;
		}
		if (typeof data !== "string" || data.length > (s.v2 && s.player?.voice ? 16_384 : 1200)) {
			this.remove(ws);
			ws.close(1009, "Unsupported frame");
			return;
		}
		const now = Date.now();
		if (now - s.window >= 1000) {
			s.window = now;
			s.messages = 0;
			s.moves = 0;
		}
		s.messages++;
		// Position samples can bunch up during a network stall. Bound work and
		// fanout first, reserving a disconnect for a sustained or severe flood.
		if (s.messages > (s.v2 ? 96 : 24)) {
			this.remove(ws);
			ws.close(4008, "Slow down");
			return;
		}
		const m = read(data);
		if (!m || (data.length > 1200 && m.type !== "signal")) {
			this.remove(ws);
			ws.close(1008, "Malformed message");
			return;
		}
		if (s.v2 && s.player) {
			if (m.type === "move") {
				s.moves = (s.moves || 0) + 1;
				const skip = s.moves > 16;
				if (finite(m.seq) && Number.isSafeInteger(m.seq) && m.seq > 0) {
					send(ws, JSON.stringify({ type: "ack", seq: m.seq, skip }));
				}
				if (skip) {
					return;
				}
			} else if (s.messages - (s.moves || 0) > 16) {
				if (s.messages - (s.moves || 0) === 17) {
					send(ws, JSON.stringify({ type: "slow" }));
				}
				return;
			}
		}
		if (!s.player) {
			const label = clean(m.name, 18);
			const pose = validPose(m);
			if (
				m.type !== "join" ||
				!label ||
				!finite(m.avatar) ||
				!Number.isInteger(m.avatar) ||
				m.avatar < 0 ||
				m.avatar > 3 ||
				!pose ||
				(!s.v2 && !!pose.space) ||
				now - s.joined > 12_000
			) {
				this.remove(ws);
				ws.close(4002, "Invalid profile");
				return;
			}
			const others = Array.from(this.sessions.values()).flatMap((v) =>
				v.player ? [v.player] : [],
			);
			let name = label,
				suffix = 1;
			while (others.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
				suffix++;
				name = label + " · " + String(suffix);
			}
			const player: Player = { ...pose, speed: 0, id: s.id, name, avatar: m.avatar, to: "" };
			if (s.v2) {
				player.badge =
					finite(m.badge) && Number.isInteger(m.badge) && m.badge >= 0 && m.badge <= 7
						? m.badge
						: 0;
			}
			const host = this.host();
			s.scene = host?.scene || "autumn";
			s.stamps = host?.stamps?.slice() || [];
			s.rally = host?.rally || "";
			s.player = player;
			ws.serializeAttachment(s);
			send(
				ws,
				JSON.stringify({
					type: "welcome",
					you: player,
					others,
					host: this.host()?.id,
					preset: s.scene,
					...(s.v2 ? { serverTime: now, stamps: s.stamps, rally: s.rally } : null),
				}),
			);
			this.emit({ type: "join", player, host: this.host()?.id }, ws);
			return;
		}
		const p = s.player;
		const correct = () =>
			send(
				ws,
				JSON.stringify({ type: "correct", x: p.x, z: p.z, ...(s.v2 ? { space: p.space } : null) }),
			);
		switch (m.type) {
			case "move": {
				const pose = validPose(m);
				if (!pose) {
					break;
				}
				const distance = Math.hypot(p.x - pose.x, p.z - pose.z);
				const available = Math.min(
					8,
					s.metres + (MAX_SPEED * Math.max(0, now - s.movementAt)) / 1000,
				);
				if (pose.space !== p.space || distance > available + 0.02) {
					correct();
					break;
				}
				if (p.seat && distance > 0.015) {
					delete p.seat;
					this.emit({ type: "sit", id: p.id, seat: null });
				}
				s.metres = Math.max(0, available - distance);
				s.movementAt = now;
				Object.assign(p, pose);
				// A follower sees the same guide, with no synthetic player entry.
				// Accept a bounded, sanitised pose only near the actual walker.
				const guide =
					p.to && m.guide && typeof m.guide === "object" ? validPose(m.guide) : undefined;
				p.guide =
					guide && guide.space === pose.space && Math.hypot(guide.x - pose.x, guide.z - pose.z) <= 5
						? guide
						: undefined;
				this.emit({ type: "move", id: s.id, ...pose, guide: p.guide }, ws);
				break;
			}
			case "portal": {
				const pose = validPose(m);
				if (!pose || !s.v2 || !canCross(p, pose) || now - (s.transitionAt || 0) < 350) {
					correct();
					break;
				}
				s.transitionAt = s.movementAt = now;
				s.metres = 2;
				delete p.seat;
				delete p.guide;
				pose.speed = 0;
				Object.assign(p, pose);
				this.emit({ type: "portal", id: p.id, ...pose }, ws);
				break;
			}
			case "sit": {
				if (!s.v2) {
					break;
				}
				if (m.index === -1) {
					delete p.seat;
					this.emit({ type: "sit", id: p.id, seat: null });
					break;
				}
				if (typeof m.room !== "string" || !finite(m.index)) {
					break;
				}
				const seat = { room: m.room, index: m.index };
				if (
					!canSit(p, seat) ||
					this.players().some(
						(q) => q.id !== p.id && q.seat?.room === m.room && q.seat?.index === m.index,
					)
				) {
					send(ws, JSON.stringify({ type: "seatBusy" }));
					break;
				}
				p.seat = seat;
				p.speed = 0;
				this.emit({ type: "sit", id: p.id, seat });
				break;
			}
			case "react": {
				if (
					!s.v2 ||
					typeof m.gesture !== "string" ||
					!["clap", "heart", "idea", "laugh", "cheer", "thanks"].includes(m.gesture) ||
					now - (s.lastSocial || 0) < 1000
				) {
					break;
				}
				s.lastSocial = now;
				this.emit({ type: "react", id: p.id, gesture: m.gesture }, ws);
				break;
			}
			case "invite": {
				if (!s.v2 || now - (s.pingAt || 0) < 5000) {
					send(ws, JSON.stringify({ type: "slow" }));
					break;
				}
				s.pingAt = now;
				const broadcast = !s.plaza && m.id === "all";
				for (const [dest, state] of this.sessions) {
					if (dest !== ws && state.player && (broadcast || state.id === m.id)) {
						send(dest, JSON.stringify({ type: "invite", id: p.id, to: p.to }));
					}
				}
				break;
			}
			case "follow": {
				if (!s.v2 || typeof m.id !== "string") {
					break;
				}
				const players = this.players();
				let target = players.find((v) => v.id === m.id);
				const visited = new Set([p.id]);
				while (target && !visited.has(target.id)) {
					visited.add(target.id);
					target = players.find((v) => v.id === target?.following);
				}
				if (target || (m.id && !visited.has(m.id))) {
					send(ws, JSON.stringify({ type: "cycle" }));
					break;
				}
				p.following = m.id;
				this.emit({ type: "follow", id: p.id, following: p.following }, ws);
				break;
			}
			case "scene": {
				if (
					!s.v2 ||
					s.plaza ||
					s.id !== this.host()?.id ||
					typeof m.preset !== "string" ||
					!["autumn", "sunset", "night", "snow", "rain", "spring"].includes(m.preset) ||
					now - (s.sceneAt || 0) < 350
				) {
					send(ws, JSON.stringify({ type: "scene", preset: s.scene }));
					break;
				}
				s.sceneAt = now;
				for (const [link, member] of this.sessions) {
					member.scene = m.preset;
					link.serializeAttachment(member);
				}
				this.emit({ type: "scene", preset: s.scene });
				break;
			}
			case "rally":
			case "stamp": {
				if (!s.v2 || s.plaza) {
					break;
				}
				const stop = passportStop(m.to);
				if (!stop) {
					break;
				}
				if (m.type === "rally") {
					if (now - (s.rallyAt || 0) < 4000) {
						send(ws, JSON.stringify({ type: "slow" }));
						break;
					}
					s.rallyAt = now;
					for (const [link, member] of this.sessions) {
						member.rally = stop.key;
						link.serializeAttachment(member);
					}
					this.emit({ type: "rally", id: s.id, to: stop.key });
					break;
				}
				if (now - (s.stampAt || 0) < 650) {
					break;
				}
				s.stampAt = now;
				// Only accept a group stamp when two distinct active peers, including
				// the requester, are at the actual destination in this room.
				const present = this.players().filter((other) => atStop(other, stop)).length;
				if (!atStop(p, stop) || present < 2) {
					send(ws, JSON.stringify({ type: "missing", to: stop.key, present }));
					break;
				}
				if (s.stamps?.includes(stop.key)) {
					send(ws, JSON.stringify({ type: "passport", stamps: s.stamps }));
					break;
				}
				const stamps = [...(s.stamps || []), stop.key];
				for (const [link, member] of this.sessions) {
					member.stamps = stamps.slice();
					if (member.rally === stop.key) {
						member.rally = "";
					}
					link.serializeAttachment(member);
				}
				this.emit({ type: "passport", stamps, to: stop.key, id: s.id, present });
				break;
			}
			case "ink": {
				const slide = s.slide;
				if (
					!s.v2 ||
					s.plaza ||
					!slide ||
					slide.page !== 3 ||
					slide.room !== m.room ||
					roomAt(p)?.key !== slide.room
				) {
					break;
				}
				// 28 × 193 ASCII characters maximum plus the profile and tags.
				// Each author owns their strokes. Leave or disconnect to remove them.
				slide.ink ??= [];
				let stroke: string | undefined;
				if (m.action === "draw") {
					if (typeof m.stroke !== "string" || !/^[0-4](?:[a-zA-Z0-9_-]{3}){1,64}$/.test(m.stroke)) {
						break;
					}
					stroke = m.stroke;
					slide.ink.push(stroke);
					if (slide.ink.length > 28) {
						slide.ink.shift();
					}
				} else if (m.action === "undo" && slide.ink.length) {
					slide.ink.pop();
				} else if (m.action === "clear" && slide.ink.length) {
					slide.ink.length = 0;
				} else {
					break;
				}
				this.draw(slide.room, {
					type: "ink",
					room: slide.room,
					id: s.id,
					action: m.action,
					stroke,
				});
				break;
			}
			case "projection": {
				const location = roomAt(p);
				const room = location?.theatre && location.key;
				if (!s.v2 || !room || m.room !== room) {
					break;
				}
				const entering = !s.slide || s.slide.room !== room;
				if (!s.slide || s.slide.room !== room) {
					const previous = Array.from(this.sessions.values()).find(
						(v) => v.slide?.room === room,
					)?.slide;
					s.slide = { room, page: previous?.page || 0 };
				}
				if (
					m.action === "show" &&
					finite(m.page) &&
					Number.isInteger(m.page) &&
					m.page >= 0 &&
					m.page <= (s.plaza ? 2 : 3) &&
					now - (s.slideAt || 0) > 330
				) {
					s.slideAt = now;
					for (const [link, member] of this.sessions) {
						if (member.slide?.room !== room) {
							continue;
						}
						member.slide.page = m.page;
						link.serializeAttachment(member);
					}
				}
				if (
					m.action === "vote" &&
					s.slide.page === 2 &&
					finite(m.vote) &&
					Number.isInteger(m.vote) &&
					m.vote >= 0 &&
					m.vote < 3
				) {
					s.slide.vote = m.vote;
				}
				this.projection(room);
				if (entering && !s.plaza) {
					for (const member of this.sessions.values()) {
						if (member.slide?.room === room && member.slide.ink?.length) {
							send(
								ws,
								JSON.stringify({
									type: "ink",
									action: "sync",
									room,
									id: member.id,
									strokes: member.slide.ink,
								}),
							);
						}
					}
				}
				break;
			}
			case "voice": {
				if (!s.v2 || s.plaza || typeof m.active !== "boolean") {
					break;
				}
				if (m.active && !p.voice && this.players().filter((other) => other.voice).length >= 6) {
					send(ws, JSON.stringify({ type: "voiceFull" }));
					break;
				}
				if (m.active && !p.voice && now - (s.voiceAt || 0) < 500) {
					send(ws, JSON.stringify({ type: "voiceFull" }));
					break;
				}
				if (m.active && !p.voice) {
					s.voiceAt = now;
				}
				p.voice = m.active;
				p.mic = m.active && m.mic === true;
				this.emit({ type: "voice", id: s.id, active: p.voice, mic: p.mic });
				break;
			}
			case "signal": {
				// Audio-only offer/answer. Never broadcast ICE or SDP to the room
				// or retain it in the socket attachment, chat or logs.
				if (
					!s.v2 ||
					s.plaza ||
					!p.voice ||
					typeof m.id !== "string" ||
					m.id === s.id ||
					(m.action !== "offer" && m.action !== "answer") ||
					typeof m.sdp !== "string" ||
					!m.sdp.startsWith("v=0") ||
					!m.sdp.includes("m=audio") ||
					/m=(?:video|application)/.test(m.sdp)
				) {
					break;
				}
				if (now - (s.signalWindow || 0) > 15_000) {
					s.signalWindow = now;
					s.signals = 0;
				}
				s.signals = (s.signals || 0) + 1;
				if (s.signals > 18) {
					break;
				}
				for (const [link, target] of this.sessions) {
					if (target.id === m.id && target.player?.voice) {
						send(link, JSON.stringify({ type: "signal", id: s.id, action: m.action, sdp: m.sdp }));
						break;
					}
				}
				break;
			}
			case "chat": {
				const text = clean(m.text, 180);
				if (!text) {
					break;
				}
				if (now - s.chatAt < 650) {
					send(ws, JSON.stringify({ type: "slow" }));
					break;
				}
				s.chatAt = now;
				if (s.v2 && m.nearby === true) {
					const room = roomAt(p)?.key;
					for (const [link, member] of this.sessions) {
						const other = member.player;
						if (!other || other.space !== p.space || roomAt(other)?.key !== room) {
							continue;
						}
						if (!room && Math.hypot(other.x - p.x, other.z - p.z) > 30) {
							continue;
						}
						send(link, JSON.stringify({ type: "chat", id: s.id, text, nearby: true }));
					}
				} else {
					this.emit({ type: "chat", id: s.id, text });
				}
				break;
			}
			case "wave":
				if (now - s.waveAt >= 1500) {
					s.waveAt = now;
					this.emit({ type: "wave", id: s.id }, ws);
				}
				break;
			case "route":
				if (
					typeof m.to === "string" &&
					validDestination(m.to) &&
					m.to !== p.to &&
					(m.to === "" || now - s.routeAt >= 250)
				) {
					const arrived = !m.to && m.arrived === true && p.guide ? p.to : undefined;
					p.to = m.to;
					p.guide = undefined;
					if (m.to) {
						s.routeAt = now;
					}
					this.emit({ type: "route", id: s.id, to: p.to, arrived }, ws);
				}
				break;
			case "meet": {
				// A player can move themselves alongside a peer, never move that peer.
				const pose = validPose(m);
				const target = Array.from(this.sessions.values()).find((v) => v.id === m.id)?.player;
				if (
					!pose ||
					!target ||
					target === p ||
					target.space !== pose.space ||
					now - s.meetAt < 1000 ||
					Math.hypot(target.x - pose.x, target.z - pose.z) > 7
				) {
					send(ws, JSON.stringify({ type: "miss" }));
					break;
				}
				s.meetAt = now;
				s.movementAt = now;
				s.metres = 2;
				pose.speed = 0;
				p.guide = undefined;
				delete p.seat;
				Object.assign(p, pose);
				this.emit({ type: "meet", id: s.id, ...pose });
				break;
			}
		}
		this.unwatch(s);
		ws.serializeAttachment(s);
	}
}
