# Gõ Giùm

Gõ Giùm là tiện ích Chrome (Manifest V3) gợi ý bình luận tiếng Việt trên **Facebook, Threads và X**, đúng xưng hô và đúng dịp. Khung gợi ý (nút ✨) có 6 giao diện, chọn bằng nút bảng màu trong khung. Theo mặc định, người dùng tự xem lại và tự gửi bình luận. Tùy chọn **Gửi luôn khi bấm chọn câu** cho phép gửi ngay khi chọn một câu gợi ý.

## Tính năng chính

- Kiểu nói chuyện: ghép người nhận, tính cách và style; xưng hô theo quan hệ và giọng vùng miền.
- Độ dài tùy chọn, prompt riêng và bản xem prompt gửi cho AI.
- Nhiều nguồn AI (Gemini, OpenAI, Claude, Groq, OpenRouter, DeepSeek, Cloudflare Workers AI, máy chủ tương thích OpenAI) có dự phòng.
- Trang cài đặt giao diện sáng/tối, thống kê sử dụng lưu trên máy.

## Các trang được hỗ trợ

| Trang | Địa chỉ |
| --- | --- |
| Facebook | `www.facebook.com`, `web.facebook.com` |
| X (Twitter) | `x.com`, `twitter.com` |
| Threads | `www.threads.com`, `www.threads.net` |

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Nghiên cứu](docs/nghien-cuu.md) | Khảo sát đối thủ, xưng hô tiếng Việt, lựa chọn AI, chính sách |
| [Kế hoạch bước 1](docs/ke-hoach-buoc-1.md) | Thử nghiệm chèn chữ vào ô bình luận |
| [Chính sách quyền riêng tư](docs/privacy-policy.md) | Dữ liệu được đọc, gửi và lưu |
| [Hướng dẫn đưa lên Chrome Web Store](docs/huong-dan-len-store.md) | Quy trình đóng gói và gửi duyệt |

Trang giới thiệu nằm tại [docs/index.html](docs/index.html) và có bản demo tương tác. Triển khai lên Cloudflare bằng một lần nhấp:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/kivie9/social-quick-reply-ext)

Cấu hình triển khai nằm trong [wrangler.jsonc](wrangler.jsonc): chỉ thư mục `docs/` được phát hành, và [docs/.assetsignore](docs/.assetsignore) loại các tệp `.md` nội bộ khỏi bản triển khai. Để xuất bản bằng GitHub Pages: **Settings → Pages → Deploy from a branch → `main`, thư mục `/docs`**. Để xem trên máy cục bộ, chạy `npm run serve` và mở `http://localhost:5173/docs/index.html`.

## Cài đặt (dành cho dev)

1. Mở `chrome://extensions` (Cốc Cốc: `coccoc://extensions`; Edge: `edge://extensions`).
2. Bật **Developer mode**.
3. Chọn **Load unpacked** và trỏ tới thư mục dự án.
4. Ở lần đầu, tiện ích chạy **Chế độ thử (không gọi AI)**: câu mẫu được tạo cục bộ theo xưng hô và dịp, không cần API key. Chế độ này đủ để kiểm tra giao diện và thao tác điền chữ. Nếu chỉ cần thử nghiệm, bỏ qua bước 5.
5. Để dùng AI thật, cấu hình trong trang cài đặt (tự mở ở lần cài đầu tiên):
   - Chọn **Tôi đã hiểu và đồng ý**.
   - Chọn nhà cung cấp AI, nhập API key và chọn **Lưu**. Chrome yêu cầu cấp quyền gọi địa chỉ API của nhà cung cấp; chọn Cho phép. Sau đó chọn **Kiểm tra**.
   - Khai báo giới tính, độ tuổi và giọng của người viết.
6. Truy cập facebook.com, nhấp vào ô bình luận rồi chọn ✨ hoặc nhấn **Alt+Q**. Phím tắt đổi được tại `chrome://extensions/shortcuts`.

Trang cài đặt mở lại bằng cách chọn biểu tượng Gõ Giùm trên thanh công cụ. Các bước lấy API key của từng nhà cung cấp nằm trong form thêm AI của trang cài đặt.

## Cấu trúc

```text
manifest.json
src/background/   service worker: dựng prompt, gọi AI, đọc kết quả
src/content/      chạy trên Facebook/Threads/X (selectors.js chứa mọi hook DOM theo trang): nút ✨, khung 2 tab, đọc bài, điền chữ
src/options/      trang cài đặt: kết nối AI, kiểu nói chuyện, người quen, danh mục, khung ✨, dữ liệu và thống kê
src/shared/       danh mục xưng hô/dịp/tính cách, nhà cung cấp AI và hướng dẫn lấy key, lưu trữ, thống kê
dev/              trang thử chạy ngoài Chrome (AI giả lập)
test/             unit test (node:test)
scripts/          server thử, tạo icon, kiểm tra tĩnh
```

## Phát triển

Dự án không yêu cầu bước build hoặc `npm install`. Yêu cầu Node.js 22 trở lên để chạy kiểm thử.

```powershell
npm test
```

```powershell
npm run check
```

```powershell
npm run serve
```

- `npm run check`: kiểm tra các tệp mà manifest tham chiếu có tồn tại, các đường dẫn import hợp lệ, và quét các chuỗi giống khóa bí mật.
- Trang thử: `http://127.0.0.1:5173/dev/test-page.html` (bài Facebook mô phỏng, trình soạn thảo Lexical, AI giả lập), `http://127.0.0.1:5173/dev/test-sites.html?site=x` và `?site=threads` (DOM mô phỏng của X và Threads) và `http://127.0.0.1:5173/dev/options-preview.html` (trang cài đặt). Cổng được đổi bằng biến môi trường `PORT`.
- `npm run icons`: tạo lại biểu tượng.
- `npm run package`: đóng gói `dist/gogium-<phiên bản>.zip` với nội dung tương đương mã nguồn trong repo.
- `npm run package:store`: chạy kiểm tra và kiểm thử, sau đó đóng gói bản nộp Store (loại bỏ quyền truy cập rộng, ẩn nhà cung cấp "Tùy chỉnh"). Xem [hướng dẫn](docs/huong-dan-len-store.md).

## Bảo mật và quyền riêng tư

- **Mã nguồn không chứa khóa hoặc mật khẩu.** API key do người dùng nhập và được lưu trong `chrome.storage.local` trên máy. Chỉ service worker và trang cài đặt đọc được key; script chạy trên trang web không truy cập key.
- Key được gửi qua header, không đặt trong URL. Nếu thông báo lỗi của nhà cung cấp chứa key, key được che trước khi hiển thị.
- Quyền: chỉ `storage` và các trang được hỗ trợ (bảng ở trên). Quyền gọi địa chỉ API chỉ được yêu cầu khi người dùng chọn Lưu, và chỉ áp dụng cho địa chỉ của nhà cung cấp đã chọn. Trang cài đặt (mục Dữ liệu) liệt kê các trang và quyền này.
- Thống kê sử dụng chỉ gồm số đếm theo ngày, kiểu nói chuyện, trang và AI; không chứa nội dung bài viết, câu viết hay tên người. Dữ liệu nằm trong `chrome.storage.local`, giữ tối đa 90 ngày và xóa được trong trang cài đặt.
- Service worker chỉ nhận thông điệp từ chính tiện ích, gửi từ các trang được hỗ trợ. Dữ liệu từ trang được kiểm tra và giới hạn độ dài trước khi sử dụng.
- Nội dung bài viết được đánh dấu là dữ liệu trong prompt nhằm chống prompt injection. Kết quả AI chỉ hiển thị dưới dạng văn bản; các câu chứa liên kết bị loại.
- Giao diện chèn vào trang nằm trong Shadow DOM ở chế độ `closed`; mã không dùng `innerHTML` hoặc `eval`. Trang cài đặt áp dụng CSP chặt.
- Bình luận chỉ được gửi khi người dùng đã bật "Gửi luôn khi bấm chọn câu" (mặc định tắt) và chọn một câu gợi ý. Tiện ích không quét news feed; chỉ đọc bài viết tại ô bình luận mà người dùng chọn ✨.
- `.gitignore` loại trừ `.env*`, `*.pem`, `*.key`.
- Giới hạn đã biết: key được lưu dạng văn bản thuần trong hồ sơ trình duyệt và có thể bị đọc bởi người dùng chung máy và hồ sơ Chrome. Trang cài đặt cung cấp chức năng xóa key.
