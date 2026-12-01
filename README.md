# Mực & Trang — Xưởng Sáng Tác Truyện & Tiểu Thuyết

Trang web sáng tác truyện ngắn, tiểu thuyết và tự động tạo hình nhân vật từ đoạn miêu tả của tác giả.

- **Trang web trực tuyến (GitHub Pages):** https://quanganh296.github.io/MeDocSach_Truyen/

## Tính năng chính
- **Tủ sách trống sạch (không chứa dữ liệu mẫu):** Khi chưa có truyện hay tiểu thuyết, tủ sách và kho nhân vật được giữ trống hoàn toàn cho đến khi tác giả tự sáng tác.
- **Trình soạn thảo truyện / tiểu thuyết:** Quản lý tác phẩm, chương, mục tiêu số từ, định dạng văn bản, 3 giao diện viết (*Sáng / Giấy ngà / Đêm*), chế độ tập trung (Zen Mode), ghi chú dàn ý, tự động lưu và xuất bản (`.html`, `.md`, `.txt`, sao lưu `.json`).
- **Tạo nhân vật tự động từ đoạn miêu tả:** Phân tích mô tả tiếng Việt/tiếng Anh của tác giả (kiểu tóc, màu tóc, dáng mắt, mắt hai màu, biểu cảm, màu da, vết sẹo/dấu ấn, đặc điểm kỳ ảo, phụ kiện, trang phục, đạo cụ, bối cảnh) để dựng chân dung khớp mô tả tức thì, hỗ trợ tinh chỉnh chi tiết, tải ảnh PNG và tùy chọn vẽ tranh AI (Pollinations, Gemini, OpenAI, HuggingFace, Stable Diffusion).
- **Lưu trữ linh hoạt:** Tự động dùng IndexedDB trên trình duyệt khi chạy bản web tĩnh (GitHub Pages) và dùng máy chủ lưu tệp cục bộ khi chạy `npm run dev`.

## Chạy cục bộ
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.
