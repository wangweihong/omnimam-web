# Handoff

## Current Goal And Status

- Goal: 排查注册页显示英文 `The password does not satisfy the active security policy.` 的原因。
- Status: 修复完成；注册密码策略错误已在中文和英文界面使用本地化文案。

## Work Completed In This Session

- Read `skills/ssot-product-workflow/SKILL.md`, `web/AGENTS.md`, and the previous handoff.
- Located Identity error code `ERR_IDENTITY_PASSWORD_POLICY_FAILED` and its `cn`/`en` messages.
- Located the affected `LoginPage` registration form and related auth error/i18n modules.
- Confirmed `register_user` uses HTTP 200 business errors; `apiClient` preserves `code`, `value`, `message`, and `messages` before `LoginPage` renders the error.
- Confirmed `LoginPage` maps only login errors 220200-220204; password-policy error 220209 falls through to `getLocalizedErrorMessage`.
- Confirmed the generic fallback uses `messages.zh-CN` only when present; otherwise it renders `detail`, then `message`, which is the SSOT English text in the screenshot.
- Existing user changes in Identity registration approval flow were preserved.
- Added `auth.errors.passwordPolicyFailed` in both locales.
- Mapped `ERR_IDENTITY_PASSWORD_POLICY_FAILED` and `220209` to the new local error key.
- Added a registration regression test for a backend response containing only the released English `message`.

## Current In-Progress Work

- None.

## Files Modified

- `docs/HANDOFF.md`
- `web/src/pages/LoginPage.tsx`
- `web/src/pages/LoginPage.test.tsx`
- `web/src/i18n/locales/zh-CN/identity.json`
- `web/src/i18n/locales/en-US/identity.json`

Files inspected, not changed: `web/src/i18n/index.ts`, `web/src/shared/api/client.ts`, `web/src/i18n/index.test.ts`, and the released Identity SSOT excerpts.

## Key Decisions

- This is an error-handling/localization fix using the released SSOT error code and messages; no product contract, error code, or backend message will be invented or changed.
- Read only the Identity SSOT entry/context/error excerpts and directly related Web source/tests.
- The screenshot proves the active UI is Chinese, so the primary issue is not the language selector itself.
- The missing 220209 frontend mapping is a confirmed Web gap. The screenshot also implies the runtime response did not expose a usable `messages.zh-CN`; the SSOT `ErrorResponse` requires `messages`, so the actual network body must be checked before assigning the remaining fault to the backend.
- The numeric value and symbolic code intentionally share one translation key because SSOT defines them as the same business error.

## API, Schema, Dependencies, And Configuration

- No API, schema, dependency, or configuration changes. SSOT requires `ErrorResponse.messages`; the Web mapping also handles a backend response that only exposes the released English `message`.

## Verification

- Confirmed `git submodule status ssot` and `SSOT_VERSION` point to the same `spec-v1.13.0` commit.
- `npm run test -- src/pages/LoginPage.test.tsx src/i18n/index.test.ts`: passed, 2 files / 17 tests.
- `npm run check:i18n`: passed for 13 namespaces and 2 locales.
- `npm run typecheck`: passed.
- `git diff --check` for the task files: passed.

## Outstanding Tasks

- No Web implementation tasks remain.
- Separately verify the backend `ErrorResponse.messages` field when a backend environment is available; the Web now handles this error even if only `message` is returned.

## Known Issues And Risks

- The existing handoff described a completed, unrelated Canvas task and was replaced with the current task state.
- The registration error test covers a response with only the released English `message`; a real backend response with `messages.zh-CN` should still be checked for contract compliance.
- The backend should still be checked separately for compliance with the required `ErrorResponse.messages` field.
- `web/tsconfig.tsbuildinfo` was already modified in the worktree and may be updated by TypeScript checks; it is not part of the functional fix.

## Recommended Next Step

Verify the backend registration error response contract when available; do not repeat the completed Web mapping and test work.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
