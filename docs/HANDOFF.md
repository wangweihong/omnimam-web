# Project Handoff

## Current project goal

Make the Asset Detail structure graph readable: visible connections, localized business details, compact long names, and distinguishable reference sources instead of repeated output-key labels.

## Completed work in this session

1. Read the required SSOT product workflow and Web implementation rules, then checked the released Asset Library S1/S2 relationship, lineage, reference, representation, and storage contracts.
2. Identified that the custom React Flow node rendered no `Handle` elements, so declared edges had no endpoints and were not drawn.
3. Added left target and right source handles to every structure node and styled them consistently with the graph.
4. Replaced raw `Object.entries(record)` node-detail rendering with curated fields per node type: Asset, Version, Representation, Blob, Storage Backend, Reference, and Usage.
5. Added Chinese and English labels for all displayed business fields and reference/version-policy enum values.
6. Removed IDs and raw object dumps from node dialogs, including asset/user/version/representation/blob/backend/source IDs and nested UUID-bearing metadata.
7. Added regression coverage for graph handles, localized detail labels, readable size formatting, and UUID-field suppression.
8. Added complete localized storage backend type labels for `local`, `s3`, `minio`, `oss`, `cos`, and `azure_blob`; the backend detail no longer displays raw contract enum values.
9. Added reusable overflow handling for structure-node titles and readable name fields (including Blob/backend names): long values stay on one ellipsized line and reveal the complete value on mouse hover or keyboard focus.
10. Fixed the Reference graph for duplicate `references`/`usages` projections of the same source: entries with the same `source_type + source_id` now render as one node. Generic output keys such as `images` are demoted to “输出字段” context, while the node title uses the localized source type such as “应用运行”.
11. Localized reference-node captions and details, including source types, output fields, usage positions, and `latest`/`pinned` version policies.
12. Rebuilt `frontend:66e31ec`, recreated `omnimam-frontend`, and verified the requested live asset at `http://127.0.0.1:9990/assets/library/47bb6eef-bdc7-456c-895a-9e348cc27f9e`.

## Files modified

- `docs/HANDOFF.md`
- `web/src/components/ui/asset-structure-view.tsx`
- `web/src/components/ui/asset-structure-view.test.tsx`
- `web/src/i18n/locales/en-US/asset-library.json`
- `web/src/i18n/locales/zh-CN/asset-library.json`
- `web/src/styles/components.css`
- `web/tsconfig.tsbuildinfo` (updated by TypeScript verification)

## Key architectural and design decisions

- React Flow connection handles belong to the shared custom structure node so all hierarchy, lineage, reference, and usage edges use the same stable left-to-right endpoint model.
- Node dialogs expose an explicit business-field allowlist per node type instead of rendering arbitrary API records. This prevents future contract fields, internal identifiers, or UUID-bearing nested objects from leaking into the UI.
- Storage backend types use a dedicated bilingual enum map, with a regression test requiring every currently contracted type to have both Chinese and English labels.
- Long structure names use the shared shadcn/Radix Tooltip with a focusable trigger, preserving both compact layout and keyboard accessibility.
- Reference and usage projections are deduplicated only when both contract identities (`source_type` and `source_id`) match. No API fields or cross-domain lookups were added.
- Generic producer output keys (`image/images/output/outputs/result/results/file/files/video/videos/audio/audios`) are treated as context rather than resource names; descriptive source labels remain primary titles.
- API contracts and generated clients remain unchanged; localization and presentation are implemented only in the Web layer.
- Administrator-only storage inspection remains permission-gated. Even for administrators, the structure dialog now favors readable storage summaries over raw IDs and configuration dumps.

## API, schema, or configuration changes

- None.

## Verification completed

- `npm --prefix web test -- --run src/components/ui/asset-structure-view.test.tsx`: 7/7 tests passed.
- `npm --prefix web run typecheck`: passed.
- `npm --prefix web run check:i18n`: passed for 7 namespaces and 2 locales.
- Live browser verification passed on the requested data-backed asset: the graph now shows `images` (asset) and one `应用运行` source with `输出字段：images · 固定版本`.
- Clicking the live source node shows localized fields: `输出字段 / 来源类型 / 版本策略 / 创建时间`, without UUIDs.

## Remaining work

- No implementation work remains for this fix.

## Known issues and risks

- Lineage layout remains the existing vertical placement logic; this task only restores edge endpoints and does not redesign graph layout.
- Untracked `docs/AGENTS.md.bk` predates this session and remains intentionally untouched.

## Recommended next task

Continue with the next Asset Library structure-graph usability issue.

Next Prompt:

Read docs/HANDOFF.md, verify the current implementation, and continue with the next outstanding task. Do not repeat completed work.
