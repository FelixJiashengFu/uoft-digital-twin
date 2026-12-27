import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";
import data from "../../data/teaching.json";
import { canCross, canSit, inBounds, roomAt, validDestination } from "../src/places";

it("reports the catalogue used by this deployment", async () => {
	const response = await exports.default.fetch("https://example.com/health");
	expect(await response.json()).toMatchObject({
		service: "uoft-campus-walk",
		protocol: 2,
		catalogue: { buildings: 32, floors: 132, rooms: 288, venues: 250 },
	});
});

it("recognizes every featured room and lobby, with no phantom theatre reservations", () => {
	for (const key of Object.keys(data.venues)) {
		expect(validDestination(key)).toBe(true);
	}
	for (const b of data.buildings) {
		const [x, z, nx, nz] = b.front;
		const street = { space: "", x: x + 2.3 * nx, z: z + 2.3 * nz };
		const lobby = { space: b.code + ":1", x: data.lobby[0], z: data.lobby[1] };
		expect(canCross(street, lobby)).toBe(true);
		expect(canCross({ space: lobby.space, x: 0, z: 8.25 }, street)).toBe(true);
		for (const level of b.floors) {
			const space = b.code + ":" + String(level.level);
			expect(inBounds(space, 0, 6.5)).toBe(true);
			if (level.level > 1) {
				expect(canCross(street, { ...lobby, space })).toBe(false);
				expect(canCross({ ...lobby, x: 5.9, z: 4.5 }, { space, x: 4.4, z: 4.5 })).toBe(true);
			}
		}
	}
	const reading = { space: "RL:4", x: 0, z: -10.538 };
	expect(roomAt(reading)).toMatchObject({ key: "RLREAD", theatre: false });
	expect(canSit(reading, { room: "RLREAD", index: 0 })).toBe(false);
	expect(roomAt({ space: "HH:1", x: -7.538, z: -8 })?.key).toBe("HHGREAT");
	expect(roomAt({ space: "HH:1", x: 7.538, z: -8 })?.key).toBe("HHART");
	expect(roomAt({ space: "HH:1", x: 0, z: -8 })).toBeUndefined();
	expect(roomAt({ space: "LM:1", x: -7.538, z: -24 })?.theatre).toBe(true);
});

it("resolves both sides of the lobby and the far end of every aisle", () => {
	const featured: Record<string, { en: string; size?: Array<number> }> = data.venues;
	const seen = new Set<string>();
	for (const b of data.buildings) {
		for (const floor of b.floors) {
			const space = b.code + ":" + String(floor.level);
			for (const [slot, number] of Object.entries(floor.rooms)) {
				if (typeof number !== "string") {
					continue;
				}
				const key = b.code + number.toUpperCase();
				const [width, depth] = featured[key]?.size ?? [14, 16.5];
				const centre = (u: number, d: number) => {
					const side = slot[0] === "L" ? -1 : 1;
					if (slot === "W") {
						return { space, x: -7.5 - d, z: 4.75 - u };
					}
					if (slot === "T") {
						return { space, x: u, z: -16 - d };
					}
					if (slot === "A") {
						return { space, x: u, z: -6 - d };
					}
					if (slot === "D") {
						return { space, x: 11 - u, z: -32 + d };
					}
					if (slot === "U") {
						return { space, x: 11 + u, z: -38 - d };
					}
					if (slot === "E") {
						return { space, x: 24 + d, z: -35 + u };
					}
					return { space, x: side * (3 + d), z: -8 - 16 * Number(slot[1]) + side * u };
				};
				expect(seen.has(key)).toBe(false);
				seen.add(key);
				expect(validDestination(key)).toBe(true);
				for (const offset of [0, width / 2 - 0.42, -width / 2 + 0.42]) {
					for (const distance of [0.51, 3.28, depth - 0.46]) {
						const p = centre(offset, distance);
						expect(inBounds(space, p.x, p.z)).toBe(true);
						expect(roomAt(p)).toMatchObject({ key, theatre: !featured[key] });
					}
				}
				if (featured[key]) {
					expect(canSit(centre(0, 5), { room: key, index: 0 })).toBe(false);
				}
			}
		}
	}
	expect(seen.size).toBe(288);
});
