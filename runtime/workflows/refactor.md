---
description: Refactor bảo toàn hành vi
argument-hint: "<yêu cầu>"
---
Xác định hành vi phải giữ và cách kiểm tra trước khi sửa. Nếu có công cụ `Agent`, gọi `lab-scout` để khảo sát nhanh định nghĩa, tham chiếu, nơi gọi và test liên quan trước khi đọc chi tiết. Dùng LSP nếu có để đối chiếu thêm; kiểm tra import động, cấu hình và test. Chuyển đổi đồng bộ các nơi dùng. Sau lần sửa cuối, kiểm tra type, tham chiếu cũ và test hành vi liên quan. Nếu có công cụ `Agent`, gọi `lab-reviewer` rà soát độc lập các file đã sửa trước khi kết thúc; sửa hết lỗi Blocking và nêu rủi ro còn lại.

Yêu cầu: $@
