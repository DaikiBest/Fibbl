const fs = require("fs");
const path = require("path");

const folder = "../country_flags";

const files = fs.readdirSync(folder).filter(file => /\.(png)$/i.test(file));

fs.writeFileSync(
	"./countries.json",
	JSON.stringify(files, null, 2)
);