// 1. Get a date-based integer seed (e.g., 20261127 for Nov 27, 2026)
function getDailySeed(date = new Date()) {
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, '0');
	const day = String(date.getUTCDate()).padStart(2, '0');
	return Number(`${year}${month}${day}`);
}

// 2. Seeded PRNG (Mulberry32)
function createSeededRandom(seed) {
	return function () {
		let t = (seed += 0x6D2B79F5);
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const seed = getDailySeed();
const dailyRandom = createSeededRandom(seed);

const randomInt = (range) => Math.floor(Math.random() * range);

// Returns a random whole number for the range.
// Optional min max, required to be between 0 and 1 and min < max. Gets a number for the range from the specified proportions.
//		eg. getRandomFrom(200, 0.5, 1) returns values from 100 to 200.
const dailyRandomFrom = (range, min = 0, max = 1) => Math.floor((dailyRandom() * (max - min) + min) * range);