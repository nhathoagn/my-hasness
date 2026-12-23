# Handoff — OMP → Pi Lab | 22/12/2026

- **Mục tiêu:** chuyển dần coding, refactor lớn và deep research sang Pi, không đánh đổi độ tin cậy.
- **Hiện tại:** đã hoàn tất benchmark **3 vòng × 3 monorepo × 3 agent (27/27 PASS)**, sửa lỗi auto-compaction 450K (`chunked-compaction.mjs`), tách Guard trên TanStack Query, chỉnh lại UI `prompt-editor.ts` (khung thoáng nét đứt `-`, giống ảnh mẫu), thêm reviewer chỉ đọc `agent/agents/lab-reviewer.md` (Stage 5) và `runtime/healthcheck.sh` (Stage 11). Xem chi tiết số đo trong [migration.md](docs/features/migration.md).
- **Quyết định:** hybrid, giữ OMP mặc định cho thay đổi rủi ro cao/phát hành. **Giữ `--batch` opt-in** (chậm hơn `pi` gốc +4,6 s đến +10,1 s median nhưng có rollback nguyên tử). Đã thử 400K–482K và sửa lỗi auto-compaction ngưỡng 450K bằng `runtime/chunked-compaction.mjs` (452.877 → 52.891 token, −88,3%, giữ đúng mã).
- **Root:** `~/omp-to-pi-lab` là Git repo (branch `main`, remote `https://github.com/nhathoagn/my-hasness.git`), đã `.gitignore` toàn bộ `auth.json`, `sessions/`, `mnemopi/`, `project-memory/`, cache và `node_modules/`.
- **Tài liệu:** [Migration và số đo](docs/features/migration.md) · [Profiles](docs/features/lab-profiles.md) · [Editor](docs/features/prompt-editor.md) · [Yêu cầu gốc](workspace/OMP-to-Pi-Master-Prompt.md).

## Đã hoàn thành — không làm lại
- `pi-lab`: Pi 1.11.0, editor/quota, LSP, workflows, `/handoff`, ghi chú dự án, `--frontend` (kèm `modern-web-guidance`), `--research`, `--plain`. Cờ tùy chọn `--graph`, `--memory`, `--batch`, `--browser` (`agent-browser` CLI + skills + `/browser`), `--team`, `--context` (`context-mode`), `--braid` (`pi-braid`), `--sleep` (`pi-sleep-agent`), `--sandbox` (`pi-deltabox`), `--statusline` (`@reedchan/statusline`) đứng trước chế độ. Mnemopi và Bun riêng trong `memory-engine/` (fallback `bun` trên `PATH`).
- `runtime/batch-edit.mjs` (`--batch`, opt-in, không fork core): đăng ký `multi_edit` gọi qua `ctx.executeTool('edit')` nên đi qua toàn bộ hook `tool_call`/`tool_result` (dev-kit, fe-kit, pi-lsp, Evidence Guard). Đã kiểm chứng tự động trên repo Git tạm: sửa nhiều file, giữ nguyên lỗi LSP, chặn đường dẫn tuyệt đối/`..`/`node_modules`/non-TS/symlink/hardlink/CRLF/trùng tên, kiểm tra precondition trước khi ghi, phát hiện thay đổi đồng thời và rollback, khóa `.git/pi-batch.lock` chống hai writer ghi chung, `dev-kit` chặn `*.gen.ts` + rollback file trước, `fe-gate` chặn sửa chưa khai báo nhãn, Evidence Guard chặn khi chưa verify. Gom boilerplate `Successfully replaced` + `✅ typescript: no diagnostics` sạch thành 2 dòng mà không cắt lỗi/cảnh báo.
- Đo tĩnh overhead & tool result boilerplate: `evidence-guard.md` thêm 2.032 B (~508 tok) mỗi phiên Pi Lab; `--frontend` thêm `dev-kit/rules/AGENTS.md` (4.059 B, ~1.015 tok) + 6 rule `fe-kit` (14.821 B, ~3.707 tok). Với 10 file như Changesets, `multi_edit` giảm tool result sạch từ 1.300 B / 41 dòng xuống 487 B / 2 dòng (tiết kiệm 813 B, **62,5%**) và giảm 9 lượt round-trip.
- `runtime/run-paired-bench.mjs`: script benchmark đảo thứ tự dùng lại được cho `omp`, `pi`, `pi-batch` (đọc `benchmark.json` từ `workspace/paired-monorepos.zip`, hỗ trợ `--guard on|off` mà không thêm cờ tắt guard vào `pi-lab`, `--verify` chạy lại `originalTests` + 4 probe độc lập từ ZIP, lưu JSONL/patch/summary ra ngoài repo). Đã qua `node --check` và `--dry-run` cho `--guard on` (18 lượt), `--guard off` (2 lượt) và `--verify` (9 lượt).
- `runtime/evidence-bridge.mjs`: bỏ kiểm tra `canContinue` trước khi thêm lời nhắc. Pi thật thử lại đúng một lần khi thiếu receipt hoặc receipt cũ. Verify hợp lệ không retry, hủy qua RPC trả `aborted: true`.
- Gate phát hành: thử `printf` chứa chuỗi lệnh và mock event, phân biệt HEAD với worktree. Không chạy lệnh phát hành thật. Hook không thu hồi nội dung đã stream.
- `runtime/research.md`: đọc passage bằng `get_search_content`, xác nhận anchor trong HTML raw. `agent/web-search.json`: Exa → DuckDuckGo khi quota/network/transient/invalid-response. Đã thử Exa 429 mock → DuckDuckGo thật. Cả hai có thể bị giới hạn; ưu tiên URL gốc nếu biết.
- Auto-compaction ở ngưỡng hạ thấp giữ được mã giả. `lab-scout` chỉ đọc, khóa override. Đã thử phát hiện xung đột trên hai bản sao, không có khóa ghi chung.
- `ecommerce-marketplace`: chỉ local trên bản sao. TS Language Server đổi 38 vị trí/14 file; 644/644 unit test với mock trước và sau. E2E riêng dùng PostgreSQL thật, dữ liệu giả: hai confirm đồng thời trả 201/409, mỗi đơn chỉ cộng ví một lần. Test gốc `GET /` vẫn 404 thay vì 200; không sửa repo gốc.
- Các thư mục thử và PostgreSQL tạm đã dọn. Không dựa vào trạng thái kernel hay đường dẫn tạm của phiên trước.

## Benchmark gần nhất
- [ZIP benchmark](workspace/paired-monorepos.zip): `benchmark.json` chứa prompt, SHA, lệnh, số đo; 6 patch và probe. Đã áp dụng lại cả 6 trên bản sạch, đúng từng byte. [Patch Changesets riêng](workspace/changesets-cli-2.29.7.patch) thuộc lượt trước, không trộn số liệu.
- OMP 19.8.7 / Pi Lab 1.10.0, `openai-codex/gpt-6.2-sol`, low, `read,grep,edit`, không lưu session. Một lượt hoàn chỉnh mỗi bên mỗi repo, chạy tuần tự. Thời gian CLI không gồm cài đặt và verify ngoài.
- Giây OMP / Pi: Changesets 55,70 / 49,69; TanStack Query 22,92 / 38,30; Floating UI 41,44 / 46,53. Tổng 120,06 / 134,52. Tool calls 23 / 42, edit 4 / 21. Cùng sửa 21 file mỗi bên.
- Mỗi bên đạt 272 test gốc, 37 snapshot, 175 ca độc lập; 1 test Changesets skip từ trước. TS và Prettier qua cả 6, ESLint chỉ Changesets. Có mock Git, storage và clock.
- Không suy rộng: OMP tắt extensions/rules/LSP; Pi giữ Guard, thêm một retry mỗi ca vì model không có shell. Cache và tải mạng không kiểm soát. Chưa tách chi phí Guard khỏi chênh lệch edit.

## Next Steps — bắt đầu từ đây
1. (Chờ xác nhận) Commit & push các thay đổi hiện tại (`agent/agents/lab-reviewer.md`, `runtime/healthcheck.sh`, `runtime/prompt-editor.ts`, `runtime/codex-quota.ts`, `docs/features/lab-profiles.md`, `docs/features/migration.md`, `HANDOFF.md`) cùng commit `a9ba56d` lên `origin/main` (`https://github.com/nhathoagn/my-hasness.git`).
2. (Tùy chọn) Thử song song thực tế (Stage 8) trên repo công việc hằng ngày; kiểm chứng phát hành thật khi có nhu cầu; chạy `runtime/healthcheck.sh --audit` trước khi nâng cấp gói.

## Ràng buộc và kiểm tra
- Chỉ gửi mã công khai được phép. Không đọc/sao chép `agent/auth.json`, nhập DB OMP cũ, sửa global hoặc gỡ OMP. Không chạy phát hành thật. Dùng bản sao repo tin cậy, không động vào production.
- `PI_LAB_PROJECT="$PWD" ~/omp-to-pi-lab/pi-lab --graph --memory --frontend` chạy tại dự án; bỏ biến sẽ dùng `workspace/`. Launcher tắt tự tìm context và skills. TS LSP giữ `useSyntaxServer: never`.
- `cd ~/omp-to-pi-lab && sh -n pi-lab && node --check runtime/evidence-bridge.mjs && runtime/node_modules/.bin/tsc -p runtime && unzip -t workspace/paired-monorepos.zip`
- Trong repo thử: `node ~/Documents/evidence-guard/scripts/guard.mjs verify -- <lệnh>` hoặc `verify --all` khi có cấu hình. Guard chạy từ gốc Git: truyền nguyên chuỗi `'cd packages/<gói> && ../../node_modules/.bin/vitest run …'` khi test cần cwd của package.
- Không tuyên bố có receipt cho Lab. Nếu dùng snapshot Git tạm, nêu rõ phạm vi. Chưa kiểm chứng phát hành thật hoặc phiên 450K.
