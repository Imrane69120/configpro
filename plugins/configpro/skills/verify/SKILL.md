---
name: verify
description: Prove real behavior through current UI, API or CLI evidence. Use when asked to verify, prove, check or demonstrate a change, a fix or a result, for end-to-end checks, or when a claim of done is not proven yet.
argument-hint: "<thing to verify or expected outcome>"
---

# Verify

## Outcome

Prove the exact claim through the real user surface. Return `PASS` only with
current observable evidence, `FAIL` when a required behavior is demonstrably
violated, and `NOT PROVEN` when evidence remains missing or ambiguous.
All three are valid terminal verdicts; missing authority can prevent proof
without establishing a product defect.

Verification is a completion gate, not permission to broaden the task.

Prove the explicit `/verify` argument; when absent, prove the latest user
request. Once invoked, verification stays active for the rest of the
conversation: any later change invalidates the affected proof, so rerun the
affected rows and replace their evidence before claiming done again.

UI critique and real behavior are distinct claims: add a visual
critique only when the request or an unresolved risk needs it.

## Default Contract

- Calibrate verification depth internally; do not ask the user to choose a mode.
- Verify only behavior affected by the claim or change and its directly implied
  regression paths.
- Reuse fresh tests, builds, CI, screenshots, and state reads from the exact
  diff, SHA, deployment, and environment. Do not rerun unchanged evidence.
- Exercise the intended runtime through the same surface a user uses.
- Capture materially distinct observable states, not every mechanical click.
- Inspect relevant console errors, page errors, failed requests, crashes, and
  authoritative state.
- Never infer success from code inspection, typecheck, tests, mocks, HTTP 200,
  or confidence alone.
- Never trigger a deployment, migration, payment, message, provider write, or
  other external effect unless it was separately and explicitly authorized.

## Calibrate the Proof Budget

Choose the smallest tier that can honestly prove the claim:

| Risk | Typical scope | Evidence budget |
|---|---|---|
| Routine | Local UI, bounded CLI/API, low-risk fix | One real happy path plus one directly relevant regression; usually 2–4 visual captures |
| Important | Production UI, persistence, authenticated flow, release smoke | Affected end-to-end path, authoritative read-back, relevant failure check; usually 3–6 captures |
| Critical | Authz, tenant isolation, payment, destructive behavior, migration, external send, security boundary | Explicit acceptance matrix for affected critical paths; stop before any unauthorized effect |

Do not turn a routine claim into a full-product audit. Do not weaken a critical
claim to meet a time target.

Use at most two executions of an affected real flow by default:

1. initial proof attempt;
2. one re-run only after a minimal correction to the original defect, when
   writes were already authorized.

If the second execution fails, evidence remains contradictory, or a distinct
defect blocks a required criterion, stop with `FAIL` or `NOT PROVEN` according
to the evidence contract below. Record unrelated
defects separately; they do not invalidate an otherwise proven narrow claim.
Continue beyond this budget only when
the user explicitly requests exhaustive continuation.

## Define the Claim

Before interacting with the runtime, state briefly:

- behavior to prove;
- exact environment, SHA or build when relevant;
- starting state, account, role, fixture, or data;
- affected happy path and directly implied regression behavior;
- observable result and authoritative read-back;
- external effects that remain forbidden.

When work was just completed, use the original request and actual diff. Do not
silently expand verification to adjacent features.

## Load Project Rules

Read only the instructions required for this verification, in order:

1. nearest `CLAUDE.md` and relevant `.claude/rules/` files;
2. `AGENTS.md` when present;
3. relevant README, package scripts, tests, and launch configuration.

Check whether the correct runtime is already available before starting,
restarting, stopping, installing, or deploying anything.

## Build a Compact Proof Matrix

Create one row per materially distinct observable state:

| ID | Acceptance criterion | Real action | Expected observable result | Required evidence | Status |
|---|---|---|---|---|---|
| F01 | AC1 | ... | ... | screenshot/state read | NOT PROVEN |

Include the initial state, the meaningful result of each affected user action,
the final state, and only the negative or persistence paths implied by the
claim. Do not create rows for navigation mechanics that add no evidence.

## Preflight External Effects

Before an authorized test that sends, writes to a provider, runs a scheduled job
or deploys:

1. Read the real guards in their real order from the saved and running state,
   never from code defaults: account, time window, read-only mode, approval,
   quota, scheduler state.
2. Report the first blocking reason before you act. A result such as `sent=0`
   or `skipped` comes from a guard: find it, never retry blind.
3. Allow one bounded attempt, then restore any value you changed and read it
   back.

## Exercise the Real Flow

For each row:

1. establish the documented starting state;
2. perform the real user action;
3. wait for and inspect its result;
4. inspect relevant errors and failed requests;
5. capture the evidence immediately;
6. record route or command, observed result, timestamp, environment, and
   absolute artifact path;
7. mark `PASS` only when the artifact proves the row.

### Web and visual apps

- Use a test browser, never the user's personal browser or a production
  account. The chrome-devtools MCP is the default: open your own page with
  `new_page`, then pass its page id to every call.
- Size the real window with `resize_page` (width and height), then read back
  `innerWidth` and `innerHeight`. Do not use `emulate` alone: it draws a small
  frame inside a large window.
- Default sizes: 390x664 for a phone, 1440x787 for a laptop. Add others only
  when responsive behavior is part of the claim.
- Verify the signed-in account before exercising the claim.
- Capture each materially different state needed to understand the proof,
  read every capture back yourself before using it, and give its path.
- Read back overflow geometry: no horizontal scroll, no cut text.
- For a motion or transition claim, prove the movement itself: sample the
  element on every painted frame and count distinct positions (a glide shows
  many, a jump shows one). Check `document.visibilityState` is `visible`
  first: background tabs drop to about one frame per second. Reduced motion
  then proves itself as a single position.
- Inspect relevant console errors and failed requests.
- Reset temporary overrides and close the pages you opened.

### CLI, API, and background behavior

- Run the exact user-facing command or request.
- Preserve stdout, stderr, exit code, response, and relevant logs.
- Read back durable state from the authoritative surface; an accepted or queued
  response is not proof of completion.
- Capture terminal evidence only for materially relevant non-visual steps.

## Handle Failure Without Scope Drift

If verification fails:

1. identify the shortest evidence path to the root cause;
2. distinguish the original defect from a new, separate defect;
3. when verification is read-only, do not fix anything;
4. when writes were already authorized, permit one minimal correction cycle
   only for the original defect;
5. invalidate and replace only evidence affected by that correction;
6. stop on a distinct defect blocking required proof, missing authority, unavailable dependency,
   ambiguous production identity, or exhausted proof budget.

Never open a second feature, deploy again, migrate, or replay an external effect
merely to turn `FAIL` or `NOT PROVEN` into `PASS`.

## Evaluate the Gate

For each criterion distinguish PASS (current evidence meets it), FAIL (observed
behavior contradicts it), and NOT PROVEN (evidence is missing or ambiguous).
A failed tool or unavailable account does not prove a product defect. A stale
capture, failed response or an agent's assertion alone is not a successful result.
An empty dataset can be valid only when the successful query, intended filters,
account and authoritative response establish that zero is the actual result.
Check material alternative explanations before reporting a bug; keep supported
risks visible even when unavailable runtime prevents confirmation.

Keep proof layers distinct: local or static checks, provider read-back,
deployed or public artifacts, and authenticated live behavior. A lower layer
never proves a higher one; name the layer each row reached.

Return `PASS` only when every matrix row passes, every required artifact is
current, authoritative read-backs agree, and no observed error invalidates the
claim.

If any required criterion is demonstrably violated, return `FAIL`; keep other
unknown criteria visible. If no failure is established but required evidence
is missing or ambiguous, return `NOT PROVEN`. For either negative verdict include:

- the exact failed or missing criterion;
- whether the criterion is FAIL or NOT PROVEN, without conflating the two;
- evidence already obtained;
- whether the blocker is the original defect or a distinct defect;
- the smallest recommended next task;
- the precise authority required, if any.

All three verdicts terminate the verification. Do not keep a task alive merely
because the verdict is negative.

## Report

Lead with the verdict and keep the report proportional:

```markdown
## Proof of Functionality

**Claim:** ...
**Environment:** ...

| Step | AC | Action | Observed result | Evidence | Status |
|---|---|---|---|---|---|
| F01 | AC1 | ... | ... | `captures/F01.png` | PASS |

### Evidence

![F01 - Result](captures/F01.png)

### Runtime checks

- Relevant console/page errors: ...
- Relevant failed requests: ...
- Authoritative read-back: ...

**Proof Gate:** PASS | FAIL | NOT PROVEN
```

A visual `PASS` without a current capture, read back and linked by its path,
is invalid. A negative verdict
that precisely exposes a real defect is a successful verification outcome.
