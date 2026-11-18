# BOO ERP · Module Mua hàng – Frontend

React 18 + Ant Design 5 + Vite 6. Giao diện 27 màn hình (MH-01 → MH-27), lấy dữ liệu từ API backend.

## Chạy trên máy
1. Chạy backend trước (xem README của `boo-purchasing-backend`), API mặc định ở http://localhost:4000.
2. `npm.cmd install`
3. `npm.cmd run dev` → http://localhost:5173

Muốn trỏ tới API khác (ví dụ API đã triển khai trên Vercel): sao chép `.env.example` thành `.env` và sửa `VITE_API_URL`.

Tài khoản dữ liệu mẫu (mật khẩu chung `123456`):

| Tên đăng nhập | Vai trò |
|---|---|
| tranthib, dangvanp, buithil | Bộ phận yêu cầu (Thiết kế, Sản xuất, Kinh doanh) |
| nguyenvana | Nhân viên Mua hàng |
| hoangvanq | Quản lý |
| lethih | Nhân viên Kho vận |

## Cấu trúc
- `src/api.js` – gọi API, giữ phiên đăng nhập (tự gia hạn, hết hạn sau 30 phút không thao tác).
- `src/data/lookups.js` – danh mục dùng chung (mặt hàng, NCC, bộ phận, kho) tải sau khi đăng nhập.
- `src/theme.js` – màu theo logo BOO và quy tắc màu nhãn trạng thái.
- `src/components/AppLayout.jsx` – menu trái theo vai trò, thanh trên cùng.
- `src/pages/*` – các màn hình; đầu mỗi component ghi mã MH và UC tương ứng.

## Triển khai Vercel
Framework preset = Vite. Thêm biến môi trường `VITE_API_URL` = địa chỉ backend trên Vercel rồi Redeploy.
