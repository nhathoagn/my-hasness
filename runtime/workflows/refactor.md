---
description: Tái cấu trúc bảo toàn hành vi qua ce-simplify-code / ce-plan + dev-kit + profile cắm rút
argument-hint: "<yêu cầu>"
---
1. **Resume & Độ sâu:** Nếu đã có plan/handoff → làm tiếp. Refactor **chỉ đổi cấu trúc, 100% bảo toàn hành vi** — kể cả khi prompt gợi ý *"thấy bug nhỏ thì sửa luôn / feel free to fix small bugs along the way"*, **vẫn không được trộn bugfix vào đợt refactor này**; chỉ ghi lại thành mục riêng để xử lý bằng `/fixbug` (trừ khi người dùng xác nhận rõ muốn chuyển sang sửa bug riêng). Nếu chưa rõ độ sâu, dùng `refactor-depth-options` chốt 1 mức trước khi sửa.
2. **Baseline, Callers & Profile:** Chụp baseline hành vi (test hiện tại/output/trạng thái màn). Nếu có `Agent`, gọi `lab-scout` rà định nghĩa, tham chiếu, callers và test; dùng LSP nếu có, kiểm import động/config/export. Kiểm tra `.mykit/profiles/` và `$MYKIT_HOME/runtime/workflow-profiles/INDEX.md` (mặc định `~/omp-to-pi-lab/runtime/workflow-profiles/INDEX.md`) nếu task đặc thù (vd Migration-adjacent để không vỡ parity).
3. **Rẽ nhánh theo phạm vi** (nạp skill `ce-*` thật):
   - **Cục bộ (1–3 file):** vào thẳng **`ce-simplify-code`** (bảo toàn hành vi, không chạy thêm `ce-code-review`).
   - **Rộng / đổi cấu trúc / shared primitive:** mở `react-architecture` (+ `react-arch-audit` nếu React/TS) → **`ce-plan`** *(tách bước tidy khỏi thay đổi hành vi)* → **`ce-work`** *(`fe-kit` edit gate 3 nhãn, chuyển đổi đồng bộ callers, so baseline sau từng bước)* → **`ce-code-review`** *(invariants + check `dev-kit` độc lập + `lab-reviewer` nếu có `Agent`; ngoài scope/trái CR ghi `Dev-Kit Advisory` `file:line`)*.
4. **Compound (có điều kiện):** Chỉ gọi `ce-compound` khi rút ra boundary/pattern mới đáng tái dùng.
5. **An toàn & dừng:** Che secret `<REDACTED>`, **không tự `git push`**. Báo thay đổi cấu trúc, so baseline before/after, lệnh kiểm chứng + exit code, `Dev-Kit Advisory` và rủi ro còn lại.

Yêu cầu: $@
