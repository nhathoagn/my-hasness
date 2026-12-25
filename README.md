# `mykit` & `pilab`

Hệ sinh thái quản lý plugin & workflow đa nền tảng cho **Antigravity (`agy`)**, **Claude Code (`claude`)**, và **Pi (`pilab`)** từ 1 nguồn duy nhất ([kits.json](kits.json)).

Bộ kit mặc định: `core-workflows`, `dev-kit`, `evidence-guard`, `plugin-architecture`, `agy-rtk-handoff`, `redmine-mcp`, `figma-assistant`, `compound-engineering` *(lọc 9 skill lõi qua `includeSkills`)*.

## Cài đặt 1 lệnh

**macOS / Linux:**

```sh
curl -fsSL https://raw.githubusercontent.com/nhathoagn/my-hasness/main/install.sh | sh
```

**Windows (PowerShell):**

```powershell
git clone https://github.com/nhathoagn/my-hasness.git "$HOME\omp-to-pi-lab"
powershell -ExecutionPolicy Bypass -File "$HOME\omp-to-pi-lab\install.ps1" --all
```

**Hoặc chạy trực tiếp bộ cài Node cross-OS** (tự nhận diện `agy` / `claude` / `pi`, hỗ trợ `--all`, `--agy`, `--claude`, `--pi`, `--skip-deps`, `--skip-sync`):

```sh
node ~/omp-to-pi-lab/install.mjs --all
```

Yêu cầu: `git`, `node` (>= 18), `npm`. Script tự cài `runtime/` & `memory-engine/` (Apple Silicon hoặc `bun` trên `PATH`), clone các kit git còn thiếu vào `plugins/` (tự bỏ qua nếu đã có bản local), tạo lệnh `mykit` & `pilab` tại `~/.local/bin/`, đồng bộ adapter cho AGY/Claude và chạy `mykit doctor`.

## Quản lý plugin với `mykit`

Mở menu tương tác:

```sh
mykit
```

Hoặc dùng lệnh trực tiếp:

```sh
mykit list --check                     # xem trạng thái, git branch & bản mới trên remote
mykit update [name | --all]            # git pull an toàn + tự sync lại AGY/Claude
mykit add <git-url|path> [--name ten]  # thêm kit mới từ GitHub hoặc thư mục local
mykit disable <name>                   # rút link khỏi AGY/Claude & tắt ở Pi (giữ nguyên repo)
mykit enable <name>                    # bật lại và sync
mykit uninstall <name> [--purge]       # gỡ link + xóa khỏi kits.json (--purge chỉ xóa clone trong plugins/)
mykit sync [--all|--agy|--claude|--pi] # đồng bộ lại các nền tảng
mykit doctor [--strict]                # rà symlink hỏng, trùng tên skill & test Pi resolver
```

Repo local đang có file chưa commit (`dirty`) sẽ tự được bỏ qua khi `mykit update` (`[skip-dirty]`) để không ghi đè code.

## Sử dụng trên từng nền tảng

- **Claude Code (`claude`):** skill gắn vào `~/.claude/skills/kit-*`, 11 workflow gắn vào `~/.claude/commands/kit-*.md` (`/kit-coding`, `/kit-fixbug`, `/kit-refactor`, `/kit-code`, `/kit-debug`, `/kit-ship`, `/kit-review`, `/kit-verify-pw`, ...). Không đụng `installed_plugins.json` hay `cache/`.
- **Antigravity (`agy`):** kit có `plugin.json` (khi không lọc `includeSkills`) được symlink vào `~/.gemini/config/plugins/kit-<name>` (bỏ qua nếu đã có plugin trùng tên không thuộc sở hữu); skill lẻ hoặc kit có `includeSkills` gắn vào `~/.gemini/config/skills/kit-*`; workflow gom thành index tại `~/.gemini/config/skills/kit-workflows/SKILL.md`.
- **Pi (`pilab`):** vào thư mục dự án bất kỳ và chạy `pilab` — tự đọc `kits.json` theo ngữ cảnh (tự bật `fe-gate` + `modern-web-guidance` cho dự án React/Next/Vue/Nuxt/Svelte/Angular/Vite), kèm LSP gom theo lượt, auto-verify, Git checkpoint ngầm (`/checkpoint`, `/diff`, `/undo`), subagent (`lab-scout`, `lab-reviewer`), `context-mode`, `pi-sleep-agent`, `pi-web-access`, và UI `omp-titanium`. Chạy `pilab --plain` để mở Pi gốc sạch.

## Tương thích macOS / Linux & Windows

- **`mykit`:** chạy **native** trên macOS, Linux và Windows (`bin/mykit.cmd`, dùng directory junction + fallback copy kèm SHA-256 khi thiếu quyền symlink, `where.exe` và `shell: true` cho `npm.cmd`, chuẩn hóa `/` trong `SKILL.md`).
- **`pilab`:** chạy **native** trên macOS/Linux; trên Windows (`bin/pilab.cmd`) cần **Git Bash hoặc WSL** (`sh` có trên `PATH`).
- **Smoke-test khi dùng máy Windows thật:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File "$HOME\omp-to-pi-lab\install.ps1" --all --skip-deps
  mykit doctor
  ```

## Biến môi trường

| Biến | Tác dụng |
|---|---|
| `PI_LAB_PLUGINS` | Ghi đè thư mục chứa plugin local. |
| `MYKIT_HOME` | Ghi đè thư mục gốc `omp-to-pi-lab`. |
| `MYKIT_AGY_DIR` | Ghi đè thư mục cấu hình AGY (mặc định `~/.gemini/config`). |
| `MYKIT_CLAUDE_DIR` | Ghi đè thư mục cấu hình Claude Code (mặc định `~/.claude`). |
| `PI_LAB_AUTO=0` | Tắt tự động nạp subagent/MCP/web/frontend (dùng cho script). |
| `PI_LAB_UI=0` | Tắt UI `prompt-editor.ts` và `omp-tui.ts`. |
| `PI_LAB_LSP_BATCH=0` | Tắt gom LSP theo lượt. |
| `PI_LAB_AUTO_VERIFY=0` | Tắt auto-verify của `evidence-bridge.mjs`. |

## Bảo trì & Tài liệu

- Kiểm tra nhanh: `mykit doctor` hoặc `~/omp-to-pi-lab/runtime/healthcheck.sh` (thêm `--audit` để quét phụ thuộc).
- [kits.json](kits.json) · [Quy trình `/coding`, `/fixbug`, `/refactor` & Profile](docs/features/ce-workflows.md) · [Chế độ làm việc & tự động nạp](docs/features/lab-profiles.md) · [Khung nhập lệnh & TUI](docs/features/prompt-editor.md)
