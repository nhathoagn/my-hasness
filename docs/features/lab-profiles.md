# [FEAT] Chế độ làm việc Pi Lab (không cần nhớ cờ)

## TL;DR
Chỉ cần một lệnh:
```sh
PI_LAB_PROJECT="$PWD" ~/omp-to-pi-lab/pi-lab
```
Mọi công cụ an toàn đều tự bật trong terminal tương tác (TTY). Cờ duy nhất còn lại là `--plain` (mở Pi gốc không nạp extension Lab). Dùng `PI_LAB_AUTO=0` hoặc `PI_LAB_UI=0` khi chạy script/benchmark.

## 1. Bối cảnh & Mục tiêu
Loại bỏ gánh nặng nhớ nhiều cờ tùy chọn. Các tiện ích không tự động được hoặc xung đột (`pi-braid`, `pi-deltabox`, `@reedchan/statusline`, `runtime/batch-edit.mjs`) đã được gỡ bỏ cho gọn.

## 2. Tự động nạp khi chạy `pi-lab` trong TTY
- **Luôn nạp (cả TTY và script):**
  - TypeScript/JavaScript LSP gom theo lượt (`runtime/lsp-batched.mjs`, `useSyntaxServer: never`; đặt `PI_LAB_LSP_BATCH=0` để quay về chế độ từng file).
  - `evidence-bridge.mjs` hỗ trợ **auto-verify** khi có `.evidence-guard.json` hoặc `tsconfig.json` + `node_modules/.bin/tsc` (PASS → ghi receipt, không retry; đặt `PI_LAB_AUTO_VERIFY=0` để tắt).
  - `phase-router.ts` tự chuyển mức `thinking` theo slash workflow (`/plan`, `/review` → `high`; `/debug`, `/legacy`, `/refactor`, `/ship`, `/verify-pw` → `medium`; `/code`, `/fast` → `low`; lệnh `/phase` để xem hoặc `reset`).
  - `turn-checkpoint.ts` tạo snapshot Git ngầm bằng `GIT_INDEX_FILE` tạm (không chạm `git log`/`git stash`) trước lượt có `edit`/`write`, kèm lệnh `/checkpoint`, `/diff`, `/undo`.
  - Bộ `runtime/pw-verify/` (`select-specs.mjs`, `cluster-failures.mjs`, `before-after-report.mjs`, `evidence-hook.ts`) hỗ trợ chọn spec Tầng 1 theo bán kính ảnh hưởng, gom cụm lỗi Playwright và sinh report HTML/Markdown Before/After kèm ảnh.
  - `project-memory.ts`, `chunked-compaction.mjs`, `/handoff`, `dev-kit-guards.mjs`, và 9 workflow (`/code`, `/fast`, `/refactor`, `/debug`, `/plan`, `/review`, `/legacy`, `/ship`, `/verify-pw`).
- **Tự bật trong TTY (`PI_LAB_AUTO=1`):**
  - Subagent (`@gotgenes/pi-subagents`): `lab-scout` (`model: google/gemini-3.5-flash-lite`, `thinking: low`, tự fallback về model cha nếu thiếu auth) và `lab-reviewer` (`thinking: high`), đều chỉ đọc, `inherit_context: false`, `locked: true`.
  - `context-mode` (tiết kiệm context, FTS5 search, session continuity).
  - `pi-sleep-agent` (chu trình sleep/dream tổng hợp ký ức có bước review).
  - `pi-web-access` (Exa → DuckDuckGo fallback, `allowBrowserCookies: false`, kèm `/research`).
  - `agent-browser` CLI + skills + `/browser` (nếu có `agent-browser` trên `PATH`).
  - Codebase Memory MCP (nếu có `~/.local/bin/codebase-memory-mcp`) và Mnemopi (nếu có `memory-engine/node_modules/@oh-my-pi/pi-mnemopi`).
  - Frontend (`fe-gate.ts`, rule FE, skill `dev-kit`/`plugin-architecture` và `modern-web-guidance`) nếu `package.json` ở thư mục dự án có `react`, `next`, `vue`, `nuxt`, `svelte`, `@angular/core` hoặc `vite`.
- **UI (`PI_LAB_UI=1` mặc định):** `prompt-editor.ts` (nét đứt `-` giống OMP) và `omp-tui.ts` (theme `omp-titanium`, thu gọn thinking `Ctrl+T`, compact ASCII tool UI + spinner).
- **Thoát nhanh:** `--plain` tắt toàn bộ extension và prompt của Lab; dùng cùng tài khoản Pi Lab.

## 3. Cách Triển Khai & Bảo mật
- `DISABLE_TELEMETRY=1` được export sẵn trong `pi-lab` để tắt Clearcut telemetry của `modern-web-guidance`.
- `runtime/project-tools.ts` ưu tiên Bun đóng gói theo nền tảng (`@oven/bun-<platform>-<arch>`) và tự fallback sang `bun` trên `PATH`. Dữ liệu Mnemopi ở `agent/mnemopi/<khóa>/`; tắt embedding và trích xuất LLM.
- Chỉ mở dự án tin cậy; không gửi dữ liệu nội bộ qua tìm kiếm web; không dùng cookie cá nhân; không vượt CAPTCHA/anti-bot.
- `PI_LAB_AUTO=0` được dùng tự động trong non-TTY (benchmark/JSON/RPC) để giữ kết quả đo ổn định.
