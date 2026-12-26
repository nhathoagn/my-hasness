# Workflow Profiles

Task-specific preprocessing profiles loaded on demand by `/coding`, `/fixbug`, `/refactor`, and `/review`. If a task matches no row below, read **no** profile file (0 extra tokens).

## Lookup Order
1. Project-local override: `.mykit/profiles/<name>.md` in the current repo.
2. Global profile: `$MYKIT_HOME/runtime/workflow-profiles/<name>.md` (default `~/my-hasness/runtime/workflow-profiles/<name>.md`).

At most **2** profiles may be composed for one task.

## Routing Table

| Signals | Profile |
|---|---|
| Screen/module ID `{SID}`, keywords `migrate`/`rewrite`/`port`/`hệ cũ`/`parity`, or `.fe-kit/config.yaml` with `legacy.source` / `presets: [legacy-rewrite]` | `migration.md` |

## Adding a New Profile
Drop one `<name>.md` file here (or in `.mykit/profiles/`) with 4 short sections and add one row above — never edit `/coding`, `/fixbug`, `/refactor`, or `/review`:
1. **Trigger** (signals that activate this profile)
2. **Tiền xử lý theo cỡ việc** (small vs large scope)
3. **Bẫy & Gate bổ sung**
4. **Đầu ra trước khi vào `ce-*`**
