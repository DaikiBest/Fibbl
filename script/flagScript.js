const COLOR_DIFF_TOLERANCE = 85;
const NUM_COLORS = 20;

let colorFreq = new Map();

// Used when comparing drawing with flag. imageData of flag.
let flagData = null;

const diffEnough = (c1, c2) => getColorDiff(c1, c2) > COLOR_DIFF_TOLERANCE;

// single integer
const intToHex = (rgb) => '#' + rgb.toString(16);

// parameters r, g, b individually.
const rgbToHex = (r, g, b) => '#' + [r, g, b]
	.map(x => x.toString(16).padStart(2, '0'))
	.join('');

// !! TODO nice rgb.r format object

// hex has format "#xxxxxx"
const hexToInt = (hex) => parseInt(hex.slice(1), 16);

// Takes two hex color strings and returns the sum of their r g b differences.
function getColorDiff(rgb1, rgb2) {
	const rDiff = parseInt(rgb1.slice(1, 3), 16) - parseInt(rgb2.slice(1, 3), 16);
	const gDiff = parseInt(rgb1.slice(3, 5), 16) - parseInt(rgb2.slice(3, 5), 16);
	const bDiff = parseInt(rgb1.slice(5, 7), 16) - parseInt(rgb2.slice(5, 7), 16);

	return Math.sqrt(rDiff * rDiff + gDiff * gDiff + bDiff * bDiff);
}

function getImageColors(img, width, height) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	ctx.fillStyle = '#ffffff';
	ctx.fillRect(0, 0, width, height);
	ctx.drawImage(img, 0, 0, width, height);

	flagData = ctx.getImageData(0, 0, width, height);
	const data = flagData.data;

	colorFreq = makeFreqMap(data);
	return colorFreq;
}

function makeFreqMap(data) {
	let freqMap = new Map();
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i];
		const g = data[i + 1];
		const b = data[i + 2];
		// const a = data[i + 3];
		const colorHex = rgbToHex(r, g, b);

		freqMap.set(colorHex, (freqMap.get(colorHex) || 0) + 1);
	}

	freqMap = sortMap(freqMap);
	freqMap = filterColorDiff(freqMap);
	return freqMap;
}

const sortMap = (map) => new Map([...map.entries()].sort((a, b) => b[1] - a[1]));

function filterColorDiff(map) {
	const newMap = new Map();

	let i = 0;
	for (const [c1, f1] of map) {
		if (i > NUM_COLORS)
			break;

		let addEntry = true;
		for (const [c2, f2] of newMap) {
			if (!diffEnough(c1, c2)) {
				addEntry = false;
				break;
			}
		}
		if (newMap.size === 0 || addEntry)
			newMap.set(c1, f1);
		i++;
	}
	return newMap;
}