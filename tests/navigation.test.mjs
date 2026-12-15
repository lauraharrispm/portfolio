import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';

function load(path, requireFn = () => { throw Error('Unexpected import'); }) {
  const output = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  vm.runInNewContext(output, { module: loaded, exports: loaded.exports, require: requireFn });
  return loaded.exports;
}

test('desktop and mobile navigation agree on labels, anchors, and analytics', () => {
  const events = [];
  const { default: Nav } = load('src/components/Nav.tsx', name => {
    if (name === 'react') return { ...React, useState: () => [true, () => {}], useEffect: () => {} };
    if (name === 'react/jsx-runtime') return jsxRuntime;
    if (name.endsWith('.css')) return { default: {} };
    if (name === '@/lib/analytics') return { trackEvent: (name, params) => events.push({ name, ...params }) };
    throw Error(name);
  });
  const links = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== 'object' || !node.props) return;
    if (node.type === 'a') links.push(node);
    visit(node.props.children);
  }
  visit(Nav());
  const targets = ['fit', 'process', 'work', 'faq', 'references'];
  const names = ['Fit', 'Process', 'Work', 'FAQ', 'References'];
  const navLinks = links.filter(link => targets.includes(link.props.href.slice(1)));
  assert.deepEqual(navLinks.map(link => link.props.href), [...targets, ...targets].map(id => `#${id}`));
  assert.deepEqual(navLinks.map(link => link.props.children.trim()), [...names, ...names]);
  navLinks.forEach(link => link.props.onClick());
  assert.deepEqual(events.map(event => event.cta_label), [...targets, ...targets]);
  assert.deepEqual(events.map(event => event.cta_location), [...targets.map(() => 'nav_desktop'), ...targets.map(() => 'nav_mobile')]);
  assert.ok(events.every(event => event.name === 'cta_click'));
});

test('new section IDs pass the measurement contract', () => {
  const contract = load('src/lib/measurement/contract.ts');
  for (const id of ['fit', 'process']) assert.ok(contract.cleanParams({ section_id: id }));
});
