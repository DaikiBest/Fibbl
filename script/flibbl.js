const params = new URLSearchParams(window.location.search);
const country = params.get("country");
const imageSource = "./country_flags/" + country + ".png";

// const imageSource = "./country_flags/Iceland.png"; // FLAG IMAGE!!

flagNameText.innerHTML = imageSource.replace(".png", "").replace("./country_flags/", "").replaceAll("_", " ");

loadImage();
