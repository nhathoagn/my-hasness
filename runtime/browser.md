---
description: Browser automation workflow using agent-browser CLI (isolated sessions, accessibility refs)
---
Dùng `agent-browser` qua công cụ `bash` cho tác vụ kiểm tra và tự động hóa trình duyệt.

1. Nếu cần tra cứu quy trình hoặc flag đúng phiên bản, chạy `agent-browser skills get core` trước.
2. Quy trình chuẩn:
   - Mở trang: `agent-browser open <url>`
   - Lấy cây truy cập với ref tương tác: `agent-browser snapshot -i`
   - Tương tác bằng `@ref` hoặc selector đã xác nhận: `click`, `fill`, `type`, `press`, `wait`, `screenshot <path>`
   - Luôn dọn phiên khi xong: `agent-browser close`
3. An toàn: dùng phiên cô lập; không đọc/nhập thông tin đăng nhập, cookie cá nhân hoặc token riêng tư; không giải/vượt CAPTCHA hay anti-bot gate (dừng và báo người dùng nếu gặp).
4. Báo cáo kết quả phải nêu rõ URL đã mở, `@ref`/selector đã kiểm chứng và đường dẫn screenshot (nếu có).

Yêu cầu: $@
