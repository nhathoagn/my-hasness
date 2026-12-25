---
description: Tìm root cause và sửa nhanh + check dev-kit (dùng /fixbug cho bug phức tạp hoặc profile đặc thù)
argument-hint: "<yêu cầu>"
---
Fast path 1 pass cho lỗi nhỏ, dễ khoanh vùng (bug phức tạp, nhiều impact hoặc khớp profile đặc thù như migration → chuyển sang **`/fixbug`**).

1. **Tái hiện:** Ghi rõ `Trigger / Expected / Actual`; chưa tái hiện được thì kiểm chứng có kiểm soát, không đoán patch.
2. **Root cause & impact:** Lần ngược tới upstream producer/rule phát sinh sai lệch (first-fix owner), rà nơi đọc/ghi field/state liên quan, tránh tạo state holder thứ 2.
3. **Check `dev-kit` độc lập (React/TS):** Dùng rule `AGENTS.md` sẵn có (state ownership, hook/effect, race condition). Sửa đúng phần thuộc root cause; nợ ngoài phạm vi ghi **`Dev-Kit Findings (Follow-up)`**.
4. **Sửa gốc & kiểm chứng:** Sửa nguyên nhân thay vì che triệu chứng, thêm/cập nhật test khóa lỗi `Actual -> Expected`, chạy case lỗi lẫn case bình thường trên local (che secret `<REDACTED>`, không tự `git push`). Báo nguyên nhân, lệnh + exit code và `Dev-Kit Findings`.

Yêu cầu: $@
