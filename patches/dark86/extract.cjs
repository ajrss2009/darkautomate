// node extract.cjs <asar> <rel> <dest>
const asar = require(process.env.ASAR_MOD); const fs = require('fs');
const [a, rel, dest] = process.argv.slice(2);
fs.writeFileSync(dest, asar.extractFile(a, rel)); console.log('ok', dest, fs.statSync(dest).size);
