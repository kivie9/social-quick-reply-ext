# Chính sách quyền riêng tư của Gõ Giùm

Có hiệu lực từ ngày 09/12/2026. [English version below](#privacy-policy-of-gõ-giùm).

Gõ Giùm là tiện ích Chrome gợi ý bình luận tiếng Việt trên Facebook, Threads và X, đúng xưng hô và đúng dịp. Gõ Giùm **không có máy chủ xử lý dữ liệu người dùng**. Nhà phát triển không nhận, không lưu và không truy cập dữ liệu của người dùng. Tiện ích chỉ tải một tệp danh mục công khai (xem mục 2).

Gõ Giùm không liên kết với, không được tài trợ hay chứng nhận bởi Meta Platforms, Inc. (Facebook, Threads) hoặc X Corp.

## 1. Dữ liệu được đọc và thời điểm đọc

Gõ Giùm chỉ đọc trang khi **người dùng chọn nút ✨** (hoặc phím tắt) tại một ô bình luận. Khi đó, tiện ích đọc các dữ liệu sau:

| Dữ liệu | Mục đích |
| --- | --- |
| Nội dung chữ của bài viết chứa ô bình luận, và mô tả ảnh do trang tự tạo | Xác định nội dung bài viết để gợi ý câu phù hợp với dịp |
| Tên người đăng bài và đường dẫn tới trang cá nhân của họ | Tạo câu gợi ý có tên; ghi nhớ kiểu nói chuyện đã chọn cho người này (khi người dùng bật tùy chọn) |
| Tối đa 10 bình luận đang hiển thị dưới bài, **không kèm tên người bình luận** | Chỉ khi người dùng bật "Đọc bình luận có sẵn", nhằm tránh trùng ý và phù hợp giọng điệu |

Nếu bài viết bị rút gọn, Gõ Giùm chọn liên kết "Xem thêm" của chính bài viết đó để đọc đầy đủ, tương đương thao tác thủ công.

Gõ Giùm không đọc news feed, tin nhắn, danh sách bạn bè hoặc bất kỳ trang nào khác, và không theo dõi lịch sử duyệt web.

## 2. Nơi dữ liệu được gửi tới

Khi người dùng chọn nhà cung cấp AI và nhập API key **của chính mình**, dữ liệu nêu ở mục 1 được gửi **trực tiếp từ trình duyệt** tới nhà cung cấp đó, kèm theo:

- các lựa chọn của người dùng (quan hệ, xưng hô, tính cách, dịp, độ dài, giọng vùng miền);
- tối đa 15 câu đã chọn gần đây, để AI tránh lặp lại;
- API key của người dùng, dùng để xác thực với nhà cung cấp.

**Tải danh mục công khai.** Tiện ích tải tệp `https://gogium.onigix.com/catalog.json` (danh sách quan hệ, xưng hô, tính cách, phong cách, dịp và câu lệnh gửi cho AI). Tệp được tải khi mở trang cài đặt hoặc khi cần, và tối đa mỗi 6 giờ một lần. Yêu cầu này không gửi API key, nội dung bài đăng hay lựa chọn nào của người dùng. Như mọi yêu cầu trên web, máy chủ lưu trữ tệp có thể ghi địa chỉ IP trong nhật ký truy cập của họ.

Các nhà cung cấp được hỗ trợ: Google (Gemini API), OpenAI, Anthropic, Groq, OpenRouter, DeepSeek, Cloudflare Workers AI. Dữ liệu chỉ được gửi tới nhà cung cấp đang được chọn. Mỗi nhà cung cấp xử lý dữ liệu theo chính sách riêng; ví dụ, ở gói miễn phí, Google có thể dùng nội dung để cải thiện sản phẩm. Người dùng cần đọc chính sách của nhà cung cấp trước khi sử dụng.

Ở **Chế độ thử (không gọi AI)**, là chế độ mặc định sau khi cài đặt, không có nội dung bài đăng hay lựa chọn nào rời khỏi máy; chỉ có yêu cầu tải danh mục nêu trên.

## 3. Dữ liệu lưu trên máy

Gõ Giùm lưu dữ liệu trong bộ nhớ tiện ích của Chrome (`chrome.storage`):

| Dữ liệu | Nơi lưu |
| --- | --- |
| API key, nhà cung cấp, tên mô hình | Chỉ trên máy này |
| Danh sách người quen (tên, đường dẫn trang cá nhân và kiểu nói chuyện được gắn) | Chỉ trên máy này |
| Tối đa 30 câu đã chọn gần đây | Chỉ trên máy này |
| Đánh giá 👍/👎 cho các câu gợi ý | Chỉ trên máy này |
| Thống kê sử dụng: chỉ gồm số đếm (số lần viết, số câu chọn, số lỗi) theo ngày, kiểu nói chuyện, trang và AI; không chứa nội dung bài viết, câu viết hoặc tên người; lưu tối đa 90 ngày | Chỉ trên máy này |
| Thông tin người viết (giới tính, khoảng tuổi, giọng), kiểu nói chuyện, lựa chọn ở tab Tùy chỉnh, giao diện khung ✨, cài đặt "Gửi luôn" | Trong Chrome trên máy này; khi bật đồng bộ Chrome, Chrome lưu thêm một bản trong tài khoản Google |

"Chỉ trên máy này" nghĩa là dữ liệu nằm trong `chrome.storage.local` và không rời khỏi máy. Nhóm dữ liệu cuối nằm trong `chrome.storage.sync`: khi người dùng đăng nhập Chrome và bật đồng bộ, Chrome (không phải Gõ Giùm) gửi nhóm này lên máy chủ của Google để các máy dùng chung tài khoản có cùng kiểu nói chuyện và cài đặt. Việc này tuân theo [chính sách quyền riêng tư của Google](https://policies.google.com/privacy); nhà phát triển Gõ Giùm không truy cập được. Nhóm này không chứa API key, nội dung bài viết, tên người đăng hoặc các câu đã dùng. Để tắt: Cài đặt Chrome → Bạn và Google → Đồng bộ hóa → tắt mục Tiện ích.

API key được lưu dạng văn bản thuần. Tiện ích khác không đọc được, nhưng người dùng chung máy và chung hồ sơ Chrome có thể đọc.

Toàn bộ dữ liệu có thể được xóa trong trang cài đặt của Gõ Giùm: xóa key, xóa người quen, xóa câu đã dùng và đánh giá, hoặc xóa toàn bộ dữ liệu. Gỡ cài đặt tiện ích cũng xóa toàn bộ dữ liệu này.

## 4. Gửi bình luận

Gõ Giùm điền câu được chọn vào ô bình luận. Theo mặc định, người dùng tự xem lại và nhấn Enter để gửi. Chỉ khi người dùng bật **"Gửi luôn khi bấm chọn câu"**, Gõ Giùm mới nhấn Enter, ngay sau khi người dùng chọn một câu cụ thể. Gõ Giùm không tự viết hoặc gửi bình luận khi chưa có thao tác chọn của người dùng.

## 5. Những việc Gõ Giùm không thực hiện

- Không bán, cho thuê hoặc chia sẻ dữ liệu với bất kỳ bên nào ngoài nhà cung cấp AI do người dùng chọn.
- Không dùng dữ liệu cho quảng cáo, phân tích hành vi hoặc xét duyệt tín dụng.
- Không sử dụng analytics, cookie theo dõi hoặc mã bên thứ ba.
- Không tải và thực thi mã từ xa.

**Cam kết Limited Use:** việc sử dụng và chuyển giao dữ liệu người dùng của Gõ Giùm tuân thủ [Chính sách chương trình Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies/policies), bao gồm yêu cầu Limited Use. Dữ liệu chỉ được dùng để cung cấp tính năng gợi ý bình luận nêu trên.

## 6. Trẻ em

Nhiều nhà cung cấp AI, trong đó có Gemini API, yêu cầu người dùng từ 18 tuổi trở lên. Gõ Giùm không dành cho người dưới 13 tuổi.

## 7. Thay đổi và liên hệ

Khi chính sách thay đổi, ngày hiệu lực ở đầu trang được cập nhật, và các thay đổi quan trọng được thông báo trong tiện ích. Góp ý hoặc câu hỏi: [trang góp ý của dự án](https://github.com/kivie9/social-quick-reply-ext/issues).

---

# Privacy policy of Gõ Giùm

Effective December 9, 2026.

Gõ Giùm is a Chrome extension that suggests Vietnamese comments on Facebook, Threads and X with the right forms of address and occasion. Gõ Giùm **has no server that processes user data**. The developer does not receive, store or see any of your data. The extension only downloads one public catalog file (see section 2).

Gõ Giùm is not affiliated with, sponsored or endorsed by Meta Platforms, Inc. (Facebook, Threads) or X Corp.

## 1. What Gõ Giùm reads, and when

Gõ Giùm reads the page only when **you click the ✨ button** (or its shortcut) at a comment box. It then reads:

| Data | Purpose |
| --- | --- |
| The text of the post that owns that comment box, and the site's automatic image descriptions | Understand the post so suggestions fit the occasion |
| The post author's name and profile link | Suggestions that use the name; remember the template you chose for this person (if you turn it on) |
| Up to 10 visible comments under the post, **without commenter names** | Only if you turn on "Read existing comments", so suggestions do not repeat them and match their tone |

If the post is truncated, Gõ Giùm clicks that post's own "See more" link, as you would.

Gõ Giùm does not read your news feed, messages, friend list or any other page, and does not track browsing history.

## 2. Where data is sent

When you choose an AI provider and enter **your own** API key, the data in section 1 is sent **directly from your browser** to that provider, together with:

- your choices (relationship, forms of address, personality, occasion, length, regional voice);
- up to 15 comments you picked recently, so the AI avoids repeating them;
- your API key, used to authenticate with the provider.

**Public catalog download.** The extension downloads `https://gogium.onigix.com/catalog.json` (the lists of relationships, forms of address, personalities, styles, occasions and the instructions sent to the AI). It is downloaded when the options page opens or when needed, and at most every 6 hours. The request sends no API key, post content or choices. As with any web request, the server hosting the file may record your IP address in its access logs.

Available providers: Google (Gemini API), OpenAI, Anthropic, Groq, OpenRouter, DeepSeek, Cloudflare Workers AI. Data goes only to the provider you selected, which handles it under its own policy (for example, Google may use content from its free tier to improve its products).

In **Demo mode (no AI call)**, the default after installation, no post content or choice leaves your device; only the catalog request above is made.

## 3. Data stored on your device

Stored in Chrome's extension storage (`chrome.storage`):

- **This device only** (`chrome.storage.local`, never leaves the computer): your API key, provider and model; remembered people (name, profile link, chosen template); up to 30 recently picked comments; your 👍/👎 ratings.
- **Synced if Chrome sync is on** (`chrome.storage.sync`): your profile (gender, age range, regional voice), templates, Custom-tab choices, panel theme and the "send on pick" setting. When you are signed in to Chrome with sync on, Chrome itself (not Gõ Giùm) keeps a copy in your Google Account so your other computers get the same templates and settings, under [Google's privacy policy](https://policies.google.com/privacy). The developer cannot read it. This group never contains your API key, post content, author names or picked comments. To turn it off: Chrome Settings → You and Google → Sync → turn off Extensions.

The API key is stored as plain text: other extensions cannot read it, but someone using the same Chrome profile on the same computer could.

You can delete everything from the Gõ Giùm settings page. Uninstalling the extension also deletes this data.

## 4. Posting comments

Gõ Giùm fills the comment box with the suggestion you click. By default you review it and press Enter yourself. Only if you turn on **"Send on pick"** does Gõ Giùm press Enter for you, right after you click a specific suggestion. It never writes or posts anything without your click.

## 5. What Gõ Giùm does not do

- It does not sell, rent or share data with anyone other than the AI provider you chose.
- It does not use data for advertising, behavioural profiling or credit decisions.
- It has no analytics, tracking cookies or third-party scripts.
- It does not download or execute remote code.

**Limited Use:** Gõ Giùm's use and transfer of user data complies with the [Chrome Web Store Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements. Data is used only to provide the comment suggestion feature described above.

## 6. Children

Many AI providers, including the Gemini API, require users to be 18 or older. Gõ Giùm is not intended for children under 13.

## 7. Changes and contact

If this policy changes, the effective date above will be updated, and material changes will be announced in the extension. Questions or feedback: [project issue tracker](https://github.com/kivie9/social-quick-reply-ext/issues).
