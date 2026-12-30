import { spawn } from "node:child_process";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

const CHROME = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const TMP = join(tmpdir(), "apsis-icons");
mkdirSync(TMP, { recursive: true });
const svg = readFileSync("public/favicon.svg", "utf8");
const html = `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden"><div style="width:100vw;height:100vh">${svg.replace("<svg ", '<svg style="width:100vw;height:100vh;display:block" ')}</div></body></html>`;
const tmpHtml = join(TMP, "icon-render.html");
writeFileSync(tmpHtml, html);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9850 + Math.floor(Math.random() * 100);
const PROFILE = join(TMP, `chrome-prof-icon-${port}`);
await rm(PROFILE, { recursive: true, force: true });
const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--no-first-run", "--force-device-scale-factor=1", `--remote-debugging-port=${port}`, `--user-data-dir=${PROFILE}`, "about:blank"], { stdio: "ignore" });
let socket;
try {
  let target;
  for (let i = 0; i < 100 && !target; i += 1) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); target = list.find((x) => x.type === "page"); } catch {}
    if (!target) await sleep(200);
  }
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { socket.addEventListener("open", res, { once: true }); socket.addEventListener("error", rej, { once: true }); });
  let n = 0; const pend = new Map();
  socket.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++n; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); socket.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable");
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const jobs = [
    ["public/icon-512.png", 512],
    ["public/apple-touch-icon.png", 180],
    ["public/icon-32.png", 32],
  ];
  for (const [out, size] of jobs) {
    await send("Emulation.setDeviceMetricsOverride", { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `file:///${tmpHtml.replace(/\\/g, "/")}` });
    await sleep(350);
    const { data } = await send("Page.captureScreenshot", { format: "png", fromSurface: true, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
    writeFileSync(out, Buffer.from(data, "base64"));
    console.log("wrote", out, Buffer.from(data, "base64").length);
  }
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  try { socket?.close(); } catch {}
  chrome.kill();
  await sleep(200);
}
