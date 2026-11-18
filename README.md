# BOO ERP · Module Mua hàng – Frontend

React 18 + Ant Design 5 + Vite 6. Giao diện hi-fi của 27 màn hình (MH-01 → MH-27), hiện dùng dữ liệu mẫu trong `src/data/mock.js`.

## Chạy thử (Windows / VS Code)
```
npm.cmd install
npm.cmd run dev
```
Mở http://localhost:5173. Tài khoản demo (mật khẩu chung `123456`):

| Tên đăng nhập | Vai trò |
|---|---|
| tranthib | Bộ phận yêu cầu |
| nguyenvana | Nhân viên Mua hàng |
| hoangvanq | Quản lý |
| lethih | Nhân viên Kho vận |

## Cấu trúc
- `src/theme.js` – token màu theo logo BOO (đen #141414, bạc hà #CAE8DD, màu chính #157552), font và quy tắc màu nhãn trạng thái.
- `public/` – logo BOO (bản đen, bản trắng nền trong suốt) và favicon.
- `src/components/AppLayout.jsx` – menu trái theo vai trò (ma trận phân quyền), thanh trên cùng.
- `src/App.jsx` – định tuyến + chặn quyền theo vai trò (trang 403).
- `src/pages/*` – các màn hình; đầu mỗi component có chú thích mã MH và UC.
- `src/data/mock.js` – dữ liệu mẫu; khi nối Backend thay bằng lời gọi API.

## Triển khai Vercel
Import repo, Framework preset = Vite. File `vercel.json` đã cấu hình chuyển mọi đường dẫn về `index.html`.
