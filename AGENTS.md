# OmniMAM Web Agent Rules

本仓库负责 OmniMAM Web 端实现。

## 1. 必读规则

在进行任何 Web 功能开发前，必须同时读取：

```text
skills/ssot-product-workflow/SKILL.md
web/AGENTS.md
```

两者作用不同：

```text
skills/ssot-product-workflow/SKILL.md
  负责 SSOT、S1/S2、submodule、契约、原型代码复制与实现依据规则。

web/AGENTS.md
  负责 Web 前端开发规范、组件风格、弹窗样式、交互细节、UI 实现约束。
```

## 2. 规则优先级

```text
产品语义、接口契约、错误码、权限码、业务状态：
  以 ssot/ 中已 release 的 S1/S2 为准。

Web 页面结构、组件组织、弹窗样式、交互表现：
  以 web/AGENTS.md 为准。

如果 web/AGENTS.md 的 UI 实现建议与 SSOT 产品语义冲突：
  先遵循 SSOT，并修正文档或实现方案。

如果 SSOT 只定义业务语义，没有规定具体 UI 表现：
  按 web/AGENTS.md 的前端弹窗开发样式和组件规范实现。
```

## 3. 禁止事项

```text
不得绕过 ssot/ 私自新增接口、字段、错误码、权限码或业务状态。
不得只看 web/AGENTS.md 就实现业务功能。
不得只看 OpenAPI 就实现页面，必须同时读取 S1 product-spec.md。
不得把 S0 原型代码直接当成正式实现依据。
```

## 4. 最终规则

```text
业务依据看 skills/ssot-product-workflow/SKILL.md。
前端实现样式看 web/AGENTS.md。
Web 开发必须同时满足二者。
```
