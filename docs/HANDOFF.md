# Project Handoff

## Current project goal

Keep the OmniMAM Web frontend aligned with released SSOT. The latest task fixes live chunked asset uploads under the current released contract by preserving underscore-named upload headers through the frontend Nginx proxy; the existing Task Center localization work remains uncommitted in the same worktree.

## Completed in this session

1. Read the required SSOT product workflow and Web implementation rules.
2. Confirmed `spec-v1.7.3` is released and is a valid implementation basis for the `task-center` domain.
3. Confirmed the `ssot` submodule HEAD, `SSOT_VERSION.commit`, and tag all resolve to `4949983e76c5f15448e1b94d9260c93fb2a55ad5` / `spec-v1.7.3`.
4. Compared `spec-v1.7.2` with `spec-v1.7.3` and audited every new Web-facing name projection: resource bodies, retry/root summaries, owners, schedule targets, schedule sources, DAG node templates, primary AtomicTask summaries, and timeline rows.
5. Confirmed the generated Task Center client includes `LocalizedName`, `name_i18n`, `atomic_task_name_i18n`, and `schedule_name_i18n` at the response locations defined by the released OpenAPI contract.
6. Confirmed `getTaskDisplayName()` selects the exact current UI locale from server-projected `name_i18n`, falls back to the original `name`, and no longer guesses translations from function refs, system keys, creators, or name text.
7. Confirmed Task Center lists, details, confirmation/toast copy, retry/owner links, materialized schedule targets, schedule-source links, DAG graph/task/inspector surfaces, log filenames, and exact timeline use the shared display-name resolver.
8. Confirmed cross-domain Application Platform summaries keep their original names because its released response contract does not expose Task Center `name_i18n`.
9. Confirmed focused tests cover locale selection, fallback behavior, preservation of user-defined names, resource and summary rendering, DAG node names, and timeline names.
10. Ran all frontend quality gates successfully: TypeScript, 15 test files / 57 tests, i18n parity for 7 namespaces and 2 locales, and the production build.
11. Reproduced the upload failure from server logs: the generated client sent `part_sha256` and `content_range`, but the frontend Nginx proxy discarded both under its default header policy.
12. Added `underscores_in_headers on` to the frontend Nginx server configuration so the proxy honors the header names required by released Asset Library OpenAPI v0.6.0.
13. Validated the configuration with Nginx 1.27 and reloaded it into the local frontend container. A proxy request then reached the API with both `Part_sha256` and `Content_range` visible in the API request log.

## Files added, modified, or removed

Modified in this audit session:

- `docs/HANDOFF.md`
- `web/nginx.conf`

Existing uncommitted `spec-v1.7.3` implementation inspected but not authored or changed by this audit:

- `SSOT_VERSION`
- `ssot` submodule pointer
- `docs/frontend-system-design.md`
- `docs/task-center-dag-run-detail-frontend-redesign.md`
- `web/scripts/task-center-mock.ts`
- `web/src/i18n/index.ts`
- `web/src/i18n/index.test.ts`
- `web/src/i18n/locales/en-US/common.json`
- `web/src/i18n/locales/zh-CN/common.json`
- `web/src/pages/TaskCenter.tsx`
- `web/src/pages/TaskCenter.test.tsx`
- `web/src/pages/ApplicationPlatform.tsx`
- `web/src/components/ui/dag-run-workbench.tsx`
- `web/src/components/ui/dag-run-workbench.test.tsx`
- `web/src/components/ui/dag-run-observability.tsx`
- `web/src/components/ui/dag-run-observability.test.tsx`
- `web/src/shared/api/generated/task-center-client.ts`
- `web/tsconfig.tsbuildinfo`

Added or removed in this audit session: none.

## Key architectural and design decisions

- The Server owns the system-name catalog and parameter rendering. Web only selects from `name_i18n` using the active locale.
- Missing, blank, or unsupported localized values fall back to the original `name`; user-defined and historical names are never inferred or translated by Web.
- Cross-domain summaries only localize when their released domain contract explicitly carries `name_i18n`.
- `LocalizedName` is forward-compatible with additional BCP 47 keys while Web currently supports `zh-CN` and `en-US`.
- Until SSOT releases proxy-safe hyphenated upload headers, the frontend proxy explicitly accepts underscore-named headers. The API contract and generated client remain unchanged.

## API, schema, dependency, and configuration changes

- The worktree is pinned to Task Center OpenAPI `1.4.0` from `spec-v1.7.3`.
- The generated client now models the released localized-name response fields.
- Nginx now enables `underscores_in_headers` for the frontend server. No API, schema, dependency, generated client, or application runtime configuration changed.

## Verification results

- `npm run typecheck`: passed.
- `npm test`: passed, 15 files and 57 tests.
- `npm run check:i18n`: passed for 7 namespaces and 2 locales.
- `npm run build`: passed.
- The production build still reports the pre-existing large-chunk warning for the main bundle and DAG layout worker.
- `nginx -t` passed against `nginx:1.27-alpine` with the updated configuration.
- Live proxy verification passed: the API log received `Part_sha256` and `Content_range` after Nginx reload. The request intentionally used an invalid token and stopped at authentication, so it did not mutate upload state.

## Outstanding tasks

1. Review and commit the existing `spec-v1.7.3` frontend implementation and SSOT pin when ready.
2. Optionally add browser-level acceptance for switching languages on live Task Center list, detail, and DAG timeline responses.
3. After SSOT releases hyphenated upload headers, update the submodule, regenerate the Asset Library client, update server/Web together, and remove the Nginx underscore compatibility setting.

## Known issues and risks

- The implementation is currently uncommitted, so completion is present in the working tree rather than in repository history.
- The custom generated TypeScript interfaces include OpenAPI `readOnly` localized fields on shared request/response schemas. Current Web code does not send those fields, and the Server remains authoritative, but future create-form work should continue to construct request bodies explicitly.
- Production output contains existing chunks larger than Vite's default 500 kB warning threshold; this is unrelated to `spec-v1.7.3`.
- `underscores_in_headers on` is a compatibility measure for the current released contract. Hyphenated headers remain the preferred long-term contract because intermediary support for underscore names is not universal.

## Recommended next task

Rebuild the frontend image with the updated Nginx configuration and run one authenticated multi-part upload through `http://localhost:9990`; then proceed with the upstream hyphenated-header SSOT release.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
