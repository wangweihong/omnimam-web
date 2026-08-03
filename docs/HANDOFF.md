# Handoff

## Current Goal And Status

- Goal: use `demo/omnimam_appstudio_infrastructure_agent.html` as the sole visual source for the SSOT v1.12.0 Infrastructure, Agent, AppStudio, and related Task Center Web implementation.
- Status: complete for the released Web scope.
- SSOT: `spec-v1.12.0`, submodule commit `6da35fb4b05c9652c9fe6b2e01f6cf48f858da48`; `SSOT_VERSION` matches the checked-out submodule.
- Agent/AppStudio behavior and contracts come from the cumulative released `spec-v1.10.0` S1/S2. v1.12.0 adds Workflow Canvas bounded-loop compilation and Task Center static DAG execution semantics.

## Work Completed In This Session

- Read `skills/ssot-product-workflow/SKILL.md`, `web/AGENTS.md`, Global/Context navigation, the released Agent/AppStudio S1/S2, Task Center v1.12.0 changes, and the visual HTML.
- Updated the `ssot` submodule and `SSOT_VERSION` from `spec-v1.11.0` to `spec-v1.12.0`.
- Added reproducible Agent and AppStudio OpenAPI client generation and generated both clients.
- Added the `/studio` navigation domain with Infrastructure, Agent, and AppStudio submodules.
- Implemented Infrastructure using only released `AgentRuntimeProvider`, Agent runtime summaries, Studio preview/release summaries, and controlled provider reconciliation.
- Implemented Agent list cards, filters, pagination, create flow, Coding Agent StudioWorkspace selector, detail, runtime actions, Session creation, Invocation submission/cancellation, and Task Center links.
- Implemented AppStudio project cards, filters, pagination, project detail, workspace/preview summary, preview checks, source snapshots, Build and Release tables, Build cancellation, endpoints, and Task Center links.
- Extended `DomainHero` with the prototype's optional four-metric layout and added responsive two-column mobile metrics.
- Added Chinese/English Agent, AppStudio, and Infrastructure namespaces.
- Added Task Center AtomicTask detail fields for v1.12.0 `node_key` and stable static-expansion `child_key`.
- Added regression tests for the three new domain pages and Task Center expansion-key visibility.

## Current In-Progress Work

- None.
- Last successful action: regenerated both clients and passed final type, i18n, lint/style, full test, build, list contract, SSOT pin, diff, and browser checks.

## Files Added

- `web/scripts/generate-agent-client.mjs`
- `web/scripts/generate-appstudio-client.mjs`
- `web/src/shared/api/generated/agent-client.ts`
- `web/src/shared/api/generated/appstudio-client.ts`
- `web/src/components/ui/studio-domains.tsx`
- `web/src/components/ui/studio-domains.module.css`
- `web/src/components/ui/studio-domains.test.tsx`
- `web/src/i18n/locales/{zh-CN,en-US}/{agent,appstudio,infrastructure}.json`

## Files Modified

- `SSOT_VERSION`
- `ssot` submodule pin
- `web/package.json`
- `web/src/App.tsx`
- `web/src/components/ui/domain-hero.tsx`
- `web/src/components/ui/domain-hero.module.css`
- `web/src/components/ui/index.ts`
- `web/src/i18n/index.ts`
- `web/src/i18n/types.ts`
- `web/src/i18n/locales/{zh-CN,en-US}/common.json`
- `web/src/i18n/locales/{zh-CN,en-US}/task-center.json`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/shared/index.ts`
- `web/src/shared/query-keys.ts`
- `web/tsconfig.tsbuildinfo`
- `docs/HANDOFF.md`

## Key Decisions

- The HTML is the visual authority; released S1/S2 remain the authority for business objects, states, permissions, fields, and actions.
- Infrastructure is not a standalone released domain. The page is a bounded projection of Agent/AppStudio runtime facts and does not invent node, secret, provider-private, or generic runtime APIs.
- Agent/AppStudio runtime and business states remain separate. Task Center owns execution, retry, cancellation, timeout, and expanded AtomicTask status.
- AppStudio project creation remains disabled because `StudioApplicationCreateRequest.template_id` is required but the released contract has no template discovery operation. A manual template-ID input or fake template catalog was not added.
- Coding Agent creation uses a StudioApplication/StudioWorkspace resource selector; raw Workspace IDs are not exposed as user input.

## API, Schema, Dependencies, And Configuration

- Added no API path, request/response field, error code, permission code, business state, schema, or dependency.
- Added generated clients for all released Agent and AppStudio OpenAPI operations.
- Added package scripts `generate:agent-client` and `generate:appstudio-client`; `generate:clients` now includes both.
- No runtime configuration changed.

## Verification

- `npm run typecheck`: passed.
- `npm run check:i18n`: passed for 13 namespaces and 2 locales.
- `npm run lint`: passed, including style governance and no style-audit increase.
- `npm test -- --run`: passed, 78 files / 337 tests.
- `npm run build`: passed; the existing large-chunk warning remains.
- `npm run check:list-table-contract`: passed for 181 source files and the built CSS.
- Client regeneration and `git diff --check`: passed.
- Browser desktop `1280x720`: Infrastructure, Agent, and AppStudio rendered nonblank with the prototype-derived shell/Hero; horizontal overflow was `0`.
- Browser mobile `390x844`: all three pages had horizontal overflow `0`; Hero metrics stayed 2x2 and exposed the next section in the first viewport; Agent toolbar wrapped without overlap.
- Browser console error log was empty. Temporary mock/preview services were stopped and the viewport override was reset.
- Vite development server remains available at `http://localhost:9991`.

## Outstanding Tasks

- SSOT must add a template discovery contract before the Web can implement StudioApplication creation without violating the resource-selector and no-handwritten-ID rules.
- Verify create/update/runtime/build/release mutations against a backend that implements the released Agent/AppStudio endpoints.

## Known Issues And Risks

- The local backend may not yet expose the released Agent/AppStudio APIs; the Web will show contract-driven error states when those endpoints are unavailable.
- `web/tsconfig.tsbuildinfo` changed as a result of compiling the new source graph.
- The production bundle retains the existing large chunk warning.
- `demo/` remains an untracked user-provided visual source and was not modified.

## Recommended Next Step

Run the app against an Agent/AppStudio-capable backend, verify the mutation flows, then add and release a Studio template discovery operation before enabling project creation.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
