import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";
import data from "../../data/teaching.json";
import { canCross, canSit, inBounds, roomAt, validDestination } from "../src/places";

it("reports the catalogue used by this deployment", async () => {
	const response = await exports.default.fetch("https://example.com/health");
	expect(await response.json()).toMatchObject({
		service: "uoft-campus-walk",
		protocol: 2,
		catalogue: { buildings: 32, floors: 45, rooms: 74, venues: 36 },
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
