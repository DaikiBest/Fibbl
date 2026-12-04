const MAX_WIDTH = 1200;
const MAX_HEIGHT = 600;

const flagNameText = document.getElementById("flagName");

const paintCanvas = document.getElementById("paintCanvas");
const paintCtx = paintCanvas.getContext("2d");
paintCtx.imageSmoothingEnabled = true;
paintCtx.imageSmoothingQuality = 'high';

const cursorCanvas = document.getElementById("cursorCanvas");
const cursorCtx = cursorCanvas.getContext("2d");

const matchCanvas = document.getElementById("matchOverlay");
const matchCtx = matchCanvas.getContext("2d");

let savedDrawing = null;
let savedMatch = null;
const img = new Image();

function loadImage() {
	img.crossOrigin = "anonymous";
	img.src = imageSource;
	img.onload = () => {
		const { width, height } = downscaleImage(img);
		paintCanvas.width = width;
		paintCanvas.height = height;
		cursorCanvas.width = width;
		cursorCanvas.height = height;
		matchCanvas.width = width;
		matchCanvas.height = height;

		const colorFreq = getImageColors(img, width, height);

		displayColors(Array.from(colorFreq.keys()));

		clearCanvas();
	};

	img.onerror = () => {
		document.getElementById("error").textContent = "Flag not Found";
	};
}

function downscaleImage(img) {
	let { width, height } = img;
	const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height, 1);

	width = Math.round(width * ratio);
	height = Math.round(height * ratio);
	return { width, height };
}

function displayColors(colorList) {
	generateDecoys(colorList);

	shuffleMap(colorList);

	const ul = document.getElementById("color-list");
	createSwatches(ul, colorList);

	configureSwatches();
}

function generateDecoys(colorList) {
	while (colorList.length < NUM_COLORS) {
		const originColor = colorList[dailyRandomFrom(colorList.length)];
		const r = dailyRandomFrom(COLOR_DIFF_TOLERANCE * 2, 0.3, 1) * (dailyRandom() < 0.5 ? -1 : 1);
		const g = dailyRandomFrom(COLOR_DIFF_TOLERANCE * 2, 0.3, 1) * (dailyRandom() < 0.5 ? -1 : 1);
		const b = dailyRandomFrom(COLOR_DIFF_TOLERANCE * 2, 0.3, 1) * (dailyRandom() < 0.5 ? -1 : 1);

		const newR = Math.min(0xff, Math.max(0, parseInt(originColor.slice(1, 3), 16) + r));
		const newG = Math.min(0xff, Math.max(0, parseInt(originColor.slice(3, 5), 16) + g));
		const newB = Math.min(0xff, Math.max(0, parseInt(originColor.slice(5, 7), 16) + b));
		colorList.push(rgbToHex(newR, newG, newB));
	}
}

function shuffleMap(list) {
	// Fisher-Yates random shuffler
	for (let i = list.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[list[i], list[j]] = [list[j], list[i]];
	}
}

function createSwatches(ul, colorList) {
	for (const color of colorList) {
		const li = document.createElement("li");
		const swatch = document.createElement("button");
		swatch.className = "swatch";
		swatch.style.backgroundColor = color;

		li.appendChild(swatch);
		ul.appendChild(li);
	}
}

function configureSwatches() {
	const swatches = document.querySelectorAll("ul#color-list .swatch");
	swatches.forEach((swatch) => {
		const rgb = swatch.style.backgroundColor;
		const [r, g, b] = rgb.match(/\d+/g).map(Number);
		swatch.addEventListener("click", () => { colorPicker.value = rgbToHex(r, g, b) });
	});
}

const sizeSlider = document.getElementById("brushSize");
const sizeLabel = document.getElementById("sizeLabel");
const colorPicker = document.getElementById("colorPicker");

let isDrawing = false;
let brushSize = sizeSlider.value;
let isFill = false;

sizeSlider.addEventListener("input", (e) => {
	brushSize = parseInt(e.target.value, 10);
	sizeLabel.textContent = brushSize;
});

function fillTool() {
	isFill = true;
	paintCanvas.style.cursor = "url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLXBhaW50LWJ1Y2tldCBwcmV2aWV3LWljb24iPjxwYXRoIGQ9Ik0xMSA3IDYgMiIvPjxwYXRoIGQ9Ik0xOC45OTIgMTJIMi4wNDEiLz48cGF0aCBkPSJNMjEuMTQ1IDE4LjM4QTMuMzQgMy4zNCAwIDAgMSAyMCAxNi41YTMuMyAzLjMgMCAwIDEtMS4xNDUgMS44OGMtLjU3NS40Ni0uODU1IDEuMDItLjg1NSAxLjU5NUEyIDIgMCAwIDAgMjAgMjJhMiAyIDAgMCAwIDItMi4wMjVjMC0uNTgtLjI4NS0xLjEzLS44NTUtMS41OTUiLz48cGF0aCBkPSJtOC41IDQuNSAyLjE0OC0yLjE0OGExLjIwNSAxLjIwNSAwIDAgMSAxLjcwNCAwbDcuMjk2IDcuMjk2YTEuMjA1IDEuMjA1IDAgMCAxIDAgMS43MDRsLTcuNTkyIDcuNTkyYTMuNjE1IDMuNjE1IDAgMCAxLTUuMTEyIDBsLTMuODg4LTMuODg4YTMuNjE1IDMuNjE1IDAgMCAxIDAtNS4xMTJMNS42NyA3LjMzIi8+PC9zdmc+'), auto";
}
function brushTool() {
	isFill = false;
	paintCanvas.style.cursor = "none";
}
brushTool();

/*
	Brush Preview
*/

function getMousePos(e) {
	const rect = paintCanvas.getBoundingClientRect();
	return {
		x: e.clientX - rect.left,
		y: e.clientY - rect.top
	};
}

function drawBrushPreview(x, y) {
	cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);

	cursorCtx.beginPath();


	cursorCtx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
	cursorCtx.strokeStyle = "black";
	cursorCtx.lineWidth = 3;
	cursorCtx.stroke();

	// Inner white outline
	cursorCtx.strokeStyle = "white";
	cursorCtx.lineWidth = 1.5;
	cursorCtx.stroke();

	cursorCtx.stroke();
}


// cursorCtx.arc(x, y, brushSize / 2 + 6, 0, Math.PI * 2);
// cursorCtx.strokeStyle = "rgba(255, 255, 255, 1)";
// cursorCtx.lineWidth = 1.5;



/*
	Canvas Drawing Functions
*/

paintCanvas.addEventListener("mousedown", (e) => {
	if (isFill) {
		paintCtx.fillStyle = colorPicker.value;
		paintCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
		return;
	}

	isDrawing = true;
	const pos = getMousePos(e);

	paintCtx.lineWidth = brushSize;
	paintCtx.beginPath();
	paintCtx.lineCap = "round";
	paintCtx.lineJoin = "round";
	paintCtx.strokeStyle = colorPicker.value;
	paintCtx.fillStyle = colorPicker.value;

	// Draw on click
	paintCtx.beginPath();
	paintCtx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2);
	paintCtx.fill();

	paintCtx.beginPath();
	paintCtx.moveTo(pos.x, pos.y);
});

paintCanvas.addEventListener("mousemove", (e) => {
	if (isFill)
		return

	const pos = getMousePos(e);

	drawBrushPreview(pos.x, pos.y);

	if (!isDrawing) return;
	paintCtx.lineTo(pos.x, pos.y);
	paintCtx.stroke();
});

document.addEventListener("mouseup", () => {
	isDrawing = false;
});

paintCanvas.addEventListener("mouseleave", () => {
	cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
});

function toggleFlag() {
	if (savedDrawing === null) {
		savedDrawing = paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);
		paintCtx.clearRect(0, 0, paintCanvas.width, paintCanvas.height);
		paintCtx.drawImage(img, 0, 0, paintCanvas.width, paintCanvas.height);
	} else {
		paintCtx.putImageData(savedDrawing, 0, 0);
		savedDrawing = null;
	}
};

function toggleMatch() {
	if (savedMatch === null) {
		savedMatch = matchCtx.getImageData(0, 0, matchCanvas.width, matchCanvas.height);
		matchCtx.clearRect(0, 0, matchCanvas.width, matchCanvas.height);
	} else {
		matchCtx.putImageData(savedMatch, 0, 0);
		savedMatch = null;
	}
}

function clearCanvas() {
	paintCtx.fillStyle = "white";
	paintCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
	scoreText.innerHTML = "";
}

function resetCanvas() {
	savedDrawing = null;
	clearCanvas();
}