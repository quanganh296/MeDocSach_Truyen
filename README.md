# Mực & Trang — Xưởng Sáng Tác Truyện & Tiểu Thuyết

Trang web sáng tác truyện ngắn, tiểu thuyết và tự động tạo hình nhân vật từ đoạn miêu tả của tác giả.

- **Trang web trực tuyến (GitHub Pages):** https://quanganh296.github.io/MeDocSach_Truyen/

## Tính năng chính
- **Đăng ký & Đăng nhập tài khoản tác giả:** Mỗi tài khoản tác giả có tủ sách và kho nhân vật riêng biệt (mật khẩu băm an toàn kèm salt), hỗ trợ cả chế độ khách và hoạt động ngay trên GitHub Pages.
- **Tủ sách trống sạch (không chứa dữ liệu mẫu):** Khi chưa có truyện hay tiểu thuyết, tủ sách và kho nhân vật được giữ trống hoàn toàn cho đến khi tác giả tự sáng tác.
- **Trình soạn thảo truyện / tiểu thuyết:** Quản lý tác phẩm, chương, mục tiêu số từ, định dạng văn bản, 3 giao diện viết (*Sáng / Giấy ngà / Đêm*), chế độ tập trung (Zen Mode), ghi chú dàn ý, tự động lưu và xuất bản (`.html`, `.md`, `.txt`, sao lưu `.json`).
- **Tạo nhân vật tự động từ đoạn miêu tả với 9 phong cách thiết kế:** Chọn hoặc miêu tả trực tiếp phong cách **Người que (Stickman)**, **Hoạt hình 2D**, **Manga (Đen trắng screentone)**, **Anime**, **3D Render**, **Chibi dễ thương**, **Pixel Art 16-bit**, **Cổ trang Thủy mặc**, **Sơn dầu Kỳ ảo** — hệ thống phân tích mô tả tiếng Việt/tiếng Anh và dựng hình khớp từng chi tiết, cho phép chuyển đổi qua lại tức thì, tinh chỉnh thủ công, tải ảnh PNG và tùy chọn vẽ tranh AI.
- **Lưu trữ linh hoạt:** Tự động dùng IndexedDB trên trình duyệt khi chạy bản web tĩnh (GitHub Pages) và dùng máy chủ lưu tệp cục bộ khi chạy `npm run dev`.

## Chạy cục bộ
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.

