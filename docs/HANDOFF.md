# Handoff

## Current Goal And Status

- Goal: 修复 Web OPAQUE 客户端使用空 Context，导致服务端自定义 Context 登录 AKE 校验失败的问题。
- Status: 已完成；固定 Context 客户端已接入 Web，协议回归、直接相关页面测试、类型检查和生产构建均通过。
- Scope: Identity OPAQUE 封装、本地 OPAQUE 客户端依赖、直接相关测试与文档。

## Work Completed In This Session

- 已读取 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md`、Identity Context、Identity S1 OPAQUE 章节和相关源码/测试。
- 已核对 SSOT pin：`81cdf96bd5877e179c3d60398858ad9267df6bd4` / `spec-v1.14.2`，与 `SSOT_VERSION` 一致。
- 已确认 S1 固定 OPAQUE Context 为 `omnimam/identity/opaque/v1`。
- 已确认 `@serenity-kit/opaque@1.1.0` API 不接受 Context，官方源码在 AKE 参数中固定使用 `None`。
- 已基于该版本源码构建协议兼容的 Ristretto255/SHA-512 客户端，仅将 AKE Context 改为 SSOT 固定值。
- 已完成独立协议回归：相同 Context 注册/登录成功；空 Context 服务端与自定义 Context 客户端组合被拒绝。
- 已新增本地依赖 `@omnimam/opaque-context`，包含构建产物、上游来源、最小 Rust patch 和 SHA-256 校验值。
- 已将 `web/src/shared/auth/opaque.ts` 切换到固定 Context 客户端，并用 npm alias 保留空 Context 上游实现作为测试对照组。
- 已新增并通过 `web/src/shared/auth/opaque.test.ts`：同 Context 完整流程成功、Context mismatch 拒绝、临时 state 清理。
- 已更新 `web/package-lock.json`，并确认运行时只使用本地固定 Context 包，空 Context 上游包仅作为测试 alias。
- 已确认 vendor SHA-256 与构建产物一致，`opaque-context.patch` 可在上游 `1.1.0` 源码上干净应用。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`、`web/package.json`、`web/package-lock.json`、`web/src/shared/auth/opaque.ts`。
- Added: `web/src/shared/auth/opaque.test.ts`、`web/vendor/opaque-context/package.json`、`README.md`、`opaque-context.patch`、`index.js`、`index.d.ts`、`LICENSE`。

## Key Decisions

- 保持现有 RFC 9807、Ristretto255/SHA-512、Argon2id 参数和消息序列化不变，不切换到不兼容的旧 draft 实现。
- Context 固定在 OPAQUE 客户端实现中，避免业务调用方遗漏或传入不一致值。
- 注册本身不消费 AKE Context；登录和改密中的旧密码认证通过同一 `finishLogin` 使用固定 Context。

## API, Schema, Dependency, And Configuration Changes

- 无后端 API、Schema 或 SSOT 契约变更。
- 已用本地可审计构建替换不支持 Context 的 `@serenity-kit/opaque@1.1.0` 运行时依赖。
- 新增仅测试使用的 npm alias `@serenity-kit/opaque-empty-context`，用于证明 Context mismatch 被拒绝。

## Verification Performed And Remaining Checks

- 已验证自定义 Context 正向协议流程和空/自定义 Context mismatch 拒绝行为。
- Passed: `npm test -- --run src/shared/auth/opaque.test.ts`（1 file / 2 tests）。
- Passed: `npm test -- --run src/pages/LoginPage.test.tsx src/pages/IdentityManagement.test.tsx`（2 files / 15 tests）。
- Passed: `npm run typecheck`。
- Passed: `npm run build`，包括 Vite production build 和 list-table contract check。
- Passed: first-party source/document whitespace check、vendor SHA-256 校验和 Rust patch dry-run。
- Remaining: 无本任务范围内检查。

## Outstanding Tasks

- 无。

## Known Issues And Risks

- 上游 npm 最新版仍为 `@serenity-kit/opaque@1.1.0`，没有 Context API；必须保留本地构建来源和复现说明。
- 已有空 Context 生成的 registration record 不受 Context 影响，可继续使用；只有登录 AKE transcript 需要双方一致。
- `npm install` 报告仓库依赖树中有 6 个未处理漏洞（4 moderate、2 high）；本任务未运行 `npm audit fix`，避免扩大依赖变更范围。
- Vite production build 保留仓库既有的大 chunk 警告，本次未调整分包策略。
- Vendor 的上游生成 JS 和 unified patch 保留原始空白，完整 `git diff --check` 会报告这些构建/补丁文件；其余本次文件已通过 whitespace check。

## Exact Recommended Next Step

推送并部署 Web 变更，然后用现有用户执行一次对真实 Go 服务端的登录 smoke test。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
