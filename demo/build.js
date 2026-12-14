// Assemble src/*.js (in order) into game.js : node build.js
const fs=require('fs'), path=require('path');
const dir=path.join(__dirname,'src');
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort();
const out=files.map(f=>`// ----- ${f}\n`+fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
fs.writeFileSync(path.join(__dirname,'game.js'),out);
console.log('game.js built from',files.length,'files,',out.split('\n').length,'lines');
