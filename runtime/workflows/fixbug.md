---
description: Sửa lỗi đi thẳng ce-debug + fe-kit/dev-kit + profile cắm rút (chuyển phiên, migration)
argument-hint: "<mô tả lỗi hoặc {SID}>"
---
1. **Resume & Profile check:** Nếu có MCP `mykit-context`, gọi `harness_snapshot(cwd)` để đọc 1 lượt git/budget/profile/`HANDOFF.md`/evidence. Nếu đã có phân tích/plan/handoff cho lỗi này → đọc và làm tiếp. Kiểm tra `.mykit/profiles/` và `$MYKIT_HOME/runtime/workflow-profiles/INDEX.md` (mặc định `~/my-hasness/runtime/workflow-profiles/INDEX.md`); nếu khớp `migration` → đọc trọn đúng event lỗi ở 2 hệ và kiểm CR trước.
2. **Đi thẳng vào skill `ce-debug`** (nạp `SKILL.md` hoặc gọi `Skill` tool — không chạy vòng điều tra trùng lặp) kèm 4 ràng buộc cứng:
   - **`fe-kit` bug gate:** đủ 7 nhãn (`Runtime owner`, `Decision`, `Interface depth`, `Trigger`, `Expected`, `Actual`, `Root cause` ở upstream producer); budget mặc định **`≤ 2` file non-test**; **Rule of Two** nếu vá lần 2 cùng cơ chế; đóng vòng bằng `convergence-gate`.
   - **Impact sweep:** quét mọi writer/reader của field/state bị sửa (`Impact:` list) và tránh tạo state holder thứ 2.
   - **Check `dev-kit` độc lập (React/TS):** dùng rule `AGENTS.md` sẵn có (state ownership, hook/effect, stale lookup/race). Sửa phần thuộc đúng root cause; nợ kiến trúc ngoài budget → ghi **`Dev-Kit Findings (Follow-up)` (`file:line`)**, cấm tiện tay refactor.
   - **An toàn & dừng:** Chỉ repro/ghi trên DB local theo rule dự án; che secret thành `<REDACTED>`; **không tự `git push`**.
3. **Review & Compound (có điều kiện):** Chỉ gọi `ce-code-review` khi chạm shared/contract hoặc `> 2` file; chỉ gọi `ce-compound` khi có bài học phòng ngừa mới.
4. **Chốt báo cáo:** Nêu nguyên nhân gốc, lệnh kiểm chứng + exit code, kết quả chạy lại `Trigger` và từng `Impact:` flow, phần chưa kiểm chứng và `Dev-Kit Findings`.

Yêu cầu: $@
