import type { WorkAreaActions } from '@/lib/work-area-contract';
import { useRef } from 'react';
import { DesignReview, type DesignRecord } from '../design-review';
import { NativeBuildReview } from '../native-build-review';
import { cn } from '@/lib/utils';
import { Conversation, ConversationContent, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { Message, MessageContent } from '@/components/ai-elements/message';
import { ConversationAnswer } from './conversation-answer';
import { PromptContent } from '../prompt-content';
import { TurnProcess, turnProcessVisible } from './turn-process';
import { PlanDock } from './plan-dock';
import { deriveTodos, todoSummary } from '@/lib/agent-todos.mjs';
import { featureEnabled, planningGoalsVisible } from '@/lib/capabilities.mjs';
import { conversationResult, failedTurnRecovery } from '@/lib/conversation-result.mjs';
import { drawingTitle } from '@/lib/drawing-presentation.mjs';
import { conversationTurns, turnEvents, historicalOutcome, rejectedHistoricalStatus, processTurnStatus, answerHasCompletionProof, answerCompletionCandidate, legacyAnswerOutputState } from '@/lib/conversation-turns.mjs';
import { SavedTurnResult } from '../saved-turn-result';
import { PlanningGoalPanel } from '../planning-goal';
import { OpenCodeQuestions } from '../opencode-questions';
import { Button } from '@/components/ui/button';
import { BuildComparisonCard } from '../build-comparison';
import {DeletionClosureReview,NativeChangesPanel} from '../review/change-summary';
import {ProposalApprovalPanel} from '../review/proposal-approval';
import {PlanReviewCard} from '../review/plan-review-card';
import {alternativeChecks} from '@/lib/plan-checks.mjs';
import { ShieldCheck, Loader2, ArrowUpRight, Expand, Check, FolderOpen, Table2 } from 'lucide-react';
import { AgentQuestions } from '../agent-questions';
import { PlanCanvas } from '../plan-canvas';
import { EvidenceResults } from '../evidence-results';
import { DraftAssessmentDetails } from '../draft-assessment';
import { AgentLimit } from '../agent-memory';
import {WallAreas,WallChangeCard} from './wall-change-card';
import {isWallResult} from '@/lib/wall-change.mjs';
import { Composer } from './composer';
import { RetryOnModel } from './retry-on-model';
import { DisplayActionsTurn, type DisplayActionsApi } from './display-actions';
import { DraftAnswer } from './answer-draft';
import { answerView, liveDraft } from '@/lib/agui/answer-draft.mjs';
import {
  type WorkspaceState,
  api,
  type Run,
  terminal,
  completedDraftTitle,
  reviewCriteria,
} from './use-workspace-state';

function recoveryGuidance(action?: string) {
  const guidance: Record<string, string> = {
    review_progress: 'Review the saved task progress before retrying.',
    narrow_scope: 'Narrow the request, then start a focused task.',
    clarify_request: 'Clarify the missing or repeated input before retrying.',
    retry_read: 'Refresh the model read and review its coverage.',
    refresh_evidence: 'Refresh current model evidence before continuing.',
    start_fresh_task: 'Start a new task against the intended Revit document.',
    review_plan: 'Review the current concept version before building.',
    prepare_new_proposal: 'Prepare and review a new exact proposal.',
    check_operation: 'Check the original Revit operation status before any further build.',
    retry_after_connection: 'Check the Revit device and active session, then retry.',
    revise_scope: 'Revise the request to fit the supported scope.',
    check_connection: 'Check the Revit device and active session.',
    contact_support: 'Contact the administrator to check task allowance configuration.',
    none: 'No further action is required.',
  };
  return action ? guidance[action] : undefined;
}

function Mark({ large = false }: { large?: boolean }) {
  return <img className={cn('brand-mark', large && 'large')} src="/datumm-mark.png" alt="" aria-hidden="true" />;
}

export type ConversationPanelProps = Pick<
  WorkspaceState,
  | 'activeDrawing'
  | 'wallChange'
  | 'setSelectedDesignElement'
  | 'liveRuntime'
  | 'desktopPreview'
  | 'capabilities'
  | 'hostedQueue'
  | 'retryModel'
  | 'retryOnModel'
  | 'queueData'
  | 'run'
  | 'designDraftKey'
  | 'placementDrafts'
  | 'selectedSource'
  | 'desktopAvailable'
  | 'actionBusy'
  | 'executing'
  | 'cancelPending'
  | 'setDesignHighlights'
  | 'selectedDesignElement'
  | 'setInspectedDesignFingerprint'
  | 'model'
  | 'askFromCanvas'
  | 'setActionBusy'
  | 'setRun'
  | 'setPrompt'
  | 'refresh'
  | 'mode'
  | 'continueDesignBuild'
  | 'devices'
  | 'setMode'
  | 'focusReview'
  | 'preparePlanRevision'
  | 'planRevisionBlockedReason'
  | 'selectionUncertain'
  | 'nativeAction'
  | 'hasContent'
  | 'runId'
  | 'workspaceScopeInput'
  | 'scene'
  | 'reviewScroll'
  | 'messages'
  | 'traceTurns'
  | 'nativeQuestions'
  | 'savedTurns'
  | 'nativeTodos'
  | 'designTurn'
  | 'nativeTurn'
  | 'responseSummary'
  | 'planningGoalOpen'
  | 'recoveryEpoch'
  | 'busy'
  | 'draftSaveNotice'
  | 'serviceError'
  | 'savedSources'
  | 'setSelectedSourceId'
  | 'nativeContext'
  | 'nativeContextError'
  | 'commandExpected'
  | 'taskCommand'
  | 'proposalExpired'
  | 'committedBuild'
  | 'act'
  | 'dialogTrigger'
  | 'setAccessBatches'
  | 'plannedAccessBatches'
  | 'setAccessMargin'
  | 'setAccessReview'
  | 'setAccessDialog'
  | 'setError'
  | 'replyToQuestion'
  | 'outcome'
  | 'openCanvas'
  | 'selectedDevice'
  | 'buildLegacy'
  | 'drawingLoading'
  | 'drawingError'
  | 'drawingMissing'
  | 'setDrawingRetry'
  | 'designVersion'
  | 'drawingCurrent'
  | 'hasRenderablePlan'
  | 'compareVersion'
  | 'canvasInputEnabled'
  | 'persistentProperties'
  | 'setDrawingStyle'
  | 'compareDrawing'
  | 'setCompareVersion'
  | 'drawingStyle'
  | 'designDiff'
  | 'reviewAssumptions'
  | 'planAccepted'
  | 'acceptDrawing'
  | 'switchDrawingToBuild'
  | 'buildStep'
  | 'revitSessions'
  | 'placementTask'
  | 'confirmedPlacement'
  | 'buildVariable'
  | 'setBuildSetupOpen'
  | 'reviewPlacement'
  | 'revokeVariableGrant'
  | 'grantVariable'
  | 'previewSvg'
  | 'previewRooms'
  | 'batchInProgress'
  | 'batchProgressCount'
  | 'partialGoal'
  | 'verifiedBatchCount'
  | 'verifiedCount'
  | 'verifiedBreakdown'
  | 'completedGoal'
  | 'completedCriteria'
  | 'checkpointFindings'
  | 'submit'
  | 'verifiedNativeBatches'
  | 'confirmedAnnotationFailure'
  | 'canRefreshFailedPreparation'
  | 'canEndFailedPreparation'
  | 'connected'
  | 'workspaceReady'
  | 'offlineFixture'
  | 'dismissedWorkflow'
  | 'workflowNoticeKey'
  | 'setDismissedWorkflow'
  | 'promptQueue'
  | 'prompt'
  | 'queueAction'
  | 'runtimeConfig'
  | 'changeSettingsOpen'
  | 'messageError'
  | 'blockedChat'
  | 'mediaBusy'
  | 'selectRun'
  | 'setBlockedChat'
  | 'connectionNotice'
  | 'setConnectionNotice'
  | 'useCurrentModel'
  | 'setUseCurrentModel'
  | 'setDeviceDialog'
  | 'draftReferences'
  | 'commandsOpen'
  | 'commandMatches'
  | 'commandIndex'
  | 'chooseCommand'
  | 'visiblePrompt'
  | 'setCommandIndex'
  | 'setCommandsDismissed'
  | 'sendShortcut'
  | 'sourceKey'
  | 'sources'
  | 'setSources'
  | 'setMediaBusy'
  | 'setProjectContextOpen'
  | 'buildUnavailable'
  | 'chatModels'
  | 'reasoningEffort'
  | 'modelPreferenceInitialized'
  | 'setModel'
  | 'setReasoningEffort'
  | 'queueMessage'
  | 'providerStatus'
  | 'contextView'
  | 'openStudioView'
> & {workAreaActions: WorkAreaActions; displayActions?: DisplayActionsApi; reviewGate?: {locked: boolean}};

export function ConversationPanel(props: ConversationPanelProps) {
  const {workAreaActions,runId,scene,wallChange}=props;
  const focusSavedWall=useRef<string|null>(null);
  const wallHistory=(props.run?.wallEditResults??[]).filter(row=>isWallResult(row)&&row.status==='committed'&&row.taskId===props.run?.id&&row.projectId===(props.run?.projectId??null));
  const wallRequest=wallChange?.draft?.request;
  const wallOnScreen=Boolean(wallRequest&&props.activeDrawing?.planId===wallRequest.planId&&props.activeDrawing.version===wallRequest.version&&props.activeDrawing.fingerprint===wallRequest.fingerprint);
  const roomReportLoading=props.run?.currentPlanRef?.source==='variable'&&(!props.designVersion||props.drawingLoading||Boolean(wallHistory.length&&!props.activeDrawing?.graph.level));
  const openRoomReport=(opener:HTMLElement)=>{
    if(roomReportLoading)return;
    const drawing=props.activeDrawing;
    if(!drawing?.graph.level){workAreaActions.openSavedReport(opener);return;}
    workAreaActions.openDrawing(opener);
    requestAnimationFrame(()=>{
      const schedule=document.querySelector<HTMLDetailsElement>('#workspace-drawing details[data-room-schedule]');
      if(schedule?.dataset.roomSchedule!==drawing.fingerprint)return;
      schedule.open=true;schedule.querySelector('summary')?.focus();
    });
  };
  const openVersion=async(planId:string,version:number,fingerprint:string)=>{
    if(await wallChange.open({planId,version,fingerprint}))workAreaActions.openDrawing();
  };
  const {
    liveRuntime,
    desktopPreview,
    capabilities,
    queueData,
    run,
    designDraftKey,
    placementDrafts,
    selectedSource,
    desktopAvailable,
    actionBusy,
    executing,
    setDesignHighlights,
    selectedDesignElement,
    setInspectedDesignFingerprint,
    model,
    askFromCanvas,
    setActionBusy,
    setRun,
    setPrompt,
    refresh,
    mode,
    continueDesignBuild,
    devices,
    setMode,
    focusReview,
    nativeAction,
    hasContent,
    reviewScroll,
    messages,
    traceTurns,
    nativeQuestions,
    cancelPending,
    savedTurns,
    nativeTodos,
    designTurn,
    nativeTurn,
    responseSummary,
    planningGoalOpen,
    recoveryEpoch,
    busy,
    savedSources,
    setSelectedSourceId,
    nativeContext,
    nativeContextError,
    commandExpected,
    taskCommand,
    proposalExpired,
    committedBuild,
    act,
    dialogTrigger,
    setAccessBatches,
    plannedAccessBatches,
    setAccessMargin,
    setAccessReview,
    setAccessDialog,
    setError,
    replyToQuestion,
    outcome,
    openCanvas,
    selectedDevice,
    buildLegacy,
    drawingLoading,
    drawingError,
    drawingMissing,
    setDrawingRetry,
    designVersion,
    drawingCurrent,
    compareVersion,
    canvasInputEnabled,
    persistentProperties,
    setDrawingStyle,
    compareDrawing,
    setCompareVersion,
    drawingStyle,
    designDiff,
    reviewAssumptions,
    planAccepted,
    acceptDrawing,
    switchDrawingToBuild,
    buildStep,
    revitSessions,
    placementTask,
    confirmedPlacement,
    buildVariable,
    setBuildSetupOpen,
    reviewPlacement,
    revokeVariableGrant,
    grantVariable,
    previewSvg,
    previewRooms,
    batchInProgress,
    batchProgressCount,
    partialGoal,
    verifiedBatchCount,
    verifiedCount,
    verifiedBreakdown,
    completedGoal,
    completedCriteria,
    checkpointFindings,
    submit,
    verifiedNativeBatches,
    confirmedAnnotationFailure,
    canRefreshFailedPreparation,
    canEndFailedPreparation,
    connected,
    workspaceReady,
    offlineFixture,
  } = props;
  const designReview = (liveRuntime || desktopPreview) && queueData?.design && run && (
    <DesignReview
      taskId={run.id}
      key={designDraftKey}
      draft={placementDrafts.current.get(designDraftKey)}
      onDraft={(draft) => placementDrafts.current.set(designDraftKey, draft)}
      value={queueData.design}
      source={
        selectedSource?.image
          ? {
              id: selectedSource.id,
              sha256: selectedSource.sha256,
              name: selectedSource.name,
              image: selectedSource.image,
              page: selectedSource.page,
            }
          : undefined
      }
      nativeControlsAvailable={desktopAvailable}
      pending={actionBusy || executing || (desktopPreview && !liveRuntime)}
      onHighlights={setDesignHighlights}
      selectedElement={selectedDesignElement}
      onInspect={(fingerprint) => {
        setInspectedDesignFingerprint(fingerprint);
        workAreaActions.openProperties();
      }}
      model={model}
      onAsk={(text) => askFromCanvas(text)}
      goalReview={
        run.data.planning_goal?.status === 'needs_review' &&
        run.data.planning_goal.acceptedInputRevision !== run.data.planning_goal.inputRevision
      }
      onReview={async (input) => {
        setActionBusy(true);
        try {
          const saved = await api<Run>('tasks/' + run.id);
          const result = await api<{ task: Run; annotation?: unknown }>(`tasks/${run.id}/design-review`, 'POST', {
            expectedTaskVersion: saved.taskVersion,
            design: input,
          });
          setRun(result.task);
          if (result.annotation) {
            const current = await api<Run>('tasks/' + run.id);
            setRun(current);
            const annotation = (current.data as { design?: DesignRecord }).design?.feedback?.at(-1);
            setPrompt(
              (previous) =>
                previous +
                (previous ? '\n' : '') +
                'Design feedback (reference only): ' +
                JSON.stringify(annotation ?? result.annotation),
            );
          }
          await refresh();
        } finally {
          setActionBusy(false);
        }
      }}
      mode={mode}
      nativeBuild={queueData.native_build}
      onBuild={continueDesignBuild}
      sessions={devices.filter((d) => d.online).map((d) => ({ id: d.id, name: d.name ?? d.id }))}
      onAction={async (action, design) => {
        if (cancelPending) throw Error('Stop requested. Wait for the task status before continuing.');
        if (action === 'design_build') setMode('build');
        setActionBusy(true);
        try {
          if (!window.desktop) throw new Error('Use the desktop for exact design acceptance.');
          const saved = await api<Run>(`tasks/${run.id}`);
          setRun(saved);
          const result = await window.desktop.nativeBuildAction(run.id, action, {
            expectedTaskVersion: saved.taskVersion,
            design,
          });
          if (action !== 'design_context') {
            setRun(result as Run);
            focusReview(
              action === 'design_prepare' || action === 'design_build'
                ? '[aria-label="Native build review"]'
                : action === 'design_select' && mode === 'build'
                  ? '[aria-label="Accepted design placement"]'
                  : '[aria-label="Validated design preview"]',
            );
          }
          return result;
        } catch (error) {
          try {
            setRun(await api<Run>(`tasks/${run.id}`));
          } catch {}
          throw error;
        } finally {
          setActionBusy(false);
        }
      }}
    />
  );
  const nativeReview = liveRuntime && queueData?.native_build && (
    <NativeBuildReview
      value={queueData.native_build}
      pending={actionBusy || executing || cancelPending}
      nativeAvailable={desktopAvailable}
      onRefresh={async () => {
        if (!run || !window.desktop) throw Error('Open DATUMM Desktop to refresh the exact proposal.');
        const row = queueData.native_build,
          old = row.design?.binding?.placement;
        setActionBusy(true);
        try {
          const saved = await api<Run>('tasks/' + run.id);
          setRun(saved);
          const current = (saved.data as any).native_build;
          if (
            !current ||
            current.state !== 'preview' ||
            current.operationId ||
            current.proposal?.proposalId !== row.proposal.proposalId ||
            current.proposal?.approvalHash !== row.proposal.approvalHash ||
            current.changes?.documentId !== row.changes.documentId ||
            current.changes?.expectedRevision !== row.changes.expectedRevision
          )
            throw Error('The saved proposal changed. Review the current native proposal before refreshing it.');
          if (row.design) {
            if (!old) throw Error('Open the accepted design placement controls to prepare a fresh measured proposal.');
            if ((saved.data as any).design?.selected !== current.design?.fingerprint)
              throw Error('The accepted design changed. Review its current version before preparing another proposal.');
            const context = (await window.desktop.nativeBuildAction(run.id, 'design_context', {
              expectedTaskVersion: saved.taskVersion,
              design: { sessionId: old.sessionId },
            })) as any;
            if (context.catalog.documentId !== old.documentId)
              throw Error('The Revit document changed. Inspect placement and review the current loaded types.');
            const { typeIds: _, ...placement } = old;
            const result = await window.desktop.nativeBuildAction(run.id, 'design_prepare', {
              expectedTaskVersion: saved.taskVersion,
              design: {
                fingerprint: current.design.fingerprint,
                placement: { ...placement, revision: context.catalog.revision },
              },
            });
            setRun(result as Run);
          } else {
            const result = await window.desktop.nativeBuildAction(run.id, 'refresh', {
              expectedTaskVersion: saved.taskVersion,
              proposal: {
                proposalId: current.proposal.proposalId,
                approvalHash: current.proposal.approvalHash,
                documentId: current.changes.documentId,
                expectedRevision: current.changes.expectedRevision,
              },
            });
            setRun(result as Run);
          }
        } catch (error) {
          try {
            setRun(await api<Run>('tasks/' + run.id));
          } catch {}
          throw error;
        } finally {
          setActionBusy(false);
        }
      }}
      onCorrection={() =>
        setPrompt(
          (previous) =>
            previous +
            (previous ? '\n' : '') +
            'Inspect the current result of native operation ' +
            queueData.native_build.operationId +
            ' and compare it with the saved exact proposal. Explain measured differences and prepare a correction for review if needed. Do not repeat the original operation or apply any correction automatically.',
        )
      }
      onAction={nativeAction}
    />
  );
  const todoItems = deriveTodos({ plan: run?.data.agent_task_plan, active: executing, settled: Boolean(run && ['completed','failed','cancelled','interrupted','partial','stale'].includes(run.status)) });
  const currentResult = conversationResult({mode:run?.mode,status:run?.status,hasConcept:Boolean(props.hasRenderablePlan),loading:props.drawingLoading});
  const d = run?.data;
  const displayedTurns = conversationTurns(run?.conversation?.length ? run.conversation : [{ prompt: run?.title, answer: run?.data.answer }]);
  const draftText = executing ? liveDraft(messages) : '';
  const inlineFailure = failedTurnRecovery({status: run?.status, answer: displayedTurns.at(-1)?.answer, current: Boolean(run && (run.conversation?.length || messages.length === 0)) && !executing && !cancelPending && run?.id === runId && props.workspaceScopeInput?.taskId === run?.id, recoveryAction: run?.data.failure?.recoveryAction, hasConcept: props.hasRenderablePlan});
  const recoveryIdentity = JSON.stringify([props.workspaceScopeInput?.key, runId, run?.id, displayedTurns.at(-1)?.index, displayedTurns.at(-1)?.turnId, run?.status]);
  const liveRecoveryIdentity = useRef(recoveryIdentity); liveRecoveryIdentity.current = recoveryIdentity;
  const hasArtifacts = Boolean(d && (d.agent_design || d.plan || d.agent_draft || d.concept || d.agent_result?.operationId || queueData?.native_build));
  return (
    <main className="main-panel">
      <div className={cn('main-content', hasContent && 'with-messages')}>
        {!hasContent && (
          <div className="welcome studio-welcome">
            <h1>What are we designing today?</h1>
            <p>Describe a building idea or ask a Revit question to get started.</p>
          </div>
        )}
          <Conversation className="conversation" contextRef={reviewScroll} hidden={!hasContent} inert={!hasContent}>
            <ConversationContent className="conversation-inner">
              {run &&
                (run.conversation?.length || messages.length === 0) &&
                displayedTurns.map(
                  (turn, ordinal) => {
                    const index = turn.index;
                    const includesIndex = (value: number) => value >= index && value <= turn.endIndex;
                    return (
                    <div key={`${run.id}:${index}`} className="conversation-turn" data-conversation-index={index} data-turn-id={turn.turnId}>
                      {turn.prompt && (
                        <Message from="user">
                          <MessageContent>
                            <PromptContent text={turn.prompt} />
                          </MessageContent>
                        </Message>
                      )}
                      {(() => {
                        const last = ordinal === displayedTurns.length - 1;
                        const saved = savedTurns.find((row) => includesIndex(row.conversationIndex));
                        const savedTodos = saved?.result?.todos;
                        const events = turnEvents(displayedTurns, traceTurns, ordinal);
                        const currentOwned = ordinal === 0 || Boolean(saved) || events.length > 0;
                        const nativeTodoIndex = (run.data as typeof run.data & {todosConversationIndex?:number}).todosConversationIndex;
                        const currentNativeTodos = last && nativeTodoIndex !== undefined && includesIndex(nativeTodoIndex) ? nativeTodos : [];
                        const useRunPlan = last && !savedTodos?.length && Boolean(run.data.agent_task_plan?.steps.length) && (!run.data.agent_task_plan?.turnId || run.data.agent_task_plan.turnId === turn.turnId);
                        const todos = useRunPlan ? deriveTodos({plan:run.data.agent_task_plan, active:executing, settled:['completed','failed','cancelled','interrupted','partial','stale'].includes(run.status)}) : savedTodos !== undefined ? deriveTodos({todos: savedTodos, active: executing && last}) : last ? deriveTodos({todos:currentNativeTodos, active:executing}) : [];
                        const planBound = Boolean(useRunPlan && run.data.agent_task_plan?.turnId && run.data.agent_task_plan.turnId === turn.turnId);
                        const unboundPlan = useRunPlan ? !planBound : savedTodos === undefined && displayedTurns.length > 1;
                        const checklist = todoSummary(todos);
                        const outcome = historicalOutcome(turn, displayedTurns, run.id, events, saved?.error);
                        const recordedStatus = processTurnStatus({turn,turns:displayedTurns,taskId:run.id,events,last,taskStatus:run.status});
                        const historicalStatus = saved?.error ? 'failed' : outcome === 'rejected' ? rejectedHistoricalStatus(turn, displayedTurns, run.id, events) : outcome ?? recordedStatus;
                        const lifecycleEvents = events.filter(event => ['completed', 'failed', 'cancelled', 'interrupted', 'needs_input', 'paused_limit', 'paused_recovery', 'partial', 'stale', 'blocked'].includes(event.stage));
                        const result = run.data.agent_result;
                        const ownsSettledEvent = recordedStatus === 'completed' && (run.executionId
                          ? lifecycleEvents.some(event => event.executionId === run.executionId)
                          : planBound);
                        const ownsEvictedResult = planBound && recordedStatus === 'unknown' &&
                          !lifecycleEvents.some(event => event.taskId === run.id);
                        const recordedPartial = last && !executing && run.status === 'completed' &&
                          !saved?.error && outcome === null && result?.status === 'partial' &&
                          Boolean(turn.answer && turn.answer === result.answer && (ownsSettledEvent || ownsEvictedResult) &&
                            displayedTurns.filter(row => row.turnId === turn.turnId).length === 1);
                        const legacyRecordedStatus = lifecycleEvents.at(-1)?.stage;
                        const legacyHistoricalStatus = saved?.error ? 'failed' : outcome === 'rejected' ? rejectedHistoricalStatus(turn, displayedTurns, run.id, events) : outcome ?? legacyRecordedStatus ?? 'unknown';
                        const answerComplete = !recordedPartial && !saved?.error && outcome === null && turn.completion === undefined && answerHasCompletionProof({turn,turns:displayedTurns,taskId:run.id,events}) && !(executing && last);
                        const completion = !recordedPartial && !(executing && last) && !saved?.error && outcome === null && answerCompletionCandidate({turn,turns:displayedTurns,taskId:run.id,events}) ? turn.completion : undefined;
                        const answerOutputState = legacyAnswerOutputState({last,executing,taskStatus:run.status,historicalStatus:legacyHistoricalStatus});
                        const process = {
                          nativeMessages: executing && last && currentOwned ? run.data.native_messages : turn.nativeMessages,
                          events,
                          active: executing && last,
                          waiting: last && (nativeQuestions.length > 0 || (run.status === 'needs_input' && Boolean(run.data.agent_question))),
                          status: last ? cancelPending ? 'cancel_requested' : recordedPartial ? 'partial' : recordedStatus : historicalStatus,
                          manifest: saved?.result?.manifest ?? (last && currentOwned ? run.data.run_manifest : undefined),
                          evidence: saved?.result?.evidence ?? (last && currentOwned ? run.data.run_manifest?.tools : []),
                          scheduler: last && turn.turnId && (run.data.agent_scheduler as (typeof run.data.agent_scheduler & {turnId?:string}))?.turnId === turn.turnId ? run.data.agent_scheduler : undefined,
                          specialists: last ? run.data.agent_specialists : undefined,
                          stepTitles: last && (!run.data.agent_task_plan?.turnId || run.data.agent_task_plan.turnId === turn.turnId) ? Object.fromEntries((run.data.agent_task_plan?.steps ?? []).map((row) => [row.key, row.title])) : {},
                        };
                        const incompleteChecklist = !unboundPlan && checklist.total > 0 && !checklist.allDone &&
                          ['completed', 'partial'].includes(process.status);
                        const checklistLabel = unboundPlan ? 'Run checklist · turn not recorded' : 'Checklist';
                        const checklistSummary = checklist.total
                          ? `${checklistLabel} · ${checklist.done} of ${checklist.total}${checklist.optional ? ' required' : ''}${incompleteChecklist ? ' confirmed' : ''}`
                          : undefined;
                        // An unbound historical answer does not establish a process status.
                        const emptyHistoricalProcess = !last && process.status === 'unknown' &&
                          !(process.nativeMessages?.length) && !process.events.length &&
                          !saved?.result && !process.manifest && !process.evidence?.length && !process.scheduler && !process.specialists?.length;
                        const hideProcess = emptyHistoricalProcess && !todos.length;
                        const recovery = last ? inlineFailure : null;
                        if (!recovery && ((hideProcess && !turn.answer?.trim()) || (!turn.answer && !todos.length && !turnProcessVisible(process)))) return null;
                        return (
                          <Message from="assistant">
                            <div className="assistant-label">
                              <Mark /> DATUMM
                            </div>
                            {!hideProcess && <TurnProcess
                              {...process}
                              settledLabel={incompleteChecklist ? 'Response finished' : last ? currentResult?.label : undefined}
                              {...(props.displayActions?.enabled && turn.turnId ? {
                                open: props.displayActions.processOpen(run.id, turn.turnId),
                                onOpenChange: (value: boolean) => props.displayActions?.setProcessOpen(run.id, turn.turnId!, value),
                                actionRows: props.displayActions.rows(run.id, turn.turnId),
                              } : {})}
                              publicSummary={checklistSummary}
                              onOpenActivity={last ? opener => workAreaActions.selectSection('activity', opener) : undefined}
                              evidenceExtra={
                                last && run.data.agent_coverage ? (
                                  <EvidenceResults
                                    coverage={run.data.agent_coverage}
                                    findings={run.data.agent_advice}
                                    research={run.data.agent_research}
                                  />
                                ) : undefined
                              }
                            >
                              {todos.length > 0 && <PlanDock
                                items={todos}
                                title={unboundPlan ? 'Plan · message not recorded' : last ? 'Plan' : 'Previous plan'}
                                note={incompleteChecklist ? 'Review the steps without confirmed completion.' : undefined}
                              />}
                            </TurnProcess>}
                            {last && currentResult?.note && <p className="conversation-outcome" role="status">{currentResult.note}</p>}
                            {recovery && <div className="conversation-outcome" role="status">
                              <p>{recovery.message}</p>
                              <div className="plan-actions">
                                <Button variant="secondary" onClick={() => { if (liveRecoveryIdentity.current === recoveryIdentity) workAreaActions.selectSection('activity'); }}>View Activity</Button>
                                {recovery.hasConcept && <Button variant="secondary" onClick={() => { if (liveRecoveryIdentity.current === recoveryIdentity) workAreaActions.openDrawing(); }}>View saved concept</Button>}
                              </div>
                            </div>}
                            {last && !turn.answer && draftText && (
                              <MessageContent><DraftAnswer text={draftText} /></MessageContent>
                            )}
                            {turn.answer && (
                              <MessageContent>
                                <ConversationAnswer text={turn.answer} turnId={turn.turnId} presentation={turn.presentation} completed={answerComplete} completion={completion}
                                  projectId={featureEnabled(capabilities,'projectSources') ? run.projectId : undefined}
                                  projectCitations={turn.projectCitations} source={{ key: `${run.id}:answer:${turn.answerIndex ?? index}`, taskId: run.id, conversationIndex: turn.answerIndex ?? index, answerNumber: ordinal + 1, state: answerOutputState }} />
                              </MessageContent>
                            )}
                            {turn.answer && <DisplayActionsTurn api={props.displayActions} taskId={run.id} turnId={turn.turnId} last={last} text={turn.answer} completion={completion} actions={(turn.presentation as {actions?: unknown} | undefined)?.actions} turnIds={displayedTurns.flatMap(row => row.turnId ? [row.turnId] : [])} />}
                          </Message>
                        );
                      })()}
                      {includesIndex(designTurn) && designReview}
                      {includesIndex(designTurn)&&wallHistory[0]?.baseFingerprint&&<Button variant="secondary" size="sm" disabled={props.actionBusy}
                        onClick={()=>void openVersion(wallHistory[0].planId,wallHistory[0].baseVersion,wallHistory[0].baseFingerprint!)}>Open Version {wallHistory[0].baseVersion}</Button>}
                      {includesIndex(nativeTurn) && nativeReview}
                      {ordinal < displayedTurns.length - 1 && !includesIndex(designTurn) && (
                        <SavedTurnResult
                          turn={savedTurns.find((saved) => includesIndex(saved.conversationIndex))}
                          taskId={run.id}
                          onArtifacts={() => {
                            workAreaActions.selectSection('exports');
                          }}
                        />
                      )}
                    </div>
                  );},
                )}
              {(run?.conversation?.length ? [] : messages)
                .filter(
                  (message) =>
                    message.role !== 'assistant' ||
                    answerView(message.parts).some((view) => view.text.trim()),
                )
                .map((message) => (
                  <Message key={message.id} from={message.role}>
                    {message.role === 'assistant' && (
                      <div className="assistant-label">
                        <Mark /> DATUMM
                      </div>
                    )}
                    {message.role === 'assistant' && !executing && message.id === messages.findLast(row => row.role === 'assistant')?.id && todoItems.length > 0 && <PlanDock items={todoItems} title={traceTurns.length > 1 ? 'Plan · message not recorded' : 'Plan'} />}
                    <MessageContent>
                      {answerView(message.parts)
                        .map((part, i) =>
                          message.role === 'user' ? (
                            <PromptContent key={i} text={part.text} />
                          ) : part.draft ? (
                            <DraftAnswer key={i} text={part.text} />
                          ) : (
                            <ConversationAnswer key={i} text={part.text} source={{ key: `message:${message.id}:${i}`, taskId: runId || undefined, conversationIndex: messages.filter(row => row.role === 'assistant').findIndex(row => row.id === message.id), state: busy && message.id === messages.at(-1)?.id ? 'streaming' : run?.status === 'completed' ? 'saved' : 'partial' }} />
                          ),
                        )}
                    </MessageContent>
                  </Message>
                ))}
              {run &&
                terminal.has(run.status) &&
                run.status !== 'needs_input' &&
                run.data.answer &&
                !run.conversation?.length &&
                messages.length > 0 &&
                !messages.some(
                  (message) =>
                    message.role === 'assistant' &&
                    answerView(message.parts).some((view) => view.text.trim()),
                ) && (
                  <Message from="assistant">
                    <div className="assistant-label">
                      <Mark /> DATUMM
                    </div>
                    <MessageContent>
                      {todoItems.length > 0 && <PlanDock items={todoItems} title={traceTurns.length > 1 ? 'Plan · message not recorded' : 'Plan'} />}
                      <ConversationAnswer text={run.data.answer} completed={run.status === 'completed'} source={{ key: `${run.id}:answer:0`, taskId: run.id, conversationIndex: 0, state: run.status === 'completed' ? 'saved' : 'partial' }} />
                    </MessageContent>
                  </Message>
                )}

              {executing && (!run || (!run.conversation?.length && messages.length > 0)) && (
                <Message from="assistant">
                  <div className="assistant-label">
                    <Mark /> DATUMM
                  </div>
                  <TurnProcess
                    key={`${run?.id ?? 'pending'}:live:${traceTurns.length}`}
                    nativeMessages={run?.data.native_messages}
                    events={traceTurns.at(-1) ?? []}
                    active
                    waiting={nativeQuestions.length > 0}
                    status={run?.status}
                  >
                    {todoItems.length > 0 && <PlanDock items={todoItems} title={traceTurns.length > 1 ? 'Plan · message not recorded' : 'Plan'} />}
                  </TurnProcess>
                </Message>
              )}
              {planningGoalsVisible(capabilities, { liveRuntime, desktopPreview }) && run && (run.data.planning_goal || planningGoalOpen) && (
                <PlanningGoalPanel
                  key={run.id}
                  goal={run.data.planning_goal}
                  pending={actionBusy || (desktopPreview && !liveRuntime)}
                  onControl={async (body) => {
                    setActionBusy(true);
                    try {
                      const saved = await api<Run>('tasks/' + run.id);
                      setRun(
                        await api<Run>(`tasks/${run.id}/goal`, 'POST', {
                          ...body,
                          expectedTaskVersion: saved.taskVersion,
                        }),
                      );
                      await refresh();
                    } finally {
                      setActionBusy(false);
                    }
                  }}
                />
              )}
              {liveRuntime && queueData?.failure && (
                <section className="error-card" role="alert">
                  <strong>{queueData.failure.code === 'CANCELLED' ? 'Stopped' : 'Turn interrupted'}</strong>
                  <p>Your chat and completed work are saved.</p>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => {
                      setPrompt(
                        'Continue from the saved context. Resolve the last blocker and reuse completed work; do not repeat any native operation.',
                      );
                      document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Message DATUMM"]')?.focus();
                    }}
                  >
                    Continue this chat
                  </Button>
                </section>
              )}
              {savedSources.length > 0 && (
                <div className="saved-source-strip">
                  <label>
                    Reference source
                    <select
                      aria-label="Select reference source"
                      value={selectedSource?.id ?? ''}
                      onChange={(event) => setSelectedSourceId(event.target.value)}
                    >
                      {savedSources.map((row) => (
                        <option key={row.id} value={row.id}>
                          {row.name}
                          {row.page ? ` · page ${row.page}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <small>Local source provenance retained with this chat.</small>
                </div>
              )}

              {liveRuntime && nativeContext && (
                <details className="agent-evidence-card">
                  <summary>Measured Revit context · {new Date(nativeContext.observedAt).toLocaleTimeString()}</summary>
                  <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                    {JSON.stringify(nativeContext.context, null, 2)}
                  </pre>
                  <small>
                    Connected session {nativeContext.sessionId}. A level must be selected by its measured ID; similar
                    names are not confirmation.
                  </small>
                </details>
              )}
              {liveRuntime && nativeContextError && (
                <p role="status">
                  Revit discovered, but current document/level context could not be read: {nativeContextError}
                </p>
              )}

              {run &&
              (run.data.native_batches?.length || run.data.m09_revision || run.data.receipt?.state === 'committed') ? (
                <BuildComparisonCard
                  key={run.id}
                  comparison={run.data.build_comparison}
                  feedback={run.data.build_feedback ?? []}
                  revisions={run.data.build_revision_count ?? 0}
                  active={['queued', 'running', 'awaiting_approval', 'reconciling'].includes(run.status)}
                  onCommand={async (command) => {
                    const latest = await api<Run>('tasks/' + run.id);
                    commandExpected.current = {
                      taskId: latest.id,
                      taskVersion: latest.taskVersion ?? 0,
                      planVersion: latest.currentPlanRef?.version ?? 0,
                    };
                    await taskCommand(command);
                    setRun(await api<Run>('tasks/' + run.id));
                  }}
                />
              ) : null}
              {run?.data.build_comparison_error && (
                <p role="status">Measured comparison needs a refresh: {run.data.build_comparison_error}</p>
              )}

              {run?.data.proposal?.deletions?.map(closure=><DeletionClosureReview key={closure.key} closure={closure}/>)}

              {(run?.status==='awaiting_approval'||run?.data.error==='APPROVAL_REQUIRED')&&(
                <ProposalApprovalPanel
                  key={[run.id,run.data.proposal?.proposalId,run.data.proposal?.approvalHash,run.data.proposal?.revision].join(':')}
                  proposal={run.data.proposal}
                  pending={actionBusy || cancelPending}
                  expired={proposalExpired}
                  projectName={run.data.context?.title}
                  annotationView={run.data.annotation_view_review?.name}
                  operations={run.data.compiled?.changes?.operations}
                  canRefresh={Boolean((run.data.variable_selection||run.data.m09_revision)&&!committedBuild)}
                  onAction={async action=>{await act(action);}}
                  reviewLocked={props.reviewGate?.locked}
                  onReview={props.reviewGate?()=>workAreaActions.openReview():undefined}
                  onConfigureAccess={run.data.agent_execution&&!run.data.proposal?.deletions?.length?trigger=>{
                    dialogTrigger.current=trigger;setAccessBatches(plannedAccessBatches);setAccessMargin(0);setAccessReview(null);setAccessDialog(true);
                  }:undefined}
                />
              )}

              {run?.data.build_type_review && (
                <div className="agent-evidence-card" aria-label="Native type size review">
                  <div className="section-caption">
                    SIZE REVIEW
                  </div>
                  <p>{run.data.build_type_review.resolution}</p>
                  <details open>
                    <summary>Accepted geometry requires (mm)</summary>
                    <pre style={{ whiteSpace: 'pre-wrap' }}>
                      {JSON.stringify(run.data.build_type_review.requiredSizes, null, 2)}
                    </pre>
                  </details>
                  <details>
                    <summary>
                      Discovered loaded type choices · {run.data.build_type_review.loadedChoices.length}
                    </summary>
                    <ol>
                      {run.data.build_type_review.loadedChoices.map((row, index) => (
                        <li key={index}>
                          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            {JSON.stringify(row, null, 2)}
                          </pre>
                        </li>
                      ))}
                    </ol>
                  </details>
                </div>
              )}
              {(run?.data.variable_selection||run?.data.m09_revision)&&run.data.compiled?.changes&&(
                <NativeChangesPanel operations={run.data.compiled.changes.operations} svg={run.data.compiled.svg} pending={run.status==='awaiting_approval'}/>
              )}
              {run?.data.concept && !run.data.agent_design?.conceptImage && (
                <div className="saved-plan-card">
                  <div className="section-caption">AI CONCEPT</div>
                  <img
                    style={{ width: '100%', borderRadius: 8 }}
                    src={`/api/service/runs/${run.id}/export/concept`}
                    alt="AI generated architectural concept; not measured geometry"
                  />
                  <p>{run.data.concept.provenance}</p>
                  <a href={`/api/service/runs/${run.id}/export/concept`} download>
                    Download concept image
                  </a>
                </div>
              )}
              {run?.data.concept_error && !run.data.agent_design && (
                <div className="error-card" role="status">
                  {run.data.concept_error}
                </div>
              )}
              {run?.data.task_access && !run.data.task_access.revoked && (
                <div className="agent-evidence-card" role="status">
                  <strong>Task Full Access enabled</strong>
                  <p>
                    Expires {new Date(run.data.task_access.expiresAt).toLocaleTimeString()} ·{' '}
                    {run.data.task_access.remaining} {run.data.task_access.remaining === 1 ? 'batch' : 'batches'} remain
                    within the reviewed scope.
                  </p>
                  <Button
                    variant="secondary"
                    disabled={actionBusy}
                    onClick={() => {
                      void api(`runs/${run.id}/access`, 'DELETE')
                        .then(() =>
                          setRun({
                            ...run,
                            data: { ...run.data, task_access: { ...run.data.task_access!, revoked: true } },
                          }),
                        )
                        .catch((e) => setError((e as Error).message));
                    }}
                  >
                    Revoke access
                  </Button>
                </div>
              )}
              {run?.data.agent_draft && (
                <div
                  className="agent-evidence-card"
                  aria-label={outcome?.verified ? 'Executed drafting changes' : 'Proposed drafting changes'}
                >
                  <div className="section-caption">
                    {outcome?.verified ? 'EXECUTED DRAFTING PLAN' : 'DRAFTING PLAN'} ·{' '}
                    {run.data.agent_draft.changes.operations.length}{' '}
                    {run.data.agent_draft.changes.operations.length === 1 ? 'OPERATION' : 'OPERATIONS'}
                  </div>
                  <strong>
                    {outcome?.verified
                      ? completedDraftTitle(run.data.agent_draft.changes.title)
                      : run.data.agent_draft.changes.title}
                  </strong>
                  {run.data.agent_draft.previewSvg && (
                    <>
                      <button className="plan-preview-button" onClick={(event) => openCanvas(event.currentTarget)}>
                        <img
                          alt="Proposed drafting paths and positions; schematic symbols"
                          src={
                            'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(run.data.agent_draft.previewSvg)
                          }
                        />
                        <span>
                          <Expand size={15} /> Expand drafting preview
                        </span>
                      </button>
                      <small>
                        {outcome?.verified ? 'Verified edit comparison' : 'Proposed paths and positions'} · Wall widths
                        and opening symbols are schematic.
                      </small>
                    </>
                  )}
                  <p>
                    Positions use Revit internal XY millimetres. For a move, the native point is a displacement vector;
                    the preview shows the current and intended positions.
                  </p>
                  <details open={run.status === 'awaiting_approval'}>
                    <summary>Review exact changes</summary>
                    <ol>
                      {run.data.agent_draft.changes.operations.map((op) => (
                        <li key={op.key}>
                          <strong>
                            {op.key} · {op.kind.replaceAll('_', ' ')}
                          </strong>
                          {op.kind === 'move' &&
                            run.data.agent_draft?.moveSemantics === 'anchored-goal-delta-mm-v2' && (
                              <small>
                                {' '}
                                Current anchor ({run.data.agent_draft.moveAnchors?.[op.key]?.fromPoint.x},{' '}
                                {run.data.agent_draft.moveAnchors?.[op.key]?.fromPoint.y}) mm → intended (
                                {run.data.agent_draft.moveAnchors?.[op.key]?.toPoint.x},{' '}
                                {run.data.agent_draft.moveAnchors?.[op.key]?.toPoint.y}) mm. Native displacement (
                                {(op.point as { x: number; y: number }).x}, {(op.point as { x: number; y: number }).y})
                                mm.
                              </small>
                            )}
                          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            {JSON.stringify(op, null, 2)}
                          </pre>
                        </li>
                      ))}
                    </ol>
                  </details>
                  <details>
                    <summary>Goal criteria</summary>
                    <ul>
                      {(outcome?.verified
                        ? reviewCriteria(run.data.agent_draft.successCriteria)
                        : run.data.agent_draft.successCriteria
                      ).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                  {run.mode !== 'build' && (
                    <div className="plan-actions">
                      <small>
                        {run.data.agent_draft.changes.operations.some((op) => op.kind === 'move') &&
                        run.data.agent_draft.moveSemantics !== 'anchored-goal-delta-mm-v2'
                          ? 'This older move plan needs a fresh native inspection and replan.'
                          : 'Prepared for review · No model changes.'}
                      </small>
                      <Button
                        disabled={
                          busy ||
                          run.status !== 'completed' ||
                          !selectedDevice?.online ||
                          (run.data.agent_draft.changes.operations.some((op) => op.kind === 'move') &&
                            run.data.agent_draft.moveSemantics !== 'anchored-goal-delta-mm-v2')
                        }
                        onClick={() => void buildLegacy()}
                      >
                        Prepare build
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {run?.data.agent_design&&(
                <PlanReviewCard
                  key={[run.id,run.currentPlanRef?.planId,run.currentPlanRef?.version,run.currentPlanRef?.fingerprint].join(':')}
                  alternatives={run.data.agent_design.candidates.length}
                  alternativeChecks={alternativeChecks(run.data.agent_design.candidates,run.data.agent_design.recommended)}
                  planVersion={run.currentPlanRef?.version??designVersion?.version??run.data.agent_design.candidates[0]?.version}
                  planTitle={drawingTitle(run.currentPlanRef??designVersion,run.data.agent_design.candidates)}
                  revisionBlockedReason={props.planRevisionBlockedReason}
                  selectionUncertain={props.selectionUncertain}
                  planId={run.currentPlanRef?.planId??designVersion?.planId}
                  fingerprint={run.currentPlanRef?.fingerprint??designVersion?.fingerprint}
                  accepted={planAccepted}
                  mode={run.mode}
                  busy={busy}
                  drawingLoading={drawingLoading}
                  drawingError={drawingError}
                  drawingCurrent={drawingCurrent}
                  buildReady={Boolean(buildStep==='prepare'&&!busy&&selectedDevice?.online&&revitSessions===1&&!drawingError&&placementTask===run.id&&confirmedPlacement)}
                  showPlacement={Boolean(planAccepted&&run.mode==='build'&&!run.data.compiled)}
                  onRequestChanges={()=>{if(props.preparePlanRevision())workAreaActions.focusReview('textarea[aria-label="Message DATUMM"]');}}
                  onDetails={()=>{workAreaActions.openProperties();}}
                  reviewLocked={props.reviewGate?.locked}
                  onReview={props.reviewGate?()=>workAreaActions.openReview():undefined}
                  onAccept={acceptDrawing}
                  onSwitchToBuild={switchDrawingToBuild}
                  onPrepare={()=>buildVariable()}
                  onPlacement={()=>{setBuildSetupOpen(true);void reviewPlacement();}}
                />
              )}

              {run && selectedDevice && (selectedDevice.agentControl ||
                (run.data.agent_design && selectedDevice.online && run.mode === 'build' && mode === 'build')) && (
                <div className="agent-evidence-card">
                  <h3>Concept access</h3>
                  {selectedDevice.agentControl ? (
                    <>
                      <p role="status">
                        {run.data.agent_design?.briefId && selectedDevice.agentControl.binding?.briefId
                          ? selectedDevice.agentControl.binding.briefId === run.data.agent_design.briefId
                            ? 'Scoped access is enabled for this concept.'
                            : 'Scoped access is enabled for a different concept.'
                          : 'Scoped access is enabled; its concept could not be identified.'}
                        {typeof selectedDevice.agentControl.remaining === 'number' &&
                          ` ${selectedDevice.agentControl.remaining} build remaining.`}
                      </p>
                      <Button variant="secondary" disabled={actionBusy} onClick={() => void revokeVariableGrant()}>
                        Revoke access
                      </Button>
                    </>
                  ) : (
                    <>
                      <p>
                        Optional: allow one automatic exact-proposal approval for the selected version in this Revit
                        project. The grant expires in 30 minutes, is capped at 120 elements, and can be revoked here. DATUMM
                        will still dry-run and verify the build.
                      </p>
                      <Button
                        variant="secondary"
                        disabled={busy || revitSessions !== 1}
                        onClick={() => void grantVariable()}
                      >
                        Enable for selected concept
                      </Button>
                    </>
                  )}
                </div>
              )}
              {run?.data.agent_element_pages && (
                <div className="agent-evidence-card">
                  <div className="section-caption">NATIVE ELEMENT EVIDENCE</div>
                  {run.data.agent_element_pages
                    .filter(
                      (page, index, pages) =>
                        !pages
                          .slice(index + 1)
                          .some((next) => JSON.stringify(next.scope) === JSON.stringify(page.scope)),
                    )
                    .map((page, index) => (
                      <details key={index}>
                        <summary>
                          {page.scope.categories.join(', ')} · {page.coverage.returnedCount}/{page.coverage.totalCount}{' '}
                          · {page.coverage.status}
                        </summary>
                        <p>
                          Inspected straight wall length (XY projection):{' '}
                          {page.aggregates.inspectedStraightWallProjectedLengthM.toFixed(2)} m
                        </p>
                        <ul>
                          {page.limitations.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </details>
                    ))}
                </div>
              )}
              {run?.data.agent_inspection && (
                <div className="agent-evidence-card">
                  <div className="section-caption">
                    {outcome?.verified ? 'PRE-BUILD MODEL ANALYSIS' : 'MODEL ANALYSIS'}
                  </div>
                  <div className="plan-facts">
                    {Object.entries(run.data.agent_inspection.counts).map(([name, count]) => (
                      <span key={name}>
                        {count} {name}
                      </span>
                    ))}
                  </div>
                  <p>
                    {run.data.agent_inspection.coverage
                      .map(
                        (item) =>
                          `${item.category}: ${item.status} (${item.returnedCount}${item.totalCount === null ? '' : `/${item.totalCount}`})`,
                      )
                      .join(' · ')}
                  </p>
                  <details>
                    <summary>Coverage limits</summary>
                    <ul>
                      {run.data.agent_inspection.limitations.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}
              {outcome?.verified && run?.data.agent_postbuild_inventory && (
                <div className="agent-evidence-card" aria-label="Model after build">
                  <div className="section-caption">
                    MODEL AFTER BUILD
                  </div>
                  <div className="plan-facts">
                    {Object.entries(run.data.agent_postbuild_inventory.counts).map(([name, count]) => (
                      <span key={name}>
                        {count} {name}
                      </span>
                    ))}
                  </div>
                  <small>Counts from your Revit project after the build. Per-element checks and batch history appear below.</small>
                </div>
              )}
              {run?.data.plan && previewSvg && (
                <div className="saved-plan-card">
                  <div className="section-caption">
                    PLAN VERSION {run.data.plan.version}
                    <span>No model changes</span>
                  </div>
                  <div className="plan-facts">
                    <span>{run.data.plan.brief.bedrooms} bedrooms</span>
                    <span>
                      {run.data.plan.brief.bathrooms} bathroom{run.data.plan.brief.bathrooms > 1 ? 's' : ''}
                    </span>
                    <span>{run.data.plan.brief.entrance} entry</span>
                    <span>14 × 12 m site</span>
                  </div>
                  <button className="plan-preview-button" onClick={(event) => openCanvas(event.currentTarget)}>
                    <img
                      alt="Saved conceptual floor plan"
                      src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(previewSvg)}
                    />
                    <span>
                      <Expand size={15} /> Expand preview
                    </span>
                  </button>
                  <details className="plan-schedule">
                    <summary>Room areas · {previewRooms.length} spaces</summary>
                    <p>{previewRooms.some(r=>r.areaBasis==='estimated-clear') ? 'Estimated clear areas use room rectangles and wall thickness; non-rectangular rooms are unavailable.' : 'Area basis is not provided for this schedule; check the original source.'}</p>
                    <div className="room-list">
                      {previewRooms.map((r) => (
                        <div key={r.name}>
                          <span>{r.name}</span>
                          <span>{r.expectedAreaM2 == null ? 'Unavailable' : `${r.expectedAreaM2.toFixed(1)} m²`}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                  <p>Describe a change below, or build this version in your connected Revit project.</p>
                  <div className="plan-actions">
                    <small>Concept plan · You approve the exact changes before anything is built.</small>
                    <Button disabled={busy || run.status !== 'completed'} onClick={() => void buildLegacy()}>
                      Build this plan
                    </Button>
                  </div>
                </div>
              )}
              {batchInProgress && (
                <div className="agent-evidence-card" role="status">
                  <div className="section-caption">BUILD IN PROGRESS</div>
                  <strong>{batchProgressCount} verified native {batchProgressCount === 1 ? 'batch' : 'batches'}</strong>
                  <p>
                    The next step uses a fresh Revit read and a new exact proposal. Earlier approval cannot authorize
                    another batch.
                  </p>
                </div>
              )}
              {outcome?.verified && !queueData?.native_build && !batchInProgress && !partialGoal && (
                <div className="success-card" role="status">
                  <Check size={18} />
                  <div>
                    <strong>
                      {verifiedBatchCount > 1
                        ? `${verifiedBatchCount} native batches verified in ${run?.data.context?.title ?? 'Revit'}.`
                        : `${outcome?.deleted ? `${outcome.deleted} deleted, ` : ''}${verifiedCount} ${verifiedCount === 1 ? 'element' : 'elements'} verified in ${run?.data.context?.title ?? 'Revit'}.`}
                    </strong>
                    <small>
                      {run?.data.draft_task
                        ? 'Goal-directed drafting · '
                        : run?.data.variable_selection
                          ? `Selected concept version ${run.data.variable_selection.version} · `
                          : run?.data.selected_plan
                            ? `Saved plan version ${run.data.selected_plan.version} · `
                            : 'Verified demonstration · '}
                      {run?.data.recovery ? 'Verified after recovery' : 'Verified after build'} · No Revit
                      warnings
                    </small>
                    {verifiedBreakdown && <small>{verifiedBreakdown}</small>}
                    <button
                      onClick={() => {
                        workAreaActions.selectSection('exports');
                      }}
                    >
                      View exports <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              )}
              {outcome?.verified && !batchInProgress && !partialGoal && run?.data.agent_result?.goal && (
                <div className="saved-plan-card" aria-label="Verified drafting result">
                  <div className="section-caption">DRAFTING RESULT · NATIVE CHANGES VERIFIED</div>
                  <strong>
                    {verifiedBatchCount > 1
                      ? `${verifiedBatchCount} verified drafting batches`
                      : run.data.agent_draft?.changes.title
                        ? completedDraftTitle(run.data.agent_draft.changes.title)
                        : completedGoal}
                  </strong>
                  <div className="plan-facts">
                    {Object.entries(run.data.agent_result.changes ?? {})
                      .filter(([, count]) => count > 0)
                      .map(([kind, count]) => (
                        <span key={kind}>
                          {count}{' '}
                          {count === 1 ? kind.replace(/s$/, '').replaceAll('_', ' ') : kind.replaceAll('_', ' ')}
                        </span>
                      ))}
                  </div>
                  <p>{run.data.agent_result.verification ?? 'The recorded native changes were verified in Revit.'}</p>
                  {run.data.agent_result.assessment?.nativeStatus === 'verified' && (
                    <DraftAssessmentDetails
                      assessment={run.data.agent_result.assessment}
                      batchHistory={run.data.agent_result.batchHistory}
                    />
                  )}
                  <details>
                    <summary>
                      {run.data.agent_result.goal === 'Build this exact drafting task' &&
                      !run.data.agent_draft?.requestedGoal
                        ? 'Task goal'
                        : 'Original request'}
                    </summary>
                    <p>{completedGoal}</p>
                  </details>
                  {completedCriteria.length ? (
                    <details>
                      <summary>Requested criteria for your review</summary>
                      <ul>
                        {completedCriteria.map((criterion, index) => (
                          <li key={index}>{criterion}</li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                  <small>
                    Document {run.data.agent_result.documentId?.slice(0, 8) ?? 'unknown'} · Operation{' '}
                    {run.data.agent_result.operationId?.slice(0, 8) ?? 'unknown'} · Project file not saved by DATUMM
                  </small>
                  <div className="plan-actions">
                    <Button
                      variant="secondary"
                      onClick={(event) => {
                        if (previewSvg) openCanvas(event.currentTarget);
                        else {
                          workAreaActions.openProperties();
                        }
                      }}
                    >
                      Quick look <ArrowUpRight size={14} />
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        document
                          .querySelector<HTMLTextAreaElement>('textarea[aria-label="Post-build feedback"]')
                          ?.focus()
                      }
                    >
                      Request changes
                    </Button>
                  </div>
                </div>
              )}

              {cancelPending && <div className="saved-plan-card" role="status"><strong>Stop requested</strong><p>Waiting for the task to report its final status. Any in-flight Revit operation still needs reconciliation.</p></div>}
              {run?.status === 'paused_limit' && !cancelPending && (
                <AgentLimit
                  runId={run.id}
                  canContinue={Boolean(run.data.agent_limit?.continuationAvailable)}
                  hasOperation={Boolean(run.data.operation_id)}
                  findings={checkpointFindings}
                  pending={busy || actionBusy}
                  onContinue={() =>
                    void submit(
                      run.data.agent_memory?.originalGoal ??
                        (run.data as Run['data'] & { prompt?: string }).prompt ??
                        run.title,
                      false,
                      run.mode,
                    )
                  }
                  onRecover={() => void act('recover')}
                />
              )}
              {run?.status === 'paused_recovery' && !cancelPending && (
                <div className="saved-plan-card" role="status">
                  <div className="section-caption">TASK PAUSED</div>
                  <strong>Your progress is saved</strong>
                  <p>
                    Continue this task from its checkpoint. Any Revit change will need its original exact review or a
                    fresh task scope.
                  </p>
                  <div className="plan-actions">
                    <Button disabled={actionBusy} onClick={() => void act('continue')}>
                      Continue task <ArrowUpRight size={14} />
                    </Button>
                    <Button variant="secondary" disabled={actionBusy} onClick={() => void act('cancel')}>
                      End task
                    </Button>
                  </div>
                </div>
              )}
              {run?.status === 'reconciling' && (
                <div className="saved-plan-card" role="status">
                  <div className="section-caption">
                    {verifiedNativeBatches.length === 1
                      ? 'BASE VERIFIED · CHECK ANNOTATIONS'
                      : 'MODEL STATUS NEEDS CHECKING'}
                  </div>
                  <strong>
                    {verifiedNativeBatches.length === 1
                      ? `${verifiedNativeBatches[0].receipt.elementIds.length} base elements passed read-back`
                      : 'The task paused after a Revit operation'}
                  </strong>
                  <p>
                    {verifiedNativeBatches.length === 1
                      ? 'The base build is verified. Check the separate annotation rehearsal before preparing its fresh exact review.'
                      : 'Check the original operation outcome before starting another model change.'}{' '}
                    DATUMM will not repeat an uncertain write.
                  </p>
                  <div className="plan-actions">
                    <Button
                      variant="secondary"
                      disabled={actionBusy || !run.data.operation_id}
                      onClick={() => void act('recover')}
                    >
                      Check operation status
                    </Button>
                  </div>
                </div>
              )}
              {run &&
                ['failed', 'interrupted'].includes(run.status) &&
                run.data.native_batches?.length === 1 &&
                run.data.native_batches[0].verified && (
                  <div className="saved-plan-card" role="status">
                    <div className="section-caption">BASE VERIFIED · ANNOTATIONS INCOMPLETE</div>
                    <strong>
                      {run.data.native_batches[0].receipt.elementIds.length} base elements passed read-back
                    </strong>
                    <p>
                      The base remains recorded as verified. Tags and dimensions have not completed. Inspect the
                      annotation operation before preparing a fresh exact review.
                    </p>
                    {run.data.annotation_view_review && (
                      <small>Proposed annotation view: {run.data.annotation_view_review.name}</small>
                    )}
                  </div>
                )}
              {run?.data.error &&
                !inlineFailure &&
                (run.data.failure?.recoveryAction !== 'review_progress' || (run.id === runId && props.workspaceScopeInput?.taskId === run.id)) &&
                !queueData?.failure &&
                run.status !== 'reconciling' &&
                run.data.error !== 'APPROVAL_REQUIRED' && (
                  <div
                    className={cn('error-card', outcome?.verified && 'historical-card')}
                    role={outcome?.verified ? 'note' : 'alert'}
                  >
                    {run.status === 'failed' && run.data.failure?.recoveryAction === 'review_progress'
                      ? 'The task stopped unexpectedly. Review its last saved step before retrying.'
                      : run.data.failure?.code === 'annotation_view_inactive'
                      ? 'Open ' +
                        (run.data.annotation_view_review?.name ?? 'the reviewed annotation view') +
                        ' in Revit, then refresh annotations. The verified base will not be rebuilt.'
                      : confirmedAnnotationFailure
                        ? 'The annotation rehearsal failed and rolled back. No annotation changes were retained. The full build remains incomplete.'
                        : committedBuild
                          ? outcome?.verified
                            ? outcome.completedBuild
                              ? 'The original task reported an error. A later operation-status check verified every created element in the original project.'
                              : `The base geometry is verified; the full build remains incomplete. ${run.data.error}`
                            : `Build committed; full verification is unavailable (${run.data.error}). Check the original operation before further model changes.`
                          : run.data.error}
                    {!confirmedAnnotationFailure && run.data.failure?.recoveryAction && (
                      <small>{recoveryGuidance(run.data.failure.recoveryAction)}</small>
                    )}
                    <RetryOnModel model={props.retryModel} busy={actionBusy || executing} onRetry={props.retryOnModel} />
                    {run.data.operation_id && (
                      <button disabled={actionBusy} onClick={() => act('recover')}>
                        {outcome?.verifiedBatches === 1 && !outcome.completedBuild && run.status === 'failed'
                          ? 'Refresh annotations'
                          : 'Check operation status'}
                      </button>
                    )}
                  </div>
                )}

              {canRefreshFailedPreparation && (
                <div className="saved-plan-card" role="status">
                  <strong>Retry preparation</strong>
                  <p>
                    A fresh review is required. Preparation can restart only when all earlier rehearsals have confirmed
                    rollback.
                  </p>
                  <Button variant="secondary" disabled={actionBusy} onClick={() => act('refresh-proposal')}>
                    Refresh preparation
                  </Button>
                </div>
              )}
              {canEndFailedPreparation && !canRefreshFailedPreparation && (
                <div className="saved-plan-card" role="status">
                  <strong>Rollback confirmed</strong>
                  <p>
                    End this failed preparation before reviewing placement and preparing the same accepted plan again. A
                    fresh exact review will be required.
                  </p>
                  <Button variant="secondary" disabled={actionBusy} onClick={() => act('cancel')}>
                    End failed preparation
                  </Button>
                </div>
              )}
              {run?.status === 'interrupted' && !run.data.error && !outcome?.verified && (
                <div className="error-card" role="alert">
                  This task was interrupted. Its outcome needs checking.
                  {run.data.operation_id && (
                    <button disabled={actionBusy} onClick={() => act('recover')}>
                      Check operation status
                    </button>
                  )}
                </div>
              )}
              {run?.data.recovery?.data && (
                <div className="saved-plan-card" role={outcome?.verified ? 'note' : 'status'}>
                  <strong>Operation status: {run.data.recovery.data.state ?? 'unconfirmed'}</strong>
                  <p>
                    {run.data.recovery.data.sameDocument
                      ? 'The original project is active.'
                      : 'The original project is not confirmed active; element verification is unavailable.'}
                  </p>
                  {run.data.recovery.data.elements && (
                    <p>
                      {run.data.recovery.data.elements.filter((element) => !element.missing).length} elements present ·{' '}
                      {run.data.recovery.data.elements.filter((element) => element.missing).length} missing.
                    </p>
                  )}
                  <small>This check made no model changes. Review the result before starting another build.</small>
                </div>
              )}
              {run && !executing && terminal.has(run.status) && hasArtifacts && (
                <section className="conversation-artifacts" aria-label="Task outputs">
                  {run.status === 'completed' && d?.agent_design?.candidates?.length &&
                   (!props.runtimeConfig?.supportedExports || props.runtimeConfig.supportedExports.includes('report-json')) ? (
                    <button type="button" disabled={roomReportLoading} onClick={event => openRoomReport(event.currentTarget)}>
                      <Table2 size={16} aria-hidden="true" />
                      <span>Open room report<small>{roomReportLoading?'Loading the saved drawing…':props.activeDrawing?.graph.level?'Room schedule · Version '+props.activeDrawing.version:'Room schedule from the concept'}</small></span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  ) : null}
                  <button type="button" onClick={event => workAreaActions.selectSection('exports', event.currentTarget)}>
                    <FolderOpen size={16} aria-hidden="true" />
                    <span>View saved artifacts</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                </section>
              )}
              {wallHistory.map(row=><section key={row.operationId} className="conversation-artifacts" aria-label={'Saved wall change, Version '+row.version}>
                <strong>{row.prompt}</strong><h3 tabIndex={-1} ref={node=>{
                  if(node&&focusSavedWall.current===row.operationId){focusSavedWall.current=null;node.focus();}
                }}>Saved · Version {row.version}</h3><p>{Math.abs(row.offsetMm)} mm</p>
                <WallAreas areas={row.areas}/>
                <div className="plan-actions">{row.baseFingerprint&&<Button variant="secondary" disabled={props.actionBusy}
                  onClick={()=>void openVersion(row.planId,row.baseVersion,row.baseFingerprint!)}>Open Version {row.baseVersion}</Button>}
                  <Button variant="secondary" disabled={props.actionBusy} onClick={()=>void openVersion(row.planId,row.version,row.fingerprint)}>Open Version {row.version}</Button></div>
              </section>)}
              <WallChangeCard change={wallChange} onScreen={wallOnScreen} onApply={id=>{focusSavedWall.current=id;}} focusWall={async()=>{
                if(wallRequest&&(wallOnScreen||await wallChange.open(wallRequest))){props.setSelectedDesignElement(wallRequest.wallKey);workAreaActions.openDrawing();}
              }}/>
            </ConversationContent>
            <ConversationScrollButton aria-label="Jump to latest message" />
          </Conversation>
        {scene === 'task-loading' && <p className="studio-task-loading" role="status">Loading your saved task...</p>}
        {scene === 'submitting' && <p className="studio-admission-status" role="status">Starting your task...</p>}

        {!cancelPending && nativeQuestions.length > 0 && <div className="composer-dock">
              {nativeQuestions.map((question) => (
                <OpenCodeQuestions
                  key={JSON.stringify([props.workspaceScopeInput?.key ?? run?.id,question.id])}
                  question={question}
                  onAnswer={async (answers, annotationIntent) => {
                    const task = run!.id,
                      epoch = recoveryEpoch.current;
                    await api(`tasks/${task}/questions/answer`, 'POST', {
                      questionId: question.id,
                      answers,
                      ...(annotationIntent ? { annotationIntent } : {}),
                    });
                    const current = await api<Run>(`tasks/${task}`);
                    if (epoch === recoveryEpoch.current) setRun(current);
                  }}
                />
              ))}
        </div>}
        {!cancelPending && run?.status === 'needs_input' && run.data.agent_question && (
          <div className="composer-dock">
            {run?.status === 'needs_input' && run.data.agent_question && (
              <AgentQuestions
                key={`${run.id}:${run.data.agent_question.id}`}
                runId={run.id}
                approvals={featureEnabled(capabilities, 'approvalModes')}
                approvalExpired={Boolean((run.data as { agent_approval_expired?: boolean }).agent_approval_expired)}
                question={run.data.agent_question}
                onReply={replyToQuestion}
              />
            )}
          </div>
        )}
        <Composer {...props} />
      </div>

      <footer className="main-footer">
        <span>
          <span
            className={cn('connection-dot', connected && selectedDevice?.online && revitSessions === 1 && 'online')}
          />
          {!workspaceReady
            ? 'Connecting to DATUMM'
            : !connected
              ? 'DATUMM unavailable'
              : offlineFixture
                ? 'Offline check ready · AI and Revit unavailable'
                : selectedDevice?.online && revitSessions === 1
                  ? 'Revit connected'
                  : 'AI connected · Revit not connected'}
        </span>
        <span>{mode === 'build' ? 'Revit changes require approval' : 'Chat saved online'}</span>
      </footer>
    </main>
  );
}
