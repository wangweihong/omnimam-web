# Handoff

## Current Goal And Status

- Goal: 将 `ssot` 子模块拉取并固定到已移除 AppStudio `template_id` 的 `spec-v1.15.1` release。
- Status: 已完成；AppStudio 创建按钮已启用，表单按 `spec-v1.15.1` 提交 `name/description`，并跳转新应用详情。
- Scope: `ssot` pin、AppStudio 创建 client/UI/测试和本 handoff；未迁移新 SSOT 其他详情模型。

## Work Completed In This Session

- 已从 `origin` 拉取并 detached checkout `ssot` 到 `2d15f36c8c911373034b04d7861e8add5e54f48a` / `spec-v1.15.1`。
- 已核对 `ssot/01_contracts/domains/appstudio/openapi.yaml`：`StudioApplicationCreateRequest` 仅要求 `name`，属性为 `name`、`description`，不再包含 `template_id` 或 `technology_stack`。
- 已核对 `ssot/00_product/domains/appstudio/product-spec.md` 第 6 节创建输入，不包含模板字段。
- 已同步根目录 `SSOT_VERSION` 到目标 commit/tag，更新时间为 `2026-08-04`。
- 已定位原始阻塞点：`web/src/components/ui/studio-domains.tsx:559` 的创建按钮显式设置 `disabled`，测试断言按钮禁用；旧 client 请求类型包含必填 `template_id` 和 `idempotency_key`。
- 已移除创建按钮禁用逻辑，新增名称/描述创建对话框，成功后刷新 AppStudio 列表并导航到新应用。
- 已将 `StudioApplicationCreateRequest` 定向同步为 `name` 和可选 `description`；保留其他旧生成类型以避免本次无关的详情契约迁移。
- 已移除 AppStudio 的 `templateUnavailable` 文案，补充创建成功 toast。

## Current In-Progress Work

- 无。

## Files Added, Modified, Renamed, Or Removed

- Modified: `SSOT_VERSION`、`docs/HANDOFF.md`、`ssot` 子模块 gitlink。

## Key Decisions

- 创建入口只依赖 SSOT 已 release 的 `name/description` 合同；不再依赖模板发现接口或 `template_id`。
- 新 SSOT 的其他 AppStudio S2 模型与现有详情页存在大量不兼容，本次保持兼容范围最小，后续单独迁移。

## API, Schema, Dependency, And Configuration Changes

- AppStudio `StudioApplicationCreateRequest` 从 `name`、`description`、`template_id`、`technology_stack` 收敛为 `name`、`description`；Web 创建请求已同步。

## Verification Performed And Remaining Checks

- 已通过 `git -C ssot rev-parse HEAD`、`git describe --tags --exact-match` 核对目标 commit/tag。
- 已通过定向 `rg` 和 `sed` 核对 AppStudio 产品规范、Context、OpenAPI；未运行全仓库测试（本次仅更新 SSOT pin）。
- `git fetch --tags origin` 输出了旧 `spec-v1.10.0` tag 的非快进拒绝，但目标 `spec-v1.15.1` 已成功拉取并校验。
- Passed: `cd web && npm test -- --run src/components/ui/studio-domains.test.tsx`（1 file / 3 tests）。
- Passed: `cd web && npm run typecheck`。
- Passed: `cd web && npm run check:i18n`。
- Passed: `git diff --check`。

## Outstanding Tasks

- 后续如需完整消费 `spec-v1.15.1`，单独迁移 AppStudio 详情页与其他 S2 模型；当前创建链路已可用。

## Known Issues And Risks

- `git fetch --tags origin` 仍会报告本地旧 `spec-v1.10.0` tag 的非快进拒绝；不影响目标 tag。

## Exact Recommended Next Step

如需完整升级 AppStudio Web 类型，再单独规划详情页与其他 S2 模型迁移；不要重复本次已完成的创建入口修复。

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
