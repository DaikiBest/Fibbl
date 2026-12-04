let flagglebblUrl = "./flagglebbl.html?random=daily"

function drawFlag() {
	const country = countryName(selectedCountry).replaceAll(" ", "_");
	// console.log(country);
	window.location.href = `./flibbl.html?country=${encodeURIComponent(country)}`;
}

const popup = document.getElementById("myPopup");
const openBtn = document.getElementById("flagglebblBtn");
const easyBtn = document.getElementById("easyBtn");
const hardBtn = document.getElementById("hardBtn");
const closeBtn = document.getElementById("closeBtn");

easyBtn.addEventListener("click", () => {
	window.location.href = flagglebblUrl + "&mode=easy";
});

hardBtn.addEventListener("click", () => {
	window.location.href = flagglebblUrl + "&mode=hard";
});

openBtn.addEventListener("click", () => {
	popup.showModal();
});

closeBtn.addEventListener("click", () => {
	popup.close();
});