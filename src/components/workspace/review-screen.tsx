'use client';
import { useEffect, useRef, useState } from 'react';
import { markReviewOpened } from '@/lib/work-modes.mjs';
import { drawingTitle } from '@/lib/drawing-presentation.mjs';
import { savedDrawingPath } from '@/lib/plan-edits.mjs';
import { revisionPackageHref } from '@/lib/revision-package.mjs';
import { parseRecommended } from '@/lib/plan-checks.mjs';
import { critiqueFor } from '@/lib/layout-critique.mjs';
import type { PlanDetailsSelectionProps, PlanIdentity, WorkAreaActions } from '@/lib/work-area-contract';
import type { DrawingVersion } from '../plan-canvas';
import { PlanDrawing, PlanHighlights } from '../plan-drawing';
import { ChecksReport } from '../checks-report';
import { Button } from '../ui/button';
import { ReviewDecision } from './review-decision';
import { api, type WorkspaceState } from './use-workspace-state';
import styles from './review-screen.module.css';

const svgSrc = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

const samePlan = (a: PlanIdentity | null | undefined, b: PlanIdentity | null | undefined) =>
  Boolean(a && b && a.planId === b.planId && a.version === b.version && a.fingerprint === b.fingerprint);

/** Read-only concept inspection and a separate decision on the working concept. */
export function ReviewScreen({w, scope, version, locked, actions, onSelectAlternative}: {
  w: WorkspaceState; version: string; locked: boolean; actions: WorkAreaActions;
} & PlanDetailsSelectionProps) {
  const {
    run, designVersion, compareVersion, designDiff, comparisonKind, comparisonLoading, comparisonError,
    drawingCurrent, drawingLoading, drawingError, busy, selectionError, selectionUncertain,
  } = w;
  const taskId = run && run.id === scope.taskId ? run.id : null;
  const design = taskId ? run?.data.agent_design : undefined;
  const working = taskId ? run?.currentPlanRef ?? designVersion : null;
  const inspectionScope = JSON.stringify([scope.key, scope.epoch, design?.briefId]);
  const [inspection, setInspection] = useState<{scope: string; planId: string}>();
  const [retry, setRetry] = useState(0);
  const [read, setRead] = useState<{key: string; drawing?: DrawingVersion; error?: string}>();
  const [highlight, setHighlight] = useState<{key: string; keys: string[]}>();
  const drawingFrame = useRef<HTMLDivElement>(null);

  // Old saved tasks can carry more than one version per lineage. Preserve concept order.
  const heads = new Map<string, PlanIdentity>();
  for (const candidate of [...(design?.candidates ?? []), ...(working ? [working] : [])]) {
    const existing = heads.get(candidate.planId);
    if (!existing || existing.version < candidate.version || existing.version === candidate.version && samePlan(candidate, working)) {
      heads.set(candidate.planId, candidate);
    }
  }
  const candidates = [...heads.values()];
  const inspected = inspection?.scope === inspectionScope ? heads.get(inspection.planId) : undefined;
  const plan = inspected ?? working ?? candidates[0];
  const reviewingWorking = Boolean(samePlan(plan, working));
  const title = plan ? drawingTitle(plan, candidates) : run?.title;
  const planId = plan?.planId, planVersion = plan?.version, fingerprint = plan?.fingerprint;
  const projectId = run?.projectId;
  const readKey = JSON.stringify([inspectionScope, taskId, projectId, planId, planVersion, fingerprint, retry]);
  const inspectedRead = read?.key === readKey ? read : undefined;
  const drawing = reviewingWorking
    ? !drawingError && samePlan(designVersion, plan) ? designVersion : null
    : inspectedRead?.drawing;
  const error = reviewingWorking ? drawingError : inspectedRead?.error;
  const loading = reviewingWorking ? drawingLoading : Boolean(plan && !inspectedRead);
  const approvalPending = run?.status === 'awaiting_approval' || run?.data.error === 'APPROVAL_REQUIRED';
  const readyForReview = !design || reviewingWorking && !selectionUncertain && Boolean(drawing || approvalPending);

  useEffect(() => {
    if (readyForReview) markReviewOpened(taskId, version);
  }, [taskId, version, readyForReview]);

  useEffect(() => {
    if (!taskId || !planId || planVersion === undefined || !fingerprint || reviewingWorking) return;
    let cancelled = false;
    const exact = {planId, version: planVersion, fingerprint};
    void api<DrawingVersion>(savedDrawingPath(exact, taskId, projectId, Boolean(retry))).then(value => {
      if (cancelled) return;
      if (!samePlan(value, exact)) throw Error('The saved drawing identity changed.');
      setRead({key: readKey, drawing: value});
    }).catch(failure => {
      if (!cancelled) setRead({key: readKey, error: (failure as Error).message});
    });
    return () => { cancelled = true; };
  }, [taskId, projectId, planId, planVersion, fingerprint, reviewingWorking, readKey, retry]);

  // The existing comparison belongs to the working plan and may outlive a view switch.
  const asked = useRef('');
  const comparisonKey = JSON.stringify([inspectionScope, planId, planVersion, fingerprint]);
  const wantsParent = Boolean(design && reviewingWorking && planVersion && planVersion > 1);
  useEffect(() => {
    if (!wantsParent || !drawingCurrent || drawingLoading || asked.current === comparisonKey) return;
    asked.current = comparisonKey;
    void w.compareDrawing('previous');
  }, [wantsParent, drawingCurrent, drawingLoading, comparisonKey]);

  if (!taskId || !run) return <div className={styles.screen}><p className={styles.note}>Nothing to review yet. Open a chat to review its plan here.</p></div>;

  const recommendation = parseRecommended(design?.recommended);
  const selectable = plan && design?.candidates.some(candidate => samePlan(candidate, plan)) &&
    (!working || working.planId !== plan.planId || working.version < plan.version);
  const selectionDisabled = !selectable || !drawing || busy || selectionUncertain;
  const retryRead = () => reviewingWorking
    ? w.setDrawingRetry(value => value + 1) : setRetry(value => value + 1);
  const before = comparisonKind === 'previous' && compareVersion?.planId === planId &&
    planVersion !== undefined && compareVersion?.version === planVersion - 1 ? compareVersion : null;
  const pick = (value: DrawingVersion) => svgSrc(value.lineworkSvg ?? value.svg);
  const assumptions = [...new Set([...(design?.assumptions ?? []), ...(drawing?.graph.assumptions ?? [])])];
  const geometry = drawing?.graph;
  const availableKeys = geometry ? new Set([
    ...geometry.rooms.map(room => room.key),
    ...(geometry.walls ?? []).map(wall => wall.key),
    ...(geometry.openings ?? []).filter(opening =>
      geometry.walls?.some(wall => wall.key === opening.wallKey)).map(opening => opening.key),
  ]) : undefined;
  const activeKeys = highlight?.key === readKey ? highlight.keys : [];

  return <div className={styles.screen} role="region" aria-label="Review">
    <header><h2>Review</h2><p className={styles.sub}>{title}</p>
      {design && drawing && <a className={styles.package} href={revisionPackageHref({...drawing, taskId, projectId})}
        target="_blank" rel="noopener">Revision package<span className={styles.sr}> (opens in a new tab)</span></a>}
      {plan && <details className={styles.reference}>
        <summary>Drawing reference</summary>
        <dl><div><dt>Plan ID</dt><dd><code>{plan.planId}</code></dd></div>
          <div><dt>Fingerprint</dt><dd><code>{plan.fingerprint}</code></dd></div></dl>
      </details>}
    </header>
    {design && <section className={styles.section} aria-labelledby="review-concepts">
      <h3 id="review-concepts">Concept alternatives</h3>
      {candidates.length ? <ul className={styles.candidates}>{candidates.map(candidate =>
        <li key={candidate.planId} className={styles.candidate}>
          <Button type="button" variant={samePlan(candidate, plan) ? 'default' : 'secondary'}
            aria-pressed={samePlan(candidate, plan)} aria-controls="review-checks-panel"
            onClick={() => {
              if (samePlan(candidate, plan)) return;
              setInspection({scope: inspectionScope, planId: candidate.planId});
              setRetry(0);
            }}>
            {drawingTitle(candidate, candidates)}
          </Button>
          {samePlan(candidate, working) && !selectionUncertain && <span>Working concept</span>}
          {recommendation?.planId === candidate.planId && recommendation.version === candidate.version &&
            <span title={recommendation.reason || undefined}>Recommended</span>}
        </li>,
      )}</ul> : <p className={styles.note}>No saved concept alternatives are available.</p>}
      {recommendation?.reason && candidates.some(candidate =>
        recommendation.planId === candidate.planId && recommendation.version === candidate.version) &&
        <p className={styles.note}>{recommendation.reason}</p>}
      {candidates.length > 1 && plan && <div className={styles.selection}>
        <Button type="button" variant="secondary" aria-disabled={selectionDisabled}
          onClick={() => {
            if (!selectionDisabled) void onSelectAlternative({scope, taskId, briefId: design.briefId, plan});
          }}>
          {reviewingWorking ? 'Working concept' : 'Make working concept'}
        </Button>
      </div>}
      {selectionError && <div className={styles.selection} role="alert"><p className={styles.error}>{selectionError}</p>
        {selectionUncertain && <Button type="button" variant="secondary" disabled={busy}
          onClick={() => void w.reconcilePlanSelection()}>Check saved selection</Button>}
      </div>}
    </section>}
    {!design && !approvalPending && <p className={styles.note}>There is no plan or proposal to review in this chat yet.</p>}
    {design && <section className={styles.section} aria-labelledby="review-checks" id="review-checks-panel">
      <h3 id="review-checks">Checks{plan ? ` · ${title}` : ''}</h3>
      {!drawing ? loading ? <p className={styles.note} role="status">Loading the saved drawing and its checks…</p>
        : <div role={error ? 'alert' : 'status'}>
          <p className={styles.note}>{error || 'The saved drawing and its checks are unavailable.'}</p>
          {plan && <Button type="button" variant="secondary" onClick={retryRead}>Retry</Button>}
        </div> : <>
          <div className={styles.plan} ref={drawingFrame} tabIndex={-1} role="group" aria-label={`${title} drawing`}>
            <PlanDrawing graph={drawing.graph} mode="hidden" label={`${title} drawing`}>
              {activeKeys.length > 0 && <PlanHighlights graph={drawing.graph} keys={activeKeys}/>}
            </PlanDrawing>
          </div>
          <ChecksReport findings={drawing.findings} loading={loading}
            roomNames={Object.fromEntries(drawing.graph.rooms.map(room => [room.key, room.name]))}
            availableKeys={availableKeys} activeKeys={activeKeys} onRetry={retryRead}
            highlightView="drawing"
            onShow={keys => {
              setHighlight({key: readKey, keys});
              if (keys.length) drawingFrame.current?.focus();
            }}
            critique={critiqueFor(run.data.agent_specialists, drawing)}/>
        </>}
    </section>}
    {design && drawing && reviewingWorking && <section className={styles.section} aria-labelledby="review-changed">
      <h3 id="review-changed">What changed</h3>
      {drawing.version <= 1 ? <p className={styles.note}>This is the first version, so there is nothing to compare it with yet.</p>
        : <>
          {comparisonLoading && <p className={styles.note} role="status">Loading the earlier version…</p>}
          {comparisonError && <div role="alert"><p className={styles.error}>The earlier version could not be loaded: {comparisonError}</p>
            <Button type="button" variant="secondary" onClick={() => void w.compareDrawing('previous')}>Try again</Button></div>}
          {before && <>
            <div className={styles.pair}>
              <figure className={styles.figure}>
                <figcaption>Before · Version {before.version}</figcaption>
                <img src={pick(before)} alt={`Plan before the change, version ${before.version}`}/>
                <a className={styles.package} href={revisionPackageHref({...before, taskId, projectId})}
                  target="_blank" rel="noopener">Revision package for Version {before.version}
                  <span className={styles.sr}> (opens in a new tab)</span></a>
              </figure>
              <figure className={styles.figure}><figcaption>After · Version {drawing.version}</figcaption><img src={pick(drawing)} alt={`Plan after the change, version ${drawing.version}`} /></figure>
            </div>
            {designDiff && <p className={styles.summary} role="status">{designDiff}</p>}
          </>}
        </>}
    </section>}
    {design && <section className={styles.section} aria-labelledby="review-assumptions">
      <h3 id="review-assumptions">Assumptions</h3>
      {assumptions.length ? <ul className={styles.list}>{assumptions.map(item => <li key={item}>{item}</li>)}</ul>
        : <p className={styles.note}>No assumptions were reported for this plan.</p>}
    </section>}
    {(design ? reviewingWorking : approvalPending) &&
      <section className={styles.section} aria-labelledby="review-decision">
        <h3 id="review-decision">Decision</h3>
        <ReviewDecision w={w} locked={locked || !readyForReview} actions={actions}/>
      </section>}
  </div>;
}
