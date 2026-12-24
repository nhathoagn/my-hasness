# Pi Lab (`pilab`)

Môi trường Pi Coding Agent cấu hình sẵn (zero-flag, theme `omp-titanium`, UI nét đứt giống OMP, auto-compaction theo chunk cho phiên 450K+).

## Cài đặt 1 lệnh

```sh
curl -fsSL https://raw.githubusercontent.com/nhathoagn/my-hasness/main/install.sh | sh
```

Hoặc nếu đã clone:

```sh
git clone https://github.com/nhathoagn/my-hasness.git ~/omp-to-pi-lab
~/omp-to-pi-lab/install.sh
```

Yêu cầu: `git`, `node`, `npm`. Script tự cài `runtime/`, cài `memory-engine/` (dùng Bun đóng gói trên macOS Apple Silicon hoặc `bun` trên `PATH`), tự clone 4 repo plugin nếu máy chưa có (`dev-kit`, `evidence-guard`, `plugin-architecture`, `agy-rtk-handoff` vào `~/omp-to-pi-lab/plugins/` — tự bỏ qua nếu đã có ở `~/Documents/` hoặc `~/agy-rtk-handoff`), kiểm tra sức khỏe và tạo lệnh `pilab` tại `~/.local/bin/pilab`.

## Sử dụng

Vào bất kỳ thư mục dự án nào và chạy:

```sh
pilab
```

Không cần nhớ cờ. Trong terminal tương tác (TTY), launcher tự nạp:
- LSP gom theo lượt (`lsp-batched.mjs`, tắt bằng `PI_LAB_LSP_BATCH=0`), auto-verify không retry (`evidence-bridge.mjs`, tắt bằng `PI_LAB_AUTO_VERIFY=0`).
- Định tuyến thinking theo workflow (`phase-router.ts`, `/phase`), checkpoint Git ngầm (`turn-checkpoint.ts`: `/checkpoint`, `/diff`, `/undo`).
- `project-memory.ts`, `chunked-compaction.mjs`, `/handoff`, 9 workflow prompt (gồm `/ship` tự điều phối `lab-scout` → triển khai → verify → `lab-reviewer`, và `/verify-pw` dùng bộ `runtime/pw-verify/` để chọn spec Tầng 1, gom cụm lỗi Playwright và xuất report Before/After kèm ảnh).
- Subagent (`lab-scout` mặc định `google/gemini-3.5-flash-lite` + `low`, `lab-reviewer` `thinking: high`), `context-mode`, `pi-sleep-agent`, `pi-web-access` (`/research`).
- UI `prompt-editor.ts` + `omp-tui.ts` (thu gọn thinking `Ctrl+T`, compact ASCII tool output `Ctrl+E`).
- Tự bật nếu có sẵn trên máy: `agent-browser` (`/browser`), `codebase-memory-mcp`, Mnemopi memory, và 3 plugin tại `~/Documents/{dev-kit,evidence-guard,plugin-architecture}` (tự bỏ qua nếu chưa chép).
- Tự bật rule/skill frontend (`fe-gate` + `modern-web-guidance`) khi `package.json` có React/Next/Vue/Nuxt/Svelte/Angular/Vite.

Lối thoát nhanh: `pilab --plain` (Pi gốc sạch). Biến môi trường cho script: `PI_LAB_AUTO=0`, `PI_LAB_UI=0`.

## Bảo trì & Tài liệu

- Kiểm tra nhanh: `~/omp-to-pi-lab/runtime/healthcheck.sh` (thêm `--audit` để quét phụ thuộc).
- [Chế độ làm việc & tự động nạp](docs/features/lab-profiles.md) · [Khung nhập lệnh & TUI](docs/features/prompt-editor.md) · [Báo cáo migration & benchmark](docs/features/migration.md)
