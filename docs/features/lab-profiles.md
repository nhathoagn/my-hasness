# [FEAT] Chế độ làm việc Pi Lab

## TL;DR
Mở `PI_LAB_PROJECT="$PWD" ~/omp-to-pi-lab/pi-lab` mà không cần nhớ cờ: trong terminal tương tác (TTY), launcher tự bật các tiện ích an toàn không xung đột (`--team`, `--context`, `--sleep`, cùng `--browser`, `--graph`, `--memory` nếu đã cài trên máy, và tự bật `--frontend` nếu `package.json` có React/Next/Vue/Nuxt/Svelte/Angular/Vite). Đặt `PI_LAB_AUTO=0` để tắt tự động.

Các cờ vẫn giữ để chọn thủ công khi cần: chế độ `--frontend`, `--research`, `--plain`; cờ kết hợp `--graph`, `--memory`, `--batch`, `--browser`, `--team`, `--context`, `--braid`, `--sleep`, `--sandbox`, `--statusline` (đặt trước chế độ). `--batch`, `--braid`, `--sandbox`, `--statusline` luôn giữ opt-in. Non-TTY (benchmark/JSON/RPC) không tự bật trừ khi đặt `PI_LAB_AUTO=1`.

## 1. Bối cảnh & Mục tiêu
Không cần nạp công cụ web và multi-agent vào mọi phiên coding. Cấu hình, thư mục phiên và gói npm thuộc Pi Lab.

## 2. Phạm vi
- Mặc định: TypeScript/JavaScript LSP, gồm TSX/JSX. Có điều hướng và diagnostics, không có thao tác rename tự động từ pi-lsp.
- `--frontend`: LSP, hook fe-kit, rule FE, bộ skill frontend và `modern-web-guidance`. Xem [vận hành và giới hạn](migration.md).
- `--research`: tìm kiếm và đọc URL thay cho LSP. Tìm kiếm tự động gửi truy vấn công khai tới Exa trước. Extension chỉ chuyển cùng truy vấn sang DuckDuckGo khi phân loại lỗi là `quota`, `network`, `transient` hoặc `invalid-response`. Lỗi xác thực và lỗi `unknown` không chuyển nguồn. Chỉ định `provider` trực tiếp sẽ bỏ qua chuyển nguồn. Nếu đã biết URL, dùng `fetch_content` thay vì tìm kiếm. Tắt cookie trình duyệt và bật retrieval-only cho extension, không tắt model chính.
- `--team`: cờ tùy chọn nạp subagent (`@gotgenes/pi-subagents`), kết hợp được với coding (LSP), `--frontend` và `--research`; bị bỏ qua trong `--plain`. Dùng `lab-scout` khi chỉ cần đọc/khám phá và `lab-reviewer` khi cần review độc lập (phân loại **Blocking** vs **Non-blocking**, dẫn `file:line`). Cả hai đều chỉ có `read, grep, find, ls`, `inherit_context: false` và `locked: true` (khóa override). Không đồng nghĩa cách ly hệ thống file.
- `--plain`: không nạp các extension và prompt của lab; dùng cùng tài khoản Pi Lab.
 
`PI_LAB_PROJECT="$PWD" ~/omp-to-pi-lab/pi-lab --graph --memory --frontend` mở frontend với hai server MCP. Kiểm tra bằng `/mcp`. `--plain` không nạp hai server này.
 
- `--graph`: tra cứu index Codebase Memory hiện có ở chế độ phân tích. Không tự index dự án, không cấp công cụ xóa hay ghi graph. Chỉ dùng trên repo tin cậy: server có thể đọc các index khác trên máy. Không bật nếu không được phép đưa kết quả truy vấn vào hội thoại model.
- `--memory`: tìm kiếm toàn văn qua Mnemopi. Ví dụ: yêu cầu lưu một quyết định bằng `mnemopi_remember` và tra lại bằng `mnemopi_recall`. Không ghi bí mật. DB tách theo đường dẫn vật lý. `/forget` chỉ xóa ghi chú ghim, không xóa dữ liệu Mnemopi. Không nạp lịch sử OMP.
- `--batch`: tùy chọn bật công cụ `multi_edit` (sửa nhiều file `.ts`/`.tsx` UTF-8 LF trong một lượt qua `ctx.executeTool('edit')`, gom thông báo sạch từ LSP, hoàn tác khi lỗi giữa batch, khóa `.git/pi-batch.lock`). Kết hợp được với `--frontend`; không bỏ qua Evidence Guard, dev-kit hay fe-kit. Bị bỏ qua trong `--plain`, `--research`, `--team`.
- `--browser`: tùy chọn dùng CLI `agent-browser` (cần có trên `PATH`, chạy qua `bash`), tự nạp thư mục skill đi kèm (`agent-browser skills path`) và mẫu prompt `/browser` (`runtime/browser.md`). Kết hợp được với coding/`--frontend`; bị bỏ qua trong `--plain`. Không dùng cookie cá nhân và không vượt CAPTCHA/anti-bot.
- `--context`: bật `context-mode` (giảm context window bằng sandboxed execution, FTS5 search và session continuity).
- `--braid`: bật `pi-braid` (theo dõi plan, memory và completion check cho phiên dài). Không dùng chung với `--sandbox` (cả hai đều thay thế `read/edit/write/bash`); khi bật, `omp-tui.ts` chỉ giữ nhãn thinking và spinner.
- `--sleep`: bật `pi-sleep-agent` (chu trình sleep/dream tổng hợp ký ức có bước review).
- `--sandbox`: bật `pi-deltabox` (phiên sandbox có diff/commit/abort). Không dùng chung với `--braid`; khi bật, `omp-tui.ts` chỉ giữ nhãn thinking và spinner.
- `--statusline`: thay footer `prompt-editor.ts` bằng `@reedchan/statusline` (hai dòng chi tiết, vẫn giữ `omp-tui.ts` khi `PI_LAB_UI=1`).
- *(Lưu ý: `pi-tool-summaries` không tồn tại trên npm (404); hiển thị tool gọn đã có sẵn trong `runtime/omp-tui.ts`.)*

## 3. User Story & Flow
Chạy `PI_LAB_PROJECT="$PWD" ~/omp-to-pi-lab/pi-lab` từ dự án tin cậy. Nếu bỏ biến, launcher mở `~/omp-to-pi-lab/workspace`. Chọn `/refactor` rồi mô tả mục tiêu. Đổi chế độ bằng cách mở lại launcher.

## 4. Specs Chi Tiết
`/code`, `/fast`, `/refactor`, `/debug`, `/plan`, `/review`, `/legacy` là mẫu prompt. `/research` chỉ có trong `--research`. Các mẫu không tự thay đổi quyền hay model. Dùng `--no-tools` nếu chỉ cần câu trả lời không dùng công cụ.

## 5. Cách Triển Khai
`pi-lab` chọn gói trong `runtime/node_modules` và mẫu Markdown trong `runtime/workflows` hoặc `runtime/research.md`. `agent/lsp.json` dùng một tsserver thay vì server cú pháp tách riêng. `runtime/tsconfig.json` kiểm tra các file TypeScript nội bộ. `agent/web-search.json`, `agent/subagents.json` và `agent/agents/lab-scout.md` quy định cách truy xuất web và phân công.

`runtime/project-memory.ts` chuyển khóa thư mục cho `runtime/project-tools.ts` đăng ký MCP. `memory-engine/package-lock.json` ghim Bun macOS ARM64 và Mnemopi; `project-tools.ts` ưu tiên Bun đóng gói theo nền tảng (`@oven/bun-<platform>-<arch>`) và tự fallback về `bun` trên `PATH`. Dữ liệu ở `agent/mnemopi/<khóa>/`; tắt embedding và trích xuất bằng LLM. Không dùng file trong `~/.omp` để nạp ba plugin.

## 6. Trường hợp đặc biệt & Rủi ro
Chỉ mở dự án tin cậy: cấu hình agent cục bộ có thể ghi đè cấu hình lab. Không gửi dữ liệu nội bộ qua tìm kiếm. Agent con dùng quota và các agent khác không có cùng giới hạn với lab-scout. Launcher tắt tự động tìm AGENTS.md và skills; `--frontend` nạp các skill chỉ định. Các file trong cùng profile không tạo sandbox bảo mật.

## 7. Checklist Done
- [x] Điều hướng xuyên hai file TypeScript và lấy tham chiếu.
- [x] Tìm kiếm công khai và đọc pi.dev.
- [x] Chạy lab-scout trên workspace.
- [x] Mở TUI gốc bằng --plain.

## 8. Câu hỏi mở
Chưa đánh giá trên monorepo của người dùng, nhiều agent ghi song song hoặc phiên dài. Không thay thế OMP mặc định trước khi kiểm tra các trường hợp này.
