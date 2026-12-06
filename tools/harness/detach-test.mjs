import {test} from "node:test";
import assert from "node:assert/strict";

// A detached card sheet opens the system's windows in its own window when they are ApplicationV2
// (the Cypher System's rework): item sheets through openChild, and the All-in-One dialog of a roll
// the sheet started through joinDetachedSheet. AppV1 windows (3.5.2) open as before.
// Usage: node detach-test.mjs  (no system checkout or browser needed)
class ApplicationV2 {
  async _prepareContext() { return {}; }
}
globalThis.foundry = {
  utils: {getProperty: (o, p) => p.split(".").reduce((a, k) => a?.[k], o), setProperty() {}},
  applications: {
    api: {HandlebarsApplicationMixin: B => class extends B {}, DialogV2: {}, ApplicationV2},
    sheets: {ActorSheetV2: class extends ApplicationV2 {}},
    ux: {TextEditor: {implementation: {enrichHTML: async h => h}}},
    handlebars: {renderTemplate: async () => ""}
  }
};
globalThis.game = {i18n: {localize: k => k, format: k => k}, settings: {get() { throw new Error("no setting"); }},
  keyboard: {isModifierActive: () => false}, user: {isGM: true}, modules: {get: () => undefined}, cyphersystem: {}};
globalThis.Hooks = {on() {}, call: () => true};
globalThis.ui = {notifications: {warn() {}, info() {}, error() {}}};
globalThis.document = {};
Math.clamp = (v, a, b) => Math.min(Math.max(v, a), b);

const {CypherCardSheet} = await import("../../scripts/sheet/card-sheet.js");
const {joinDetachedSheet} = await import("../../scripts/adapter/system-ui.js");

/** A card sheet whose element lives in the main document or in a detached window's document. */
function sheet(detached) {
  const s = new CypherCardSheet();
  const doc = detached ? {detachedWindow: true} : document;
  Object.defineProperty(s, "element", {value: {ownerDocument: doc}});
  s.children = [];
  s.renderChild = (app, options) => { s.children.push({app, options}); return app; };
  return s;
}
const appV2 = () => Object.assign(new ApplicationV2(), {renders: [], render(o) { this.renders.push(o); return this; }});
const appV1 = () => ({renders: [], render(o) { this.renders.push(o); return this; }});

test("openChild: detached, an ApplicationV2 window opens as the sheet's child", () => {
  const s = sheet(true), app = appV2();
  s.openChild(app);
  assert.equal(s.children.length, 1);
  assert.equal(s.children[0].app, app);
  assert.deepEqual(app.renders, []);
});

test("openChild: attached, or an AppV1 window, opens as before", () => {
  const attached = sheet(false), v2 = appV2();
  attached.openChild(v2);
  assert.deepEqual(v2.renders, [{force: true}]);
  assert.equal(attached.children.length, 0);
  const detached = sheet(true), v1 = appV1();
  detached.openChild(v1);
  assert.deepEqual(v1.renders, [true]);
  assert.equal(detached.children.length, 0);
});

test("a roll started on a detached sheet moves its All-in-One dialog in, once", () => {
  const s = sheet(true), app = appV2();
  const root = {ownerDocument: document};
  assert.equal(joinDetachedSheet(app, root, s), false, "no roll started on the sheet");
  s.noteDialogOrigin();
  assert.equal(joinDetachedSheet(app, root, s), true);
  assert.equal(s.children[0].app, app);
  assert.equal(joinDetachedSheet(app, root, s), false, "only once per roll");
});

test("the dialog stays put when it can't or needn't move", () => {
  const attached = sheet(false);
  attached.noteDialogOrigin();
  assert.equal(joinDetachedSheet(appV2(), {ownerDocument: document}, attached), false, "sheet attached");
  const s = sheet(true);
  s.noteDialogOrigin();
  assert.equal(joinDetachedSheet(appV1(), {ownerDocument: document}, s), false, "AppV1 dialog (3.5.2)");
  assert.equal(joinDetachedSheet(appV2(), {ownerDocument: s.element.ownerDocument}, s), false, "already in the sheet's window");
});
