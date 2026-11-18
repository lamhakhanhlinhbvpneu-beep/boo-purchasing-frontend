# BOO ERP · Module Mua hàng – Frontend

React 18 + Ant Design 5 + Vite 6. Giao diện 27 màn hình (MH-01 → MH-27), lấy dữ liệu từ API backend.

## Chạy trên máy
1. Chạy backend trước (xem README của `boo-purchasing-backend`), API mặc định ở http://localhost:4000.
2. `npm.cmd install`
3. `npm.cmd run dev` → http://localhost:5173

Khi triển khai, frontend gọi `/api/...` trên chính tên miền của mình; `vercel.json` chuyển tiếp ngầm sang backend nên người dùng không thấy địa chỉ backend. Đổi địa chỉ backend thì sửa dòng `destination` trong `vercel.json`.

Tài khoản dữ liệu mẫu (mật khẩu chung `123456`):

Tên đăng nhập là mã nhân sự: tên + chữ cái đầu của họ và tên đệm, không dấu (Phạm Minh Tuấn → `tuanpm`); trùng mã thì đánh số 1, 2, 3… Email là `[mã nhân sự]@boofashion.vn`.

| Tên đăng nhập | Họ tên | Vai trò |
|---|---|---|
| ngocttb, tuanpm | Trần Thị Bảo Ngọc, Phạm Minh Tuấn | Bộ phận yêu cầu – Thiết kế & Phát triển sản phẩm |
| phucdv, thuvt | Đặng Văn Phúc, Vũ Thị Thu | Bộ phận yêu cầu – Kế hoạch sản xuất |
| hanhlt1, sonnt | Lê Thanh Hạnh, Ngô Thanh Sơn | Bộ phận yêu cầu – Bán lẻ & Chuỗi cửa hàng |
| huongdt / baolq | Đỗ Thị Hương / Lý Quốc Bảo | Bộ phận yêu cầu – Marketing / Thương mại điện tử |
| annv, maitt, namlh | Nguyễn Văn An, Trần Thị Mai, Lê Hoàng Nam | Nhân viên Mua hàng |
| quanghv, lanpt | Hoàng Văn Quang, Phạm Thu Lan | Quản lý |
| hanhlt2, ducnv, thuta | Lê Thị Hạnh, Nguyễn Văn Đức, Trần Anh Thư | Nhân viên Kho vận |

## Cấu trúc
- `src/api.js` – gọi API, giữ phiên đăng nhập (tự gia hạn, hết hạn sau 30 phút không thao tác).
- `src/data/lookups.js` – danh mục dùng chung (mặt hàng, NCC, bộ phận, kho) tải sau khi đăng nhập.
- `src/theme.js` – màu theo logo BOO và quy tắc màu nhãn trạng thái.
- `src/components/AppLayout.jsx` – menu trái theo vai trò, thanh trên cùng.
- `src/pages/*` – các màn hình; đầu mỗi component ghi mã MH và UC tương ứng.

## Triển khai Vercel
Framework preset = Vite. **Không** đặt biến `VITE_API_URL` (để frontend dùng đường chuyển tiếp `/api`).
