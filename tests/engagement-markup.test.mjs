import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';

const output = ts.transpileModule(fs.readFileSync('src/components/EngagementMenu.tsx', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const loaded = { exports: {} };
vm.runInNewContext(output, {
  module: loaded, exports: loaded.exports,
  require: name => {
    if (name === 'react') return { ...React, useRef: () => ({ current: null }), useEffect() {} };
    if (name === 'react/jsx-runtime') return jsxRuntime;
    if (name.endsWith('.css')) return { default: {} };
    if (name === '@/lib/analytics') return { trackEvent() {} };
    if (name === './engagement-menu-controls') return { setupEngagementMenu() {} };
    throw Error(name);
  },
});
function expand(node) {
  if (Array.isArray(node)) return node.map(expand);
  if (!node || typeof node !== 'object' || !node.props) return node;
  if (typeof node.type === 'function') return expand(node.type(node.props));
  return { type: node.type, props: { ...node.props, children: expand(node.props.children) } };
}
function find(node, predicate, results = []) {
  if (Array.isArray(node)) node.forEach(child => find(child, predicate, results));
  else if (node && typeof node === 'object' && node.props) {
    if (predicate(node)) results.push(node);
    find(node.props.children, predicate, results);
  }
  return results;
}
function text(node) {
  if (Array.isArray(node)) return node.map(text).join('');
  if (node && typeof node === 'object') return text(node.props?.children);
  return typeof node === 'string' ? node : '';
}
const tree = expand(loaded.exports.default());

test('phrase punctuation stays inside its inline span trigger, without changing its accessible name', () => {
  const buttons = find(tree, node => node.props['data-menu-mark'] !== undefined);
  assert.equal(buttons.length, 3);
  const punctuation = ['.', '.', ','];
  buttons.forEach((button, index) => {
    assert.equal(button.type, "span");
    assert.equal(button.props.role, "button");
    assert.equal(button.props.tabIndex, 0);
    assert.equal(text(button).trim(), button.props['aria-label'] + punctuation[index]);
  });
});

test('example cards and hidden hints do not split the sentence markup', () => {
  const paragraphs = find(tree, node => node.type === 'p');
  for (const paragraph of paragraphs) {
    assert.equal(find(paragraph, node => node.props['data-menu-pop'] !== undefined).length, 0);
    assert.equal(find(paragraph, node => node.props.id?.startsWith('menu-example-hint-')).length, 0);
  }
  const bodyCopy = paragraphs.map(text).map(value => value.replace(/\s+/g, ' ').trim());
  for (const expected of [
    'I dig through your data and talk to your customers until the mess is clear, then define and prioritize the problems worth solving. Even if we’re not a fit, you keep the findings.',
    'I shape it with you, then deliver it. I work 1 to 3 days a week, usually for 2 months or more.',
    'You already know the problem. I take it on as a fixed-scope project, usually under 2 months.',
  ]) assert.ok(bodyCopy.includes(expected));
});
