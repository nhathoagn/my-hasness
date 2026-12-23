# [FEAT] Khung nhập lệnh Pi Lab

## TL;DR
Chạy `~/omp-to-pi-lab/pi-lab` để mở giao diện mới. Dùng `PI_LAB_UI=0 ~/omp-to-pi-lab/pi-lab` để mở giao diện gốc.

## 1. Bối cảnh & Mục tiêu
Theo dõi model, context và hạn mức ngay khi soạn prompt, không cần mở bảng thông tin khác.

## 2. Phạm vi
Chỉ launcher Pi Lab. Không thay đổi OMP hoặc Pi global.

## 3. User Story & Flow
Mở lab, soạn prompt, theo dõi trạng thái ở cạnh dưới. Khi Pi nhận dữ liệu sử dụng, cạnh trên cập nhật các chỉ số có sẵn.

## 4. Specs Chi Tiết
`ctx` là phần trăm context và dung lượng model. `in`, `out`, `cache` là token vào, ra và đọc từ cache trong phiên. `~$` là chi phí ước tính, không phải hóa đơn. `used` là phần trăm đã dùng, số trong ngoặc là thời gian đến lúc reset. Đồng hồ dùng giờ máy. Màn hẹp ưu tiên context và trạng thái.

## 5. Cách Triển Khai
`runtime/prompt-editor.ts` dùng editor và footer của Pi (nét đứt `-`, bố cục tối giản không hộp). `runtime/codex-quota.ts` chỉ nhận thông tin do provider trả về, không gọi API lấy quota riêng. `runtime/omp-tui.ts` thu gọn nhãn thinking (`Thinking... (ctrl+t)`) và thay renderer tool (`read`, `grep`, `edit`, `write`, `bash`) sang kiểu ASCII không khung khi chạy trong TTY. `agent/themes/omp-titanium.json` + `hideThinkingBlock: true` trong `agent/settings.json` đồng bộ bảng màu và thu gọn thinking mặc định giống OMP (`Ctrl+T` để mở/đóng, `Ctrl+E` để mở output tool). Toàn bộ bị tắt khi đặt `PI_LAB_UI=0`.

## 6. Trường hợp đặc biệt & Rủi ro
Hạn mức không xuất hiện nếu thiếu dữ liệu hoặc đã qua giờ reset. Ready cho biết agent đang rảnh, không chứng minh tài khoản còn quota. Giao diện cập nhật theo sự kiện và mỗi 30 giây.

## 7. Checklist Done
- [x] Mở Pi Lab với model đã chọn và hiển thị context.
- [x] Kiểm tra TypeScript strict trên Pi 1.10.0.

## 8. Câu hỏi mở
Provider có trả đủ cửa sổ hạn mức và tên gói trên kết nối thực tế hay không?
