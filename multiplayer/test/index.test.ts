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
async function connect(room: string) {
	const response = await open(room);
	expect(response.status).toBe(101);
	expect(response.headers.get("Sec-WebSocket-Protocol")).toBe("campus-v1");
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
		push: (value: object) => socket.send(JSON.stringify(value)),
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
