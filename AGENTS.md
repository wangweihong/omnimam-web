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

# Completion & Handoff Rules

These rules are mandatory for every task.

## 1. Handoff Is a Live Checkpoint

`docs/HANDOFF.md` is not only a final summary. It must be updated throughout the task so work can resume after context compression, interruption, or a new session.

Update it:

* At the start of every non-trivial task.
* After each meaningful implementation milestone.
* After important design, API, schema, configuration, or file changes.
* When a blocker, failed approach, risk, or technical debt is discovered.
* Before large or high-risk changes.
* Whenever the context is becoming large or may be compressed.
* Before declaring the task complete.

Do not allow significant completed work to remain undocumented.

## 2. Required Content

Keep `docs/HANDOFF.md` concise and reflect the current project state.

It must contain:

* Current goal and status.
* Work completed in this session.
* Current in-progress work.
* Files added, modified, renamed, or removed.
* Key architectural or design decisions.
* API, schema, dependency, or configuration changes.
* Verification performed and remaining checks.
* Outstanding tasks.
* Known issues and risks.
* Exact recommended next step.

For unfinished work, record the last successful action and the exact next file, command, or implementation step.

Never describe unverified or partial work as completed.

## 3. Task Completion

Before declaring a task complete:

1. Finish the implementation.
2. Run relevant tests, builds, linting, or manual verification.
3. Update affected project documentation.
4. Refresh `docs/HANDOFF.md`.
5. Confirm the handoff matches the actual repository state.

## 4. Handoff Maintenance

Keep the handoff actionable and free of obsolete history:

* Remove outdated information.
* Move finished items out of the in-progress section.
* Preserve unresolved blockers and risks.
* Use exact file paths, function names, commands, and API names.
* Do not claim changes or verification that were not actually performed.

Always end `docs/HANDOFF.md` with:

```text
Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
```

【任务范围】
不再递归扫描整个 ssot-spec 或整个仓库。
只允许读取：当前任务指定的 SSOT 入口文件；
入口文件直接引用的规范；
当前目标模块的源码；
当前目标模块直接相关的测试。

不读取历史版本、归档目录、生成产物和无关模块。

【读取约束】
大文件禁止整文件读取。
先使用 rg 定位符号或章节，再用 sed 读取必要区间。
命令输出最多保留相关部分，不输出完整日志。
同一信息已经读取后，不重复读取。
【实现约束】
只实现 SSOT 明确要求的最小变更。
优先复用当前代码，不新增无必要的抽象和基础设施。
不修改与本任务无关的公共接口。
发现规范冲突时停止，不自行选择或扩大设计。
【验证约束】
只运行目标 package 或目标模块测试。
不运行全仓库测试。
同一失败测试最多修复并重试 2 次。
禁止为了消除无关测试失败而修改其他模块。