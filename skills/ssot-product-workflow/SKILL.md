# SSOT Product Workflow Skill

本 Skill 定义 `omnimam-web` 如何消费 `omnimam-ssot` submodule，以及如何基于已 release 的 S1/S2 进行 Web 实现。

---

## 1. SSOT Submodule 规则

本仓库必须以 submodule 方式引用 `omnimam-ssot`。

推荐路径：

```text
ssot/
```

禁止直接复制一份 SSOT 文档到本仓库长期维护。

禁止自动追踪 `omnimam-ssot/main`。

必须 pin 到明确 commit 或 tag。

```text
omnimam-web 只能依赖已 release 的 omnimam-ssot commit 或 tag。
未 release 的 S1/S2 只能用于讨论、原型探索和实现评估，不得作为正式实现依据。
```

---

## 2. SSOT_VERSION 规则

仓库根目录必须包含：

```text
SSOT_VERSION
```

示例：

```text
repo: github.com/your-org/omnimam-ssot
commit: abc123456789
tag: ssot-v0.1.0
domains:
  - ai-chat
updated_at: 2026-07-05
```

`SSOT_VERSION.commit` 必须与 `ssot/` submodule 当前 commit 一致。

---

## 3. Web 功能开发读取顺序

开发某个 domain 前，必须读取：

```text
ssot/00_product/domains/<domain_id>/product-spec.md
ssot/01_contracts/domains/<domain_id>/openapi.yaml
ssot/01_contracts/domains/<domain_id>/errors.yaml
ssot/01_contracts/domains/<domain_id>/permissions.yaml
ssot/02_architecture/domains/<domain_id>.md
```

读取含义：

```text
product-spec.md
  用于理解产品语义、页面行为、端呈现策略、验收标准。

openapi.yaml
  用于实现 API 调用、请求响应类型、接口路径。

errors.yaml
  用于实现错误展示、错误分支、重试行为。

permissions.yaml
  用于实现按钮、菜单、页面入口等权限展示控制。

architecture domains
  用于理解模块关系和边界。
```

禁止只读 OpenAPI 后直接实现页面。

---

## 4. S1 / S2 使用规则

Web 实现必须同时参考 S1 和 S2。

```text
S1 决定：
  用户故事
  页面行为
  多端差异
  业务状态
  空状态
  加载状态
  异常场景
  验收标准

S2 决定：
  API 路径
  请求字段
  响应字段
  错误码
  权限码
  接口类型
```

如果 S1 与 S2 冲突，不得自行选择其一。
必须先修正 `omnimam-ssot` 并 release，再继续实现。

---

## 5. S0 原型代码使用规则

允许复制 `omnimam-ssot` 中记录的 S0 原型代码，或复制 S1 “原型来源”中指向的原型代码，作为 Web 实现起点。

复制后，该代码归本仓库维护。

规则：

```text
可以复制 S0 原型代码进行改造。
复制后必须按当前已 release 的 S1/S2 调整。
S0 原型代码不能凌驾于 S1/S2。
S0 与 S1 冲突时，以 S1 为准。
S0 与 S2 冲突时，以 S2 为准。
```

禁止：

```text
直接把 S0 原型当正式实现依据。
保留与 S1/S2 冲突的原型逻辑。
因为原型中有某个字段、接口或流程，就绕过 SSOT 直接实现。
```

---

## 6. 禁止私自定义契约

本仓库不得私自新增：

```text
API 路径
请求字段
响应字段
错误码
权限码
业务状态
枚举值
核心业务流程
```

如果实现中发现 S1/S2 缺失或冲突，必须先修改 `omnimam-ssot` 并 release，再更新本仓库 submodule。

---

## 7. 生成与校验规则

Web API client、类型定义、mock 数据结构应基于：

```text
ssot/01_contracts/domains/<domain_id>/openapi.yaml
```

错误码必须来自：

```text
ssot/01_contracts/domains/<domain_id>/errors.yaml
```

权限码必须来自：

```text
ssot/01_contracts/domains/<domain_id>/permissions.yaml
```

禁止手写与 SSOT 契约不一致的类型、mock 或接口调用。

---

## 8. 更新 SSOT 版本流程

当需要使用新的 SSOT release 时：

```text
1. 更新 ssot submodule 到目标 commit/tag
2. 更新 SSOT_VERSION
3. 重新生成 API client / 类型 / mock
4. 按新的 S1/S2 调整 Web 实现
5. 检查是否存在旧接口、旧字段、旧错误码、旧权限码
```

---

## 9. 与 web/AGENTS.md 的关系

本 Skill 只负责 SSOT 和产品契约约束。

具体 Web 前端实现风格必须继续遵循：

```text
web/AGENTS.md
```

尤其是：

```text
弹窗开发样式
表单布局
按钮风格
加载态
空状态
错误提示
组件组织
交互细节
```

如果 SSOT 没有规定具体 UI 样式，则按 `web/AGENTS.md` 实现。

如果 `web/AGENTS.md` 的 UI 建议与 SSOT 产品语义冲突，以 SSOT 为准，并修正实现方案。

---

## 10. 最终规则

```text
omnimam-web 只能消费 omnimam-ssot，不能替代 omnimam-ssot。

S0 原型代码可以复制和改造。
正式实现必须以已 release 的 S1/S2 为准。

SSOT 规则看本 Skill。
Web UI 与弹窗样式看 web/AGENTS.md。
两者必须一起遵守。
```
