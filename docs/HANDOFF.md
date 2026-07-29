# Project Handoff

## Current project goal

Commit the current local uncommitted OmniMAM Web changes as one coherent local checkpoint.

## Completed work in this session

1. Reviewed the working tree and confirmed modified and untracked files across Asset Library, Task Center, Web rules, dependency metadata, and handoff documentation.
2. Prepared this handoff refresh so the repository state can be understood from `docs/HANDOFF.md` after the commit.
3. Preserved all existing local code changes and documentation changes for staging and commit.

## Files modified

- `docs/HANDOFF.md`
- `docs/AGENTS.md.bk`
- `web/AGENTS.md`
- `web/package.json`
- `web/package-lock.json`
- `web/tsconfig.tsbuildinfo`
- `web/src/App.tsx`
- `web/src/pages/Assets.tsx`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/components/ui/asset-markdown.ts`
- `web/src/components/ui/asset-markdown.test.ts`
- `web/src/components/ui/asset-markdown-editor.tsx`
- `web/src/components/ui/asset-markdown-workspace.tsx`
- `web/src/components/ui/asset-markdown-workspace.test.tsx`
- `web/src/components/ui/asset-upload-queue.tsx`
- `web/src/components/ui/asset-upload-queue.test.ts`
- `web/src/components/ui/asset-viewer.tsx`
- `web/src/components/ui/asset-viewer.test.tsx`
- `web/src/components/ui/dag-run-observability.tsx`
- `web/src/components/ui/dag-run-observability.test.tsx`
- `web/src/components/ui/dag-run-workbench.tsx`
- `web/src/components/ui/dag-run-workbench.test.tsx`
- `web/src/components/ui/index.ts`
- `web/src/components/ui/task-schedule-detail.tsx`
- `web/src/i18n/locales/en-US/asset-library.json`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/src/styles/components.css`

## Key architectural and design decisions

- Asset Library work adds Markdown-oriented UI modules, tests, i18n strings, and styling while keeping exports centralized through `web/src/components/ui/index.ts`.
- Task Center list presentation keeps resource IDs out of persistent auxiliary rows and uses accessible Tooltip-based context where auxiliary information is still needed.
- Web implementation rules now explicitly prohibit visible list subtitles, descriptions, auxiliary rows, and ID-like filler in scanned list surfaces.
- The repository's existing local changes are being committed together; no API contract, schema, or permission changes were introduced by this commit step.

## API, schema, or configuration changes

- `web/package.json` and `web/package-lock.json` changed, indicating frontend dependency or script metadata updates.
- No SSOT API, schema, permission, error-code, or business-state changes were made as part of this commit step.

## Verification completed

- Working tree status and diff summary were reviewed before staging.
- Earlier local verification recorded for the Task Center work:
  - targeted Task Center and DAG tests passed;
  - `npm run typecheck` passed;
  - `npm run check:i18n` passed;
  - `git diff --check` passed.

## Remaining work

- Create the local git commit for all current uncommitted files.

## Known issues and risks

- Current branch `master` is already ahead of `origin/master` by 3 commits before this new commit.
- `docs/AGENTS.md.bk` is an untracked backup-style file and will be included because the request is to commit local uncommitted code.
- Asset Library changes were not re-tested in this commit-only session.

## Recommended next task

Review the new local commit and decide whether to push the accumulated `master` commits to `origin/master`.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
