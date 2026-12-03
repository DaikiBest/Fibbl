const WIDTH = 1200;
const HEIGHT = 650;

const DEFAULT_SELECT_TEXT = "Select a country to draw.";

const svg = document.getElementById("map");
const selectedText = document.getElementById("selected");
const tooltip = document.getElementById("tooltip");
const errorText = document.getElementById("error");

let d3;
let topojson;
let countriesGroup;
let hitGroup;
let visualGroup;
let selectedCountry = null;
let zoom;

function loadScript(url) {
	return new Promise((resolve, reject) => {
		const script = document.createElement("script");
		script.src = url;
		script.onload = resolve;
		script.onerror = () => reject(
			new Error("Failed to load " + url)
		);
		document.head.appendChild(script);
	});
}

async function loadLibrary(name, urls) {
	if (window[name]) return window[name];

	for (const url of urls) {
		try {
			await loadScript(url);

			if (window[name]) return window[name];
		} catch (error) {
			console.warn(error);
		}
	}

	throw new Error(name + " could not be loaded.");
}

async function loadCountryData() {
	const urls = [
		"https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json",
		"https://unpkg.com/world-atlas@2/countries-50m.json"
	];

	for (const url of urls) {
		try {
			const response = await fetch(url);

			if (!response.ok) continue;

			const topology = await response.json();

			if (
				topology.type !== "Topology" ||
				!topology.objects?.countries
			) continue;

			return topojson.feature(
				topology,
				topology.objects.countries
			);

		} catch (error) {
			console.warn(error);
		}
	}

	throw new Error("Could not load country boundaries.");
}

function countryName(country) {
	const p = country.properties || {};

	return countryNames[p.name] || p.name ||
		p.ADMIN ||
		p.NAME ||
		String(country.id || "Unknown");
}

function selectCountry(country) {
	selectedCountry = country;

	visualGroup.selectAll(".country-visual").classed("selected", d => d === country);

	selectedText.innerHTML = `Selected country: <strong>${countryName(country)}</strong>`;

	console.log("Selected country:", countryName(country));
	console.log("Country data:", country);
}

function initializeMap() {
	return Promise.all([
		loadLibrary("d3", [
			"https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js",
			"https://unpkg.com/d3@7.9.0/dist/d3.min.js"
		]),

		loadLibrary("topojson", [
			"https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js",
			"https://unpkg.com/topojson-client@3.1.0/dist/topojson-client.min.js"
		])
	]).then(async ([d3Library, topoLibrary]) => {

		d3 = d3Library;
		topojson = topoLibrary;

		const data = await loadCountryData();

		const projection = d3.geoNaturalEarth1()
			.fitExtent(
				[[12, 12], [WIDTH - 12, HEIGHT - 12]],
				data
			);

		const path = d3.geoPath().projection(projection);

		const map = d3.select(svg);

		countriesGroup = map.append("g");

		hitGroup = countriesGroup.append("g");
		visualGroup = countriesGroup.append("g");

		// Calculate projected area of each country.
		// Larger countries are drawn first.
		// Smaller countries are therefore on top.
		const features = data.features
			.map(country => ({
				country,
				area: path.area(country)
			}))
			.sort((a, b) => b.area - a.area)
			.map(item => item.country);

		// Create invisible click targets.
		hitGroup.selectAll(".country-hit")
			.data(features)
			.join("path")
			.attr("class", "country-hit")
			.attr("d", path)

			// Smaller countries get wider click targets.
			.attr("stroke-width", country => {
				const area = path.area(country);

				if (area < 80) return 20;
				if (area < 400) return 16;
				if (area < 2000) return 12;

				return 6;
			})

			.on("mousemove", function (event, country) {
				tooltip.textContent = countryName(country);
				tooltip.style.display = "block";
				tooltip.style.left = (event.clientX + 12) + "px";
				tooltip.style.top = (event.clientY + 12) + "px";
			})

			.on("mouseleave", function () {
				tooltip.style.display = "none";

				visualGroup.selectAll(".country-visual")
					.classed("hovered", false);
			})

			.on("mouseenter", function (event, country) {
				visualGroup.selectAll(".country-visual")
					.classed("hovered", d => d === country);
			})

			.on("click", function (event, country) {
				event.stopPropagation();
				selectCountry(country);
			});

		// Draw the visible countries separately.
		// This keeps their real borders unchanged.
		visualGroup.selectAll(".country-visual")
			.data(features)
			.join("path")
			.attr("class", "country-visual")
			.attr("d", path);

		// Zoom and pan.
		zoom = d3.zoom()
			.scaleExtent([1, 10])
			.translateExtent([[0, 0], [WIDTH, HEIGHT]])
			.on("zoom", event => {
				countriesGroup.attr(
					"transform",
					event.transform
				);
			});

		map.call(zoom);

		selectedText.textContent = DEFAULT_SELECT_TEXT;
	});
}

function resetMap() {
	if (!countriesGroup) return;

	selectedCountry = null;

	visualGroup.selectAll(".country-visual")
		.classed("selected", false)
		.classed("hovered", false);

	selectedText.textContent = DEFAULT_SELECT_TEXT;

	d3.select(svg)
		.transition()
		.duration(400)
		.call(zoom.transform, d3.zoomIdentity);
}

document.getElementById("reset")
	.addEventListener("click", resetMap);

initializeMap().catch(error => {
	console.error(error);
	selectedText.textContent = "Map failed to load.";
	errorText.textContent = error.message;
});