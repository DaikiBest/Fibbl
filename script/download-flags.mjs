// Chatgpt thanks

import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";

const OUTPUT_DIR = "./country-flags";
const IMAGE_WIDTH = 1200;
const CONCURRENCY = 3;

const USER_AGENT =
	"CountryFlagDownloader/1.0 (personal project; contact: your-email@example.com)";

const sleep = ms =>
	new Promise(resolve => setTimeout(resolve, ms));

// Retry requests if Wikimedia temporarily rejects them
async function fetchWithRetry(url, options = {}, attempts = 5) {
	let lastError;

	for (let i = 0; i < attempts; i++) {
		let response;

		try {
			response = await fetch(url, {
				...options,
				headers: {
					"User-Agent": USER_AGENT,
					...options.headers
				},
				signal: AbortSignal.timeout(60000)
			});
		} catch (error) {
			lastError = error;
			if (i === attempts - 1) break;
		}

		if (response) {
			if (response.ok) return response;

			lastError = new Error(
				`HTTP ${response.status}: ${url}`
			);

			if (response.status !== 429 && response.status < 500) {
				throw lastError;
			}

			if (i === attempts - 1) break;
		}

		await sleep(1000 * (2 ** i));
	}

	throw lastError || new Error("Request failed");
}

// Get present-day sovereign states and their flags
async function getCountries() {
	const query = `
        SELECT ?country ?countryLabel (SAMPLE(?flag) AS ?flag)
        WHERE {
            ?country wdt:P31 wd:Q3624078.

            FILTER NOT EXISTS {
                ?country wdt:P31 wd:Q3024240.
            }

            FILTER NOT EXISTS {
                ?country wdt:P31 wd:Q28171280.
            }

            OPTIONAL {
                ?country wdt:P41 ?flag.
            }

            SERVICE wikibase:label {
                bd:serviceParam wikibase:language "en".
            }
        }
        GROUP BY ?country ?countryLabel
        ORDER BY ?countryLabel
    `;

	const url = new URL("https://query.wikidata.org/sparql");
	url.searchParams.set("query", query);
	url.searchParams.set("format", "json");

	const response = await fetchWithRetry(url, {
		headers: {
			Accept: "application/sparql-results+json"
		}
	});

	const data = await response.json();

	if (!data.results?.bindings) {
		throw new Error("Invalid Wikidata response");
	}

	return data.results.bindings.map(row => ({
		name: row.countryLabel.value,
		id: row.country.value.split("/").pop(),
		flag: row.flag?.value || null
	}));
}

// Extract the original Commons filename from its URL
function getFilename(flagUrl) {
	const url = new URL(flagUrl);

	const encodedName = url.pathname.split("/").pop();

	return decodeURIComponent(encodedName)
		.replace(/^File:/i, "");
}

// Get a downloadable image URL from Wikimedia Commons
async function getImageUrl(filename) {
	const url = new URL(
		"https://commons.wikimedia.org/w/api.php"
	);

	url.search = new URLSearchParams({
		action: "query",
		format: "json",
		formatversion: "2",
		prop: "imageinfo",
		titles: `File:${filename}`,
		iiprop: "url|mime",
		iiurlwidth: String(IMAGE_WIDTH)
	});

	const response = await fetchWithRetry(url);
	const data = await response.json();

	const page = data.query?.pages?.[0];
	const imageInfo = page?.imageinfo?.[0];

	if (!imageInfo) {
		throw new Error(`Image information not found: ${filename}`);
	}

	return imageInfo.thumburl || imageInfo.url;
}

// Convert the downloaded image into PNG
async function downloadFlag(country) {
	const filename = getFilename(country.flag);
	const imageUrl = await getImageUrl(filename);

	const response = await fetchWithRetry(imageUrl);
	const imageBuffer = Buffer.from(
		await response.arrayBuffer()
	);

	const safeName = country.name
		.normalize("NFKD")
		.replace(/\p{Diacritic}/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, "_")
		.replace(/^_|_$/g, "");

	const outputPath = path.join(
		OUTPUT_DIR,
		`${safeName}.png`
	);

	await sharp(imageBuffer)
		.png()
		.toFile(outputPath);

	return outputPath;
}

// Run multiple downloads without overwhelming Wikimedia
async function main() {
	await fs.mkdir(OUTPUT_DIR, { recursive: true });

	console.log("Retrieving countries from Wikidata...");

	const allCountries = await getCountries();

	const countries = allCountries.filter(c => c.flag);
	const missing = allCountries.filter(c => !c.flag);

	console.log(`Found ${allCountries.length} countries.`);
	console.log(`Found ${countries.length} flag images.`);
	console.log(`Missing flags: ${missing.length}\n`);

	if (countries.length === 0) {
		throw new Error("No country flags were found.");
	}

	for (const country of missing) {
		console.warn(`No flag available: ${country.name}`);
	}

	let next = 0;
	let completed = 0;
	const failures = [];

	async function worker() {
		while (true) {
			const index = next++;

			if (index >= countries.length) return;

			const country = countries[index];

			try {
				const outputPath = await downloadFlag(country);

				console.log(
					`[${++completed}/${countries.length}] ` +
					`Downloaded ${country.name} -> ${outputPath}`
				);
			} catch (error) {
				completed++;

				failures.push({
					name: country.name,
					error: error.message
				});

				console.error(
					`[${completed}/${countries.length}] ` +
					`FAILED: ${country.name} - ${error.message}`
				);
			}

			await sleep(150);
		}
	}

	await Promise.all(
		Array.from(
			{ length: Math.min(CONCURRENCY, countries.length) },
			() => worker()
		)
	);

	console.log("\n========== FINISHED ==========");
	console.log(`Successfully downloaded: ${countries.length - failures.length}`);
	console.log(`Failed downloads: ${failures.length}`);
	console.log(`Missing flag records: ${missing.length}`);
	console.log(`Output folder: ${path.resolve(OUTPUT_DIR)}`);

	if (failures.length) {
		console.log("\nFailed countries:");
		console.table(failures);
	}
}

main().catch(error => {
	console.error("Fatal error:", error);
	process.exitCode = 1;
});
