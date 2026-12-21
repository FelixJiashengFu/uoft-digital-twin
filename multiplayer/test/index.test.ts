import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

const origin = "https://felixjiashengfu.github.io";
const url = "https://example.com/v1/walk";
const pose = { x: -8, z: 175, speed: 0, yaw: 0 };
const join = { type: "join", name: "  Atlas  ", avatar: 2, ...pose };
function open(room: string, source = origin) {
	return exports.default.fetch(url, {
		headers: {
			Origin: source,
			Upgrade: "websocket",
			"Sec-WebSocket-Protocol": "campus-v1, room-" + room,
		},
	});
}
async function connect(room: string, member?: string) {
	const response = member
		? await exports.default.fetch("https://example.com/v2/walk", {
				headers: {
					Origin: origin,
					Upgrade: "websocket",
					"Sec-WebSocket-Protocol": "campus-v2, room-" + room + ", member-" + member,
				},
			})
		: await open(room);
	expect(response.status).toBe(101);
	expect(response.headers.get("Sec-WebSocket-Protocol")).toBe(member ? "campus-v2" : "campus-v1");
	const socket = response.webSocket;
	if (!socket) {
		throw new Error("No WebSocket");
	}
	const buffer: Array<string> = [];
	const pending: Array<(msg: string) => void> = [];
	socket.addEventListener("message", (e) => {
		const message = String(e.data);
		const next = pending.shift();
		if (next) {
			next(message);
		} else {
			buffer.push(message);
		}
	});
	socket.accept();
	const read = async (): Promise<string> => {
		const msg = buffer.shift();
		if (msg !== undefined) {
			return msg;
		}
		return new Promise((resolve) => {
			pending.push(resolve);
		});
	};
	return {
		socket,
		buffer,
		read,
		push: (...values: Array<object>) => {
			for (const value of values) {
				socket.send(JSON.stringify(value));
			}
		},
		async next(): Promise<object> {
			const event: unknown = JSON.parse(await read());
			if (!event || typeof event !== "object") {
				throw new Error("Expected a JSON event");
			}
			return event;
		},
		close: () => socket.close(1000, "done"),
	};
}
it("reports the protocol, enforces browser origin and validates the room offer", async () => {
	expect((await exports.default.fetch("https://example.com/health")).status).toBe(200);
	expect((await exports.default.fetch(url)).status).toBe(426);
	expect((await open("PLAZA", "https://unrelated.example.com")).status).toBe(403);
	expect((await open("PLAZA", "http://localhost:3000")).status).toBe(403);
	expect((await open("ZZ Z")).status).toBe(400);
});
it("sends only live peers, no previous messages, and assigns unique names and ids", async () => {
	const a = await connect("AAAAAAAAAA");
	const b = await connect("AAAAAAAAAA");
	const c = await connect("BBBBBBBBBB");
	a.push(join);
	expect(await a.next()).toMatchObject({
		type: "welcome",
		you: { name: "Atlas", avatar: 2 },
		others: [],
	});
	a.push({ type: "chat", text: "old message" });
	expect(await a.next()).toMatchObject({ type: "chat" });
	b.push(join);
	const event = await a.next();
	expect(event).toMatchObject({ type: "join", player: { name: "Atlas · 2" } });
	expect(await b.next()).toMatchObject({
		type: "welcome",
		you: { name: "Atlas · 2" },
		others: [{ name: "Atlas" }],
	});
	c.push(join);
	expect(await c.next()).toMatchObject({ type: "welcome", others: [] });
	a.push({ type: "move", ...pose, x: -7, speed: 2, id: "forged" });
	const move = await b.next();
	expect(move).toMatchObject({ type: "move", x: -7, speed: 2 });
	expect(move).not.toMatchObject({ id: "forged" });
	a.push({ type: "move", ...pose, x: 90 });
	expect(await a.next()).toEqual({ type: "correct", x: -7, z: 175 });
	b.push({ type: "wave" });
	expect(await a.next()).toMatchObject({ type: "wave" });
	b.push({ type: "route", to: "w7991747" });
	expect(await a.next()).toMatchObject({ type: "route", to: "w7991747" });
	b.push({ type: "move", ...pose, guide: { ...pose, z: 178, extra: "ignored" } });
	const guided = await a.next();
	expect(guided).toMatchObject({ type: "move", guide: { ...pose, z: 178 } });
	expect(guided).not.toMatchObject({ guide: { extra: "ignored" } });
	b.push({ type: "move", ...pose, guide: { ...pose, z: 258 } });
	expect(await a.next()).not.toHaveProperty("guide");
	b.push({ type: "move", ...pose, guide: { ...pose, z: 178 } });
	await a.next();
	b.push({ type: "route", to: "", arrived: true });
	expect(await a.next()).toMatchObject({ type: "route", to: "", arrived: "w7991747" });
	b.push({ type: "chat", id: "fake", text: "Hi!\n同学   👋" });
	const line = await a.next();
	expect(line).toMatchObject({ type: "chat", text: "Hi! 同学 👋" });
	expect(await b.next()).toEqual(line);
	b.push({ type: "chat", text: "spam" });
	expect(await b.next()).toEqual({ type: "slow" });
	c.socket.send("ping");
	expect(await c.read()).toBe("pong");
	expect(c.buffer).toEqual([]);
	b.close();
	expect(await a.next()).toMatchObject({ type: "leave" });
	c.close();
	a.close();
});
it("allows meeting only next to a present player and only for the requester", async () => {
	const a = await connect("CCCCCCCCCC");
	const b = await connect("CCCCCCCCCC");
	a.push(join);
	await a.next();
	b.push({ ...join, name: "Jay", x: 80 });
	await b.next();
	const event = await a.next();
	if (
		!event ||
		typeof event !== "object" ||
		!("player" in event) ||
		!event.player ||
		typeof event.player !== "object" ||
		!("id" in event.player)
	) {
		throw new Error("Expected a join");
	}
	const id = event.player.id;
	a.push({ type: "meet", ...pose, id, x: 30 });
	expect(await a.next()).toMatchObject({ type: "miss" });
	a.push({ type: "meet", ...pose, id, x: 81 });
	const moved = await a.next();
	expect(moved).toMatchObject({ type: "meet", x: 81 });
	expect(moved).not.toMatchObject({ id });
	expect(await b.next()).toEqual(moved);
	a.close();
	b.close();
});
it("closes malformed profiles before announcing them", async () => {
	const a = await connect("DDDDDDDDDD");
	const closed = new Promise<number>((resolve) => {
		a.socket.addEventListener("close", (e) => resolve(e.code));
	});
	a.push({ ...join, avatar: 4 });
	expect(await closed).toBe(4002);
});
it("caps a room at 24 sockets and explains a rejected join", async () => {
	const members = await Promise.all(Array.from({ length: 24 }, () => connect("EEEEEEEEEE")));
	try {
		for (const member of members) {
			member.push(join);
		}
		for (const member of members) {
			expect(await member.next()).toMatchObject({ type: "welcome" });
		}
		const extra = await connect("EEEEEEEEEE");
		expect(await extra.next()).toEqual({ type: "full" });
		extra.close();
	} finally {
		for (const member of members) {
			member.close();
		}
	}
});

function welcomeId(data: object): string {
	if (
		!("you" in data) ||
		!data.you ||
		typeof data.you !== "object" ||
		!("id" in data.you) ||
		typeof data.you.id !== "string"
	) {
		throw new Error("Expected an assigned player ID");
	}
	return data.you.id;
}
it("limits floor changes to marked doors and lift landings", async () => {
	const key = crypto.randomUUID();
	const a = await connect("ZZZZZZZZZZ", key);
	a.push({ ...join, space: "", x: -174.38, z: 111.41 });
	const ua = welcomeId(await a.next());
	a.push({ ...pose, type: "portal", space: "SS:1", x: 0, z: 6.5 });
	expect(await a.next()).toMatchObject({ type: "correct", space: "" });
	a.push(
		{ ...pose, type: "portal", space: "LM:1", x: 0, z: 6.5 },
		{ ...pose, type: "move", space: "", x: 0, z: 6.5 },
	);
	expect(await a.next()).toMatchObject({ type: "correct", space: "LM:1", x: 0, z: 6.5 });
	a.close();
	const resume = await connect("ZZZZZZZZZZ", key);
	resume.push({ ...join, space: "LM:1", x: 0, z: 6.5 });
	expect(welcomeId(await resume.next())).toBe(ua);
	resume.close();
	const b = await connect("YYYYYYYYYY", crypto.randomUUID());
	b.push({ ...join, space: "SS:1", x: 5.9, z: 4.5 });
	await b.next();
	b.push(
		{ ...pose, type: "portal", space: "SS:2", x: 4.4, z: 4.5 },
		{ ...pose, type: "move", space: "SS:1", x: 4.4, z: 4.5 },
	);
	expect(await b.next()).toMatchObject({ type: "correct", space: "SS:2" });
	b.close();
});
it("shares destinations, refuses cycles, and releases a seat on departure", async () => {
	const a = await connect("PPPPPPPPPP", crypto.randomUUID());
	const b = await connect("PPPPPPPPPP", crypto.randomUUID());
	const guest = { ...join, space: "LM:1", x: -7.538, z: -24 };
	a.push(guest);
	const leader = welcomeId(await a.next());
	b.push(guest);
	const friend = welcomeId(await b.next());
	await a.next();
	a.push({ type: "route", to: "LM162" });
	expect(await b.next()).toMatchObject({ type: "route", to: "LM162" });
	a.push({ type: "invite", id: friend });
	expect(await b.next()).toMatchObject({ type: "invite", id: leader });
	b.push({ type: "follow", id: leader });
	expect(await a.next()).toMatchObject({ type: "follow", following: leader });
	a.push({ type: "follow", id: friend });
	expect(await a.next()).toEqual({ type: "cycle" });
	a.push({ type: "sit", room: "LM162", index: 4 });
	expect(await a.next()).toMatchObject({ type: "sit", seat: { room: "LM162", index: 4 } });
	await b.next();
	b.push({ type: "sit", room: "LM162", index: 4 });
	expect(await b.next()).toEqual({ type: "seatBusy" });
	a.close();
	expect(await b.next()).toMatchObject({ type: "leave", id: leader });
	b.push({ type: "sit", room: "LM162", index: 4 });
	expect(await b.next()).toMatchObject({ type: "sit", seat: { index: 4 } });
	b.close();
});

async function group(code: string, positions: Array<object>) {
	const links = [];
	for (const info of positions) {
		const socket = await connect(code, crypto.randomUUID());
		socket.push({ ...join, ...info });
		const msg = await socket.next();
		for (const peer of links) {
			expect(await peer.next()).toMatchObject({ type: "join" });
		}
		links.push({ ...socket, id: welcomeId(msg), welcome: msg });
	}
	return links;
}
const chemistry = { space: "LM:1", x: -6.28, z: -24 };
const otherClass = { space: "LM:1", x: -6.28, z: -8 };
it("shares weather, rally and validated group stamps with late joiners in that room", async () => {
	const [a, b, c] = await group("RRRRRRRRRR", [
		chemistry,
		chemistry,
		{ space: "UC:1", x: 6.28, z: -8 },
	]);
	const [other] = await group("TTTTTTTTTT", [chemistry]);
	try {
		b.push({ type: "scene", preset: "snow" });
		expect(await b.next()).toMatchObject({ type: "scene", preset: "autumn" });
		c.push({ type: "stamp", to: "LM162" });
		expect(await c.next()).toMatchObject({ type: "missing", present: 2 });
		b.push({ type: "stamp", to: "UC179" });
		expect(await b.next()).toMatchObject({ type: "missing", present: 1 });
		a.push(
			{ type: "scene", preset: "sunset" },
			{ type: "rally", to: "LM162" },
			{ type: "stamp", to: "LM162" },
		);
		for (const player of [a, b, c]) {
			expect(await player.next()).toEqual({ type: "scene", preset: "sunset" });
			expect(await player.next()).toMatchObject({ type: "rally", to: "LM162", id: a.id });
			expect(await player.next()).toMatchObject({
				type: "passport",
				to: "LM162",
				present: 2,
				stamps: ["LM162"],
			});
		}
		const [late] = await group("RRRRRRRRRR", [otherClass]);
		expect(late.welcome).toMatchObject({
			host: a.id,
			rally: "",
			stamps: ["LM162"],
			preset: "sunset",
		});
		late.close();
		other.push({ type: "stamp", to: "LM162" });
		expect(await other.next()).toMatchObject({ type: "missing", present: 1 });
		expect(other.welcome).toMatchObject({ stamps: [], preset: "autumn" });
	} finally {
		for (const player of [a, b, c, other]) {
			player.close();
		}
	}
});
it("isolates nearby chat and projector votes by classroom and removes votes on leaving", async () => {
	const [a, b, c] = await group("VVVVVVVVVV", [chemistry, chemistry, otherClass]);
	try {
		const watch = { type: "projection", room: "LM162", action: "watch" };
		a.push(watch);
		expect(await a.next()).toMatchObject({ type: "projection", page: 0 });
		b.push({ ...watch, action: "show", page: 2 });
		for (const p of [a, b]) {
			expect(await p.next()).toMatchObject({ type: "projection", page: 2 });
		}
		a.push({ ...watch, action: "vote", vote: 1 }, { ...watch, action: "vote", vote: 2 });
		for (const p of [a, b]) {
			expect(await p.next()).toMatchObject({ counts: [0, 1, 0] });
			expect(await p.next()).toMatchObject({ counts: [0, 0, 1], choice: p === a ? 2 : -1 });
		}
		b.push({ type: "chat", nearby: true, text: "LM only" });
		for (const p of [a, b]) {
			expect(await p.next()).toMatchObject({ type: "chat", text: "LM only", nearby: true });
		}
		c.push(
			{ ...watch, action: "show", page: 1 },
			{ type: "chat", nearby: true, text: "Next door" },
		);
		expect(await c.next()).toMatchObject({ type: "chat", text: "Next door" });
		a.close();
		expect(await b.next()).toMatchObject({ type: "projection", counts: [0, 0, 0] });
		expect(await b.next()).toMatchObject({ type: "leave", host: b.id });
		expect(await c.next()).toMatchObject({ type: "leave" });
	} finally {
		b.close();
		c.close();
	}
});
it("sends audio signalling to consenting private-room peers only", async () => {
	const [a, b, c] = await group("WWWWWWWWWW", [{}, {}, {}]);
	try {
		const media = {
			type: "signal",
			id: b.id,
			action: "offer",
			sdp: "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111",
		};
		const listen = { type: "voice", active: true, mic: false };
		a.push(listen, media);
		for (const p of [a, b, c]) {
			expect(await p.next()).toMatchObject({ ...listen, id: a.id });
		}
		b.push(listen);
		for (const p of [a, b, c]) {
			expect(await p.next()).toMatchObject({ ...listen, id: b.id });
		}
		a.push({ ...media, sdp: String(media.sdp) + "\r\nm=video 0" }, { ...media, id: c.id }, media, {
			type: "wave",
		});
		expect(await b.next()).toEqual({ ...media, id: a.id });
		for (const p of [b, c]) {
			expect(await p.next()).toMatchObject({ type: "wave" });
		}
	} finally {
		a.close();
		b.close();
		c.close();
	}
	const [plaza] = await group("PLAZA", [{}]);
	plaza.push(
		{ type: "voice", active: true },
		{ type: "stamp", to: "CIRCLE" },
		{ type: "chat", text: "room" },
	);
	expect(await plaza.next()).toMatchObject({ type: "chat", text: "room" });
	plaza.close();
});

it("restricts chalk to a private classroom and drops the writer's layer on departure", async () => {
	const [a, b, c] = await group("QQQQQQQQQQ", [chemistry, chemistry, otherClass]);
	const watch = { type: "projection", room: "LM162", action: "watch" };
	const draw = { type: "ink", room: "LM162", action: "draw", stroke: "1ABC_de123" };
	try {
		a.push({ ...watch, action: "show", page: 3 });
		expect(await a.next()).toMatchObject({ type: "projection", page: 3 });
		a.push(
			{ ...draw, stroke: "x" },
			{ ...draw, stroke: "1ABC " },
			{ ...draw, stroke: "2" + "A".repeat(195) },
			{ ...draw, id: b.id },
		);
		expect(await a.next()).toEqual({ ...draw, id: a.id });
		b.push(watch);
		for (const peer of [a, b]) {
			expect(await peer.next()).toMatchObject({ type: "projection", page: 3 });
		}
		expect(await b.next()).toMatchObject({
			type: "ink",
			action: "sync",
			id: a.id,
			strokes: [draw.stroke],
		});
		b.push(draw, { ...draw, action: "undo", id: a.id });
		for (const peer of [a, b]) {
			expect(await peer.next()).toEqual({ ...draw, id: b.id });
			expect(await peer.next()).toMatchObject({ type: "ink", action: "undo", id: b.id });
		}
		c.push(draw, { type: "chat", text: "Checking isolation" });
		for (const peer of [a, b, c]) {
			expect(await peer.next()).toMatchObject({ type: "chat", text: "Checking isolation" });
		}
		a.close();
		expect(await b.next()).toMatchObject({ type: "ink", action: "clear", id: a.id });
		expect(await b.next()).toMatchObject({ type: "leave", id: a.id });
		expect(await c.next()).toMatchObject({ type: "leave", id: a.id });
	} finally {
		a.close();
		b.close();
		c.close();
	}
	const [pub] = await group("PLAZA", [chemistry]);
	pub.push({ ...watch, action: "show", page: 3 }, draw, { type: "chat", text: "No ink" });
	expect(await pub.next()).toMatchObject({ type: "projection", page: 0 });
	expect(await pub.next()).toMatchObject({ type: "chat", text: "No ink" });
	pub.close();
});

it("acknowledges bunched positions without evicting walkers or flooding their peers", async () => {
	const [a, b] = await group("HHHHHHHHHH", [{}, {}]);
	try {
		const move = { ...pose, type: "move" };
		for (let seq = 1; seq <= 37; seq++) {
			a.push({ ...move, seq });
		}
		a.push({ type: "chat", text: "still connected" });
		for (let seq = 1; seq <= 37; seq++) {
			expect(await a.next()).toMatchObject({ type: "ack", seq, skip: seq > 16 });
			if (seq <= 16) {
				expect(await b.next()).toMatchObject({ type: "move", id: a.id });
			}
		}
		for (const peer of [a, b]) {
			expect(await peer.next()).toMatchObject({ type: "chat", text: "still connected" });
		}
	} finally {
		a.close();
		b.close();
	}
});
