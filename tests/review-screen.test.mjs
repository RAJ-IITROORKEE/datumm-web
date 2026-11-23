import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import * as jsx from 'react/jsx-runtime';
import ts from 'typescript';
import * as presentation from '../src/lib/drawing-presentation.mjs';
import * as planEdits from '../src/lib/plan-edits.mjs';
import * as revisionPackage from '../src/lib/revision-package.mjs';
import * as planChecks from '../src/lib/plan-checks.mjs';
import * as critique from '../src/lib/layout-critique.mjs';

const walk = node => React.isValidElement(node)
  ? [node, ...React.Children.toArray(node.props.children).flatMap(walk)] : [];
const text = node => React.isValidElement(node)
  ? React.Children.toArray(node.props.children).map(text).join('') : String(node);

test('Review binds findings to the inspected revision and changes selection only explicitly', async () => {
  const src = readFileSync(new URL('../src/components/workspace/review-screen.tsx', import.meta.url), 'utf8');
  const {outputText} = ts.transpileModule(src, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022},
  });
  const state = [], effects = [], reads = [], decisions = [], reviewed = [];
  let cursor;
  const hooks = {
    ...React,
    useState(initial) {
      const i = cursor++;
      if (!(i in state)) state[i] = initial;
      return [state[i], next => {state[i] = typeof next === 'function' ? next(state[i]) : next;}];
    },
    useRef(initial) {return state[cursor++] ??= {current: initial};},
    useMemo(factory) {return factory();},
    useEffect(effect, deps) {
      const i = cursor++, prev = state[i];
      if (!prev || prev.deps.some((value, j) => !Object.is(value, deps[j]))) {
        effects.push(() => {prev?.cleanup?.(); state[i] = {deps, cleanup: effect()};});
      }
    },
  };
  const exports = {};
  runInNewContext(outputText, {
    exports, URLSearchParams,
    require(name) {
      if (name === 'react') return hooks;
      if (name === 'react/jsx-runtime') return jsx;
      if (name.endsWith('.module.css')) return {default: {}};
      if (name === '@/lib/work-modes.mjs') return {markReviewOpened: (...args) => reviewed.push(args)};
      if (name === '@/lib/drawing-presentation.mjs') return presentation;
      if (name === '@/lib/plan-edits.mjs') return planEdits;
      if (name === '@/lib/revision-package.mjs') return revisionPackage;
      if (name === '@/lib/plan-checks.mjs') return planChecks;
      if (name === '@/lib/layout-critique.mjs') return critique;
      if (name === './use-workspace-state') {
        return {api: path => new Promise((resolve, reject) => reads.push({path, resolve, reject}))};
      }
      return new Proxy({}, {get: (_, key) => key});
    },
  });

  const first = {planId: 'alpha', version: 1, fingerprint: 'fp-alpha'};
  const sibling = {planId: 'beta', version: 2, fingerprint: 'fp-beta'};
  const third = {planId: 'gamma', version: 1, fingerprint: 'fp-gamma'};
  const drawing = (plan, findings) => ({...plan, svg: '<svg/>', findings, graph: {rooms: []}});
  const scope = {key: 'task', epoch: 1, taskId: 'task', accountKey: 'account', sourceKey: 'task'};
  const run = {id: 'task', projectId: 'project', currentPlanRef: first, data: {agent_design: {
    briefId: 'brief', candidates: [first, {...sibling, version: 1}, sibling, third], assumptions: [],
  }}};
  const render = () => {
    cursor = 0;
    const tree = exports.ReviewScreen({
      w: {
        run, designVersion: drawing(run.currentPlanRef, 'working findings'),
        compareVersion: drawing({...run.currentPlanRef, version: 1, fingerprint: 'earlier-fp'}),
        comparisonKind: 'previous', reviewAssumptions: [],
      },
      scope, version: 'first', locked: true, actions: {},
      onSelectAlternative: value => decisions.push(value),
    });
    effects.splice(0).forEach(runEffect => runEffect());
    return walk(tree);
  };
  const button = (nodes, label) => nodes.find(node => node.type === 'Button' && text(node) === label);
  const report = nodes => nodes.find(node => node.type === 'ChecksReport');
  const wait = () => new Promise(setImmediate);

  let nodes = render();
  assert.equal(report(nodes).props.findings, 'working findings');
  assert.equal(nodes.filter(node => node.type === 'Button' && /^Concept /u.test(text(node))).length, 3);
  button(nodes, 'Concept 2 · Version 2').props.onClick();
  nodes = render();
  assert.equal(report(nodes), undefined);
  assert.equal(decisions.length, 0);
  assert.deepEqual(reviewed, [['task', 'first']]);
  assert.equal(reads[0].path, 'variable/plans/beta/versions/2?taskId=task&projectId=project');

  button(nodes, 'Concept 3 · Version 1').props.onClick();
  nodes = render();
  reads[0].resolve(drawing(sibling, 'late beta findings'));
  reads[1].resolve(drawing(sibling, 'foreign findings'));
  await wait();
  nodes = render();
  assert.equal(report(nodes), undefined);
  assert.ok(nodes.some(node => node.props.role === 'alert'));
  button(nodes, 'Retry').props.onClick();
  render();
  reads[2].resolve(drawing(third, 'gamma findings'));
  await wait();
  nodes = render();
  assert.equal(report(nodes).props.findings, 'gamma findings');
  assert.equal(nodes.find(node => node.type === 'a').props.href,
    '/revision-package?plan=gamma&version=1&task=task&project=project&fingerprint=fp-gamma');
  assert.equal(nodes.some(node => node.type === 'ReviewDecision'), false);
  let focused = 0;
  const drawingPanel = nodes.find(node => node.props['aria-label'] === 'Concept 3 · Version 1 drawing' && node.props.tabIndex === -1);
  drawingPanel.props.ref.current = {focus: () => focused++};
  report(nodes).props.onShow(['gamma-room']);
  assert.equal(focused, 1);
  nodes = render();
  assert.deepEqual(nodes.find(node => node.type === 'PlanHighlights').props.keys, ['gamma-room']);
  button(nodes, 'Make working concept').props.onClick();
  assert.equal(decisions.length, 1);
  assert.equal(decisions[0].scope, scope);
  assert.equal(decisions[0].briefId, 'brief');
  assert.equal(decisions[0].plan, third);

  run.currentPlanRef = sibling;
  button(nodes, 'Concept 2 · Version 2').props.onClick();
  nodes = render();
  const earlier = nodes.find(node => node.type === 'a'
    && text(node).startsWith('Revision package for Version 1'));
  assert.equal(earlier.props.href,
    '/revision-package?plan=beta&version=1&task=task&project=project&fingerprint=earlier-fp');
});
