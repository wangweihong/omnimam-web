# Handoff

## Current Goal And Status

- Goal: 修复出现“无法加载当前用户能力 / Bad Gateway / HTTP 502”错误页时无法切换回登录页的问题。
- Status: 已完成；502 等启动阶段认证能力加载失败时，错误页可清除本地会话并返回登录页。
- Scope: 仅读取认证相关 SSOT 入口及直接引用规范、Web 认证/错误页面源码和直接相关测试，不递归扫描整个仓库。

## Work Completed In This Session

- 确认工作区开始时无未提交文件变化。
- 读取 `skills/ssot-product-workflow/SKILL.md`、`web/AGENTS.md` 和本交接文档。
- 已将本任务目标写入交接记录。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `docs/HANDOFF.md`、`web/src/App.tsx`、`web/src/i18n/locales/zh-CN/common.json`、`web/src/i18n/locales/en-US/common.json`。
- Added: `web/src/App.test.tsx`。

## Key Decisions

- 先沿用现有认证和路由实现，仅补齐错误状态下返回登录页所需的最小行为。
- 不新增接口、字段、错误码、权限码或业务状态；错误页只提供现有登录入口的导航恢复。
- `SSOT_VERSION` 的 commit `102a4477672f05b223e3bcff19b7df61e9cdc8e8` 与 submodule 当前 commit 一致；其声明标签 `spec-v1.14.2` 当前远端指向 `c83dc135d0d436101894872ff6aaf85986960a80`，版本标签存在不一致风险，本次不据此新增契约行为。

## API, Schema, Dependency, And Configuration Changes

- 尚未修改 API、Schema、依赖或配置。

## Verification Performed And Remaining Checks

- 已完成：读取仓库规定的 SSOT/Web 规则并确认初始工作区状态；定位 `AuthenticatedApp.loadMe`、`clearAuthSession`、`navigate("/login")` 和登录页路由。
- 已完成：`npx vitest run src/App.test.tsx src/pages/LoginPage.test.tsx`，2 个测试文件、10 项通过。
- 已完成：`npm run typecheck` 通过。
- 已完成：`npm run build` 通过，Vite 构建和 `check:list-table-contract` 通过；构建仅报告既有大 chunk warning。
- 已完成：`git diff --check` 通过；已清理本次验证产生的 `web/tsconfig.tsbuildinfo` 缓存变化。
- 已完成：本地 Vite 开发服务器运行于 `http://127.0.0.1:5173`，首页请求返回 HTTP 200。

## Findings So Far

- 已修复：错误页保留“重试”，新增“返回登录页”；点击后清除 session/local storage 中的本地会话并用 replace 导航至 `/login`。
- 现有 `handleLogout` 复用同一个 `returnToLogin`，保持 API 不可用时退出仍可恢复。

## Outstanding Tasks

- 无。

## Known Issues And Risks

- `SSOT_VERSION` 的 commit 与当前 submodule 一致，但声明的 `spec-v1.14.2` 远端标签指向另一个 commit；本次未修改 SSOT pin，也未据此新增契约行为。
- 构建仍有既有大 chunk warning，不影响本次功能验证。

## Exact Recommended Next Step

在部署环境复现一次当前用户能力接口返回 502，点击“返回登录页”，确认浏览器进入 `/login` 并显示登录表单。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
