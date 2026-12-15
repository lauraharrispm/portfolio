import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const output = ts.transpileModule(fs.readFileSync("src/components/engagement-menu-controls.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function controllerFixture({ mobile = true, reduced = false, examples = false } = {}) {
  class Element extends EventTarget {
    attrs = new Map();
    inert = false;
    offsetWidth = 327.6;
    offsetLeft = 31.2;
    clientWidth = 390;
    scrollLeft = 0;
    offsetHeight = 160;
    style = {};
    getBoundingClientRect() { return { left: 31, right: 359, top: 150, bottom: 594, width: 328, height: 444 }; }
    closest(selector) { return selector === "[data-menu-panel]" ? this.hostPanel : this.hostInner; }
    matches() { return false; }
    contains() { return false; }
    focus() { this.focused = true; this.dispatchEvent(new Event("focus")); }
    setAttribute(key, value) { this.attrs.set(key, value); }
    removeAttribute(key) { this.attrs.delete(key); }
    toggleAttribute(key, enabled) { if (enabled) this.setAttribute(key, ""); else this.removeAttribute(key); }
    getAttribute(key) { return this.attrs.get(key); }
    scrollTo(options) { this.lastScroll = options; this.scrollLeft = options.left; this.dispatchEvent(new Event("scroll")); }
  }
  const menu = new Element();
  const stage = new Element();
  const panels = [new Element(), new Element(), new Element()];
  panels.forEach((panel, index) => { panel.offsetLeft += index * 339.6; });
  const dots = [new Element(), new Element(), new Element()];
  const section = new Element();
  const inner = new Element();
  const button = new Element();
  const pop = new Element();
  pop.offsetParent = inner;
  button.hostInner = inner;
  button.hostPanel = panels[0];
  button.setAttribute("aria-controls", "fixture-example");
  button.getBoundingClientRect = () => ({ left: 60, right: 260, top: 250, bottom: 274, width: 200, height: 24 });
  section.querySelector = selector => selector === "[data-menu]" ? menu : selector === "#fixture-example" ? pop : stage;
  section.querySelectorAll = selector => selector === "[data-menu-panel]" ? panels : selector === "[data-menu-dot]" ? dots : examples ? [button] : [];
  const mobileQuery = Object.assign(new EventTarget(), { matches: mobile });
  const reduceQuery = Object.assign(new EventTarget(), { matches: reduced });
  const win = Object.assign(new EventTarget(), {
    matchMedia: query => query.includes("reduced-motion") ? reduceQuery : mobileQuery,
    scrollTo() { assert.fail("carousel must never move the vertical page"); },
  });
  const doc = Object.assign(new EventTarget(), { fonts: { ready: Promise.resolve() } });
  const controllerModule = { exports: {} };
  const frames = [];
  vm.runInNewContext(output, {
    module: controllerModule, exports: controllerModule.exports, window: win, document: doc,
    innerWidth: 390, innerHeight: 844, getComputedStyle: () => ({ getPropertyValue: () => "64" }),
    setTimeout, clearTimeout, requestAnimationFrame: callback => { frames.push(callback); return frames.length; }, cancelAnimationFrame() {},
  });
  const dispose = controllerModule.exports.setupEngagementMenu(section);
  const flush = () => { while (frames.length) frames.shift()(); };
  return { section, panels, dots, stage, win, doc, button, pop, reduceQuery, dispose, flush };
}

test("vertical page scroll does not change courses or pin the mobile section", () => {
  const fixture = controllerFixture();
  try {
    fixture.flush();
    assert.ok(fixture.section.attrs.has("data-carousel"));
    assert.ok(!fixture.section.attrs.has("data-pinned"));
    fixture.win.dispatchEvent(new Event("scroll"));
    fixture.flush();
    assert.ok(Math.abs(fixture.stage.scrollLeft) < 1e-8);
    assert.deepEqual(fixture.panels.map(panel => panel.inert), [false, true, true]);
  } finally { fixture.dispose(); }
});

test("horizontal swipes update dots and expose only the centered course", () => {
  const fixture = controllerFixture();
  try {
    fixture.flush();
    fixture.stage.scrollLeft = 339.6;
    fixture.stage.dispatchEvent(new Event("scroll"));
    fixture.flush();
    assert.deepEqual(fixture.dots.map(dot => dot.getAttribute("aria-current")), ["false", "true", "false"]);
    assert.deepEqual(fixture.panels.map(panel => panel.inert), [true, false, true]);
    fixture.win.dispatchEvent(new Event("resize"));
    fixture.flush();
    assert.deepEqual(fixture.panels.map(panel => panel.inert), [true, false, true]);
  } finally { fixture.dispose(); }
  assert.ok(fixture.panels.every(panel => !panel.inert));
});

test("course dots scroll the local carousel and remain functional with reduced motion", () => {
  const fixture = controllerFixture();
  try {
    fixture.flush();
    fixture.dots[2].dispatchEvent(new Event("click"));
    fixture.flush();
    assert.equal(fixture.stage.lastScroll.behavior, "smooth");
    assert.deepEqual(fixture.panels.map(panel => panel.inert), [true, true, false]);
    fixture.reduceQuery.matches = true;
    fixture.reduceQuery.dispatchEvent(new Event("change"));
    fixture.flush();
    fixture.dots[0].dispatchEvent(new Event("click"));
    fixture.flush();
    assert.equal(fixture.stage.lastScroll.behavior, "auto");
    assert.equal(fixture.dots[0].getAttribute("aria-current"), "true");
    assert.ok(fixture.section.attrs.has("data-carousel"));
  } finally { fixture.dispose(); }
});

test("desktop reduced motion stays open without carousel semantics", () => {
  const fixture = controllerFixture({ mobile: false, reduced: true });
  try {
    assert.ok(!fixture.section.attrs.has("data-carousel"));
    assert.ok(!fixture.section.attrs.has("data-folded"));
    assert.ok(!fixture.stage.attrs.has("aria-roledescription"));
    assert.ok(fixture.panels.every(panel => !panel.inert));
  } finally { fixture.dispose(); }
});


test("touch phrase activation toggles its example and outside taps close it", () => {
  const fixture = controllerFixture({ examples: true });
  try {
    fixture.flush();
    const pointer = new Event("pointerdown");
    Object.defineProperty(pointer, "pointerType", { value: "touch" });
    fixture.button.dispatchEvent(pointer);
    fixture.button.focus();
    fixture.button.dispatchEvent(new Event("click"));
    assert.equal(fixture.button.getAttribute("aria-expanded"), "true");
    assert.ok(fixture.pop.attrs.has("data-open"));
    fixture.button.dispatchEvent(new Event("click"));
    assert.equal(fixture.button.getAttribute("aria-expanded"), "false");
    fixture.button.dispatchEvent(new Event("click"));
    assert.ok(fixture.pop.attrs.has("data-open"));
    fixture.doc.dispatchEvent(new Event("click"));
    assert.ok(!fixture.pop.attrs.has("data-open"));
  } finally { fixture.dispose(); }
});

test("Escape closes a focused phrase example and preserves trigger focus", () => {
  const fixture = controllerFixture({ examples: true });
  try {
    fixture.flush();
    fixture.button.focus();
    assert.ok(fixture.pop.attrs.has("data-open"));
    const escape = new Event("keydown", { cancelable: true });
    Object.defineProperty(escape, "key", { value: "Escape" });
    fixture.doc.dispatchEvent(escape);
    assert.ok(!fixture.pop.attrs.has("data-open"));
    assert.equal(fixture.button.getAttribute("aria-expanded"), "false");
    assert.ok(fixture.button.focused);
  } finally { fixture.dispose(); }
});
