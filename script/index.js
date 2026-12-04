function drawFlag() {
	const country = countryName(selectedCountry).replaceAll(" ", "_");
	// console.log(country);
	window.location.href = `./flibbl.html?country=${encodeURIComponent(country)}`;
}