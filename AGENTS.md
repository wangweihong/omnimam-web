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

# Completion & Session Rules

These rules are mandatory for every task.

## Task Completion

Before declaring any task complete, ALWAYS perform the following steps:

1. Update `docs/HANDOFF.md`.
2. Record:
   - Objective of the task.
   - What was completed.
   - Files added, modified, or removed.
   - Important architectural or design decisions.
   - API, schema, or configuration changes.
   - Remaining work.
   - Known issues or technical debt.
   - Recommended next task.
3. If any design decision changed, also update the corresponding project documentation.
4. Do not mark the task as completed until the documentation has been updated.

---

## Session Ending

If the conversation is ending, the context is becoming large, or the session may continue in a new chat:

You MUST refresh `docs/HANDOFF.md` with the latest project state.

The handoff must contain:

- Current project goal.
- Completed work in this session.
- Files modified.
- Key architectural decisions.
- Outstanding tasks.
- Known issues and risks.
- Suggested next implementation step.
- A **Next Prompt** section containing a ready-to-use prompt for the next Codex session.

The goal is that another Codex session can continue immediately by reading only `docs/HANDOFF.md`.

---

## Handoff Quality

`docs/HANDOFF.md` must be:

- Accurate.
- Concise.
- Chronological.
- Actionable.
- Free of duplicated or obsolete information.

It should describe the current project state rather than the entire project history.

---

## Next Prompt

Always end the handoff with:

```text
Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
```