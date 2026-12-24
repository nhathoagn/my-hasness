---
description: Quy trình Scout → Triển khai → Verify → Review độc lập
argument-hint: "<yêu cầu>"
---
Thực hiện theo 4 bước nghiêm ngặt:
1. **Khảo sát cách ly:** Nếu có công cụ `Agent`, gọi `lab-scout` để tìm đúng file, symbol, nơi gọi và test liên quan (trả tóm tắt kèm `file:dòng`, giữ sạch context chính).
2. **Triển khai tối thiểu:** Chỉ sửa đúng phạm vi yêu cầu, bảo toàn hành vi và quy ước của repo.
3. **Kiểm chứng:** Chạy typecheck/test hẹp liên quan (hoặc qua Evidence Guard nếu repo có cấu hình).
4. **Review độc lập:** Nếu có công cụ `Agent`, gọi `lab-reviewer` kiểm tra danh sách file đã sửa và tóm tắt diff để phân loại Blocking vs Non-blocking; xử lý hết lỗi Blocking trước khi báo xong.

Yêu cầu: $@
