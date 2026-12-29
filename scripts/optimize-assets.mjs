// Asset weight report. Assets are procedural code, so the budget that
// matters is js/app.js plus the real project screenshots.
import { statSync, readdirSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
let total = 0;
if (existsSync("js/app.js")) {
  const buf = readFileSync("js/app.js");
  console.log(`js/app.js        ${kb(buf.length)}  (gzip ${kb(gzipSync(buf).length)})`);
  total += buf.length;
}
const dir = "public/textures/projects";
if (existsSync(dir)) {
  for (const f of readdirSync(dir).sort()) {
    const s = statSync(`${dir}/${f}`).size;
    console.log(`${dir}/${f}  ${kb(s)}`);
    total += s;
  }
}
console.log(`total shipped    ${kb(total)}`);
console.log(total < 4 * 1024 * 1024 ? "budget OK (< 4 MB)" : "BUDGET EXCEEDED (> 4 MB)");
