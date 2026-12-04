const params = new URLSearchParams(window.location.search);
const randomSetting = params.get("random");
const modeSetting = params.get("mode");

if (modeSetting === "easy") {
	document.getElementById("matchOverlay").hidden = false;
	document.getElementById("toggleMatch").disabled = false;
} else {
	document.getElementById("matchOverlay").hidden = true;
	document.getElementById("toggleMatch").disabled = true;
}

const controls = document.getElementById("controls");

let imageSource = null;
let flag = null;

async function getRandomFlag(randomFn) {
	const response = await fetch("countries.json");
	const flags = await response.json();

	flagFile = flags[randomFn(flags.length)];
	flag = flagFile.replaceAll("_", " ").replace(".png", "");

	imageSource = "./country_flags/" + flagFile;
	loadImage();
}

// INIT
if (randomSetting === "daily") {
	getRandomFlag(dailyRandomFrom);
} else {
	getRandomFlag(randomInt);
}


// Create "attempts" white swatches
const attemptsUl = document.getElementById("attempts");
const whiteColors = Array(6).fill("#ffffff");
createSwatches(attemptsUl, whiteColors);
configureAttempts();

function configureAttempts() {
	const swatches = document.querySelectorAll("ul#attempts .swatch");
	swatches.forEach((swatch) => {
		swatch.addEventListener("click", function() {
			// Initialize drawing memory, if not yet.
			if (savedDrawing === null)
				savedDrawing = paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);

			if (window.getComputedStyle(this).backgroundColor !== 'rgb(255, 255, 255)') {
				paintCtx.putImageData(this._savedDrawingData, 0, 0);
				const matchOverlayOn = savedMatch === null;
				savedMatch = this._savedMatchData;
				if (matchOverlayOn)
					toggleMatch();

				input.placeholder = this.dataset.countryGuess;
				displayScore(this.dataset.colorScore, this.dataset.pixelScore);

			} else {
				clearCanvas();
				input.placeholder = "Enter country name...";
				if (savedDrawing) {
					paintCtx.putImageData(savedDrawing, 0, 0);
					savedDrawing = null;
				}
			}
		});
	});
}

function storeAttemptData(swatch, score, guess) {
	const drawing = paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);
	const matchOverlay = matchCtx.getImageData(0, 0, matchCanvas.width, matchCanvas.height);
	swatch._savedDrawingData = drawing;
	swatch._savedMatchData = matchOverlay;
	swatch.dataset.countryGuess = guess;
	swatch.dataset.colorScore = score.colorScore;
	swatch.dataset.pixelScore = score.pixelScore;
}

const form = document.getElementById("guessForm");
const input = document.getElementById("countryGuess");

form.addEventListener("submit", function (event) {
	// Prevent page from reloading
	event.preventDefault();
	const score = scoreDrawing();
	savedDrawing = paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height);

	if (isCorrectGuess(input.value)) {
		setCorrectAttempt(score, input.value);
		showFireworks();

	} else {
		setWrongAttempt(score, input.value);
		input.value = "";
		savedDrawing = null;
	}
});

function isCorrectGuess(guess) {
	const reversedMap = Object.fromEntries(
		Object.entries(countryNames).map(([key, value]) => [value, key])
	);

	return guess.toLowerCase().trim() === flag.toLowerCase() ||
		guess.toLowerCase().trim() === reversedMap[flag]?.toLowerCase();
}

// Takes in the score and guess, for storing the attempt data.
// Takes swatchColor, one of "red" or "green" (depending on wrong or correct guess, respectively)
// Takes function isGameEnded. true, for correct, or check if ran out of attempts, if wrong.
function setAttempt(score, guess, swatchColor, isGameEnded) {
	const ul = attemptsUl.querySelectorAll(':scope > li');

	for (const [index, li] of ul.entries()) {
		const swatch = li.querySelector('button');
		const color = swatch.style.backgroundColor;
		
		if (color === "rgb(255, 255, 255)") {
			storeAttemptData(swatch, score, guess);
			swatch.style.backgroundColor = swatchColor;

			if (isGameEnded(index, ul.length)) {
				endGame()
			} else {
				input.placeholder = "Enter country name...";
			}

			return;
		}
	}
}

const setWrongAttempt = (score, guess) => setAttempt(score, guess, "red", (i, length) => i + 1 === length);
const setCorrectAttempt = (score, guess) => setAttempt(score, guess, "green", () => true);

function dailyFlag() {
	window.location.href = "flagglebbl.html?random=daily&mode=" + (modeSetting || "hard");
}

function newFlag() {
	window.location.href = "flagglebbl.html?random=random&mode=" + (modeSetting || "hard");
}

function showFireworks() {
	document.getElementById("fireworks").style.display = "block";
	setTimeout(() => {
		document.getElementById("fireworks").style.display = "none";
	}, 5000);
}

function endGame() {
	// STYUPID CODE
	toggleFlag();
	toggleFlag();
	toggleMatch();

	input.placeholder = flag;
	input.disabled = true;
	document.getElementById("submitButton").disabled = true;
	document.getElementById("submitButton").style.pointerEvents = "none";
	controls.disabled = true;
	document.getElementById("toggleFlag").disabled = false;
}