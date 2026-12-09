# Gõ Giùm

Chrome extension gợi ý bình luận Facebook tiếng Việt **đúng xưng hô, đúng dịp**. Mặc định bạn tự xem và tự nhấn Enter để gửi; bật **Gửi luôn khi bấm chọn câu** nếu muốn bấm là gửi.

Nghiên cứu: [docs/nghien-cuu.md](docs/nghien-cuu.md) · Kế hoạch bước 1: [docs/ke-hoach-buoc-1.md](docs/ke-hoach-buoc-1.md)

## Cài để dùng thử

1. Mở `chrome://extensions` (Cốc Cốc: `coccoc://extensions`, Edge: `edge://extensions`).
2. Bật **Developer mode**.
3. Bấm **Load unpacked** → chọn thư mục dự án này.
4. Mặc định là **Chế độ thử (không gọi AI)**: câu mẫu tạo ngay trên máy theo đúng xưng hô và dịp, không cần key. Đủ để thử giao diện và việc điền chữ; bỏ qua bước 5 nếu chỉ thử.
5. Khi muốn dùng AI thật, trong trang cài đặt (tự mở lần đầu):
   - Tick **Tôi đã hiểu và đồng ý**.
   - Chọn nhà cung cấp AI, dán API key, bấm **Lưu** (Chrome sẽ hỏi quyền gọi địa chỉ API, bấm Cho phép), rồi **Kiểm tra**.
   - Chọn giới tính, tuổi, giọng của bạn.
6. Vào facebook.com, bấm vào ô bình luận, bấm ✨ (hoặc **Alt+G**).

Mở lại trang cài đặt: bấm icon Gõ Giùm trên thanh công cụ.

Gợi ý: Google Gemini có gói miễn phí, lấy key tại Google AI Studio. Nếu báo "Không tìm thấy mô hình", bấm **Tải danh sách** và chọn mô hình khác.

## Cách dùng

- **Tab Mẫu** (mặc định): chọn một mẫu (người nhận + tính cách + style) → 3 câu hiện ra. Tick "Luôn dùng mẫu này cho …" để lần sau tự chọn với người đó.
- **Tab Tùy chỉnh**: chọn từng thứ (quan hệ, dịp, độ dài, emoji, giọng, đọc bình luận) → **Viết**. **Lưu thành mẫu** để dùng lại.
- Bấm một câu để điền vào ô. Bật công tắc **Gửi luôn khi bấm chọn câu** (trong khung hoặc trang cài đặt) để bấm là gửi ngay. Nút **Viết khác / Ngắn hơn / Vui hơn / Trang trọng hơn** để viết lại.

## Cấu trúc

```text
manifest.json
src/background/   service worker: dựng prompt, gọi AI, đọc kết quả
src/content/      chạy trên Facebook: nút ✨, khung 2 tab, đọc bài, điền chữ
src/options/      trang cài đặt
src/shared/       danh mục xưng hô/dịp/tính cách, nhà cung cấp, lưu trữ
dev/              trang thử chạy ngoài Chrome (AI giả lập)
test/             unit test (node:test)
scripts/          server thử, tạo icon, kiểm tra tĩnh
```

## Phát triển

Không cần build hay `npm install`. Cần Node.js 22+ để chạy test.

```powershell
npm test
```

```powershell
npm run check
```

```powershell
npm run serve
```

- `npm run check`: kiểm tra mọi file manifest trỏ tới đều tồn tại, mọi import đúng đường dẫn, và quét chuỗi giống khóa bí mật.
- Trang thử: `http://127.0.0.1:5173/dev/test-page.html` (bài Facebook giả + Lexical + AI giả) và `http://127.0.0.1:5173/dev/options-preview.html` (trang cài đặt). Đổi cổng bằng biến môi trường `PORT`.
- `npm run icons`: vẽ lại icon.

## Bảo mật và quyền riêng tư

- **Không có khóa hay mật khẩu nào trong code.** API key do người dùng nhập, lưu ở `chrome.storage.local` trên máy. Chỉ service worker và trang cài đặt đọc key; script chạy trên Facebook không bao giờ đọc key.
- Key gửi qua header (không đặt trong URL). Nếu nhà cung cấp trả lỗi có chứa key, key bị che trước khi hiển thị.
- Quyền: chỉ `storage` và facebook.com. Quyền gọi địa chỉ API chỉ xin khi bạn bấm Lưu, đúng địa chỉ của nhà cung cấp đã chọn.
- Service worker chỉ nhận tin nhắn từ chính extension, gửi từ facebook.com. Dữ liệu từ trang được kiểm tra và cắt độ dài trước khi dùng.
- Nội dung bài viết được đánh dấu là dữ liệu trong prompt để chống prompt injection. Kết quả AI chỉ hiển thị dạng chữ; câu chứa link bị loại.
- Giao diện trên Facebook nằm trong Shadow DOM đóng; không dùng `innerHTML` hay `eval`. Trang cài đặt có CSP chặt.
- Chỉ gửi bình luận khi bạn đã bật "Gửi luôn khi bấm chọn câu" (mặc định tắt) và bấm chọn một câu. Không quét news feed; chỉ đọc đúng bài bạn bấm ✨.
- `.gitignore` chặn `.env*`, `*.pem`, `*.key`.
- Giới hạn đã biết: key lưu dạng chữ thường trong hồ sơ trình duyệt; ai dùng chung máy và hồ sơ Chrome có thể đọc được. Trang cài đặt có nút xóa key.
