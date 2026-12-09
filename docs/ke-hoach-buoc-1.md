# Kế hoạch code — Bước 1: Thử chèn chữ vào ô bình luận Facebook

Dec 9, 2026

## Mục tiêu

Trả lời một câu hỏi: **extension có điền được chữ vào ô bình luận Facebook không, và cách nào ổn định nhất?** Chưa gọi AI, chưa có API key, chưa có preset. Kết quả của bước này quyết định dự án có đi tiếp được không.

Xong bước 1 khi:

- Extension cài được ở chế độ developer, hiện nút ✨ khi bấm vào ô bình luận.
- Bấm ✨ mở khung thử nghiệm với 3 cách chèn + chế độ "Tự động" (thử lần lượt tới khi thành công).
- Đã điền xong bảng kết quả ở cuối tài liệu này cho mọi chỗ có ô bình luận.

## Nguyên tắc code

| Nguyên tắc | Áp dụng thế nào |
| --- | --- |
| Không build | ES module thuần. Content script không chạy được module trực tiếp, nên `loader.js` (script thường) gọi `import()` tới `main.js`. Không cần npm install. |
| Không hardcode | Mọi selector Facebook nằm trong `selectors.js`; mọi chuỗi, thời gian chờ, câu thử nằm trong `config.js`. Bước này **không có bí mật nào**. Từ bước 2, API key do người dùng nhập ở trang cài đặt, lưu `chrome.storage.local`, không bao giờ nằm trong code hay file trong repo. |
| Quyền tối thiểu | Không xin `permissions` nào. Content script chỉ chạy trên `https://www.facebook.com/*`. |
| An toàn DOM | Giao diện trong Shadow DOM `closed`. Không dùng `innerHTML`, `eval`, hay chuỗi HTML ghép từ dữ liệu; chỉ `createElement` + `textContent`. |
| Không đọc gì thừa | Chỉ đụng tới đúng ô người dùng vừa focus. Không quét news feed, không gửi dữ liệu đi đâu. |
| Dễ sửa khi Facebook đổi giao diện | Selector theo `role`/`contenteditable`, không theo class. Mỗi cách chèn là một hàm độc lập, cùng một giao diện. |
| Test được không cần Facebook | Phần logic thuần (so khớp chữ, bộ chạy chiến lược) test bằng `node --test`. Phần DOM thử trên trang `dev/test-page.html` có trình soạn thảo Lexical thật (cùng loại Facebook dùng). |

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

1. `loader.js` được Chrome nạp vào facebook.com, gọi `import(chrome.runtime.getURL('src/content/main.js'))`.
2. `main.js` nghe sự kiện `focusin` trên `document` (một listener, không MutationObserver). Nếu phần tử focus khớp `selectors.commentBox` thì gắn nút ✨ cạnh ô đó.
3. Nút ✨ bắt `mousedown` và `preventDefault()` để ô bình luận **không mất focus và con trỏ**.
4. Bấm ✨ mở khung thử nghiệm. Người dùng chọn "Tự động" hoặc một cách cụ thể.
5. Mỗi cách chèn: focus ô → đặt con trỏ cuối → chèn → chờ một khung hình + `config.timing.verifyDelayMs` → đọc lại chữ trong ô → so khớp.
6. Kết quả ghi vào nhật ký trong khung và console. Nút "Chép báo cáo" chép JSON kết quả (không chứa nội dung bài, không chứa URL) để dán vào bảng kết quả.

## Ba cách chèn

| Thứ tự | Cách | Cơ chế | Kiểm chứng |
| --- | --- | --- | --- |
| 1 | `insertText` | `document.execCommand('insertText', false, text)` — sinh sự kiện `beforeinput` thật mà Lexical xử lý | Đọc lại chữ trong ô |
| 2 | Paste giả lập | Tạo `DataTransfer` chứa `text/plain`, phát `ClipboardEvent('paste')` vào ô | Đọc lại chữ trong ô |
| 3 | Clipboard | `navigator.clipboard.writeText(text)` rồi báo người dùng bấm Ctrl+V | Không tự kiểm chứng được; luôn là phương án cuối |

Ghi chú: `execCommand` đã bị đánh dấu lỗi thời nhưng Chrome vẫn hỗ trợ và chưa có thay thế cho `contenteditable` do framework quản lý. Vì vậy mỗi cách nằm sau một giao diện chung để thay dễ dàng.

## Bảo mật và quyền riêng tư

- Không có khóa, mật khẩu hay token nào trong bước này. `.gitignore` chặn sẵn `.env*`, `*.pem`, `*.key`, `*.crx` cho các bước sau.
- `web_accessible_resources` chỉ mở các file `.js` trong `src/` cho `https://www.facebook.com/*`. Đánh đổi: trang Facebook có thể dò ra extension đã cài qua các file này. Chấp nhận ở bản thử; khi lên Store có thể chuyển sang build một file bằng esbuild để bỏ `web_accessible_resources`.
- Khung giao diện dùng Shadow DOM `closed`, nên script của trang không đọc được nội dung khung.
- Không có quyền mạng, không gọi `fetch` ở bước này.
- Server thử `scripts/serve.mjs` chỉ nghe `127.0.0.1`, chặn đường dẫn thoát khỏi thư mục dự án.

## Cách chạy

```powershell
npm test
```

```powershell
npm run serve
```

Mở `http://127.0.0.1:5173/dev/test-page.html` để thử trên Lexical. Cài vào Chrome: `chrome://extensions` → bật Developer mode → Load unpacked → chọn thư mục dự án.

## Kế hoạch thử trên Facebook thật

Với mỗi chỗ dưới đây: bấm vào ô, bấm ✨, chạy "Tự động", rồi chạy riêng từng cách. Ghi ✅ / ❌ / ⚠️ (chèn được nhưng lỗi, ví dụ mất chữ khi gõ tiếp, chữ hiện nhưng gửi đi rỗng).

**Quan trọng:** sau khi chèn, gõ thêm vài chữ bằng tay rồi kiểm tra Facebook có nhận đúng không (nút gửi sáng lên, xem trước đúng nội dung). Không cần gửi thật; nếu gửi thì gửi ở bài của chính mình.

| Chỗ | Tự động | insertText | Paste | Clipboard | Ghi chú |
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

- Giữ lại cách chèn ổn nhất làm mặc định, các cách khác làm dự phòng.
- Xóa khung thử nghiệm, thay bằng khung ✨ thật (2 tab Mẫu / Tùy chỉnh) ở bước 3.
- Bước 2 thêm `background.js` (service worker gọi AI) và trang cài đặt nhập key.
