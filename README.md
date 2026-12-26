# `mykit` & `pilab`

**Cài 1 lần, đồng bộ mọi plugin, skill và quy trình làm việc (slash command) cho cả 3 AI coding agent — Antigravity (`agy`), Claude Code (`claude`), và Pi (`pilab`).**

Khi dùng song song nhiều AI agent, mỗi công cụ lại lưu plugin/skill/command ở một nơi khác nhau: cài tay rất dễ lệch phiên bản, trùng tên hoặc nạp thừa hàng chục skill gây tốn token. Dự án này giải quyết việc đó bằng **1 nguồn cấu hình duy nhất ([kits.json](kits.json))**:

```text
                       ┌─► Antigravity (~/.gemini/config/)
kits.json ─► mykit sync├─► Claude Code (~/.claude/)
                       └─► Pi (nạp động khi chạy `pilab`)
```

Gồm 2 công cụ dòng lệnh đi kèm nhau:
- **`mykit`** — quản lý danh sách kit (cài, cập nhật, bật/tắt, lọc bớt skill thừa, đồng bộ và kiểm tra sức khỏe).
- **`pilab`** — trình khởi chạy Pi đã nạp sẵn ngữ cảnh theo loại dự án (tự bật rule frontend khi mở repo React/Next/Vue/Nuxt/Svelte/Angular/Vite).

---

## Dùng hằng ngày như thế nào?

Sau khi cài xong, bạn chủ yếu dùng **4 nhóm thao tác**:

| Việc cần làm | Gõ trong AGY / Pi | Gõ trong Claude Code |
|---|---|---|
| Làm tính năng lớn / viết lại màn hình hệ cũ | `/coding <yêu cầu>` | `/kit-coding <yêu cầu>` |
| Sửa lỗi phức tạp / nhiều nơi bị ảnh hưởng | `/fixbug <mô tả lỗi>` | `/kit-fixbug <mô tả lỗi>` |
| Dọn gọn hoặc tái cấu trúc code (giữ nguyên hành vi) | `/refactor <yêu cầu>` | `/kit-refactor <yêu cầu>` |
| Đánh giá diff / PR chỉ đọc (tìm bug, hồi quy, dev-kit) | `/review <phạm vi/PR/branch>` | `/kit-review <phạm vi/PR/branch>` |

Và quản lý toàn bộ kit bằng terminal:

```sh
mykit list --check   # xem kit nào đang có bản mới trên GitHub
mykit self-update    # cập nhật chính repo my-hasness + sync lại (thêm --with-kits để cập nhật luôn mọi kit)
mykit update --all   # cập nhật my-hasness trước rồi tới tất cả kit (tự bỏ qua repo đang có thay đổi local) + sync lại
mykit doctor         # kiểm tra symlink hỏng, trùng tên skill và resolver của Pi
```

---

## Bên trong có sẵn những gì?

### 1. Bộ 8 kit mặc định

| Kit | Giúp ích gì trong thực tế |
|---|---|
| `core-workflows` | 8 slash workflow dùng chung (`/coding`, `/fixbug`, `/refactor`, `/plan`, `/review`, `/legacy`, `/ship`, `/verify-pw`) |
| `compound-engineering` | Chu trình làm việc có cấu trúc của EveryInc — mặc định **lọc còn 9 skill lõi** (`ce-brainstorm`, `ce-plan`, `ce-work`, `ce-debug`, `ce-simplify-code`, `ce-code-review`, `ce-doc-review`, `ce-compound`, `ce-worktree`) để đỡ tốn token nền |
| `plugin-architecture` (`fe-kit`) | Kiểm soát kiến trúc, bắt ghi rõ ownership/reuse trước khi sửa, giới hạn phạm vi fix bug, đối chiếu hệ cũ (`legacy-parity-check`, `legacy-code-guard`) |
| `dev-kit` | Bộ rule & skill chuẩn cho ReactJS / TypeScript (`react-architecture`, `react-conventions`, `design-system-ui`, `react-testing-qa`) và chặn force-push / sửa file sinh tự động |
| `evidence-guard` | Bắt buộc có bằng chứng chạy thật (test/typecheck/lint) khi hoàn tất hoặc giao code |
| `agy-rtk-handoff` | Viết `HANDOFF.md` gọn nhẹ để chuyển phiên khi context dài |
| `redmine-mcp` | Kết nối Redmine qua MCP để đọc/tra cứu ticket |
| `figma-assistant` | Kết nối Figma qua MCP để đọc design, comment và đối chiếu UI |

### 2. Bộ 8 slash workflow dùng chung

- **Pipeline đầy đủ (gọi `ce-*` + `fe-kit` + `dev-kit` + profile cắm rút):**
  - `/coding` — tự nhận diện task thường hay migration hệ cũ, chia lát cắt, kiểm `dev-kit` độc lập, chạy `ce-plan` → `ce-work` → `ce-code-review`.
  - `/fixbug` — vào thẳng `ce-debug`, khóa budget `≤ 2` file non-test, truy root cause upstream, quét `Impact:` trước khi đóng.
  - `/refactor` — tự chọn độ sâu (`refactor-depth-options`), giữ 100% hành vi; việc nhỏ dùng `ce-simplify-code`, việc rộng dùng `ce-plan` → `ce-work` → `ce-code-review`.
  - `/review` — chỉ đọc 100%, chạy `ce-code-review` + check `dev-kit` độc lập + `workflow-profiles` + soi logic thừa có bằng chứng (Proof-Gated & Same-Owner), tách rõ `Blocking` / `Non-blocking` / `Dev-Kit Advisory`.
- **Hỗ trợ khác:** `/plan`, `/legacy`, `/ship`, `/verify-pw`

Xem hướng dẫn chi tiết và ví dụ từng lệnh tại **[docs/features/ce-workflows.md](docs/features/ce-workflows.md)**.

---

## Cài đặt

Yêu cầu: `git`, `node >= 18`, `npm`.

**macOS / Linux:**

```sh
curl -fsSL https://raw.githubusercontent.com/nhathoagn/my-hasness/main/install.sh | sh
```

**Windows (PowerShell):**

```powershell
git clone https://github.com/nhathoagn/my-hasness.git "$HOME\my-hasness"
powershell -ExecutionPolicy Bypass -File "$HOME\my-hasness\install.ps1" --all
```

**Hoặc chạy trực tiếp bộ cài Node (tự nhận diện `agy` / `claude` / `pi`):**

```sh
node ~/my-hasness/install.mjs --all
```

*Tham số tuỳ chọn: `--agy`, `--claude`, `--pi`, `--skip-deps`, `--skip-sync`.*

Script tự cài `runtime/` & `memory-engine/` (Apple Silicon hoặc `bun` trên `PATH`), clone các kit git còn thiếu vào `plugins/` (bỏ qua nếu đã có repo local), gắn lệnh `mykit` & `pilab` vào `~/.local/bin/`, đồng bộ adapter và chạy `mykit doctor`.

---

## Quản lý kit với `mykit`

Gõ `mykit` để mở menu tương tác, hoặc dùng lệnh trực tiếp:

```sh
mykit list --check                     # xem trạng thái, branch git & commit mới trên remote
mykit self-update [--with-kits] [--skip-deps] # git pull chính repo my-hasness an toàn + sync lại AGY / Claude
mykit update [name | --all] [--no-self] # git pull my-hasness + các kit an toàn + tự sync lại AGY / Claude (alias: self, my-hasness, my-harness)
mykit add <git-url|path> [--name ten]  # thêm kit mới từ GitHub hoặc thư mục local
mykit disable <name>                   # tạm tắt (rút link khỏi AGY/Claude, giữ nguyên repo)
mykit enable <name>                    # bật lại và đồng bộ
mykit uninstall <name> [--purge]       # gỡ khỏi kits.json (--purge chỉ xóa bản clone trong plugins/)
mykit sync [--all|--agy|--claude|--pi] # đồng bộ lại các nền tảng
mykit doctor [--strict]                # kiểm tra symlink hỏng, trùng tên skill & Pi resolver
```

Repo local đang có file chưa commit sẽ tự được bỏ qua khi `mykit update` (`[skip-dirty]`) để không bao giờ ghi đè code của bạn.

---

## Khác nhau trên từng nền tảng

| Nền tảng | Cách đồng bộ | Lưu ý |
|---|---|---|
| **Antigravity (`agy`)** | Symlink plugin vào `~/.gemini/config/plugins/kit-<name>`, skill lẻ (hoặc kit có `includeSkills`) vào `~/.gemini/config/skills/kit-*`, và danh mục slash tại `~/.gemini/config/skills/kit-workflows/SKILL.md` | Tự bỏ qua nếu đã có plugin trùng tên không thuộc sở hữu của `mykit` |
| **Claude Code (`claude`)** | Symlink skill vào `~/.claude/skills/kit-*` và workflow vào `~/.claude/commands/kit-*.md` | Không đụng `installed_plugins.json` hay `cache/` |
| **Pi (`pilab`)** | Đọc động `kits.json` mỗi lần mở `pilab` (không cần copy file sync) | Kèm sẵn LSP gom theo lượt, auto-verify, Git checkpoint (`/checkpoint`, `/diff`, `/undo`), subagent (`lab-scout`, `lab-reviewer`), `context-mode`, `pi-sleep-agent`, `pi-web-access`, UI `omp-titanium`. Dùng `pilab --plain` để mở Pi gốc |

**Tương thích Windows:** `mykit` chạy native (`bin/mykit.cmd`, dùng directory junction và fallback copy kèm SHA-256 khi thiếu quyền symlink). `pilab` (`bin/pilab.cmd`) cần Git Bash hoặc WSL (`sh` trên `PATH`).

---

## Mở rộng & Tùy chỉnh

- **Thêm quy trình đặc thù cho loại task mới (`workflow-profiles/`):** Thay vì sửa `/coding`, `/fixbug`, `/refactor`, đặt thêm 1 file `<name>.md` vào `.mykit/profiles/` (riêng repo) hoặc `runtime/workflow-profiles/` (toàn máy, khai thêm 1 dòng trong [INDEX.md](runtime/workflow-profiles/INDEX.md)). Task không khớp sẽ tốn **0 token đọc thêm**. Xem ví dụ trong [docs/features/ce-workflows.md](docs/features/ce-workflows.md#4-mở-rộng-bằng-workflow-profiles).
- **Lọc bớt skill tốn token (`includeSkills`):** Khai mảng `"includeSkills": [...]` cho bất kỳ kit nào trong [kits.json](kits.json), rồi chạy `mykit sync --all && mykit doctor`.
- **Biến môi trường thường dùng:**

| Biến | Tác dụng |
|---|---|
| `PI_LAB_PLUGINS` | Ghi đè thư mục chứa plugin local |
| `MYKIT_HOME` | Ghi đè thư mục gốc `my-hasness` |
| `MYKIT_AGY_DIR` | Ghi đè thư mục cấu hình AGY (mặc định `~/.gemini/config`) |
| `MYKIT_CLAUDE_DIR` | Ghi đè thư mục cấu hình Claude Code (mặc định `~/.claude`) |
| `PI_LAB_AUTO=0` | Tắt tự nạp subagent/MCP/web/frontend (dùng cho script) |
| `PI_LAB_UI=0` | Tắt UI `prompt-editor.ts` và `omp-tui.ts` |
| `PI_LAB_LSP_BATCH=0` | Tắt gom LSP theo lượt |
| `PI_LAB_AUTO_VERIFY=0` | Tắt auto-verify của `evidence-bridge.mjs` |

---

## Cấu trúc thư mục

```text
my-hasness/
├── kits.json                  # Nguồn cấu hình duy nhất cho mọi kit & bộ lọc includeSkills
├── manager/                   # Mã nguồn CLI `mykit` (sync AGY/Claude/Pi, doctor, git/fs ops)
├── plugins/                   # Nơi clone các kit kiểu managed (không có repo local)
├── runtime/
│   ├── workflows/             # 8 slash workflow dùng chung (/coding, /fixbug, /refactor, /review, ...)
│   └── workflow-profiles/     # Profile tiền xử lý cắm rút (INDEX.md, migration.md, ...)
├── docs/features/             # Tài liệu chi tiết từng phần
├── install.mjs / .sh / .ps1   # Bộ cài đa nền tảng
└── bin/                       # Launcher `mykit` & `pilab`
```

## Tài liệu chi tiết & Bảo trì

- [kits.json](kits.json) — danh sách kit và bộ lọc skill
- [Quy trình `/coding`, `/fixbug`, `/refactor`, `/review` & Profile](docs/features/ce-workflows.md)
- [Chế độ làm việc & tự động nạp của `pilab`](docs/features/lab-profiles.md)
- [Khung nhập lệnh & TUI](docs/features/prompt-editor.md)
- Kiểm tra nhanh môi trường: `mykit doctor` hoặc `~/my-hasness/runtime/healthcheck.sh` *(thêm `--audit` để quét phụ thuộc)*
