// Verification screenshots at three times of day + orbit video + perf info.
import { chromium } from "playwright-core";
import { mkdirSync, readdirSync, renameSync } from "node:fs";

const out = process.argv[2] || "shots";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome`,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: out, size: { width: 1280, height: 800 } },
});
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log("CONSOLE", m.type(), m.text()); });
page.on("pageerror", (e) => console.log("PAGEERROR", String(e)));

for (const t of ["morning", "sunset", "night"]) {
  await page.goto(`http://127.0.0.1:4173/index.html?t=${t}&still=1#room`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(9000);
  await page.screenshot({ path: `${out}/${t}.png`, timeout: 120000 });
  const info = await page.evaluate(() => window.__officina);
  console.log(t, JSON.stringify(info));
}
// Orbit video: drag slowly across the scene.
await page.goto("http://127.0.0.1:4173/index.html?t=sunset&still=1#room", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForTimeout(2500);
await page.mouse.move(640, 400);
await page.mouse.down();
for (let i = 0; i <= 60; i++) {
  await page.mouse.move(640 - i * 7, 400 - Math.sin(i / 9) * 32);
  await page.waitForTimeout(110);
}
await page.mouse.up();
await page.waitForTimeout(1200);
await ctx.close();
for (const f of readdirSync(out)) if (f.endsWith(".webm")) renameSync(`${out}/${f}`, `${out}/orbit.webm`);
await browser.close();
console.log("done");
