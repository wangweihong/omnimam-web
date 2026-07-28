# Project Handoff

## Current project goal

Finish the Application workflow end to end: template-to-application creation must not expose JSON, and completed ApplicationRuns must remain discoverable with current task status and artifacts.

## Completed work in this session

1. Simplified template-to-application creation by deriving input/output schemas from the published template contract and removing three JSON editors.
2. Added a reusable input/output contract summary, request adapter, tests, bilingual copy, and overflow-safe styles.
3. Diagnosed the missing run data against real ApplicationRun `5f3d2f31-015a-4fc2-af9c-460048e3e03d` and its successful AtomicTask.
4. Published and pinned `spec-v1.7.13`, then regenerated the Application Platform client.
5. Application detail now loads the latest 20 durable runs through `list_application_runs` alongside the application and versions.
6. Run rows prefer `atomic_task.status` over the stored projection when the current task summary is available.

## Files added

- `web/src/components/ui/application-version-contract-summary.tsx`
- `web/src/shared/application-template-contract.ts`
- `web/src/shared/application-template-contract.test.ts`

## Files modified

- `SSOT_VERSION`, `ssot`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/shared/api/generated/application-platform-client.ts`
- `web/src/styles/components.css`
- `web/src/i18n/locales/zh-CN/application-platform.json`
- `web/src/i18n/locales/en-US/application-platform.json`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key architectural and design decisions

- ApplicationVersion request fields remain unchanged; contract JSON is derived by code instead of authored by users.
- ApplicationRun history is read only from Application Platform's durable list endpoint, never reconstructed from Task Center.
- The server returns AtomicTask summaries and Artifact references in the run projection; visible status uses the current AtomicTask summary when present.
- Untracked `docs/AGENTS.md.bk` predates this work and remains untouched.

## API, schema, or configuration changes

- SSOT updated to released `spec-v1.7.13` (`52fae755aaaefefec09f4cad33e429e998bf1edc`).
- Generated client adds `list_application_runs` for `GET /api/v1/applications/{application_id}/runs`.
- No Web dependency or runtime configuration change.

## Verification completed

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- Full frontend suite: 35 files, 152/152 tests passed.
- `npm run build`: passed; rebuilt and deployed `frontend:runfix` on port 9990.
- Backend historical repair confirmed the real run now has `SUCCESS`, output values, and a registered image Artifact.
- The prior template dialog browser check passed on port 5173; JSON fields are absent.

## Remaining work

- Reload the Application detail in the in-app browser and visually confirm the repaired historical row and Artifact summary.
- Execute one new ComfyUI ApplicationRun to verify the live completion observer path.

## Known issues and risks

- Provider mock templates with only `fields` still use conservative optional string schemas.
- The production build retains its existing chunk-size warning.
- Backend terminal observer failures after AtomicTask commit need a future durable retry/outbox design.

## Recommended next task

Build and redeploy all three local images, then verify a new ApplicationRun end to end on `http://127.0.0.1:9990`.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
