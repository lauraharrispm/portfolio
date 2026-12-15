import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const output = ts.transpileModule(fs.readFileSync("src/components/engagement-menu-controls.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const loaded = { exports: {} };
vm.runInNewContext(output, { module: loaded, exports: loaded.exports });
const { menuPosition } = loaded.exports;

test("each course has a readable resting interval rather than continuously sliding", () => {
  for (const [start, end, panel] of [[0, .22, 0], [.39, .61, 1], [.78, 1, 2]]) {
    for (let p = start; p <= end; p += .005) assert.equal(menuPosition(p), panel);
  }
  assert.equal(menuPosition(-1), 0);
  assert.equal(menuPosition(2), 2);
});

test("scroll movement stays continuous and ordered through all three courses", () => {
  let previous = 0;
  for (let step = 0; step <= 10000; step++) {
    const next = menuPosition(step / 10000);
    assert.ok(next >= previous && next <= 2);
    assert.ok(next - previous < .003, "no discontinuous panel jump");
    previous = next;
  }
  assert.ok(Math.abs(menuPosition(.305) - .5) < 1e-10);
  assert.ok(Math.abs(menuPosition(.695) - 1.5) < 1e-10);
});

// A small DOM surface exercises lifecycle and media-query changes without
// depending on browser layout. Visual geometry is checked in the browser.
function controllerFixture({ mobile = true, reduced = false } = {}) {
  class Element extends EventTarget {
    attrs = new Map();
    inert = false;
    offsetWidth = 328;
    offsetHeight = 2532;
    scrollHeight = 650;
    style = { transform: "", transformOrigin: "", setProperty() {}, removeProperty() {} };
    setAttribute(key, value) { this.attrs.set(key, value); }
    removeAttribute(key) { this.attrs.delete(key); }
    getAttribute(key) { return this.attrs.get(key); }
    getBoundingClientRect() { return { top: 64 }; }
    querySelector() { return face; }
  }
  const face = new Element();
  const menu = new Element();
  const pinbox = new Element();
  pinbox.offsetHeight = 700;
  const panels = [new Element(), new Element(), new Element()];
  const dots = [new Element(), new Element(), new Element()];
  const section = new Element();
  section.querySelector = selector => selector === "[data-menu]" ? menu : pinbox;
  section.querySelectorAll = selector => selector === "[data-menu-panel]" ? panels : selector === "[data-menu-dot]" ? dots : [];
  const mobileQuery = Object.assign(new EventTarget(), { matches: mobile });
  const reduceQuery = Object.assign(new EventTarget(), { matches: reduced });
  const win = Object.assign(new EventTarget(), {
    matchMedia: query => query.includes("reduced-motion") ? reduceQuery : mobileQuery,
    scrollTo() {},
  });
  const doc = Object.assign(new EventTarget(), { fonts: { ready: Promise.resolve() } });
  const controllerModule = { exports: {} };
  vm.runInNewContext(output, {
    module: controllerModule, exports: controllerModule.exports, window: win, document: doc,
    innerWidth: 390, innerHeight: 844, scrollY: 0,
    getComputedStyle: () => ({ getPropertyValue: () => "64" }),
    setTimeout, clearTimeout, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  });
  const dispose = controllerModule.exports.setupEngagementMenu(section);
  return { section, panels, win, reduceQuery, dispose };
}

test("mobile initialization and resize expose only the centered course to keyboard users", () => {
  const fixture = controllerFixture();
  try {
    assert.ok(fixture.section.attrs.has("data-pinned"));
    assert.deepEqual(fixture.panels.map(p => p.inert), [false, true, true]);
    fixture.win.dispatchEvent(new Event("resize"));
    assert.deepEqual(fixture.panels.map(p => p.inert), [false, true, true]);
  } finally { fixture.dispose(); }
  assert.ok(!fixture.section.attrs.has("data-pinned"));
  assert.ok(fixture.panels.every(p => !p.inert));
});

test("reduced motion starts as a plain stack and responds to preference changes", () => {
  const reduced = controllerFixture({ reduced: true });
  try {
    assert.ok(!reduced.section.attrs.has("data-pinned"));
    assert.ok(!reduced.section.attrs.has("data-folded"));
    assert.ok(reduced.panels.every(p => !p.inert));
  } finally { reduced.dispose(); }
  const normal = controllerFixture();
  try {
    normal.reduceQuery.matches = true;
    normal.reduceQuery.dispatchEvent(new Event("change"));
    assert.ok(!normal.section.attrs.has("data-pinned"));
    assert.ok(normal.panels.every(p => !p.inert));
  } finally { normal.dispose(); }
});
