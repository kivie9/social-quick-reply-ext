# Kế hoạch code — Bước 1: Thử chèn chữ vào ô bình luận Facebook

Cập nhật: 09/12/2026

## Mục tiêu

Xác định **tiện ích có điền được chữ vào ô bình luận Facebook hay không, và cách chèn nào ổn định nhất**. Bước này chưa gọi AI, chưa dùng API key và chưa có preset. Kết quả quyết định tính khả thi của dự án.

Điều kiện hoàn thành bước 1:

- Tiện ích cài được ở chế độ developer và hiển thị nút ✨ khi ô bình luận được focus.
- Nút ✨ mở khung thử nghiệm với 3 cách chèn và chế độ "Tự động" (thử lần lượt đến khi thành công).
- Bảng kết quả ở cuối tài liệu được điền đầy đủ cho mọi vị trí có ô bình luận.

## Nguyên tắc code

| Nguyên tắc | Áp dụng |
| --- | --- |
| Không build | ES module thuần. Content script không nạp được module trực tiếp, do đó `loader.js` (script thường) gọi `import()` tới `main.js`. Không yêu cầu `npm install`. |
| Không hardcode | Mọi selector Facebook nằm trong `selectors.js`; mọi chuỗi, thời gian chờ, câu thử nằm trong `config.js`. Bước này **không có bí mật**. Từ bước 2, API key do người dùng nhập ở trang cài đặt và lưu trong `chrome.storage.local`; key không xuất hiện trong mã nguồn hoặc tệp của repo. |
| Quyền tối thiểu | Không khai báo `permissions`. Content script chỉ chạy trên `https://www.facebook.com/*`. |
| An toàn DOM | Giao diện trong Shadow DOM `closed`. Không dùng `innerHTML`, `eval` hoặc chuỗi HTML ghép từ dữ liệu; chỉ dùng `createElement` và `textContent`. |
| Không đọc dữ liệu thừa | Chỉ truy cập ô bình luận đang được focus. Không quét news feed, không gửi dữ liệu ra ngoài. |
| Dễ điều chỉnh khi Facebook đổi giao diện | Selector dựa trên `role` và `contenteditable`, không dựa trên class. Mỗi cách chèn là một hàm độc lập với giao diện chung. |
| Kiểm thử không phụ thuộc Facebook | Logic thuần (so khớp chữ, bộ chạy chiến lược) được kiểm thử bằng `node --test`. Phần DOM được thử trên `dev/test-page.html`, trang này dùng trình soạn thảo Lexical thật (cùng loại Facebook sử dụng). |

## Cấu trúc thư mục

```text
manifest.json                 MV3, chỉ content script trên facebook.com
src/content/
  loader.js                   script thường: import() main.js
  main.js                     khởi động: theo dõi focus, gắn nút, mở khung
  config.js                   câu thử, thời gian chờ, chuỗi giao diện
  selectors.js                selector Facebook, gom một chỗ
  insertion/
    text-match.js             chuẩn hóa và so khớp chữ (thuần, test được)
    caret.js                  focus ô và đặt con trỏ cuối
    strategies.js             3 cách chèn: insertText, paste giả lập, clipboard
    run-strategies.js         chạy lần lượt tới khi kiểm chứng thành công (thuần)
  ui/
    styles.js                 CSS của nút và khung
    dom.js                    hàm tạo phần tử an toàn
    trigger-button.js         nút ✨ bám theo ô đang focus
    test-panel.js             khung thử nghiệm + nhật ký kết quả
src/shared/logger.js          log có tiền tố, tắt được qua config
dev/test-page.html            trang thử: contenteditable thường + Lexical
scripts/serve.mjs             server tĩnh chỉ nghe 127.0.0.1, không phụ thuộc
test/*.test.js                unit test với node:test
```

## Luồng chạy

1. Chrome nạp `loader.js` vào facebook.com; script này gọi `import(chrome.runtime.getURL('src/content/main.js'))`.
2. `main.js` nghe sự kiện `focusin` trên `document` (một listener, không dùng MutationObserver). Nếu phần tử được focus khớp `selectors.commentBox`, nút ✨ được gắn cạnh ô đó.
3. Nút ✨ xử lý `mousedown` và gọi `preventDefault()` để ô bình luận **giữ focus và vị trí con trỏ**.
4. Chọn ✨ để mở khung thử nghiệm; người dùng chọn "Tự động" hoặc một cách chèn cụ thể.
5. Mỗi cách chèn: focus ô → đặt con trỏ cuối → chèn → chờ một khung hình + `config.timing.verifyDelayMs` → đọc lại chữ trong ô → so khớp.
6. Kết quả được ghi vào nhật ký trong khung và console. Nút "Chép báo cáo" sao chép JSON kết quả (không chứa nội dung bài viết hoặc URL) để điền vào bảng kết quả.

## Ba cách chèn

| Thứ tự | Cách | Cơ chế | Kiểm chứng |
| --- | --- | --- | --- |
| 1 | `insertText` | `document.execCommand('insertText', false, text)` — sinh sự kiện `beforeinput` thật mà Lexical xử lý | Đọc lại chữ trong ô |
| 2 | Paste giả lập | Tạo `DataTransfer` chứa `text/plain`, phát `ClipboardEvent('paste')` vào ô | Đọc lại chữ trong ô |
| 3 | Clipboard | `navigator.clipboard.writeText(text)` rồi hướng dẫn người dùng nhấn Ctrl+V | Không tự kiểm chứng được; luôn là phương án cuối cùng |

Ghi chú: `execCommand` đã bị đánh dấu lỗi thời nhưng Chrome vẫn hỗ trợ và hiện chưa có giải pháp thay thế cho `contenteditable` do framework quản lý. Vì vậy mỗi cách chèn được đặt sau một giao diện chung để dễ thay thế.

## Bảo mật và quyền riêng tư

- Bước này không có khóa, mật khẩu hoặc token. `.gitignore` loại trừ sẵn `.env*`, `*.pem`, `*.key`, `*.crx` cho các bước sau.
- `web_accessible_resources` chỉ mở các file `.js` trong `src/` cho `https://www.facebook.com/*`. Đánh đổi: trang Facebook có thể phát hiện tiện ích đã cài thông qua các tệp này. Mức đánh đổi này được chấp nhận ở bản thử; với bản Store, có thể gộp thành một tệp bằng esbuild để loại bỏ `web_accessible_resources`.
- Khung giao diện dùng Shadow DOM `closed`, nên script của trang không đọc được nội dung khung.
- Bước này không có quyền mạng và không gọi `fetch`.
- Server thử `scripts/serve.mjs` chỉ nghe `127.0.0.1`, từ chối đường dẫn nằm ngoài thư mục dự án.

## Cách chạy

```powershell
npm test
```

```powershell
npm run serve
```

Mở `http://127.0.0.1:5173/dev/test-page.html` để thử trên Lexical. Cài vào Chrome: `chrome://extensions` → bật Developer mode → Load unpacked → chọn thư mục dự án.

## Kế hoạch thử trên Facebook thật

Với mỗi vị trí trong bảng: nhấp vào ô bình luận, chọn ✨, chạy "Tự động", sau đó chạy riêng từng cách. Ghi kết quả bằng ✅ (đạt), ❌ (không đạt) hoặc ⚠️ (chèn được nhưng có lỗi, ví dụ mất chữ khi gõ tiếp hoặc chữ hiển thị nhưng nội dung gửi đi rỗng).

**Lưu ý:** sau khi chèn, nhập thêm vài ký tự thủ công và kiểm tra Facebook nhận đúng nội dung (nút gửi được kích hoạt, bản xem trước đúng). Không bắt buộc gửi thật; nếu gửi, thực hiện trên bài viết của chính người kiểm thử.

| Vị trí | Tự động | insertText | Paste | Clipboard | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| Bài trên news feed | | | | | |
| Bài mở trong khung xem ảnh | | | | | |
| Bài trong group | | | | | |
| Bài của Page | | | | | |
| Ô trả lời một bình luận | | | | | |
| Reels | | | | | |
| Video | | | | | |
| Ô đã có sẵn chữ | | | | | |
| Facebook giao diện tối | | | | | |
| Facebook tiếng Anh | | | | | |
| Trình duyệt Cốc Cốc | | | | | |
| Microsoft Edge | | | | | |

## Sau bước 1

- Giữ cách chèn ổn định nhất làm mặc định; các cách còn lại làm phương án dự phòng.
- Thay khung thử nghiệm bằng khung ✨ hoàn chỉnh (2 tab Mẫu / Tùy chỉnh) ở bước 3.
- Bước 2 bổ sung `background.js` (service worker gọi AI) và trang cài đặt để nhập key.
