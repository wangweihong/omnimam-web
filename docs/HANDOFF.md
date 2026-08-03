# Handoff

## Current Goal And Status

- Goal: 对齐 SSOT 到已发布 `spec-v1.14.2`，并修复登录后 `/api/v1/events/stream` 缺少 Bearer Authorization 的问题。
- Status: 已完成；SSOT 已对齐，SSE Bearer 修复、回归测试、类型检查和浏览器请求头验证均已完成。
- Scope: 只修改 SSOT submodule pin、`SSOT_VERSION`、Web 实时连接实现、直接相关测试和本交接记录。

## Work Completed In This Session

- 已确认 Web `RealtimeProvider` 调用 `fetchEventSource` 时未注入 Access Token；普通 `ApiClient` 会正确注入 Bearer header。
- 已确认无认证头请求返回 `100205`，无效 Bearer 请求返回 `100005`，后端认证中间件行为正常。
- 已确认远端 annotated tag `spec-v1.14.2` 指向 commit `81cdf96bd5877e179c3d60398858ad9267df6bd4`。
- 用户已明确授权先对齐 SSOT，再实施修复。
- 已将 `ssot` submodule checkout 到 `spec-v1.14.2` peeled commit `81cdf96bd5877e179c3d60398858ad9267df6bd4`，并同步 `SSOT_VERSION.commit`。
- 已确认新 pin 的 `RELEASE.md` 包含 `spec-v1.14.2` 且 `allowed_as_formal_implementation_basis: true`。
- 已修改 `RealtimeProvider`：连接前读取现有 Access Token，无 token 时不发请求，有 token 时设置 Bearer Authorization。
- 已增加连接测试，覆盖 Authorization、`Last-Event-ID` 和无 token 不连接。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `ssot` submodule pin、`SSOT_VERSION`、`docs/HANDOFF.md`、`web/src/shared/realtime/realtime-provider.tsx`、`web/src/shared/realtime/realtime-provider.test.ts`。

## Key Decisions

- 继续使用现有 `@microsoft/fetch-event-source`；从现有认证会话读取 Access Token 并设置 `Authorization: Bearer <token>`。
- 不把长期 Access Token 放入 URL，不修改后端认证要求，不新增 API、字段、错误码或状态。
- 补充连接参数回归测试，覆盖 Authorization 与已有 `Last-Event-ID`。

## API, Schema, Dependency, And Configuration Changes

- `ssot` submodule 与 `SSOT_VERSION.commit` 已更新到 `spec-v1.14.2` peeled commit `81cdf96bd5877e179c3d60398858ad9267df6bd4`。
- 未修改 API、Schema、依赖或运行配置。

## Verification Performed And Remaining Checks

- 已完成：目标源码、SSE/Identity 已发布契约和现有测试覆盖核对。
- 已完成：`npx vitest run src/shared/realtime/realtime-provider.test.ts`，1 个测试文件、7 项通过。
- 已完成：`npm run typecheck` 通过。
- 已完成：`git diff --check` 通过。
- 已完成：在当前源码的 Vite 页面中注入隔离的测试会话，并用 Playwright 捕获应用内 SSE 请求；请求 URL 包含 `client_instance_id`，请求头为 `Authorization: Bearer browser-runtime-token`。
- 未完成：使用 `admin/admin12345` 建立真实 OPAQUE 会话后验证后端 SSE 响应；登录页在完成 SSE 请求前报 `OPAQUE login failed`。

## Outstanding Tasks

- 在 OPAQUE 登录可用的部署环境中，补做真实会话到后端 SSE 的端到端验证；该项不阻塞本次前端修复交付。

## Known Issues And Risks

- 另一项已定位但未修复的问题：深色主题下 Agent 加载失败 Toast 使用固定浅色错误背景与主题浅色详情文字，存在对比度不足。
- 直接在地址栏打开 SSE URL 不会自动附加 Web Storage 中的 Bearer token；修复应通过应用内 Fetch SSE 请求验证。
- 当前本地环境使用 `admin/admin12345` 时 OPAQUE 客户端握手失败，无法验证后端返回的 `text/event-stream`；浏览器请求头构造已通过隔离会话验证。

## Exact Recommended Next Step

在 OPAQUE 登录正常的部署环境使用有效账号登录，确认 `/api/v1/events/stream` 返回 `text/event-stream` 且不再返回 `100205`。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
