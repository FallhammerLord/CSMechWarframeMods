// Behaviour test for XP in the All-in-One dialog and on its chat cards (scripts/adapter/xp-pool.js),
// in Chromium. The system's markup and handlers are stood in by what Cypher System 3.5.2 renders
// and does: the reroll handler reads actor.system.pools[pool].edge (which throws for XP without the
// fix), and the regain handler refunds nothing for XP.
// Usage: node xp-test.mjs  (same environment variables as snapshot.mjs)
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const require = createRequire(process.env.PLAYWRIGHT_MODULES ?? import.meta.url);
const {chromium} = require("playwright");

const PAGE = `<!doctype html><html><head><script>
window.settings = {"cyphersystem.ruleBreakingRolls": false};
window.game = {settings: {get: (ns, k) => window.settings[ns + "." + k]}, i18n: {localize: k => k.split(".").pop(), format: k => k},
  keyboard: {isModifierActive: () => false}, user: {id: "u1", isGM: false}, cyphersystem: {}};
window.foundry = {utils: {getProperty: (o, p) => p.split(".").reduce((a, k) => a?.[k], o)}};
window.makeActor = xp => ({uuid: "Actor.a1", isOwner: true, system: {basic: {xp}, pools: {might: {edge: 1}, speed: {edge: 0}, intellect: {edge: 0}}},
  items: {get: id => (id === "ab" ? {id: "ab", type: "ability", system: {basic: {pool: "XP", cost: "2"}}} : null)},
  async update(u) { this.system.basic.xp = u["system.basic.xp"]; }});
window.fromUuidSync = u => (u === "Actor.a1" ? window.actor : null);
</script><script type="module">
import {enableXpPool, patchXpChatButtons} from "/scripts/adapter/xp-pool.js";
Object.assign(window, {enableXpPool, patchXpChatButtons});
window.ready = true;
</script></head><body></body></html>`;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/test.html") return res.end(PAGE);
  fs.readFile(path.join(ROOT, url), (err, data) => {
    if (err) { res.statusCode = 404; return res.end(); }
    res.setHeader("Content-Type", "text/javascript");
    res.end(data);
  });
});
await new Promise(r => server.listen(0, r));
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", e => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/test.html`);
await page.waitForFunction(() => window.ready);

let failures = 0;
const check = (label, ok) => { console.log(`${ok ? "✓" : "✗"} ${label}`); if (!ok) failures++; };

// The All-in-One dialog, as the system renders it after the pool changes to XP.
const dialog = (xp, data, appKind) => page.evaluate(([xp, data, appKind]) => {
  window.actor = window.makeActor(xp);
  document.body.innerHTML = `<form><select name="pool"><option value="Might">Might</option><option value="Pool">Pool</option></select>
    <label class="roll-engine-label-summary red">${data.summaryNotEnoughPointsString ?? ""}</label>
    <button class="roll-engine-roll roll-engine-button ${data.disabledButton}">Roll</button>
    <button class="roll-engine-pay roll-engine-button ${data.disabledButton}">Pay</button></form>`;
  const app = appKind === "v2" ? {options: {data}} : {object: data};
  let changes = 0;
  document.querySelector("select").addEventListener("change", () => changes++);
  window.enableXpPool(app, document.body, window.actor);
  const buttons = [...document.querySelectorAll(".roll-engine-button")];
  return {pool: document.querySelector("select").value, changes, notEnough: document.body.textContent.includes("Not enough"),
    disabled: buttons.some(b => b.classList.contains("disabled")), dataMessage: data.summaryNotEnoughPointsString};
}, [xp, data, appKind]);

const switched = {pool: "XP", itemID: "ab", summaryTotalCost: 2, summaryNotEnoughPointsString: "Not enough XP points!", summaryTooMuchEffort: "", disabledButton: "disabled"};
let r = await dialog(5, {pool: "Pool", itemID: "ab", summaryTotalCost: 2}, "v1");
check("an XP-cost item opens and switches to XP once", r.pool === "XP" && r.changes === 1);
r = await dialog(5, {...switched}, "v1");
check("enough XP: the false 'not enough' message is removed", !r.notEnough && r.dataMessage === "");
check("enough XP: Roll and Pay are enabled", !r.disabled);
r = await dialog(1, {...switched}, "v1");
check("too little XP: message and disabled buttons stay", r.notEnough && r.disabled);
r = await dialog(5, {...switched, summaryTooMuchEffort: "Too much Effort"}, "v1");
check("too much Effort still disables Roll and Pay", r.disabled);
r = await dialog(5, {...switched}, "v2");
check("the system's next dialog (data in options.data) is handled the same", !r.notEnough && !r.disabled && r.pool === "XP");

// Chat card buttons, with stand-ins for the system's handlers (bubble phase, as jQuery binds them).
const chat = (pool, {user = "u1", owner = true} = {}) => page.evaluate(([pool, user, owner]) => {
  window.actor = window.makeActor(3);
  window.actor.isOwner = owner;
  const data = JSON.stringify({actorUuid: "Actor.a1", pool, reroll: false});
  document.body.innerHTML = `<div class="message"><a class="reroll-stat" data-user="${user}" data-data='${data}'>R</a>
    <a class="regain-points" data-user="${user}" data-actor-uuid="Actor.a1" data-cost="2" data-pool="${pool}">G</a></div>`;
  const root = document.querySelector(".message");
  window.patchXpChatButtons(root);
  window.patchXpChatButtons(root);
  const result = {};
  root.querySelector(".reroll-stat").addEventListener("click", e => {
    const d = JSON.parse(e.currentTarget.dataset.data);
    try {
      result.edge = window.actor.system.pools[d.pool.toLowerCase()].edge;
    } catch (err) {
      result.error = err.message;
    }
  });
  root.querySelector(".reroll-stat").click();
  root.querySelector(".regain-points").click();
  return new Promise(res => setTimeout(() => res({...result, xp: window.actor.system.basic.xp,
    saved: Object.keys(window.actor.system.pools).includes("xp")}), 20));
}, [pool, user, owner]);

r = await chat("XP");
check("reroll of an XP roll no longer throws (XP has no Edge)", !r.error && r.edge === 0);
check("the transient XP entry isn't saved with the actor's data", r.saved === false);
check("regain points refunds the XP (3 -> 5)", r.xp === 5);
r = await chat("Might");
check("other pools are untouched by the XP fixes", !r.error && r.edge === 1 && r.xp === 3);
r = await chat("XP", {user: "someone-else"});
check("another user's regain button refunds nothing", r.xp === 3);
check("no page errors", errors.length === 0);

await browser.close();
server.close();
console.log(failures ? `\n${failures} failure(s).` : "\nAll XP checks passed.");
process.exit(failures ? 1 : 0);
