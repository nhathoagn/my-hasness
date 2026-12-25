---
description: Triển khai nhanh có kiểm chứng + check dev-kit (dùng /coding cho task lớn hoặc profile đặc thù)
argument-hint: "<yêu cầu>"
---
Fast path 1 pass cho task nhỏ, rõ phạm vi (task lớn, nhiều lát cắt hoặc khớp profile đặc thù như migration → chuyển sang **`/coding`**).

1. **Tiền kiểm:** Chốt tiêu chí chấp nhận, đọc quy ước dự án, tìm logic/exemplar có sẵn và nơi gọi để quyết định `reuse | extend | feature-local | shared`.
2. **Check `dev-kit` độc lập (React/TS):** Dùng rule `AGENTS.md` sẵn có (ranh giới feature/screen, state modeling, deep module). Rule dự án không nói rõ thì áp thẳng; trái CR/parity bắt buộc thì giữ parity và ghi **`Dev-Kit Advisory` (`file:line`)**.
3. **Triển khai tối thiểu:** Sửa nhỏ nhất đáp ứng yêu cầu, giữ nguyên thay đổi của người dùng, tuân thủ `fe-kit` edit gate nếu repo bật gate. Chỉ chạy trên local, che secret `<REDACTED>`, không tự `git push`.
4. **Kiểm chứng:** Chạy typecheck/lint/test liên quan sau lần sửa cuối; báo lệnh + exit code và phần chưa kiểm chứng.

Yêu cầu: $@
