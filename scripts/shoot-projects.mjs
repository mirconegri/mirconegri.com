// Real screenshots of the 16 project sites, used as screen textures.
import { chromium } from "playwright-core";
import { readFileSync, mkdirSync } from "node:fs";

const projects = JSON.parse(readFileSync("src/data/projects.json", "utf8"));
mkdirSync("public/textures/projects", { recursive: true });
const proxyUrl = new URL(process.env.https_proxy || process.env.HTTPS_PROXY);
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome`,
  args: ["--no-sandbox"],
  proxy: {
    server: `${proxyUrl.protocol}//${proxyUrl.host}`,
    username: decodeURIComponent(proxyUrl.username),
    password: decodeURIComponent(proxyUrl.password),
  },
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
for (const p of projects) {
  try {
    await page.goto(p.site, { waitUntil: "networkidle", timeout: 25000 });
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: `public/textures/projects/${p.id}.jpg`,
      type: "jpeg",
      quality: 72,
      clip: { x: 240, y: 0, width: 800, height: 500 },
    });
    console.log("OK", p.id);
  } catch (e) {
    console.log("FAIL", p.id, String(e).split("\n")[0]);
  }
}
await browser.close();
