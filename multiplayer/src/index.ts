import { DurableObject } from "cloudflare:workers";

const ORIGIN = "https://felixjiashengfu.github.io";
const MAX_PLAYERS = 24;
const PROTOCOL = "campus-v1";
const ROOM = /^room-(PLAZA|[A-HJ-NP-Z2-9]{10})$/;
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);
const MAX_SPEED = 6;

type Pose = { x: number; z: number; yaw: number; speed: number };
type Player = Pose & { id: string; name: string; avatar: number; to: string; guide?: Pose };
type Session = {
	id: string;
	player?: Player;
	joined: number;
	// The counters are part of the attachment so hibernation never resets them.
	window: number;
	messages: number;
	chatAt: number;
	waveAt: number;
	meetAt: number;
	routeAt: number;
	movementAt: number;
	metres: number;
};
type Packet = {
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
	if (
		!finite(x) ||
		!finite(z) ||
		!finite(yaw) ||
		!finite(speed) ||
		Math.abs(x) > 826.8 ||
		Math.abs(z) > 944.4 ||
		Math.abs(yaw) > 3.15 ||
		speed < 0 ||
		speed > MAX_SPEED
	) {
		return;
	}
	return { x, z, yaw, speed };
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
				{ service: "uoft-campus-walk", protocol: 1, capacity: MAX_PLAYERS },
				{ headers: { "Cache-Control": "no-store" } },
			);
		}
		if (url.pathname !== "/v1/walk") {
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
		if (offers.length !== 2 || offers[0] !== PROTOCOL || !ROOM.test(name)) {
			return new Response("Invalid room", { status: 400 });
		}
		const key = request.headers.get("CF-Connecting-IP");
		if (key && !(await env.CONNECTIONS.limit({ key })).success) {
			return new Response("Too many connections", { status: 429 });
		}
		return ctx.exports.CampusRoom.getByName(name).fetch(request);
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

	override fetch(): Response {
		const [client, ws] = Object.values(new WebSocketPair());
		const now = Date.now();
		for (const [s, m] of this.sessions) {
			if (s.readyState !== WebSocket.OPEN || (!m.player && now - m.joined > 12_000)) {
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
				id: crypto.randomUUID(),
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
			headers: { "Sec-WebSocket-Protocol": PROTOCOL },
		});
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
			this.emit({ type: "leave", id: s.id });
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
		if (typeof data !== "string" || data.length > 1200) {
			this.remove(ws);
			ws.close(1009, "Unsupported frame");
			return;
		}
		const now = Date.now();
		if (now - s.window >= 1000) {
			s.window = now;
			s.messages = 0;
		}
		s.messages++;
		if (s.messages > 24) {
			this.remove(ws);
			ws.close(4008, "Slow down");
			return;
		}
		const m = read(data);
		if (!m) {
			this.remove(ws);
			ws.close(1008, "Malformed message");
			return;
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
			s.player = player;
			ws.serializeAttachment(s);
			send(ws, JSON.stringify({ type: "welcome", you: player, others }));
			this.emit({ type: "join", player }, ws);
			return;
		}
		const p = s.player;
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
				if (distance > available + 0.02) {
					send(ws, JSON.stringify({ type: "correct", x: p.x, z: p.z }));
					break;
				}
				s.metres = Math.max(0, available - distance);
				s.movementAt = now;
				Object.assign(p, pose);
				// A follower sees the same guide, with no synthetic player entry.
				// Accept a bounded, sanitised pose only near the actual walker.
				const guide =
					p.to && m.guide && typeof m.guide === "object" ? validPose(m.guide) : undefined;
				p.guide = guide && Math.hypot(guide.x - pose.x, guide.z - pose.z) <= 5 ? guide : undefined;
				this.emit({ type: "move", id: s.id, ...pose, guide: p.guide }, ws);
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
				this.emit({ type: "chat", id: s.id, text });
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
					/^(?:[wr]\d{1,16})?$/.test(m.to) &&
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
				Object.assign(p, pose);
				this.emit({ type: "meet", id: s.id, ...pose });
				break;
			}
		}
		ws.serializeAttachment(s);
	}
}
