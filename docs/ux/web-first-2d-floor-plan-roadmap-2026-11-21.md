# DATUMM web-first 2D floor-plan roadmap

Proposed on 21 November 2026. DATUMM's primary job is to turn an architectural brief into a measured, editable 2D drawing in the right-hand Design panel. The user can review and revise the drawing on the web, then accept one exact revision for a separate Revit build workflow. The current Ask, Plan and Build controls stay as designed.

## Phase audit

The [16 November roadmap](roadmap-2026-11-16.md#3-order-and-dependencies) is the original 14-phase AG-UI and harness track. This table reconciles [the phase ledger](../../PLAN.md#phases) and release evidence. A source or rollout record establishes that a feature exists. Signed-in behavior requires its own evidence.

| Phase | Outcome | Remaining evidence or gate |
| --- | --- | --- |
| S0 | Source baseline and scope inventory completed. | Use the current released commits for the 2D baseline. |
| C1 | Capability and configuration contract implemented. | Some original C1 browser scenarios remain unrecorded. |
| N1 | Durable completion proof implemented and used for saved answers. | Preserve owner, task, turn, execution and content identity on new draft events. |
| N3 | Task, tool and specialist lifecycle implemented. | Qualify the drawing-specific specialist fan-out and recovery. |
| N2 | Capability-aware, scoped display actions implemented. | Keep model-selected actions limited to reversible presentation. |
| A1 | Admin traces and answer feedback implemented. | Phase-specific traces should expose operational summaries and saved outcomes. |
| A2 | Versioned configuration, restore and audit implemented. | New drafting permissions use the existing catalog and config checks. |
| N4 | Evidence-backed compositions live. Signed-in historical card reload recorded. | Keep drawing references distinct from report and source references. |
| Q1 | Rules pre-router implemented. Production flag was off at last verification. | Seven-day evidence and separately approved activation remain open. |
| A3 | Model registry implemented and released. | Reuse allowed model selection and budget accounting for architectural roles. |
| W1 | AG-UI work-area state live. Signed-in task reopening recorded. | W1 covered state transport. Interactive drafting gets its own packet. |
| A4 | Tool catalog, approvals, skills registry and MCP registry shipped incrementally. Microsoft Learn discovery and one approval-gated call were verified. | Plan Drafting MCP and a certified Revit build toolset are separate deliverables. |
| N5 | Provider answer streaming and first-token metrics released. | Measure first saved 2D drawing independently of first text. |
| G1 | AWS and Vercel production rollout completed. | Release and signed-in product checks apply per subsequent phase. |

The [Panda parity sequence](panda-parity-plan-2026-11-17.md#4-implementation-sequence) and [architectural agent MVP](architectural-agent-mvp-2026-11-21.md) extend this foundation. Composer polish, loop limits, daily limits, targeted edits, check-and-fix, revision packages and redlines have individual implementation or release records in the phase ledger. Tavily requires its configured credential and live verification. The NBC knowledge track and deferred Revit add-in qualification retain their separate gates.

| Architectural phase | Verified state |
| --- | --- |
| [1](architectural-agent-mvp-2026-11-21.md#phase-1-local-result) | Saved inline answers and honest checklist counts passed local browser replay. |
| [2A](phase-2a-plan-revisions.md) and [2B](phase-2b-step-identity.md) | Cosmetic plan loops rejected. Unchanged step IDs and their evidence survive revisions. The recorded 2B live 3BHK exposed a final-answer failure. |
| [2C](phase-2c-plan-completion.md) | Production recovery passed the signed-in 20 × 30 m 3BHK. Inline answer, completed 2-of-2 checklist and eight-row room report survived reload. |
| [2D](phase-2d-optional-work-and-chat.md) | Required versus optional work, grouped progress, sidebar attention dot and report access are included in the current released histories. Both Phase 2D commits are ancestors of current production sources. |
| [3A](phase-3a-project-files-and-citations.md) | Versioned project files and private citations shipped. Synthetic API tests verified same-filename isolation and historical readback. |
| [3B](phase-3b-multimodal-project-retrieval.md) | Linux CodeBuild #98 and local browser fixtures passed PDF text, scanned-plan OCR, image-by-example retrieval, isolation and exact historical readback. Production serves AWS API `4547efa` and Vercel web `09ced25`. All 22 production smoke checks passed. Subsequent signed-in Brave and Codex checks passed. Identically named PDFs in the North and South test projects produced different excerpts. After North revision 2 was uploaded, the original saved citation reopened revision 1, page 2 (NORTH CEDAR). This evidence covers files and citations. Plan revision isolation needs its own server test. |

## Starting point in the code

| Area | Reuse | Priority gap |
| --- | --- | --- |
| Requirements and planning | `apps/domain-api/agent_workflow.py:1147` defines a dependency-ordered task plan and separates native counts from architectural criteria. `agent_questions.py:17` models blocking questions. `task_contracts.py:43` models facts and stable steps. | Make the first turn consistently persist the architectural scope, draft approach and To-Do before any pause or dispatch. Keep the same question set and checklist when resuming. |
| Measured 2D layout | `apps/domain-api/variable_engine.py:77` calls the deterministic planner. `apps/planner/revit-mcp/src/plan-graph.ts:22` defines a millimetre geometry graph. The same module validates at line 262, compiles at line 267 and renders SVG at line 289. | Make the saved SVG revision the first design deliverable in the right panel. Expose legible dimensions, room labels, door swings, openings and drawing status beside the chat. |
| Editor and history | Web `src/components/plan-canvas.tsx:36` already owns the measured canvas. `src/components/workspace/inspector.tsx:10` hosts scoped work-area content. `apps/domain-api/plan_edits.py:115` applies typed edits, refuses stale fingerprints and publishes a new version. | Give the supported edits a consistent in-canvas preview, clear affected elements, numeric controls and revision history. Qualify rapid switches, simultaneous edits and reload. |
| Specialists and delivery | `apps/domain-api/specialist_jobs.py:141` verifies the active binding, `batch` at line 407 bounds specialist work and `review_candidate` at line 454 binds critique to a candidate. | Reuse that boundary for architectural program evidence and independent design critique. Surface child activity under the parent step and recover without duplicate publication. |
| Acceptance and native path | `apps/domain-api/variable_selection.py:98` selects an exact fingerprint. `matches_approval` at line 161 rechecks it. `task_contracts.py:96` records acceptance and build intent separately. The connector path already has journaling and readback. | Prove that an accepted web edit compiles to the intended native operations against the active document and that an old acceptance cannot authorize a newer revision. |

## First user journey

1. In Plan, record what the user supplied. Show a draft approach and To-Do with stable steps for brief confirmation, drafting, checks and review. Track footprint versus plot, units, entry or orientation, levels, room types and counts, required adjacencies and constraints. Project-file evidence can inform suggested facts and stays linked to its exact citation.
2. Ask a small group of questions when missing or conflicting answers would change the geometry. Keep the partial brief, outstanding steps and answers visible on reload. Label proposed defaults for details such as room sizes and preferred zoning. When the user explicitly wants exploration, show assumptions on the provisional drawing.
3. Have the lead request measured alternatives from the geometry engine. Validate them, rank eligible candidates, and publish a versioned SVG, room schedule and checks into the right-hand Design panel. The left chat shows the result and completed work with a direct route to the drawing. Record a specific refusal and actionable options if a valid candidate cannot be produced.
4. In the right panel, start with room and wall selection, dimension readout, room renaming, supported wall adjustments and opening edits. Preview the changed elements and checks, then save a new revision. Keep old revisions available for comparison. Keyboard and mobile controls provide the same supported actions as pointer editing.
5. Review the exact drawing and accept one revision. A later edit requires fresh acceptance. Build uses the accepted revision to create a separate proposal for a connected, identified Revit document. The owner approves that proposal, then the connector executes and reads back its work.

## Orchestration and tool boundaries

- **Lead architect.** Retain the hosted FastAPI/LangGraph task and its durable v2 commands. The lead owns the confirmed brief, To-Do, questions, publication and acceptance flow. Use versioned source references and geometry identifiers for the right panel through the existing AG-UI work-area flow. Send concise progress summaries without private reasoning.
- **Drafting and checks.** Give the lead typed calls into the existing geometry engine. Keep the measured plan graph as the drawing authority. SVG, schedules, findings and any future DXF are derived from the same snapshot. Start with one optional program/evidence specialist and one advisory layout critic. Run independent reads in parallel within the existing budget. The parent verifies the input identity before adopting a result.
- **Panda-agent reference.** Adopt its bounded delegation, ownership checks, request correlation, and settle-before-publish approach. The current local profile enables OpenCode delegation in `Panda-agent/src/agent/opencode-agent.ts:10–29` and bounds one native turn at lines 75–123. The guarded hosted profiles in `src/server/hosted-native-guard.mjs:8–20` have tighter tool access. The workspace uses Assistant UI and a custom event transport in `src/ui/workspace.tsx:159`. The Control Room has a distinct RAG graph in `src/control-room/rag-workflow.ts:38`. Reuse the architectural patterns and DATUMM's own lifecycle storage.
- **OpenCode and A2A.** Current OpenCode docs describe background child sessions with fresh context and reports to the parent. V2 puts permitted roles behind the `subagent` action and configures child permissions separately. DATUMM's hosted OpenCode canary pins `2.1.4` in `apps/domain-api/hosted/runtime/package.json:6`. Qualify its exact capabilities only if an isolated runner is later needed. A2A is a candidate boundary for an independently deployed specialist that needs discovery, an authenticated task lifecycle and artifacts. Internal roles can use the current specialist jobs. [OpenCode agents](https://opencode.ai/docs/agents/) · [OpenCode V2 migration](https://opencode.ai/docs/migrate-v1/) · [A2A specification](https://a2a-protocol.org/latest/specification/)
- **Plan Drafting MCP.** First validate direct calls against one typed contract for generate, read, check, preview edit and save revision. Add a narrow MCP adapter after the same operations work in web Plan. Authorize every operation against scope and the expected revision fingerprint. Enforce idempotent saves and separate preview from publication. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- **Revit tools.** Maintain a separate catalog for native reads, proposal preparation, approved execution and readback. Keep current document, user/device, exact plan revision, expiry and operation journal checks independent of the web editor. Start with the existing connector and qualify any later Revit MCP adapter against the same approval boundary.

## Drawing references

| Reference | What to evaluate |
| --- | --- |
| DATUMM's SVG renderer and edit engine | Primary implementation. Keep existing IDs, coordinates, validation, revision fingerprint and web/native compilation. |
| [floorplans](https://github.com/arturalkaim/floorplans) and [PlanCraft](https://github.com/pedroodb/plancraft) | Compare structured rooms and openings, scaled linework and explainable plan checks. Use representative plans to compare quality before adopting code. |
| [Maker.js](https://maker.js.org/) and [ezdxf](https://ezdxf.readthedocs.io/en/stable/howto/document.html) | Evaluate SVG and DXF export, drawing units and layers. A later DXF test must match the saved footprint, wall and opening coordinates, and scale after reopening. |
| [3D New Era AI](https://github.com/leandrodaf/3d-new-era-ai) | Rust desktop precedent for architect-facing MCP wall and room tools. Review tool semantics when the user's CAD Craft reference arrives. |
| [Graph2Plan](https://arxiv.org/abs/2004.13204) and [HouseDiffusion](https://shabani.me/housediffusion/) | Research baselines for generating alternatives from adjacency and other constraints. Benchmark only if the deterministic generator struggles with agreed layouts. Any generated candidate must pass the same geometry checks. |

### Upstream evaluation record

These MIT-licensed source snapshots inform the design. DATUMM keeps its existing graph and editing engine.

| Pinned source | Evaluation boundary |
| --- | --- |
| [OpenPlan3D room detection](https://github.com/laanlabs/openPlan3D/blob/771c9e1ad30bd1c3cc7584d6eca74deb2e14943d/src/lib/utils/roomDetection.ts) | Evaluate room closure and opening hosting. Any future adapter must explicitly convert centimetres in editable web input and metres in interchange input to DATUMM millimetres. Test 100 cm and 1 m both yield 1,000 mm. |
| [Architectural Concept Design](https://github.com/Mhrnqaruni/ai-agent-skill-architectural-concept-design/blob/93c3d79e296c1674136edfdf85ca67751c08e797/skills/architectural-concept-design/SKILL.md) and [react-planner](https://github.com/cvdlab/react-planner/blob/efa710e2840f55f4670ceff2c16384a7d43b42bb/src/models.js) | Compare brief clarification, derived reports and stable selection identities against the existing web workflow. |
| [ezdxf audit](https://github.com/mozman/ezdxf/blob/915e5adb84ef9d7315b2fa9014087ed5a39c74c2/src/ezdxf/audit.py) and [AutoCAD MCP](https://github.com/U-C4N/Autocad-MCP/blob/6f6a538255ca9f885232e845ac32f10b4433fe3e/backends/capability.py) | Milestone C evaluates independent reopening and backend capabilities against the selected revision. |
| [Revit MCP v1.0.0](https://github.com/mcp-servers-for-revit/mcp-servers-for-revit/releases/tag/v1.0.0) and [Revit Model MCP v2.1.0](https://github.com/sharafutdinovdi/revit-model-mcp/releases/tag/v2.1.0) | Published add-in archives cover 2020–2026 and 2022–2027 respectively. Milestone D must exercise the installed target year with the existing approval and readback contract before claiming compatibility. |

## Browser drafting milestones

This is the implementation order for the web-first drawing track. The original 14 IDs above remain the record of the harness work. Each milestone uses the exit check of its predecessor.

| Milestone | Existing phase and baseline | Missing behavior and acceptance |
| --- | --- | --- |
| A · One editable plan | Orders 1–3, W1, N1, N3, N4. The existing web Details panel submits targeted edits. The backend validates a plan graph and stores versioned candidates. | Submit the site brief in project A, clarify its footprint, draw three bedrooms, then move a shared wall with a hosted door. Read both room areas and the door location back from the new revision. Chat, schedule and SVG must describe that revision after reload. Open the old revision and verify its original values. Reject invalid and stale edits without changing the current version. Request A’s revision in project B through the server and verify that no geometry, report or citation is returned. |
| B · Alternatives and review | Order 4, N3 and A4. The existing specialist job runner binds work to a candidate. Depends on A. | Give each candidate a stable identity. Check envelope, counts, closure, overlaps, opening hosts and connectivity. Preserve sibling candidates when one changes. Cap repairs and show findings against the affected IDs. |
| C · CAD delivery | Extends the existing revision package. Depends on B and selection of an exact candidate revision. | Export SVG, DXF and schedule from one fingerprint. Reopen DXF independently and compare units, layers, endpoints and openings against the saved graph. |
| D · Approved Revit build | Order 5 and A4. Existing connector checks document identity and retains operation receipts. Depends on C. | A local adapter must reject a changed revision or document, prevent duplicate elements on retry and compare readback to the accepted graph. Real writes and target-year certification require a separate environment and approval. |

### Milestone A overview and goals

An architect should be able to reopen either side of a wall edit and see exactly what changed. A site dimension can describe land rather than a permitted building envelope. The first test therefore starts with “Design a single-storey 3BHK on a 20 × 30 m site.” Confirm the envelope before drafting. An explicitly confirmed building footprint skips this question. Capture the entrance, rooms and circulation, and label provisional dimensions for editing.

The saved graph owns element identities and millimetre coordinates. The browser draws the right-hand SVG from it. The room report and schedule must bind to the same version. A completed checklist item needs evidence from its successful step. Both chat and panel edits must validate against the version the architect saw. Runtime alternatives, export and Revit delivery follow this single-revision workflow.

### Local checkpoint · 21 November 2026

Web baseline `codex/phase-3b-retrieval` at `09ced25`. Domain API baseline `codex/agent-plan-revisions` at `4547efa`. The prior signed-in file test used [North](https://datumm-web.vercel.app/?task=91ae1f3f-77ec-5970-89c4-60ea445c76f1) and [South](https://datumm-web.vercel.app/?task=d7e30b13-c0a6-5c0f-99d9-478baefd1554). Milestone A's wall-edit and historical drawing scenario still requires local verification. EGM design gate: review the Milestone A overview before advancing the technical packet.

### Reproduced baseline and next slice

From the domain API directory run this baseline check:

```sh
uv run --frozen python -c "import brief_interpreter as b; x=b.build_brief([{'id':'original','provenance':'explicit','text':'Design a single-storey 3BHK on a 20 × 30 m site.'}]); print(x['dimensions'][0]['role'], x['unresolved'])"
uv run --frozen pytest -q test_plan_edits.py test_report_history.py
```

The first command returned `unknown ['dimension_role', 'entry', 'bathrooms']`. The role matcher and adjacent-dimension patterns in `brief_interpreter.py` omit “site”. The first slice should recognize the stated parcel, request the missing building envelope, preserve other unanswered questions, and skip this question for an explicit footprint. Verify the answer resumes the same task after reload.

The second command passed 30 tests. The HTTP edit fixture stubs the geometry engine. Real geometry coverage must drive `moveProgramWall`, save the result and read it back. The web edit request currently carries plan ID and version, and the API checks owner and fingerprint. The same-owner project boundary still needs an explicit server check. Report history scopes by owner and task. Neither these tests nor the historical signed-in PDF replay establish the full seven-step drawing scenario.

Both repository roots passed `lat check`. This checkpoint updates this roadmap, the original roadmap pointer and the web handoff. Application behavior is at the baseline above. The next design gate is approval of the overview, followed by technical readiness review of the site clarification and resume path.

### Milestone A · site clarification readiness review

The owner approved the overview. Three fresh-context EGM reviewers examined readiness, code paths and user-facing wording. Each found the original reload criterion too weak. This slice uses the same task ID and run ID before and after answering, reads the versioned question twice, submits a bare dimension pair and checks the saved receipt. Add the site measurement to the question explanation. Keep the prompt itself specific to the building footprint so versioned bare answers retain their meaning.

Use the standard Plan composer to submit “Design a single-storey 3BHK on a 20 × 30 m site.” Reload the pending task. Submit “12 × 18 m” plus answers to the other required items on that card. Reload again. The saved brief must contain a 20,000 × 30,000 mm parcel and a separate 12,000 × 18,000 mm footprint. The building footprint question must stay resolved. Site-specific jurisdiction or setback questions can remain open. An explicitly supplied building footprint should skip the footprint question. This local slice changes no approval or storage schema.

The parser and question copy live in backend `apps/domain-api/brief_interpreter.py`. `test_brief_receipts_regression.py` checks labels, negation, unsupplied dimensions, bare answers and explicit footprints. `test_tool_catalog.py::test_site_question_survives_reload_and_resumes_exact_run` drives the HTTP run read/reply and graph resume. Run `uv run --frozen pytest -q test_brief_receipts_regression.py test_tool_catalog.py::test_site_question_survives_reload_and_resumes_exact_run` from the domain API directory.

**Local result.** Codex browser control submitted the exact site brief through the normal Plan composer on localhost. Task `6c98ffa4-73d1-5f96-86d8-596286feca1d` retained the unanswered versioned card after reload. The reply supplied 12 × 18 m, South, two bathrooms and provisional exploration. After a second reload the task URL was unchanged, the transcript contained one matching reply and the active question form count was zero. The prior question remains readable as chat history. The test used a temporary local identity adapter, scripted model, in-memory Mongo fixture and graph checkpointer. This proves page reload within a running service. Process restart and plan geometry remain separate checks.

The focused command above passed 29 tests. Full `uv run --frozen pytest -q` passed 1,051 tests and 26 subtests with two skipped. Both roots passed `lat check`. Backend `npm run graph:update` refused to overwrite previously saved semantic nodes, and `npm run check:graph` still reports stale paths. Next, drive the confirmed brief into the real geometry engine and verify three bedrooms and matching saved SVG and room schedule.

### Milestone A · selected kitchen wall

This is the active local slice of A, building on W1, N1, N3 and N4. Start from one saved single-storey 3BHK with a confirmed 20,000 × 30,000 mm building footprint. The earlier site clarification remains valid for plot-only briefs. Keep the existing Ask, Plan and Build modes. A browser designer can work with Revit disconnected.

1. Open the project’s drawing, select its kitchen/dining boundary and enter “Move this wall 300 mm toward the dining room.” Capture project, task, candidate, level, selected wall, base revision and fingerprint at submission. Subsequent selection or viewport changes must leave the captured intent intact.
2. Resolve the target from adjacent room geometry. Use millimetres in model space. The saved IDs and room boundaries determine hosting and areas. Refuse unsupported legacy topology with a specific reason, preserving the original drawing.
3. Preview the original and proposed walls on the same canvas. Annotate the displacement and show both measured room areas. “Keep current” dismisses. “Apply change” saves once against the expected revision. A stale preview needs revalidation. Reports and reopen actions identify the exact revision.
4. Verify the positive path, keep, retry, invalid and stale offsets, independent project access, keyboard controls and reload. Show measured evidence for each room, the door and unaffected rooms. Save the operation outcome while treating cursor position as transient.

The canvas stays readable with Activity closed. Use a compact chat rail, focused question card, object-anchored working indicator, accessible Apply/Keep card and actionable findings. Mark “Saved” only after the API confirms publication. Use actual handoffs and checkpoints in later phases. [Chat rail](https://www.affectui.com/screens/agent-chat-rail) · [Decision card](https://www.affectui.com/components/decision-card) · [Agent cursors](https://www.affectui.com/components/agent-cursors) · [Approval card](https://www.affectui.com/components/approval-card) · [Findings](https://www.affectui.com/components/agent-findings) · [Handoff](https://www.affectui.com/components/agent-handoff) · [Live session](https://www.affectui.com/blocks/live-session) · [Checkpoints](https://www.affectui.com/components/agent-checkpoints)

One deterministic drafting operation is sufficient for this request. Restrict its execution to the saved candidate and use geometry validation before publishing. The existing renderer, scope checks and revision APIs remain the foundation. Direct dragging follows the selected-wall workflow. B owns independent layout alternatives, C owns DXF delivery, and D owns separately approved native construction. Broader 3D editing follows the 2D milestone.

#### Local implementation and verification

The Plan composer binds its current drawing and selection at submit. The server authorizes the owner, project, task, design brief, candidate, level and exact base fingerprint before asking the existing planner for one bounded wall move. The planner resolves its axis from the adjacent room rectangle. Its normal graph validator checks the result and opening host. Validated preview evidence binds the request to the proposed geometry. The immutable revision contains the operation receipt. Reopening the task projects receipts from storage. SVG linework, the canvas schedule and the displayed before/after areas use the corresponding graph revision. A cursor or preview disappears on reload.

| Fixture item | Original V1 | Saved V2 |
| --- | --- | --- |
| `wall-23`, level `l1` | X = 5,075 mm, Y = 75–10,075 mm | X = 5,375 mm, same endpoints in Y |
| Kitchen, gross area | 50 m² | 53 m² |
| Dining, gross area | 60 m² | 57 m² |
| `door-kitchen-dining` | 900 mm wide, 1,800 mm along its host | Same host, width and offset |
| Other seven rooms | Original IDs and rectangles | Unchanged |

The synthetic saved fixture is backend `apps/planner/fixtures/kitchen-dining-3bhk.json` (schema 3). The local browser ran the normal workspace and APIs with synthetic authentication, in-memory storage and a scripted initial response. The wall operation ran the compiled planner. Closed-plan V1/V2 legacy schemas lack stored movement constraints and are refused. Preserve those drawings. A future conversion requires the matching archived brief and a check that its unchanged geometry and openings reproduce the original fingerprint. The hosted Python reader supports through schema 3.

Codex browser control verified keyboard selection and Keep/Apply, retained V1 after dismissal, and reloaded the same saved chat with one V2 receipt. Both historical drawings reopened independently and showed the nine-row schedules above. At 125% zoom the canvas panned by 80 screen pixels while the overlay kept its original model coordinates. With reduced motion enabled, changing selection to the dining/living wall while validation ran preserved the submitted kitchen/dining wall in the preview. A 6,000 mm request was refused because a room would collapse. A second tab applying a stale preview received a conflict and successfully previewed the new base. A subsequent dismissed preview left the saved revision at V2. Focus moved to the saved revision heading on Apply and back to the composer on Keep. Local screenshots are under `artifacts/ux/kitchen-wall-2026-11-21/`.

The request uses the existing typed planner and task events, with no provider token stream, RAG lookup, Revit write or per-frame cursor updates. Responsiveness was exercised during an in-flight preview; token-stream performance was not benchmarked. Standalone legacy clients can still request an owner-scoped revision without passing project/task. The project workspace sends its scope, and a principal without access receives 404 for the drawing, package, preview and apply.

| Regression | Command |
| --- | --- |
| Deterministic geometry and reversed endpoints | From the backend root, `npm run build -w @datumm/planner`, then `node apps/planner/check-variable-cli.mjs` and `node apps/planner/check-findings.mjs` |
| Versioned API, retry and project isolation | From `apps/domain-api`, `uv run --frozen pytest -q test_plan_edits.py`; run `uv run --frozen pytest -q` for the full API |
| Web command binding, proxy and UI | From datumm-web with Node 24.18, `npm test`, `npm run typecheck`, `npm run build` |
| Knowledge links | From each repository root, `lat check` |

The first executable follow-up is direct shared-wall manipulation: bind a drag on the saved wall to the same server preview, approval and save path. Runtime alternatives, CAD export and native execution retain their existing B/C/D order.

**Review and release checkpoint.** EGM reviewers reproduced and independently rechecked two duplicate-Apply interleavings, a stale brief head, a cross-project read, keyboard focus loss and historical-view switching during a pending decision. Fixes bind replay to the reviewed geometry and committed receipt, check the current brief and selection, preserve preview identity across view switches, and route the room-report control to its exact drawing after hydration. Simultaneous identical Apply calls returned the same V2 receipt, including when one request paused between publishing the brief and publishing the plan.

Final local checks passed: 1,052 API tests and 26 subtests (two unrelated PDF/OCR tests skipped for missing local executables), 1,085 web tests, TypeScript, the web production build, all 22 runtime boundary checks on a local build without account credentials, the planner CLI and 51 findings cases. Both repositories passed `lat check` and `git diff --check`. Backend Graphify freshness remains an inherited failure: the update refuses to discard saved semantic nodes. This slice is locally verified. Production still reflects the earlier release.

Local implementation files: planner `plan-edits.ts`, its CLI regression and fixture; API `plan_edits.py`, `plan_versions.py`, `task_controller.py`, `variable_api.py` and `test_plan_edits.py`; web workspace, conversation, canvas, wall-change hook/card/overlay, edit helpers, proxy and regression tests. Documentation lives in this roadmap, the handoff, component/library maps and planning knowledge pages. The local seeded workspace starts at V1 for another trial; test storage lasts for the running process.

#### Milestone A · direct wall dragging

The designer can start a wall preview directly from a shared boundary on the current working floor plan. Capture the task, project, drawing revision, level and wall at pointer-down. Convert pointer displacement into the model axis perpendicular to the wall and express the result in millimetres toward one of its two rooms. An ordinary click keeps its selection behavior. Cancellation, navigation, and switching revisions discard an unfinished gesture.

Releasing the pointer requests the existing validated preview. Apply change saves one revision. Keep current preserves the drawing. The selected-wall command remains the keyboard equivalent. Verify the confirmed 3BHK kitchen wall at different zoom levels, dismiss and apply, then reopen V1 and V2 after reload. This extends the existing local wall-edit scope and preserves the B/C/D milestone order.

Readiness criteria: bind the existing operation ID, brief, project/task, plan ID/version/fingerprint, level and wall when the pointer goes down. Convert both screen points through the drawing transform, including the SVG Y direction; measure perpendicular displacement toward the adjacent room independent of endpoint order. Verify clicks, cancellation and pinch produce zero edits. Release should emit one preview, and only Apply can publish. Test at fit and zoom after pan, compare original X 5,075 to X 5,375 mm, and verify both historical fingerprints and area reports after reload.

The canvas shows a local ghost in 100 mm steps. Sending one request on release avoids repeated server validation during pointer movement and lets the designer cancel an unfinished gesture. The Plan chat command remains available for exact distances. Direct dragging supports straight horizontal or vertical shared walls on the current Working 2D drawing.

The [synthetic 3BHK browser fixture](http://localhost:3001/?task=6ce5de5c-2200-5120-9c3a-0662e245b539) reproduced the same 300 mm preview at fit and after zoom and pan. Keep current left the drawing at Version 1. Apply created Version 2. After reload, the chat opened the Version 1 wall at X 5,075 mm and the Version 2 wall at X 5,375 mm. The room schedules showed Kitchen 50 to 53 m² and Dining 60 to 57 m². Dragging the retained Version 1 reference produced no preview. The API regression verifies door hosting, stale and invalid edit rejection, single-revision retries and synthetic cross-project denial.

The direct-drag regressions are in `tests/output-canvas-interactions.test.mjs` and `tests/wall-change.test.mjs`. All 1,088 web tests, the production build with TypeScript, and 22 runtime smoke checks passed. The domain API wall-edit suite passed all 26 checks. Both repositories passed `lat check`. The existing backend Graphify refresh still refuses to overwrite saved semantic nodes. The browser fixture stores synthetic changes for the life of the local server process.

### Milestone B · alternatives and review

Generate distinct saved alternatives from the confirmed 20 × 30 m 3BHK brief. Review findings against the exact candidate revision. An edit creates one new revision of the chosen candidate. Returning to the alternatives after reload shows the refreshed revision and the original siblings.

Reuse the deterministic planner, bounded recommendations and repair loop, saved concept artifacts, alternative selector, Checks and Review. The layout and findings interactions follow the existing Agent Chat Rail and Agent Findings references. Keyboard users can select candidates and open findings on the same controls. Narrow layouts use the existing Review pane. Loading and failed reads must never show the previous candidate's checks as current.

Review the generation, selection and edit contracts before changing them. Keep the brief, candidate IDs, version and fingerprint explicit. Preserve earlier artifact links. Test a generated 3BHK with distinct candidates, compare findings and drawings by candidate, apply one valid wall edit, reload, and compare each sibling's revision and geometry to its original. Rollback is the local Milestone B code diff. Saved revisions remain in their existing storage format.

**Local result.** The normal Plan workflow in the [synthetic 3BHK workspace](http://localhost:3002/?task=54067c2c-9134-51d0-9afd-755407eb0d17) generated three distinct 20 × 30 m designs. Each had three bedrooms, two bathrooms and a hosted kitchen–dining door. The fixture supplied the design tool inputs through a scripted model decision. The planner, findings, drawing reads and revision writes ran through the real local services.

| Concept | Before | After reload | Blocking findings | Advice notes |
| --- | --- | --- | --- | --- |
| 1 | V1 · `229b3784166e` | V2 · `e69b1a87764f` | 0 | 5 |
| 2 | V1 · `6efe9d0a5a6f` | V1 · `6efe9d0a5a6f` | 0 | 8 |
| 3 | V1 · `0804514e160d` | V1 · `0804514e160d` | 0 | 5 |

In the Codex browser, keyboard inspection of Concept 2 loaded its eight advice notes. Showing the entrance-door finding focused the drawing. Dragging Concept 1's wall 300 mm toward Dining moved its Y coordinate from 5,276 to 5,576 mm, with the door still hosted. Kitchen increased from 32.8599 to 34.7553 m² and Dining decreased from 37.6426 to 35.7472 m². Both siblings' fingerprints, drawing hashes, room schedules and findings matched their originals. Each sibling could become working, and returning to Concept 1 restored V2 after a second reload. Concept 1 V1 still returned its original drawing and report.

Implementation lives in the planner's program search, the domain API's brief and plan versioning and task projection, and the web Review pane. The verification passed 1,089 web tests, the TypeScript production build, 22 smoke checks, 1,052 domain API tests and 26 subtests. Two local OCR tests were skipped. The planner CLI, findings, scene and desktop design checks passed. The backend Graphify refresh still refuses to discard existing semantic nodes, and the planner import check needs the pinned donor checkout. Test data lasts for the local server process.

Milestone C begins with one exact candidate fingerprint for SVG, DXF and the room schedule, then independently reopens the DXF to compare units and geometry.

### Milestone C · CAD delivery

From the revision package, download a ZIP of the drawing SVG, model-space DXF and room schedule CSV. Resolve the project, task, candidate, version and fingerprint together, including a retained historical revision. A scope or fingerprint mismatch must stop the download.

Reuse the existing authenticated proxy, saved drawing renderer and revision package page. The domain API packages verified geometry, and the planner exports millimetre coordinates, layers and hosted opening spans. Exercise the 20 × 30 m 3BHK and independently reopen its DXF to compare geometry with the stored graph. This local phase ends at CAD delivery. The next milestone covers separately approved Revit construction.

**Local result, 23 November.** On a fresh synthetic 20 × 30 m 3BHK, Concept 1 V1 and its 300 mm kitchen-wall edit V2 each exported a version-bound SVG, DXF and room schedule. Independent ezdxf readback matched the saved geometry on both revisions, including the 20,000 × 30,000 mm footprint, 28 walls and 18 openings. The Codex browser downloaded V2 and its three files matched the independently checked archive byte for byte. [Original ZIP](../../artifacts/ux/milestone-c/3bhk-concept-1-v1.zip) · [Edited ZIP](../../artifacts/ux/milestone-c/3bhk-concept-1-v2.zip). Delivery currently supports straight, rectilinear V3 plans. Milestone D starts with an accepted revision and an identified Revit test document.

### Milestone D · approved Revit build

Build one accepted browser revision in an identified Revit test document, then read the geometry back independently. Never write to `new2.rvt`. Use a new test document.

**Existing path.** Two traces on 23 November confirmed this path. Web Accept selects the exact plan revision and sends `accept_plan`. The task stores `acceptance.plan` with brief, plan, version and fingerprint. `prepare_build` requires Build mode, an acceptance equal to the current plan, and a placement (session, document, revision, level, view). It hands the selection binding to `create_execution`, which rechecks it. The planner's `bindVariableGraph` refuses a catalog whose document or revision differs from the placement. The desktop `NativeBuild` path then runs a rollback preflight, takes owner approval on the exact proposal (ID, approval hash, document, revision, expiry), journals one operation ID before apply, and reconciles instead of replaying. `verifyCommitted` and `present_build` compare the readback.

**Gap closed locally.** No backend test exercised `accept_plan` or `prepare_build`. Backend `apps/domain-api/test_build_acceptance.py` now drives the task command entry with the real planner. The test runs this sequence:

1. Accept V1.
2. Move the kitchen wall 300 mm, which creates V2.
3. Prepare is refused: "Accept the exact current plan".
4. Re-accepting V1 is refused.
5. Accept V2; preparing without placement is refused.
6. Prepare V2 once. The binding is V2 and carries the placement; the old selection revision and V1 no longer match.
7. A retried key returns the same receipt, and a new prepare is refused while the first is active.

One execution was created. V1 stays readable. The test and the wall-edit suite passed: 27 tests.

**Offline compile.** Binding the schema-3 kitchen/dining 3BHK to a synthetic mm catalog produced these operations:

- 28 walls at 150 mm thick and 3,000 mm high;
- 1 floor;
- 10 doors at 900 × 2,100 mm;
- 8 windows at 900 × 1,200 mm;
- 9 rooms.

The 28 walls and 18 openings match the Milestone C DXF. A catalog one revision ahead was refused.

**Not verified.** No native write, Revit readback or installed-year compatibility check has run. On 23 November Revit was not running. The latest bridge state files (plugin 4.8.2, Revit 2026) all report `handshakeReady: false`, and writes through that state are unproven. The browser accept-to-reload pass and the full test suites were not rerun for this slice.

**Next.** Open Revit 2026 on a new metric test document with the DATUMM desktop connected. Accept one revision in the browser and prepare Build. Show the owner the exact candidate, version, fingerprint, document and operations, and approve only after that. Then compare the readback footprint, walls and hosted openings to the accepted graph.

#### Browser pass before native build · 23 November

This pass used the built-in Claude browser on the current web source, copied to a local fixture on port 3003 with stub sign-in. The backend was the running local Milestone B/C fixture on port 8766: in-memory storage, a scripted model and the real planner. Task `54067c2c-9134-51d0-9afd-755407eb0d17`.

| Step | Result |
| --- | --- |
| Open saved 3BHK | Concept 1 V2 drawing, room labels, dimensions, three alternatives with advice counts, and the 300 mm wall receipt all loaded. |
| Review gate | Accept stayed disabled until Review was opened, for V2 and again for V3. |
| Canvas comment | A comment on Living was saved locally with its anchor "Living · 2D · Version 2" and added to the composer as "Annotation 1". The draft survived reload. |
| Send annotation | **Bug, fixed.** Every annotation on an agent plan was refused as "older or unavailable edit target", because the check only read the legacy design record. The new `annotationRoom` helper in `src/lib/plan-edits.mjs` also accepts the exact open drawing, and there is a test for it. After the fix, the message reached the backend with plan, version, room and anchor. The scripted fixture model cannot interpret it: it re-ran create design, which the planner refused safely ("selected concept changed"). V2 was unchanged. |
| Manual rename | Living became Family Lounge through Properties, creating V3 (`fc06592a64a1`, parent 2). The graph and SVG both changed. V1 and V2 were unchanged. |
| Accept and reload | V3 was accepted. After reload, the acceptance and the current plan were both V3 `fc06592a64a1`, the chat showed "Plan accepted · Version 3" and findings remained for all three alternatives. |
| Build hand-off | Switch to Build opened "Build this plan in Revit" with the accepted V3. Placement was disabled: "Revit is not connected". No proposal or write was made. |
| CAD export | The V3 delivery ZIP returned 200. A V2 fingerprint against V3 returned 409. |
| 3D view | The cutaway rendered and returned to 2D. |

Not covered: real-model interpretation of annotations and a fresh brief through clarification. Both need a provider; the fixture only scripts the first design. A `GET runs/undefined` 404 appeared once, after a hot reload. Task reads now skip a missing id, and the Build dialog now says "Concept 1 · Version 3" to match the chat. Commit `e9f82ef` holds these two fixes and the annotation fix on their own; the other milestone work in the same files stays uncommitted.
