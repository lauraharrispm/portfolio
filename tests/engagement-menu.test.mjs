import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const output = ts.transpileModule(fs.readFileSync("src/components/engagement-menu-controls.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function controllerFixture({ mobile = true, reduced = false, examples = false, opens = [] } = {}) {
  class Element extends EventTarget {
    attrs = new Map();
    inert = false;
    offsetWidth = 327.6;
    offsetLeft = 31.2;
    clientWidth = 390;
    scrollLeft = 0;
    offsetHeight = 160;
    style = { setProperty() {} };
    getBoundingClientRect() { return { left: 31, right: 359, top: 150, bottom: 594, width: 328, height: 444 }; }
    closest() { return this.hostPanel; }
    querySelector() { return this; }
    getClientRects() { return [this.getBoundingClientRect()]; }
    click() { this.dispatchEvent(new Event("click")); }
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
  panels[0].setAttribute("data-process-step", "start");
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
  section.querySelector = selector => selector === "[data-process-steps]" ? menu : selector === "#fixture-example" ? pop : inner;
  section.querySelectorAll = selector => selector === "[data-process-step]" ? panels : examples ? [button] : [];
  const mobileQuery = Object.assign(new EventTarget(), { matches: mobile });
  const reduceQuery = Object.assign(new EventTarget(), { matches: reduced });
  const win = Object.assign(new EventTarget(), {
    matchMedia: query => query.includes("reduced-motion") ? reduceQuery : mobileQuery,
    scrollTo() { assert.fail("carousel must never move the vertical page"); },
  });
  const doc = Object.assign(new EventTarget(), { fonts: { ready: Promise.resolve() }, visibilityState: "visible" });
  const controllerModule = { exports: {} };
  const frames = [];
  vm.runInNewContext(output, {
    module: controllerModule, exports: controllerModule.exports, window: win, document: doc,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    innerWidth: 390, innerHeight: 844, getComputedStyle: () => ({ getPropertyValue: () => "64" }),
    setTimeout, clearTimeout, requestAnimationFrame: callback => { frames.push(callback); return frames.length; }, cancelAnimationFrame() {},
  });
  const dispose = controllerModule.exports.setupEngagementMenu(section, open => opens.push(open));
  const flush = () => { while (frames.length) frames.shift()(); };
  return { section, panels, dots, stage, win, doc, button, pop, reduceQuery, dispose, flush };
}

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

for (const key of ["Enter", " "]) {
  test(`span trigger responds to ${key === " " ? "Space" : key} without scrolling the page`, () => {
    const fixture = controllerFixture({ examples: true });
    try {
      const press = new Event("keydown", { cancelable: true });
      Object.defineProperty(press, "key", { value: key });
      fixture.button.dispatchEvent(press);
      assert.ok(press.defaultPrevented);
      assert.equal(fixture.button.getAttribute("aria-expanded"), "true");
    } finally { fixture.dispose(); }
  });
}

test("mouse hover opens the example, and leaving it closes after the hover bridge", async () => {
  const fixture = controllerFixture({ examples: true });
  try {
    for (const type of ["pointerenter", "pointerleave"]) {
      const event = new Event(type);
      Object.defineProperty(event, "pointerType", { value: "mouse" });
      fixture.button.dispatchEvent(event);
      if (type === "pointerenter") assert.ok(fixture.pop.attrs.has("data-open"));
    }
    await new Promise(resolve => setTimeout(resolve, 240));
    assert.ok(!fixture.pop.attrs.has("data-open"));
  } finally { fixture.dispose(); }
});

test("a touch tap that also focuses records one example open, and each reopen records another", async () => {
  const opens = [];
  const fixture = controllerFixture({ examples: true, opens });
  try {
    const tap = () => {
      const pointer = new Event("pointerdown");
      Object.defineProperty(pointer, "pointerType", { value: "touch" });
      fixture.button.dispatchEvent(pointer);
      fixture.button.focus();
      fixture.button.dispatchEvent(new Event("click"));
    };
    tap();
    await new Promise(resolve => setTimeout(resolve, 1050));
    assert.equal(opens.length, 1);
    assert.deepEqual({ ...opens[0] }, {
      section_id: "process",
      step_id: "start",
      example_id: "fixture-example",
      interaction_method: "tap",
    });
    fixture.button.dispatchEvent(new Event("click")); // closes; no event
    tap();
    assert.equal(opens.length, 2);
  } finally { fixture.dispose(); }
});

test("keyboard activation records a keyboard open", () => {
  const opens = [];
  const fixture = controllerFixture({ examples: true, opens });
  try {
    const press = new Event("keydown", { cancelable: true });
    Object.defineProperty(press, "key", { value: "Enter" });
    fixture.button.dispatchEvent(press);
    assert.equal(opens.length, 1);
    assert.equal(opens[0].interaction_method, "keyboard");
  } finally { fixture.dispose(); }
});

test("a passing hover records nothing; a hover that stays open a second records once", async () => {
  const opens = [];
  const fixture = controllerFixture({ examples: true, opens });
  const hover = type => {
    const event = new Event(type);
    Object.defineProperty(event, "pointerType", { value: "mouse" });
    fixture.button.dispatchEvent(event);
  };
  try {
    hover("pointerenter");
    hover("pointerleave");
    await new Promise(resolve => setTimeout(resolve, 1050));
    assert.equal(opens.length, 0);
    hover("pointerenter");
    await new Promise(resolve => setTimeout(resolve, 1050));
    assert.equal(opens.length, 1);
    assert.equal(opens[0].interaction_method, "hover");
  } finally { fixture.dispose(); }
});
