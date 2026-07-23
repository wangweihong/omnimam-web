# Project Handoff

## Current project goal

Keep OmniMAM Web aligned with the released SSOT and present Task Center system resource names using the server-projected multilingual name catalog.

## Completed in this session

1. Replaced frontend Task Center name inference based on function refs, system keys, reconcile refs, or creator metadata with locale selection from the released `name_i18n` fields.
2. Applied localized names to Task Center lists, resource details, owner/retry/root summaries, schedule sources and targets, DAG task rows, and exact timeline rows.
3. Preserved the original `name` fallback for user-defined resources, legacy records, and missing locale entries.
4. Updated the Task Center mock and generated client types for the released multilingual-name projections.
5. Removed obsolete frontend-maintained system-name mappings and their locale entries.
6. Added coverage for Chinese locale rendering and custom-name preservation across Task Center pages and DAG observability components.

## Files added or modified

- `docs/HANDOFF.md`
- `docs/task-center-dag-run-detail-frontend-redesign.md`
- `web/scripts/task-center-mock.ts`
- `web/src/components/ui/dag-run-observability.tsx`
- `web/src/components/ui/dag-run-observability.test.tsx`
- `web/src/components/ui/dag-run-workbench.tsx`
- `web/src/components/ui/dag-run-workbench.test.tsx`
- `web/src/i18n/index.ts`
- `web/src/i18n/index.test.ts`
- `web/src/i18n/locales/en-US/common.json`
- `web/src/i18n/locales/zh-CN/common.json`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/shared/api/generated/task-center-client.ts`
- `web/tsconfig.tsbuildinfo`

## Key architectural and design decisions

- The server owns system-name identification and translations. Web only chooses the current locale from `name_i18n` and falls back to `name`.
- Web does not infer whether a name is system-generated from identifiers or text, preventing accidental translation of user-defined names.
- One-hop summaries use their own released multilingual-name fields, avoiding additional detail requests.

## API, schema, and configuration changes

- The generated Task Center client includes `LocalizedName` and released `name_i18n` projections for task resources, templates, timeline rows, schedule sources, owners, and targets.
- No new API paths, permissions, error codes, business states, dependencies, or runtime configuration were introduced.
- The repository remains pinned to released `spec-v1.7.4`, which includes the Task Center `spec-v1.7.3` contract.

## Verification results

- `npm run typecheck`: passed.
- Targeted Vitest run: passed, 4 files and 22 tests.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `git diff --check`: passed before the handoff update.

## Outstanding tasks

1. Verify localized system names against a real backend response in both supported locales when the environment is available.
2. Add browser-level coverage only if the Task Center real-backend test suite is expanded.

## Known issues and risks

- Older backend records without `name_i18n` intentionally display their original `name`.
- Application Platform's AtomicTask summary contract does not expose `name_i18n`; that view now displays the server-provided `name` without frontend inference.

## Recommended next task

Run the authenticated Task Center flow against the current backend and verify list, detail, DAG timeline, schedule-source, and owner-summary names while switching between Chinese and English.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
