---
description: Tính năng mới / viết lại màn hình qua profile cắm rút + dev-kit + Compound Engineering (ce-*)
argument-hint: "<yêu cầu hoặc {SID}>"
---
1. **Resume check:** Nếu có MCP `mykit-context`, gọi `harness_snapshot(cwd)` để đọc 1 lượt git/budget/profile/`HANDOFF.md`/evidence. Nếu đã có plan, `.scratch/migration-<SID>.md` hoặc `HANDOFF.md` cho task này → đọc và chạy tiếp từ bước dang dở, không khảo sát lại.
2. **Profile routing:** Kiểm tra `.mykit/profiles/` (nếu có) và `$MYKIT_HOME/runtime/workflow-profiles/INDEX.md` (mặc định `~/my-hasness/runtime/workflow-profiles/INDEX.md`). Khớp dấu hiệu đặc thù → đọc đúng profile đó (tối đa 2). Không khớp → bỏ qua (0 file đọc thêm).
3. **Check `dev-kit` độc lập (React/TS):** Mặc định dùng rule `dev-kit` (`AGENTS.md`) đã nạp sẵn. Mở `react-architecture/SKILL.md` khi tạo component/feature/slice/action/boundary mới; mở `design-system-ui/SKILL.md` khi tạo UI primitive/overlay. Áp thẳng cho code mới/trong scope; code cũ ngoài scope hoặc trái CR/parity → giữ nguyên và ghi **`Dev-Kit Advisory` (`file:line`)**, không sửa lan.
4. **Thực thi bằng `ce-*` skills** (gọi `Skill` tool nếu host có; nếu host **không có `Skill` tool** thì **đọc trực tiếp `SKILL.md`** của từng skill đang dùng — không bỏ qua vì `skill_unreachable`):
   - `ce-brainstorm` *(chỉ khi chưa chốt yêu cầu/spec)*.
   - `ce-plan` *(đọc `SKILL.md`; tự chọn `Direct`/`Chat brief`/`Durable`; với Migration → khóa kiến trúc theo màn mẫu hệ mới **trước** khi map hành vi cũ; cả màn → **dừng checkpoint** để duyệt hoặc `/compact` trước khi code)*.
   - `ce-work` *(đọc `SKILL.md`; tuân thủ `fe-kit` edit gate 3 nhãn `Runtime owner / Decision / Interface depth`; với profile `migration` → giữ parity hành vi/dữ liệu, viết code idiomatic theo hệ mới, không port cấu trúc cũ, và chạy `legacy-code-guard §3`)*.
   - `ce-code-review` *(đọc `SKILL.md`; kèm check `dev-kit` độc lập + đối chiếu mọi dynamic key như i18n `t("prefix." + x)` với file locale/enum thật + soi **Legacy Transpile Smell** nếu dùng profile `migration`: Blocking vs Non-blocking vs `Dev-Kit Advisory`)*.
   - `ce-compound` *(chỉ khi phát sinh bài học hoặc bẫy mới đáng lưu)*.
5. **An toàn & dừng:** Chỉ chạy ghi/test trên môi trường local theo rule dự án; che secret thành `<REDACTED>`; **không tự `git push`**. Báo kết quả lệnh kiểm chứng kèm exit code, phần chưa kiểm chứng và `Dev-Kit Advisory` còn mở.

Yêu cầu: $@
