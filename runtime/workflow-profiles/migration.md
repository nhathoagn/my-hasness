# Profile: Legacy Migration & Rewrite

## 1. Trigger
Screen/module ID (`{SID}`, e.g. `DA2010`), keywords `migrate`/`rewrite`/`port`/`hệ cũ`/`parity`, or `.fe-kit/config.yaml` declaring `legacy.source` or `presets: [legacy-rewrite]`.

Stop and ask the user if both legacy source and screen spec are missing.

## 2. Tiền xử lý theo cỡ việc
- **Nhỏ (1 ô / 1 cột / 1 bug event):**
  - Read project rules (`AGENTS.md`, `CLAUDE.md`, `.fe-kit/config.yaml`) and check approved CRs for that `{SID}`.
  - Read **full** file/function(s) for that exact event on both legacy and new sides (use right encoding, e.g. `iconv -f cp932 -t utf-8` or Python `encoding="cp932"` for Shift_JIS/CP932 vs UTF-8). Skip full-screen `§A7`.
  - Implement inside the target screen's existing architecture — do not copy legacy control flow or naming.
- **Lớn (cả màn mới / viết lại hoàn toàn):**
  - **M1 — Rules, Encoding & CRs:** Identify legacy/new paths, forbidden staging/prod hosts, encodings, and lock approved CRs first.
  - **M2 — Inventory `§A` & `§B`:** List legacy files (screen, shared/masters, framework, config/messages, linked screens) and new files (BE/FE/SQL/spec/tests) with line counts.
  - **M3 — Anti-Miss Gate `§A7`:** Run `grep`/`rg` for templates, `Mst*`, imports, `new` classes, external scripts/URLs, message keys, and cross-screen refs; reconcile every hit against `§A`.
  - **M4 — Full-File Read & Extract:** Dispatch parallel subagents to read in-scope files line 1 to EOF and return **IDs + `path:line` only** (`E` events, `B` branches, `V` validations, `M` messages, `Q` SQL, `S` screen states, `O` outputs) — keep raw legacy source out of the main thread. Build the **Event Behavior Table** (`Thứ tự × Validate × Message × Màn sau đó × Nguồn giá trị × Nhóm × Cột ghi`):
    - **Preserve exact contracts:** DB columns, SQL predicates/formulas, message keys, and validation order so micro-parity is not lost.
    - **Strip legacy implementation structure:** omit internal function/class shapes, scattered boolean flags, and procedural loops from the Event Behavior Table.
  - **M5 — Conflict Intake:** Batch ambiguities, suspected legacy bugs, UI design deltas, and CR/rule contradictions; ask the user **once** before planning.
  - **M6 — Target Anchor (Target-First):** Before `ce-plan`, read 1–2 canonical reference screens in the **new** repo (or those configured in `.mykit/profiles/migration.md`) to lock target architecture (folder layout, state shape, validation schema, service/API boundaries) **before** mapping legacy behavior onto it.

## 3. Bẫy & Gate bổ sung
- **Behavior Parity = required (100%); Implementation Parity = forbidden.** Keep exact data/SQL/message/order contracts, but write idiomatic target code — never port legacy function/class layouts, boolean flag soup, procedural UI mutations, or legacy helper buckets (`*-rules`, `*-utils`) 1-to-1.
- **Old → New Idiom Mapping (default; extend per repo in `.mykit/profiles/migration.md`):**
  - Scattered boolean flags → flat `mode` / discriminated union
  - Validation mixed in event handlers → target schema / pure validator
  - Procedural state mutation → declarative state / pure transform
- Consult `legacy-code-guard §2` trap table for every touched layer (BE, SQL, FE); run `legacy-code-guard §3` self-check after coding.
- Spec YAML is a summary, not proof of behavior — legacy code wins unless an approved CR overrides it.
- **Safety:** Run writes/repro on **local DB only** (never touch forbidden staging/prod hosts). Mask credentials, tokens, headers, and connection strings as `<REDACTED>`.

## 4. Đầu ra trước khi vào `ce-*`
- **Nhỏ:** 5–8 line summary in chat with `path:line`, CR check, and applicable traps.
- **Lớn:** Save `.scratch/migration-<SID>.md` split into 2 clearly separated sections:
  1. **Behavior Contract & Target Architecture** — Event Behavior Table, exact data/SQL/message contracts, locked CR decisions, and Target Anchor reference screens (primary input for `ce-plan` and `ce-work`).
  2. **Legacy Evidence Appendix** — `§A`/`§B` inventory, IDs `E/B/V/M/Q/S/O`, and `path:line` (for conflict resolution and `legacy-parity-check` only, not a code blueprint).
  After `ce-plan`, **stop at a checkpoint** so the user can approve and optionally `/compact` or open a fresh session for `ce-work`.
