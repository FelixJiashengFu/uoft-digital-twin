import data from "../../data/teaching.json";

export type Location = { x: number; z: number; space?: string };
export type Seat = { room: string; index: number };
export type RoomPosition = Location & { fx: number; fz: number };

// Keep the relay independent of Three.js and of any client-provided room
// metadata. The building ids, floor assignments and portals come from the
// same checked-in catalogue as the simulation.
const entries = new Map<string, Array<number>>();
const levels = new Map<string, string>();
const classrooms = new Map<string, RoomPosition>();
for (const b of data.buildings) {
	const [x, z, nx, nz] = b.front;
	entries.set(b.code, [x + 2.3 * nx, z + 2.3 * nz]);
	for (const floor of b.floors) {
		const space = b.code + ":" + String(floor.level);
		levels.set(space, b.code);
		for (const [slot, number] of Object.entries(floor.rooms)) {
			if (typeof number !== "string" || !number) {
				continue;
			}
			const row = Number(slot[1]);
			const placements: Record<string, Array<number>> = {
				L: [-3, -8 - 16 * row, -1, 0],
				R: [3, -8 - 16 * row, 1, 0],
				A: [0, -6, 0, -1],
				U: [11, -38, 0, -1],
				D: [11, -32, 0, 1],
				E: [24, -35, 1, 0],
			};
			const [a, c, fx, fz] = placements[slot[0]];
			classrooms.set(b.code + number.toUpperCase(), { x: a, z: c, fx, fz, space });
		}
	}
}

export const catalogue = {
	buildings: entries.size,
	floors: levels.size,
	rooms: classrooms.size,
	venues: Object.keys(data.venues).length,
};

export function inBounds(space: string, x: number, z: number) {
	return space === ""
		? Math.abs(x) <= 826.8 && Math.abs(z) <= 944.4
		: levels.has(space) && x >= -20 && x <= 41 && z >= -65 && z <= 9.5;
}
export function validDestination(name: string) {
	return (
		name === "" ||
		name === "EXIT" ||
		/^[wr]\d{1,16}$/.test(name) ||
		levels.has(name) ||
		classrooms.has(name)
	);
}
function near(p: Location, goal: Array<number> | undefined, r: number) {
	return !!goal && Math.hypot(p.x - goal[0], p.z - goal[1]) <= r;
}
export function canCross(from: Location, to: Location) {
	const a = levels.get(from.space || ""),
		b = levels.get(to.space || "");
	if (from.space === to.space) {
		return false;
	}
	if (!a && b) {
		return to.space === b + ":1" && near(from, entries.get(b), 5.25) && near(to, data.lobby, 1);
	}
	if (a && !b) {
		return (
			from.space === a + ":1" && near(from, data.threshold, 3.8) && near(to, entries.get(a), 1)
		);
	}
	return !!a && a === b && near(from, data.lift, 1.5) && near(to, data.landing, 1);
}
export function roomAt(p: Location) {
	for (const [key, r] of classrooms) {
		if (r.space !== p.space) {
			continue;
		}
		const u = -(p.x - r.x) * r.fz + (p.z - r.z) * r.fx;
		const d = (p.x - r.x) * r.fx + (p.z - r.z) * r.fz;
		if (d >= 0 && d <= 16.5 && Math.abs(u) < 7) {
			return { key, u, d, theatre: !Object.hasOwn(data.venues, key) };
		}
	}
	return undefined;
}
export function canSit(p: Location, seat: Seat) {
	const at = roomAt(p);
	return (
		at &&
		at.theatre &&
		at.key === seat.room &&
		Number.isInteger(seat.index) &&
		seat.index >= 0 &&
		seat.index < 96 &&
		Math.abs(at.d - (4.538 + Math.floor(seat.index / 12) * 0.94)) < 1.3 &&
		Math.abs(at.u) < 1.45
	);
}

export function passportStop(value: unknown) {
	return data.stops.find((stop) => stop.key === value);
}
export function atStop(p: Location, stop: (typeof data.stops)[number]) {
	if (stop.point) {
		return !p.space && near(p, stop.point, 10);
	}
	return roomAt(p)?.key === stop.key;
}
