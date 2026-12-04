const scoreText = document.getElementById("score");

const SCORE_DISTANCE_TOLERANCE = 40;
const PIXEL_STEP = 100; // ABOVE 100 PLS. otherwise too slow
const RADIUS_STEP = 3;
const CIRCLE_TOTAL_STEPS = 32;
let maxPixelScore = null;

function scoreDrawing() { 
	const pixelScore = Math.round(scorePixels() * 10000) / 100;
	const colorScore = Math.round(scoreColorFreq() * 10000) / 100;
	const totalScore = Math.round((pixelScore * 0.5 + colorScore * 0.5) * 10000) / 100;
	displayScore(colorScore, pixelScore);
	return { colorScore, pixelScore }
	// scoreText.innerHTML = "Drawing score: " + totalScore + "%";
}

function displayScore(colorScore, pixelScore) {
	scoreText.innerHTML = "Color: " + colorScore + "%" + "   Pixel: " + pixelScore + "%";
}

function scorePixels() {
	const imageData = paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);
	const data = imageData.data;


	updateMatchOverlay(data, flagData.data)


	let totalScore = 0;
	let count = 0;
	for (let i = 0; i < data.length; i += 4 * PIXEL_STEP) {
		count++;
		const r = data[i];
		const g = data[i + 1];
		const b = data[i + 2];


		const score = getPixelScore(rgbToHex(r, g, b), i);
		totalScore += score;
	}
	maxPixelScore = count;
	const scorePercent = totalScore / maxPixelScore;
	return scorePercent;
}

function updateMatchOverlay(data1, data2) {
	const imageData = matchCtx.getImageData(0, 0, matchCanvas.width, matchCanvas.height);
	const matchData = imageData.data;
	
	updateMatchData(data1, data2, matchData);
	savedMatch = imageData;
	toggleMatch();
}

function updateMatchData(data1, data2, matchData) {
	for (let i = 0; i < data1.length; i += 4) {
		const matchRed = data1[i] === data2[i];
		const matchGreen = data1[i + 2] === data2[i + 2];
		const matchBlue = data1[i + 3] === data2[i + 3];

		if (matchRed && matchGreen && matchBlue) {
			matchData[i] = 0;
			matchData[i + 1] = 255;
			matchData[i + 2] = 0;
			matchData[i + 3] = 128;
		} else {
			matchData[i + 3] = 0;
		}
	}
}





function getPixelScore(drawRgb, i) {
	const initY = Math.floor(i / (paintCanvas.width * 4));
	const initX = Math.floor((i / 4 - initY * (paintCanvas.width)));

	const score = traverseNeighborsInCircle(drawRgb, initX, initY);
	return score;
}

function traverseNeighborsInCircle(drawRgb, initX, initY) {
	for (let radius = 0; radius < SCORE_DISTANCE_TOLERANCE; radius += RADIUS_STEP) {
		for (let angle = 0; angle < Math.PI * 2; angle += (Math.PI * 2) / CIRCLE_TOTAL_STEPS) {
			const x = Math.floor(initX + radius * Math.cos(angle));
			const y = Math.floor(initY + radius * Math.sin(angle));

			if (outOfBounds(x, y))
				continue;

			const flagIndex = (y * paintCanvas.width + x) * 4;
			const fr = flagData.data[flagIndex];
			const fg = flagData.data[flagIndex + 1];
			const fb = flagData.data[flagIndex + 2];
			const flagRgb = rgbToHex(fr, fg, fb);

			if ((score = scoreColor(drawRgb, flagRgb) * scoreDistance(radius)) > 0) {
				return score;
			}
			// // DRAW WHAT PIXEL IS CHECKED
			// paintCtx.beginPath();
			// paintCtx.arc(x, y, 1, 0, Math.PI * 2);
			// paintCtx.fillStyle = "rgba(90, 90, 255, 0.5)";
			// paintCtx.fill();
		}
	}
	return 0;
}

// 0 - 1 score, starting from 85 color difference. ie. diff <= 85 : score = 0; diff = 0 : score = 1
const scoreColor = (drawRgb, flagRgb) => Math.max(0, (COLOR_DIFF_TOLERANCE - getColorDiff(drawRgb, flagRgb)) / COLOR_DIFF_TOLERANCE);

const scoreDistance = (radius) => (SCORE_DISTANCE_TOLERANCE - radius) / SCORE_DISTANCE_TOLERANCE;

// 
const scoreFreq = (drawProp, flagProp) => Math.min(drawProp, flagProp);

const outOfBounds = (x, y) => x < 0 || y < 0 || x >= paintCanvas.width || y >= paintCanvas.height;

function scoreColorFreq() {
	const imageData = paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);
	const data = imageData.data;
	const drawingColors = makeFreqMap(data);

	const drawingFreqProp = converFreqMapToProp(drawingColors);
	const flagFreqProp = converFreqMapToProp(colorFreq);

	let scoreProp = 0;
	for (const [color, prop] of flagFreqProp) {
		const key = getClosestColor(color, Array.from(drawingFreqProp.keys()));
		scoreProp += scoreFreq(drawingFreqProp.get(key), prop) * scoreColor(key, color);
	}
	return scoreProp;
}

function converFreqMapToProp(map) {
	if (map.size === 0)
		return;

	const countTally = map.values().reduce((total, curr) => total + curr);
	for (const [key, freq] of map) {
		map.set(key, freq / countTally);
	}
	return map;
}

function getClosestColor(color, arr) {
	if (arr.length === 0)
		return null;

	let closestColor = arr[0];
	arr.forEach((c) => (closestColor = (getColorDiff(color, c) < getColorDiff(color, closestColor)) ? c : closestColor));
	return closestColor;
}