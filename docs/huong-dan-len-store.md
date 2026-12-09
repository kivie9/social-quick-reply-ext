# Hướng dẫn đưa Gõ Giùm lên Chrome Web Store

Cập nhật: 09/12/2026

Tài liệu mô tả quy trình từng bước, từ đăng ký tài khoản nhà phát triển đến gửi duyệt, kèm các đoạn nội dung cần nhập vào bảng điều khiển. Các mục đánh dấu **[Nhà phát triển]** là thao tác phải do chủ tài khoản thực hiện.

Nguồn chính: [Chính sách chương trình](https://developer.chrome.com/docs/webstore/program-policies/policies), [Tab Privacy practices](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [Tab Store listing](https://developer.chrome.com/docs/webstore/cws-dashboard-listing), [Quy trình duyệt](https://developer.chrome.com/docs/webstore/review-process), [Đăng ký](https://developer.chrome.com/docs/webstore/register). Cần đối chiếu lại các trang này ngay trước khi nộp vì Google có thể thay đổi nội dung.

## Các lý do bị từ chối phổ biến và cách xử lý

Các lý do từ chối thường gặp gồm: xin quyền thừa, mã tải từ xa, mô tả không khớp hành vi, thiếu chính sách quyền riêng tư và không kiểm thử được tính năng. Gõ Giùm xử lý các điểm này như sau:

| Lý do từ chối | Biện pháp trong Gõ Giùm |
| --- | --- |
| Xin quyền rộng (`https://*/*`) làm duyệt lâu và khắt khe hơn | Bản Store (`npm run package:store`) loại bỏ mọi quyền rộng. Chỉ còn `storage`, 3 mạng xã hội (Facebook, X, Threads) và 7 địa chỉ API cụ thể, được yêu cầu khi người dùng chọn Lưu |
| Mã tải từ xa (cấm ở Manifest V3) | Toàn bộ mã nằm trong gói. Gói không chứa trang thử (trang thử tải thư viện từ CDN) |
| Không thử được tính năng | **Chế độ thử** hoạt động ngay sau khi cài, không cần key. Người duyệt có thể kiểm tra trên bất kỳ bài viết Facebook, X hoặc Threads nào |
| Thiếu công bố và xin đồng ý | Trang cài đặt tự mở khi cài, có mục "Dữ liệu được dùng thế nào" và ô đồng ý. Khi chưa đồng ý, tiện ích không gọi AI |
| Gửi tin thay người dùng mà họ không xác nhận | Mặc định không tự gửi. "Gửi luôn" do người dùng chủ động bật và chỉ gửi đúng câu được chọn, sau khi người dùng đã xem nội dung |
| Dùng tên, logo thương hiệu khác | Tên "Gõ Giùm", biểu tượng màu tím. Mô tả nêu rõ Facebook, Threads, X chỉ là nơi tiện ích hoạt động và ghi rõ không liên kết với Meta hay X Corp |
| Mã bị làm rối | Mã nguồn không nén và không làm rối |

## Bước 0. Chuẩn bị trước khi nộp **[Nhà phát triển]**

1. **Kiểm thử trên Facebook, X và Threads thật** theo bảng trong [ke-hoach-buoc-1.md](ke-hoach-buoc-1.md). Phạm vi tối thiểu: news feed, bài trong group, ô trả lời bình luận, giao diện tối, Chế độ thử, một nhà cung cấp AI thật và tùy chọn "Gửi luôn". Với X và Threads, ít nhất kiểm tra: mở ✨ ở ô trả lời, điền câu, Chế độ thử. Tiện ích lỗi tính năng chính bị từ chối với lý do "Minimum functionality".
2. **Công khai chính sách quyền riêng tư tại một địa chỉ cố định.** Bản soạn sẵn: [privacy-policy.md](privacy-policy.md).
   - Chính sách được công khai tại `https://gogium.onigix.com/privacy.html` (trang `site/privacy.html`, triển khai trên Cloudflare).
   - Liên kết phải truy cập được khi chưa đăng nhập; kiểm tra bằng cửa sổ ẩn danh.
3. **Cập nhật thông tin liên hệ** trong chính sách nếu cần (hiện trỏ tới trang góp ý GitHub, yêu cầu repo công khai).
4. **Chụp ảnh màn hình** (xem bước 4). Che tên và ảnh đại diện của người thật, hoặc dùng bài viết của chính tài khoản nhà phát triển.

## Bước 1. Đăng ký tài khoản nhà phát triển **[Nhà phát triển]**

1. Mở [bảng điều khiển Chrome Web Store](https://chrome.google.com/webstore/devconsole) bằng tài khoản Google dùng lâu dài.
   - Email nhà phát triển **không thể thay đổi sau này**. Google khuyến nghị dùng một email riêng và thường xuyên kiểm tra.
2. Bật **xác minh 2 bước** cho tài khoản Google. Đây là điều kiện bắt buộc để xuất bản.
3. Chấp nhận thỏa thuận nhà phát triển và thanh toán **phí đăng ký một lần**. Năm 2020, mức phí là 5 USD ([Chromium Blog](https://blog.chromium.org/2020/03/new-developer-dashboard-and.html)); trang đăng ký hiện không nêu số tiền, do đó cần xác nhận mức phí trên màn hình thanh toán.
4. Xác nhận Việt Nam nằm trong danh sách quốc gia được hỗ trợ ở trang đăng ký.
5. Khai báo hồ sơ: tên hiển thị (ví dụ "Gõ Giùm") và email liên hệ. Với câu hỏi về **trader status** (luật EU): chọn non-trader nếu không kinh doanh.

## Bước 2. Đóng gói

```powershell
npm run package:store
```

Lệnh này kiểm tra manifest, chạy toàn bộ kiểm thử và tạo `dist/gogium-<phiên bản>-store.zip`. Gói chỉ gồm `manifest.json`, `icons/` và `src/`.

Khác biệt duy nhất so với bản trong repo là gói loại bỏ 3 quyền rộng (`https://*/*`, `http://localhost/*`, `http://127.0.0.1/*`); do đó nhà cung cấp "Tùy chỉnh" tự ẩn trong trang cài đặt. Nếu cần khôi phục tính năng này trên Store, bổ sung sau khi bản đầu tiên được duyệt và kèm giải thích riêng về quyền.

Mỗi lần nộp bản mới phải tăng `version` trong `manifest.json` và `package.json`.

## Bước 3. Tải gói lên

Trong bảng điều khiển, chọn **Add new item** (hoặc **New item**) và tải lên tệp zip vừa tạo. Bảng điều khiển đọc tên, mô tả và biểu tượng từ manifest.

## Bước 4. Tab Store listing

### Thông tin

| Trường | Giá trị |
| --- | --- |
| Tên | Lấy từ manifest: `Gõ Giùm` |
| Tóm tắt | Lấy từ manifest (dưới 132 ký tự): "Gợi ý bình luận tiếng Việt trên Facebook, Threads và X: đúng xưng hô, đúng dịp, đúng giọng miền. Dùng AI bạn chọn." (khớp `description` trong manifest) |
| Danh mục | Năng suất → Truyền thông (Productivity → Communication; giao diện tiếng Việt không có mục "Giao tiếp". Nếu danh sách đổi, chọn mục gần nhất, dự phòng: Công cụ) |
| Ngôn ngữ | Tiếng Việt |
| Mô tả chi tiết | Sử dụng đoạn bên dưới |
| Trang chủ | `https://gogium.onigix.com` |
| Trang hỗ trợ | Trang Issues của repo (cần repo công khai) |
| Nội dung người lớn | Không |

### Mô tả chi tiết (nhập nguyên văn)

```text
Gõ Giùm gợi ý bình luận tiếng Việt trên Facebook, Threads và X: đúng xưng hô, đúng dịp và đúng giọng miền.

Chọn nút ✨ cạnh ô bình luận, Gõ Giùm đọc bài viết chứa ô đó và đưa ra 3 câu gợi ý. Chọn một câu để điền vào ô; người dùng tự xem lại và nhấn Enter.

Tính năng
• Xưng hô đúng vai: cô/cháu, bác/cháu, anh/em, mày/tao… theo quan hệ và giới tính.
• Tự nhận ra dịp: cưới hỏi, sinh nhật, đầy tháng, tân gia, tốt nghiệp, chia buồn… Dịp buồn thì không đùa, không emoji.
• Giọng Bắc, Trung, Nam.
• Kiểu nói chuyện có sẵn và kiểu nói chuyện tự tạo; nhớ kiểu nói chuyện riêng cho từng người.
• Viết lại nhanh: Viết khác, Ngắn hơn, Vui hơn, Trang trọng hơn.
• Giao diện sáng và tối. Phím tắt Alt+Q.
• Tùy chọn "Gửi luôn khi bấm chọn câu" (mặc định tắt).

AI và API key do người dùng chọn
• Dùng được ngay sau khi cài ở Chế độ thử, không cần key, không gửi dữ liệu đi đâu.
• Muốn câu hay hơn, nhập API key của một dịch vụ AI bạn tin dùng; danh sách dịch vụ được hỗ trợ có trong trang cài đặt.
• Gõ Giùm không có máy chủ riêng. Nội dung đi thẳng từ trình duyệt tới nhà cung cấp do người dùng chọn.

Quyền riêng tư
• Chỉ đọc bài khi người dùng chọn ✨, không đọc news feed hay tin nhắn.
• Không analytics, không quảng cáo, không bán dữ liệu.
• API key chỉ lưu trên máy người dùng.

Gõ Giùm không liên kết với Meta (Facebook, Threads) hay X Corp.

---

Gõ Giùm suggests Vietnamese comments on Facebook, Threads and X with the right forms of address, occasion and regional voice. Click ✨ next to a comment box to get 3 suggestions; click one to fill the box. Works offline in Demo mode, or with your own API key for an AI service you choose. No server, no analytics. Not affiliated with Meta (Facebook, Threads) or X Corp.
```

### Hình ảnh

| Loại | Kích thước | Bắt buộc |
| --- | --- | --- |
| Icon Store | 128×128 PNG | Có (dùng `icons/icon-128.png`) |
| Ảnh chụp màn hình | 1280×800 hoặc 640×400, 1 tới 5 ảnh | Có, ít nhất 1 |
| Ô quảng cáo nhỏ | 440×280 PNG/JPEG | Không, nhưng nên có |
| Ô quảng cáo lớn | 1400×560 | Không |

Bộ 5 ảnh 1280×800 đã tạo sẵn trong `store/screenshots/` bằng `node dev/make-store-shots.mjs` (cần `npm run serve` đang chạy). Ảnh dùng giao diện thật của tiện ích trên trang giả lập với người và nội dung bịa, không có dữ liệu người thật. Bộ ảnh gồm: gợi ý dịp cưới, giao diện tối, chia buồn, tab Tùy chỉnh và trang cài đặt. Nếu muốn ảnh trên Facebook thật, dùng bộ đề xuất dưới đây:

1. Khung ✨ mở dưới một bài chúc mừng cưới, tab Kiểu nói chuyện, 3 câu gợi ý.
2. Tab Tùy chỉnh với các ô quan hệ, dịp, giọng.
3. Cùng khung đó ở giao diện tối.
4. Trang cài đặt: mục dữ liệu và nhà cung cấp AI (dùng Chế độ thử để không lộ key).
5. Một bài chia buồn với câu gợi ý trang nghiêm, minh họa tính năng tự nhận dịp.

Lưu ý khi chụp ảnh:

- **Che tên, ảnh đại diện và nội dung của người thật**, hoặc chỉ dùng bài viết và tài khoản của nhà phát triển. Ảnh chứa dữ liệu của người khác có thể bị coi là vi phạm quyền riêng tư.
- Logo Facebook, X, Threads không được chiếm phần lớn ảnh. Ảnh phải phản ánh đúng tính năng thực tế và không mô tả tính năng chưa có.

## Bước 5. Tab Privacy practices

Nội dung nhập bằng tiếng Anh để thuận tiện cho người duyệt. Sử dụng nguyên văn các đoạn bên dưới.

### Single purpose

```text
Gõ Giùm helps Vietnamese users write comments on Facebook, Threads and X. When the user clicks the ✨ button next to a comment or reply box on one of these sites, it reads that one post and suggests 3 Vietnamese comments with the correct forms of address, occasion and regional voice, then fills the chosen one into the comment box.
```

### Permission justifications

**storage**

```text
Saves the user's settings on their device: chosen AI provider and model, their own API key, profile (gender, age range, regional voice), comment templates, people they asked the extension to remember, recently used comments (to avoid repeats) and their 👍/👎 ratings. Nothing is sent to the developer.
```

**Host permissions: Facebook, X and Threads (content script)** (`facebook.com`, `x.com`, `twitter.com`, `threads.com`, `threads.net`)

```text
The content script adds the ✨ button next to comment boxes on Facebook, X (Twitter) and Threads. Only after the user clicks it does the script read the post that owns that comment box (post text, author name, and, if the user enables it, visible comments without names), and fill the suggestion the user clicks into the comment box. It does not read the feed, messages or any other page.
```

**Optional host permissions (the 7 AI API addresses)**

```text
Optional, requested only when the user picks that provider and clicks Save in the settings page. The extension then sends the post context and the user's choices directly from the browser to that provider's API, authenticated with the user's own API key, to generate suggestions. Only the provider the user selected is contacted. In the default Demo mode no request is made and no permission is requested.
```

**commands** (khi bảng điều khiển yêu cầu)

```text
Provides the Alt+Q shortcut that opens the suggestion panel at the focused comment box.
```

### Remote code

Chọn **No, I am not using remote code**. Nội dung giải trình (nếu có trường nhập):

```text
All JavaScript ships in the package. The extension calls AI provider APIs to receive plain text suggestions, which are displayed as text and never executed.
```

### Data usage

Chọn các loại dữ liệu sau. Khai báo dư an toàn hơn khai báo thiếu, vì khai báo thiếu là lý do bị gỡ:

| Loại | Chọn | Lý do |
| --- | --- | --- |
| Personally identifiable information | ✅ | Tên người đăng bài được đọc và gửi tới AI |
| Authentication information | ✅ | API key của người dùng được lưu và gửi tới nhà cung cấp AI để xác thực |
| Website content | ✅ | Nội dung bài viết và bình luận trên Facebook, X, Threads |
| Personal communications | ✅ | Các câu bình luận người dùng đã chọn được lưu và gửi kèm để tránh lặp |
| Health, Financial, Location, Web history, User activity | ❌ | Không thu thập |

Chọn cả 3 cam kết: không bán hoặc chuyển dữ liệu ngoài các trường hợp được phép; không dùng cho mục đích khác ngoài mục đích duy nhất; không dùng để xét tín dụng.

### Privacy policy URL

Nhập liên kết công khai của [privacy-policy.md](privacy-policy.md) đã chuẩn bị ở bước 0.

## Bước 6. Tab Distribution

- Giá: Miễn phí.
- Hiển thị: Public.
- Khu vực: tất cả, hoặc chỉ Việt Nam nếu cần thử nghiệm phạm vi hẹp trước.

## Bước 7. Ghi chú cho người duyệt

Nếu bảng điều khiển có trường hướng dẫn kiểm thử (test instructions), nhập nội dung sau:

```text
How to test (no API key needed):
1. Install. The settings page opens; "Demo mode (no AI call)" is selected by default.
2. Open https://www.facebook.com (or https://x.com, https://www.threads.com) and log in with any account.
3. Click into the comment box of any post. A ✨ button appears at its right edge.
4. Click ✨ (or press Alt+Q). A panel shows templates on the left and 3 suggestions on the right. Demo mode builds suggestions locally with the right forms of address for the detected occasion; nothing is sent anywhere.
5. Click a suggestion: it is inserted into the comment box. The user presses Enter to post.
6. Optional "Send on pick" switch (off by default): when on, clicking a suggestion also presses Enter for the user. The user has already seen the exact text they click.
To test a real AI provider, choose it in settings, paste an API key and click Save; Chrome asks for permission to that single API address.
```

## Bước 8. Gửi duyệt

1. Chọn **Submit for review**.
2. Tùy chọn tắt "Publish automatically after review" để chủ động phát hành sau khi được duyệt.
3. Thời gian duyệt thường từ vài ngày đến vài tuần. Tài khoản mới và tiện ích mới thường được duyệt kỹ hơn. Nếu quá 3 tuần chưa có kết quả, liên hệ bộ phận hỗ trợ.

## Bước 9. Nếu bị từ chối

Email từ chối nêu mã vi phạm. Một số mã thường gặp:

| Mã | Ý nghĩa | Cách khắc phục |
| --- | --- | --- |
| Yellow Argon | Mô tả nhồi từ khóa (ví dụ liệt kê nhiều tên dịch vụ, thương hiệu) | Xóa danh sách tên thừa; mô tả bằng câu văn, mỗi tên thương hiệu chỉ nêu khi cần thiết |
| Purple Potassium | Xin quyền thừa | Loại bỏ quyền không dùng; viết lại phần giải trình cho khớp tính năng |
| Purple Lithium | Thiếu hoặc sai công bố dữ liệu, chính sách quyền riêng tư | Kiểm tra liên kết chính sách truy cập được; khai báo đủ loại dữ liệu; mô tả khớp hành vi |
| Yellow Magnesium | Tính năng không chạy như mô tả | Kiểm thử lại trên Facebook, X, Threads, sửa lỗi, ghi rõ cách kiểm thử |
| Blue Argon | Mã tải từ xa | Gói không được chứa mã tải từ CDN |
| Red Titanium | Mã bị làm rối | Không nén hoặc làm rối mã |

Sau khi sửa, tăng `version`, đóng gói lại, tải lên và gửi duyệt lại. Nếu có căn cứ cho rằng người duyệt đánh giá sai, sử dụng nút **Appeal** trong trang chi tiết tiện ích (mỗi quyết định được kháng nghị một lần).

## Bước 10. Sau khi lên Store

- Mỗi bản cập nhật: tăng `version`, chạy `npm run package:store`, tải gói mới lên và gửi duyệt.
- Nếu thay đổi cách dùng dữ liệu (ví dụ thêm máy chủ riêng), cần cập nhật chính sách quyền riêng tư, tab Privacy practices **và** thông báo rõ trong tiện ích trước khi áp dụng.
- Tham khảo mục pháp lý trong [nghien-cuu.md](nghien-cuu.md) trước khi thêm máy chủ hoặc bán gói trả phí.
