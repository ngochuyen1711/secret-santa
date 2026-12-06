# Secret Santa – 3 web riêng, backend dùng chung

## Các link sau khi deploy
- Người tham gia: `/participant`
- BTC: `/admin`
- Người tặng: `/santa`

## Chạy local
1. Cài Node.js 20+.
2. Mở terminal trong thư mục project và chạy `npm install`.
3. Đặt mật khẩu BTC: `ADMIN_PASSWORD=your-strong-password` (Windows PowerShell: `$env:ADMIN_PASSWORD="your-strong-password"`).
4. Chạy `npm start`.
5. Mở `http://localhost:3000/participant`, `/admin`, `/santa`.

Mật khẩu mặc định để thử local: `SantaTest2026!` (đổi trước khi deploy).

## Deploy
Deploy Node app lên host hỗ trợ Node.js (ví dụ Render). Đặt Start Command `npm start`, environment variable `ADMIN_PASSWORD` thành mật khẩu mạnh. Cần persistent disk và đặt `DB_PATH` vào đường dẫn trên disk để SQLite không mất dữ liệu khi redeploy. Dùng 1 instance nếu dùng SQLite.

## Chế độ test
- Mặc định hệ thống là Test Mode.
- BTC có thể đổi mode Live.
- Reset test chỉ xóa dữ liệu có mode `test`, không đụng dữ liệu `live`.
- Reset cần nhập chính xác `XOA DU LIEU TEST`.

Đây là bộ project cần deploy lên hosting để có link internet thật; file zip không tự tạo link public.
