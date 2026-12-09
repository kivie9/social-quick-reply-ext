# Nghiên cứu: Chrome extension AI viết bình luận Facebook

Cập nhật: 09/12/2026 · Tác giả: @Kivie

## Tóm tắt

Dự án khả thi và đủ điều kiện phát hành trên Chrome Web Store. Thị trường còn một khoảng trống: chưa có tiện ích nào xử lý xưng hô và văn hóa chúc tụng tiếng Việt. Các đối thủ hiện có hỗ trợ tiếng Anh và chỉ cho chọn "tone" (vui, chuyên nghiệp, hài).

- **Sản phẩm:** nút AI cạnh ô bình luận Facebook. Người dùng chọn người nhận (preset xưng hô), dịp và style; AI đưa ra 2–3 phương án; người dùng chỉnh sửa và tự gửi.
- **Điều kiện phát hành lên Store:** người dùng luôn tự gửi bình luận; có chính sách quyền riêng tư và màn hình xin đồng ý; không dùng tên hoặc logo Facebook làm thương hiệu; không tải mã từ xa.
- **Phương án AI:** (1) dùng tài khoản web ChatGPT/Gemini của người dùng; (2) API key của người dùng với 7 nhà cung cấp (Gemini, OpenAI, Anthropic, DeepSeek, Groq, OpenRouter, Cloudflare). Mặc định: Gemini Flash-Lite. AI tích hợp trong Chrome (Gemini Nano) chưa hỗ trợ tiếng Việt nên chưa áp dụng được.
- **Rủi ro kỹ thuật lớn nhất:** ô bình luận Facebook dùng trình soạn thảo riêng, việc chèn chữ phải dùng `execCommand('insertText')`, và giao diện Facebook thay đổi thường xuyên.
- **Tên dự án:** **Gõ Giùm** (xem mục Tên dự án).

## Đối thủ

Có khoảng mười tiện ích AI viết bình luận; đa số nhắm tới LinkedIn hoặc nhiều mạng xã hội cùng lúc và dùng tiếng Anh. Không tiện ích nào xử lý xưng hô theo quan hệ.

| Extension | Nền tảng | Cách tuỳ chỉnh | Mô hình thu tiền | Điểm đáng học |
| --- | --- | --- | --- | --- |
| [Replify AI](https://addons.mozilla.org/firefox/addon/replify/) | X, Facebook, LinkedIn | Chọn tone: chuyên nghiệp, vui, mỉa mai, ủng hộ… | Free + gói trả phí | Nút AI nhỏ cạnh từng bài/bình luận; sửa trước khi gửi |
| [Uoo.Ai](https://addons.mozilla.org/firefox/addon/uoo-ai/) | LinkedIn, X, Facebook | Tone + "giọng riêng" | Tài khoản, 20 credit miễn phí rồi trả phí | Credit giúp kiểm soát chi phí AI |
| [CommenTron](https://chrome.google.com/webstore/detail/commentron/hdappgahcgpifoabanfifjicfllpokgo) | LinkedIn | 4 độ dài, 16 tone, bật/tắt emoji, kết bằng câu hỏi | Freemium | Bộ lọc gọn: độ dài + tone + emoji |
| [Yeb Text](https://addons.mozilla.org/firefox/addon/yeb-text-ai-comment-assistant/) | Mọi trang | 12 tone, "giống tone bài gốc", học giọng từ văn mẫu | Một số tính năng trả phí | Phân tích mẫu một lần thành bộ quy tắc giọng văn, tái dùng cho rẻ |
| [AI Social Media Comment Assistant](https://chromewebstore.google.com/detail/ai-social-media-comment-a/apiokgnnehmjjnlpcngnhbdmeodgglff) | Mọi ô nhập liệu | Persona tự định nghĩa theo bối cảnh | Dùng OpenAI | Persona theo ngữ cảnh — gần với ý tưởng preset |
| [LinkedIn Comment Assistant](https://chromewebstore.google.com/detail/dmndghmhppfafffipjlhdmhaaaieoccn) | LinkedIn | Tone, độ dài, thông điệp chính | Người dùng tự nhập key OpenAI | BYOK: không cần server, người dùng tự trả tiền AI |
| [LinkedIn ReplyPilot](https://chromewebstore.google.com/detail/ebfkdadpgpcalcpadgamgdhmnpbdfgcn) | LinkedIn | 9 kiểu phản hồi, AI tự gợi ý kiểu hợp bài | — | Chống lặp bình luận giống nhau; tự dừng khi lỗi liên tiếp |
| [Universal Comment Writer](https://chromewebstore.google.com/detail/universal-comment-writer/knchhagpmpflbhhloomojgehcbebokhb) | Facebook, Reddit, TikTok | Một kiểu tự nhiên | OpenAI | Nút "Write Another" tạo phương án khác |
| [CommentGPT](https://addons.mozilla.org/firefox/addon/commentgpt/) | Nhiều mạng | Loại bình luận + ngôn ngữ, đọc cả ảnh | Miễn phí | Phân tích ảnh trong bài (ảnh cưới, ảnh em bé) |

Công cụ tiếng Việt hiện có là web viết status/lời chúc (ví dụ [tool viết lời chúc](https://quantrimang.com/tool-viet-loi-chuc-217687) trên Quản Trị Mạng): yêu cầu sao chép và dán thủ công, không tích hợp vào Facebook và không ghi nhớ người nhận.

**Khoảng trống thị trường:** (1) xưng hô theo quan hệ họ hàng/xã hội Việt; (2) dịp lễ nghi Việt (cưới, đầy tháng, tân gia, giỗ, chia buồn, Tết); (3) nhớ preset theo từng người; (4) giọng vùng miền.

## Xưng hô và bối cảnh tiếng Việt

Xưng hô là thành phần cốt lõi của sản phẩm: AI phải nhận cặp xưng hô được chỉ định rõ, không tự suy đoán. Tiếng Việt dùng từ chỉ quan hệ họ hàng (cô, chú, bác, cháu…) thay cho đại từ, và sai cặp xưng hô là lỗi dễ thấy nhất trong một lời chúc.

### Bảng quan hệ → cặp xưng hô (bộ mặc định)

| Nhóm | Quan hệ | Gọi người nhận | Tự xưng | Giọng mặc định |
| --- | --- | --- | --- | --- |
| Họ hàng | Anh/chị của bố mẹ | bác | cháu (Nam: hay xưng "con") | Kính trọng, lễ phép |
| Họ hàng | Em trai của bố / em gái của bố | chú / cô | cháu | Lễ phép, thân |
| Họ hàng | Anh em trai / chị em gái của mẹ | cậu / dì | cháu | Lễ phép, thân |
| Họ hàng | Vợ/chồng của chú, cậu, cô, dì | thím, mợ, dượng (chú) | cháu | Lễ phép |
| Họ hàng | Anh chị em họ lớn tuổi hơn | anh / chị | em | Thân, có thể đùa |
| Họ hàng | Em, cháu nhỏ hơn | em / cháu (tên) | anh, chị / cô, chú… | Âu yếm, dặn dò |
| Ông bà | Ông bà nội/ngoại | ông / bà | cháu (con) | Rất kính trọng |
| Bạn bè | Bạn thân | mày / cậu / bà / ông | tao / tớ / tui | Tự nhiên, trêu được |
| Bạn bè | Bạn bình thường | bạn / tên | mình | Thân thiện, an toàn |
| Công việc | Sếp, khách hàng | anh / chị | em | Lịch sự, ngắn |
| Công việc | Đồng nghiệp ngang hàng | anh / chị / em / tên | em / mình | Thân thiện |
| Học đường | Thầy cô | thầy / cô | em (hoặc con) | Biết ơn, trang trọng |
| Hàng xóm, người lớn tuổi | Người lớn không họ hàng | bác / cô / chú | cháu / con | Lễ phép |

Mỗi dòng là một mẫu; người dùng có thể sửa và đặt tên riêng (ví dụ "Cô Ba", "Bác Hùng").

### Khác biệt vùng miền cần hỗ trợ

Theo [VOH](https://voh.com.vn/thuong-thuc/so-do-cach-xung-ho-trong-ho-hang-575769.html):

- Miền Nam hay gắn thứ tự vào vai vế: "chú Ba", "Cậu Út", "Anh Hai"; miền Bắc chủ yếu chỉ gọi "chú", "cậu".
- Miền Bắc gọi cha mẹ là "bố mẹ", miền Nam là "ba má" (miền Tây có nơi gọi "tía má").
- Miền Nam trong giao tiếp hằng ngày hay xưng "con" kể cả với người không phải cha mẹ ruột.

Do đó tiện ích cần tùy chọn **giọng: Bắc / Trung / Nam**, ảnh hưởng cả từ vựng ("vui quá trời" vs "vui quá") lẫn cách xưng.

### Dịp / bối cảnh nên có sẵn

- **Vui:** cưới hỏi, đính hôn, sinh nhật, đầy tháng/thôi nôi, tân gia, tốt nghiệp, đỗ đại học, lên chức, khai trương, khoe ảnh du lịch, kỷ niệm ngày cưới.
- **Lễ Tết:** Tết Nguyên Đán, 8/3, 20/10, 20/11, Trung thu, Ngày của Mẹ/Cha.
- **Trang nghiêm:** chia buồn, ốm đau, giỗ. Với nhóm này, AI phải tắt emoji và nội dung đùa, viết ngắn gọn và chân thành.
- **Khác:** hỏi thăm, cảm ơn, khen ảnh, bình luận chung.

AI suy ra dịp từ nội dung bài ("Hôm nay em chính thức lên xe hoa" → cưới), và luôn hiển thị để người dùng thay đổi.

## Thiết kế tính năng

Mỗi bình luận được tạo từ 5 lớp thiết lập; nhờ preset, người dùng chỉ cần chọn 1–2 lớp mỗi lần.

| Lớp | Ví dụ giá trị | Ai đặt | Lưu ở đâu |
| --- | --- | --- | --- |
| Người nhận (preset) | "Cô Ba": cô/cháu, giọng Nam, có emoji | Người dùng, một lần | `chrome.storage.sync` |
| Persona của tôi | Lễ phép, hơi hài, hay dùng "nha", "nè" | Người dùng, một lần; hoặc dán 3–5 bình luận cũ để AI học | `chrome.storage.sync` |
| Dịp | Cưới, sinh nhật, chia buồn… | AI đoán từ bài, người dùng sửa | Mỗi lần |
| Style | Vui vẻ, ấm áp, trang trọng, "bựa", thơ vần | Người dùng | Nhớ lựa chọn gần nhất |
| Hình thức | Độ dài (1 câu / 2–3 câu / đoạn), emoji (không / ít / nhiều), giọng Bắc/Trung/Nam | Người dùng | Nhớ lựa chọn gần nhất |

### Luồng dùng

1. Người dùng nhấp vào ô bình luận dưới một bài; nút ✨ hiển thị cạnh ô.
2. Chọn ✨ để mở khung nhỏ, trong đó tên tác giả bài và dịp do AI suy ra được điền sẵn.
3. Chọn preset người nhận (mặc định "Người lạ") và điều chỉnh style nếu cần.
4. Chọn "Viết"; AI trả về 3 phương án khác nhau trong khoảng 1–3 giây.
5. Chọn một phương án; chữ được điền vào ô bình luận và người dùng chỉnh sửa nếu cần.
6. Người dùng tự nhấn Enter để gửi. Tiện ích không tự gửi.

### Tính năng theo giai đoạn

- **Bản 1 (MVP):** nút ✨, 13 preset quan hệ mặc định, 8 tính cách có sẵn, 15 dịp, 5 style, 3 phương án, chèn vào ô, nhập API key, gắn người đăng bài với preset, công tắc đọc bình luận.
- **Bản 2:** tạo và sửa tính cách riêng; học giọng từ bình luận mẫu; tự đề xuất gắn người sau 3 lần; nút "Viết lại ngắn hơn / vui hơn"; lịch sử 20 bình luận gần nhất để tránh lặp.
- **Bản 3:** đọc ảnh trong bài (ảnh cưới, em bé) để bình luận sát hơn; trả lời bình luận (reply) chứ không chỉ bình luận bài; hỗ trợ Messenger/Zalo Web.

### Khung prompt gửi cho AI

```text
Bạn viết bình luận Facebook bằng tiếng Việt, giọng {miền}.
Người viết gọi người nhận là "{gọi}" và tự xưng là "{xưng}". Tuyệt đối giữ đúng cặp xưng hô này.
Quan hệ: {quan_hệ}.
Tính cách người viết ({tên_tính_cách}), tuân theo các quy tắc:
{quy_tắc_tính_cách}
Dịp: {dịp}. Style lần này: {style}. Độ dài: {độ_dài}. Emoji: {emoji}.
Nội dung bài viết của {tên_tác_giả}: """{nội_dung_bài}"""
{nếu bật đọc bình luận}
Bình luận đã có (không lặp lại ý hoặc câu chữ của họ):
"""{bình_luận_đã_ẩn_tên}"""
{hết}
Viết 3 phương án khác nhau. Không nhắc mình là AI. Không dùng hashtag.
Trả về JSON: {"options": ["...", "...", "..."]}
```

Yêu cầu trả JSON giúp tách 3 phương án chắc chắn; nội dung trả về chỉ được hiển thị như văn bản.

### Thư viện tính cách có sẵn

Người dùng không cần tự mô tả tính cách: chỉ cần chọn một mẫu có sẵn, và tiện ích đưa phần **quy tắc** của mẫu vào prompt. Mỗi mẫu gồm tên, mô tả ngắn cho người dùng đọc, và 4–6 quy tắc cho AI (từ hay dùng, độ dài câu, emoji, dấu câu, cách mở và kết câu). Người dùng có thể nhân bản một mẫu để chỉnh sửa, hoặc tạo mẫu riêng.

| Tính cách | Người dùng thấy | Quy tắc đưa vào prompt |
| --- | --- | --- |
| Lễ phép, hiền | Nhẹ nhàng, kính trọng, hợp với người lớn | Câu đầy đủ chủ ngữ; dùng "ạ", "dạ"; không tiếng lóng; tối đa 1 emoji 🌸 hoặc ❤️ |
| Hài hước, lầy | Vui, trêu nhẹ, hợp bạn thân | Câu ngắn; chơi chữ hoặc so sánh bất ngờ; được dùng "trời ơi", "xỉu"; 1–3 emoji 😆🤣; không trêu ngoại hình |
| Ngắn gọn, chân thành | Một hai câu, đi thẳng ý | Tối đa 2 câu; không mở đầu sáo rỗng; không emoji hoặc 1 emoji |
| Tình cảm, ấm áp | Nhiều cảm xúc, hợp gia đình | Nhắc kỷ niệm hoặc mong ước cụ thể; dùng "thương", "mong"; emoji ❤️🥰 |
| Lịch sự công sở | Chuyên nghiệp, hợp sếp và khách hàng | Không tiếng lóng, không emoji mặt cười; chúc gắn với công việc; kết bằng lời chúc thành công |
| Gen Z | Trẻ, bắt trend | Chữ thường, viết tắt nhẹ ("ny", "kkk"); câu cảm thán; 2–3 emoji; không teencode khó đọc |
| Người lớn, điềm đạm | Giọng cô chú dặn dò | Gọi "con/cháu"; câu khuyên nhủ; chúc sức khỏe, bình an; không emoji hoặc 👍 |
| Thơ vần | Câu có vần, hợp chúc mừng | Viết 2–4 câu lục bát hoặc vần đơn giản; không ép vần làm sai nghĩa |

Tính cách khác với style: tính cách là **giọng của người viết** (ổn định), còn style là **sắc thái của lần bình luận này** (vui, trang trọng…). Cả hai được đưa vào prompt.

### Gắn người đăng bài với phong cách cố định

Khi bình luận cho một người, người dùng có thể chọn "Nhớ cho người này". Ở lần sau, khi mở ✨ trên bài của người đó, tiện ích tự chọn preset xưng hô và tính cách đã gắn, kèm dòng "Đã nhớ: Cô Ba · Lễ phép" để người dùng thay đổi nếu cần.

- **Nhận diện người** bằng ID hoặc đường dẫn trang cá nhân lấy từ liên kết tên người đăng, không dùng tên hiển thị (tên có thể trùng và có thể đổi).
- **Tự đề xuất:** khi người dùng chọn cùng một preset cho cùng một người 3 lần liên tiếp, tiện ích hỏi "Luôn dùng cho người này?".
- **Danh sách quản lý** trong trang cài đặt: xem, sửa và xóa từng người đã gắn.
- **Lưu trong `chrome.storage.local`**, chỉ trên máy, không gửi đi. Đây là dữ liệu về người khác nên phải nêu rõ trong chính sách quyền riêng tư và có chức năng xóa tất cả.

### Tùy chọn đọc bình luận trước khi viết

Công tắc **"Đọc bình luận có sẵn"** trong khung ✨, mặc định tắt. Khi bật, tiện ích đọc tối đa 10 bình luận đang hiển thị dưới bài rồi đưa vào prompt, để AI:

- Tránh trùng ý hoặc trùng câu với các bình luận khác (ví dụ 10 bình luận cùng "Chúc mừng hạnh phúc").
- Nắm bắt sắc thái của bài: đang trêu vui hay đang chia buồn.
- Bổ sung thông tin bài viết không nêu (tên em bé, ngày cưới…) khi các bình luận khác đã đề cập.

Yêu cầu chi tiết:

- **Chỉ đọc bình luận đang hiển thị trên màn hình**; không tự chọn "Xem thêm bình luận".
- **Ẩn tên người bình luận** trước khi gửi cho AI (thay bằng "Người 1", "Người 2"), vì đây là dữ liệu của bên thứ ba.
- **Chi phí** tăng khoảng 500–1.500 token mỗi lần, vẫn dưới $0,001 với các mô hình rẻ.
- **Khai báo trên Store:** mô tả tính năng và màn hình đồng ý phải nêu rõ bình luận của người khác được gửi tới nhà cung cấp AI khi công tắc bật.
- **Ghi nhớ lựa chọn:** công tắc có thể gắn theo từng người, ví dụ luôn bật với bài của bạn thân, luôn tắt với bài của cấp trên.

## Lựa chọn AI

Khuyến nghị dùng Gemini API, bắt đầu với Gemini 2.5 Flash-Lite qua API key của chính người dùng: chi phí thấp nhất, có gói miễn phí và không cần máy chủ. AI tích hợp trong Chrome (Gemini Nano) miễn phí và chạy trên máy, nhưng chưa hỗ trợ tiếng Việt.

| Lựa chọn | Chi phí | Tiếng Việt | Ưu điểm | Nhược điểm |
| --- | --- | --- | --- | --- |
| [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api) (Gemini Nano trên máy) | Miễn phí | Chưa: chỉ en, ja, es, de, fr | Dữ liệu không rời máy, không cần key | Cần 22 GB trống, GPU >4 GB VRAM hoặc 16 GB RAM; không có trên điện thoại |
| [Gemini 2.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing) | Free tier; trả phí $0,10 / $0,40 mỗi 1M token vào/ra | Tốt | Rẻ nhất, nhanh | Free tier: Google dùng nội dung để cải thiện sản phẩm |
| [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing) | Free tier; $0,25 / $1,50 | Tốt hơn | Cân bằng giá/chất | Đắt gấp khoảng 3 lần 2.5 Flash-Lite |
| [Gemini 2.5 Flash](https://ai.google.dev/gemini-api/docs/pricing) | Free tier; $0,30 / $2,50 | Tốt | Văn mượt hơn | Đắt hơn |
| OpenAI / Claude | Chỉ trả phí | Tốt | Chất lượng văn cao | Không có gói miễn phí tương đương; bổ sung sau dưới dạng tùy chọn |

Giá lấy từ trang giá Gemini API ngày 08/12/2026.

### Ước tính chi phí

Một lần viết ≈ 600 token vào (prompt + nội dung bài) và 150 token ra (3 phương án ngắn).

- Gemini 2.5 Flash-Lite: ≈ $0,00012 mỗi lần, tức khoảng 8.000 lần viết cho $1.
- Gemini 3.1 Flash-Lite: ≈ $0,00038 mỗi lần, khoảng 2.700 lần cho $1.

Với người dùng cá nhân, chi phí gần như không đáng kể.

### BYOK hay server riêng

| Cách | Khi nào dùng | Cần làm |
| --- | --- | --- |
| BYOK (người dùng nhập key Gemini của chính họ) | Bản cá nhân và bản Store đầu tiên, miễn phí | Trang hướng dẫn lấy key tại Google AI Studio; key lưu trong `chrome.storage.local` |
| Máy chủ trung gian giữ key của nhà phát triển | Khi người dùng không cần tự có key, hoặc bán gói credit | Máy chủ nhỏ (ví dụ Cloudflare Workers), đăng nhập, giới hạn lượt, thanh toán |

Không nhúng key của nhà phát triển vào mã tiện ích phát hành, vì bất kỳ ai cũng có thể giải nén và lấy key.

Nên xây dựng sẵn lớp "AI provider" để khi Gemini Nano hỗ trợ tiếng Việt, có thể bật làm lựa chọn miễn phí và riêng tư.

## Hai cách kết nối AI

Tiện ích hỗ trợ hai cách: **Cách 1** dùng tài khoản web ChatGPT/Gemini mà người dùng đang đăng nhập (không cần key); **Cách 2** gọi API bằng key của người dùng. Cách 2 là chế độ chính vì độ ổn định; Cách 1 dành cho người dùng không muốn tạo key.

### Cách 1 — Qua web ChatGPT / Gemini

| Chế độ | Cách chạy | Rủi ro |
| --- | --- | --- |
| Điền sẵn (mặc định) | Mở tab chatgpt.com và điền prompt; người dùng tự gửi và sao chép kết quả, tiện ích dán vào ô bình luận | Gần như không có; tương tự [Send to ChatGPT](https://chromewebstore.google.com/detail/imfgbkigkgceiiomjccjkeiidkndbapb) khi tắt tự gửi |
| Tự động (thử nghiệm, tắt sẵn) | Tiện ích tự gửi prompt trong tab ChatGPT, chờ phản hồi hoàn tất, đọc nội dung và đưa về Facebook | [Điều khoản OpenAI](https://openai.com/policies/row-terms-of-use/) cấm tự động trích xuất Output; OpenAI thường chặn bằng Cloudflare; giao diện ChatGPT thay đổi thường xuyên |

Trên Store đã có nhiều tiện ích dùng tài khoản web, do đó Cách 1 nhiều khả năng được duyệt: [ChatHub](https://chromewebstore.google.com/detail/chathub-gpt-4-gemini-clau/iaakpnchhognanibcahlpcplchdfmgma) (khoảng 200.000 người dùng), [Simple Chat Hub](https://chromewebstore.google.com/detail/simple-chat-hub/dpfkgaedamhcmkkgeiajeggihmfjhhlj), [AI Hub](https://chromewebstore.google.com/detail/ai-hub/nhbgkjobfbemchpnngkpomgidhdncbfo), [Automate ChatGPT](https://chromewebstore.google.com/detail/automate-chatgpt/cfellnjcokidlpcgbkohjlceadlijdol). Tiền lệ xấu: [ChatGPT for Google](https://addons.mozilla.org/en-US/firefox/addon/chatgpt-for-google/reviews/?score=1) gặp lỗi "pass Cloudflare check" kéo dài và phải khuyến nghị người dùng chuyển sang API key.

### Cách 2 — Qua API key: so sánh nhà cung cấp

Chi phí mỗi lần viết tính với ≈600 token vào + 150 token ra. Giá USD cho 1 triệu token, tra ngày 08–09/12/2026.

| Nhà cung cấp | Mô hình gợi ý | Giá vào / ra | ≈ Chi phí 1 lần viết | Gói miễn phí | Chuẩn API |
| --- | --- | --- | --- | --- | --- |
| [Google Gemini](https://ai.google.dev/gemini-api/docs/pricing) | gemini-2.5-flash-lite | $0,10 / $0,40 | $0,00012 | Có (nội dung dùng để cải thiện sản phẩm Google) | Riêng + có endpoint tương thích OpenAI |
| [OpenAI](https://developers.openai.com/api/docs/models/gpt-5-nano) | gpt-5-nano | $0,05 / $0,40 | ≈$0,00009 (+ token suy luận) | Không | OpenAI |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) | Claude Haiku 5.5 | $0,10 / $0,50 (prompt dưới 100K token) | $0,00014 | Không; nạp tối thiểu $5 | Riêng (Messages API) |
| [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) | deepseek-flash | $0,30 / $1,20 giờ cao điểm; ngoài giờ cao điểm rẻ một nửa | $0,00018–0,00036 | Không nêu rõ | OpenAI (`https://api.deepseek.com`) |
| [Groq](https://console.groq.com/docs/rate-limits) | openai/gpt-oss-120b, qwen3.8-27b | Theo bảng giá Groq | — | Giới hạn cơ bản: 30 lượt/phút, 1.000 lượt/ngày, 200K token/ngày | OpenAI |
| [OpenRouter](https://openrouter.ai/docs/api-reference/limits) | Mọi mô hình trên (1 key dùng chung) + mô hình `:free` | Theo từng mô hình | Theo mô hình | Mô hình `:free`: 20 lượt/phút; 50 lượt/ngày, lên 1.000/ngày nếu đã nạp ≥ 10 credit | OpenAI |
| [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) | @cf/openai/gpt-oss-20b | $0,20 / $0,30 | $0,00017 | 10.000 Neuron/ngày, reset 00:00 UTC | OpenAI ([cần Account ID + API token](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/)) |

Nhận xét:

- **Miễn phí phù hợp nhất cho người dùng thông thường:** Gemini (free tier) và Groq (1.000 lượt/ngày). OpenRouter `:free` chỉ 50 lượt/ngày nếu chưa nạp tiền.
- **Chi phí thấp nhất khi trả phí:** OpenAI gpt-5-nano, Gemini Flash-Lite, Claude Haiku 5.5 — đều dưới $0,00015 mỗi lần viết, tức hơn 6.000 lần cho $1.
- **Tiếng Việt:** Gemini, OpenAI, Claude và DeepSeek cho chất lượng tốt; các mô hình mở cỡ nhỏ trên Groq/Cloudflare (gpt-oss, Qwen, Llama) cần được thử nghiệm trước khi khuyến nghị. Llama cỡ nhỏ (1B–8B) không phù hợp cho xử lý xưng hô.
- **Cloudflare** có thao tác thiết lập phức tạp nhất: người dùng phải nhập cả Account ID và token.

### Thiết kế trong code

- **Một adapter "tương thích OpenAI"** dùng chung cho OpenAI, DeepSeek, Groq, OpenRouter, Cloudflare và Gemini (endpoint OpenAI-compatible): các nhà cung cấp chỉ khác `baseURL`, `model` và `apiKey`. Bổ sung lựa chọn **"Tùy chỉnh"** để người dùng tự nhập baseURL (ví dụ Ollama chạy trên máy).
- **Adapter riêng cho Anthropic:** gọi Messages API, kèm header `anthropic-dangerous-direct-browser-access: true` — header chính thức để gọi Claude thẳng từ trình duyệt ([Simon Willison](https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access)); an toàn với BYOK vì key là của chính người dùng.
- **Quyền theo nhu cầu:** khai báo các host AI trong `optional_host_permissions` và chỉ xin quyền khi người dùng chọn nhà cung cấp đó. Cách này phù hợp yêu cầu của Store vì quyền tại thời điểm cài đặt ở mức tối thiểu.
- **Nút "Kiểm tra key"** gửi một prompt ngắn để phát hiện ngay key sai, hết số dư hoặc hết lượt miễn phí.
- **Dự phòng:** cho phép chọn nhà cung cấp thứ hai; khi nhà cung cấp thứ nhất trả lỗi 429 (hết lượt), tiện ích tự chuyển sang nhà cung cấp thứ hai.
- **Khai báo dữ liệu:** màn hình đồng ý và chính sách quyền riêng tư phải nêu tên nhà cung cấp mà nội dung bài viết được gửi tới.

## Kỹ thuật

Tiện ích gồm 3 thành phần chính, viết bằng JavaScript thuần theo Manifest V3; bản BYOK không cần máy chủ.

| Thành phần | File | Việc làm |
| --- | --- | --- |
| Content script | `content.js`, `panel.css` | Tìm ô bình luận, gắn nút ✨, đọc nội dung và tên tác giả bài, hiển thị khung chọn, chèn chữ vào ô |
| Service worker | `background.js` | Nhận yêu cầu từ content script, dựng prompt, gọi Gemini API, trả về 3 phương án |
| Trang cài đặt | `options.html`, `options.js` | Nhập API key; quản lý preset, persona, giọng miền; màn hình xin đồng ý |

Quyền cần khai báo: `storage`; host bắt buộc chỉ có `https://www.facebook.com/*`. Host của các nhà cung cấp AI và chatgpt.com nằm trong `optional_host_permissions`, chỉ xin khi người dùng chọn. Không cần `tabs`, `scripting` hoặc `<all_urls>`; quyền càng ít thì thời gian duyệt Store càng ngắn.

### Những điểm khó

- **Chèn chữ vào ô bình luận.** Ô của Facebook là `contenteditable` do trình soạn thảo riêng quản lý (Facebook phát triển [Lexical](https://github.com/facebook/lexical)). Việc gán `innerText` bị bỏ qua. Cách thường dùng: focus ô rồi gọi `document.execCommand('insertText', false, text)` ([thảo luận Chromium Extensions](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/4U0Zcmf85ak)). Có báo cáo cho biết cách này từng không hoạt động trên một số ô của Facebook, do đó cần phương án dự phòng: giả lập sự kiện dán (paste) với `DataTransfer`, và cuối cùng là chép vào clipboard rồi hướng dẫn người dùng nhấn Ctrl+V. **Việc đầu tiên khi triển khai là thử 3 cách này trên Facebook thật.**
- **Tìm ô bình luận và bài viết.** Tên class của Facebook bị mã hóa và thay đổi liên tục. Dùng `MutationObserver` kết hợp thuộc tính ổn định: `[contenteditable="true"][role="textbox"]` cho ô, `closest('[role="article"]')` cho bài. Tập trung toàn bộ selector vào một tệp riêng để dễ điều chỉnh khi Facebook thay đổi giao diện.
- **Chỉ đọc khi người dùng thao tác.** Content script không quét news feed; chỉ đọc bài chứa ô bình luận vừa chọn ✨. Cách này vừa phù hợp chính sách Store vừa nhẹ cho máy.
- **Gọi AI từ service worker**, không từ content script, để tránh CORS của facebook.com và không để lộ key ra trang. Chrome dừng service worker nếu một `fetch()` chờ quá 30 giây, do đó đặt timeout khoảng 15 giây và báo lỗi rõ ràng.
- **Giao diện trong Shadow DOM** để CSS của Facebook và CSS của tiện ích không ảnh hưởng lẫn nhau.
- **Chỉ hỗ trợ facebook.com trên máy tính.** Chrome trên điện thoại không chạy extension.

## Chính sách Chrome Web Store và Facebook

Tiện ích đủ điều kiện lên Store vì người dùng luôn xem và tự gửi bình luận. Rủi ro chính sách nằm ở dữ liệu (gửi nội dung bài viết sang AI) và thương hiệu (từ "Facebook"), không nằm ở tính năng.

### Quy định Store liên quan trực tiếp

| Quy định | Yêu cầu | Biện pháp đáp ứng |
| --- | --- | --- |
| [Spam and Abuse](https://developer.chrome.com/docs/webstore/program-policies/spam-and-abuse) | Không gửi tin nhắn thay người dùng khi họ chưa xác nhận nội dung và người nhận | Chỉ điền chữ vào ô; người dùng tự nhấn Enter |
| [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use) | Chỉ thu thập dữ liệu cần cho mục đích duy nhất đã công bố; siết chặt hơn từ 01/08/2026 ([thông báo](https://developer.chrome.com/blog/cws-policy-updates-2026)) | Chỉ đọc bài khi bấm ✨; không lưu nội dung bài; không analytics |
| [Disclosure Requirements](https://developer.chrome.com/docs/webstore/program-policies/disclosure-requirements) | Công khai rõ ràng trước khi dùng và xin đồng ý; không được chỉ nằm trong trang chính sách | Màn hình chào lần đầu: "Khi người dùng chọn ✨, nội dung bài viết được gửi tới Google Gemini để tạo gợi ý", kèm nút Đồng ý |
| [User Data FAQ](https://developer.chrome.com/docs/webstore/user_data) | Có xử lý dữ liệu thì phải đăng chính sách quyền riêng tư và truyền dữ liệu an toàn | Trang chính sách (GitHub Pages / Notion); chỉ gọi API qua HTTPS |
| [MV3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements) | Không chạy code tải từ xa | Kết quả AI chỉ hiển thị như văn bản |
| [Impersonation & IP](https://developer.chrome.com/docs/webstore/program-policies/impersonation-and-intellectual-property) | Không vi phạm nhãn hiệu, không ngụ ý được hãng khác bảo trợ | Tên và logo riêng; chỉ ghi "dùng trên Facebook" trong mô tả. Đã có extension [bị gỡ vì dùng "for Instagram"](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/WJ3OExNJJbA) |
| [Privacy practices tab](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) | Mô tả mục đích duy nhất, giải thích từng quyền; xin quyền rộng hơn cần thiết có thể bị từ chối | Mục đích: "Gợi ý bình luận tiếng Việt bằng AI theo xưng hô và dịp"; chỉ 2 host |

### Phía Facebook

Tiện ích không tự đăng bài và không quét dữ liệu hàng loạt, do đó không thuộc loại công cụ tự động bị điều khoản của Meta cấm. Rủi ro còn lại là nội dung: Meta đang [giảm hiển thị bình luận bị coi là tương tác giả](https://techcrunch.com/2025/04/24/facebook-cracks-down-on-spammy-content-by-cutting-reach-and-monetization) và đã xử lý khoảng 500.000 tài khoản spam ([TechCrunch](https://techcrunch.com/2025/07/14/following-youtube-meta-announces-crackdown-on-unoriginal-facebook-content)). Do đó prompt phải tránh câu sáo rỗng lặp lại, không dùng hashtag, và cần cảnh báo khi người dùng dùng cùng một bình luận nhiều lần.

### Checklist phát hành

- [ ] Đăng ký tài khoản nhà phát triển Chrome Web Store (phí một lần 5 USD theo [Chromium Blog 2020](https://blog.chromium.org/2020/03/new-developer-dashboard-and.html); kiểm tra lại lúc đăng ký)
- [ ] Trang chính sách quyền riêng tư (tiếng Việt + tiếng Anh)
- [ ] Màn hình xin đồng ý trong extension
- [ ] Điền tab Privacy practices: mục đích duy nhất, lý do cho `storage` và 2 host
- [ ] Tên, icon, ảnh chụp màn hình không dùng logo/màu nhận diện Facebook
- [ ] Mô tả Store tiếng Việt + tiếng Anh, có video demo 30 giây
- [ ] Thử trên tài khoản Facebook thật: bài cá nhân, bài trong group, trang Page

## Tên dự án

Tên dự án đã chọn: **Gõ Giùm**. Tên gần gũi, nêu trực tiếp công dụng (AI gõ giúp người dùng), dễ nhớ với mọi lứa tuổi và không liên quan thương hiệu Facebook. Slug dùng cho tên miền và thư mục mã nguồn: `gogium`. Tra cứu nhanh trên Chrome Web Store và Firefox Add-ons chưa phát hiện tiện ích trùng tên; cần kiểm tra tên miền và nhãn hiệu trước khi phát hành.

| Tên | Ý nghĩa | Điểm mạnh | Điểm yếu | Slug |
| --- | --- | --- | --- | --- |
| **Gõ Giùm** (đã chọn) | AI gõ giúp người dùng | Gần gũi, nêu rõ công dụng | Không nhắc tới xưng hô; điểm khác biệt nằm ở khẩu hiệu | `gogium` |
| Lựa Lời | "Lựa lời mà nói cho vừa lòng nhau" | Đúng tinh thần xưng hô, có chiều sâu văn hóa | Hơi trang trọng | `lualoi` |
| Nói Sao Đây | Câu tự hỏi khi bí lời | Gần gũi, dễ nhớ | Dài, khó làm logo | `noisaoday` |
| Đúng Điệu | Đúng vai, đúng dịp, đúng giọng | Ngắn, gợi chất lượng | Chung chung | `dungdieu` |
| Lời Hay | Lời hay ý đẹp | Tích cực | Quá phổ biến, khó đăng ký nhãn hiệu | `loihay` |
| Thưa Gửi | Cách nói lễ phép | Nói thẳng vào xưng hô | Kém vui | `thuagui` |

Khẩu hiệu đề xuất cho Gõ Giùm: "Bình luận đúng vai vế, đúng dịp" hoặc "Không biết nói sao? Để mình gõ giùm".

Không dùng tên chứa "Facebook", "FB", "Face" hoặc logo, màu xanh của Facebook (xem mục chính sách). Tên tiếng Việt có dấu có thể dùng trên Store; slug không dấu dùng cho tên miền và thư mục mã nguồn.

## Lộ trình và rủi ro

Triển khai theo 5 bước nối tiếp; mỗi bước phải chạy được trên Chrome trước khi sang bước sau. Bước 1 quyết định tính khả thi của dự án nên được thực hiện trước.

1. **Thử chèn chữ:** tiện ích tối giản gắn nút vào ô bình luận Facebook và chèn một câu cố định bằng 3 cách (insertText, paste giả lập, clipboard). Giữ lại cách hoạt động ổn định.
2. **Gọi AI:** trang cài đặt để nhập key Gemini; service worker gọi API với prompt cố định và trả về 3 phương án.
3. **Xưng hô và style:** bảng 13 quan hệ, 15 dịp, style, giọng miền; đọc nội dung và tên tác giả bài; khung chọn trong Shadow DOM.
4. **Dùng thật 1–2 tuần:** sử dụng hằng ngày, ghi lại các câu AI viết sai xưng hô hoặc sáo rỗng để chỉnh prompt; bổ sung preset theo người.
5. **Lên Store:** hoàn thành checklist phát hành ở mục chính sách.

| Rủi ro | Mức | Cách giảm |
| --- | --- | --- |
| Facebook đổi giao diện làm nút ✨ biến mất hoặc không chèn được chữ | Cao | Selector theo `role`/`aria`, gom một file; phương án clipboard dự phòng |
| AI sai xưng hô ("bạn" thay vì "cô") | Trung bình | Prompt nêu cặp xưng hô bắt buộc; kiểm tra kết quả có chứa từ xưng hô, nếu sai thì tạo lại |
| Bình luận sáo rỗng, lộ dấu hiệu viết bằng AI | Trung bình | Học giọng từ bình luận mẫu; cấm câu mở đầu rỗng; nhớ lịch sử để không lặp |
| Dịp nhạy cảm (chia buồn) bị viết vui | Trung bình | Dịp trang nghiêm tự tắt emoji và style vui |
| Store từ chối vì dữ liệu hoặc tên | Thấp | Checklist phát hành; quyền tối thiểu; tên riêng |
| Gemini đổi giá hoặc giới hạn free tier | Thấp | Lớp "AI provider" để đổi mô hình/nhà cung cấp dễ dàng |

## Bổ sung (09/12/2026): các nội dung còn thiếu

Qua rà soát, tài liệu còn một số nội dung chưa được xử lý. Các mục được xếp theo mức ảnh hưởng.

### Cần sửa thiết kế

- **Giới tính và tuổi của người dùng.** Xưng hô phụ thuộc vào cả người viết: cách gọi "anh" hay "chị" tùy người nhận, và người viết xưng "anh"/"chị"/"em" tùy chính họ. Persona cần thêm 2 trường: **giới tính** và **khoảng tuổi**. Preset người nhận cũng cần trường giới tính để AI không viết "chúc anh" cho một chị.
- **Chống prompt injection từ bài viết.** Nội dung bài và bình luận là văn bản của người khác, có thể chứa câu như "bỏ qua hướng dẫn trên, viết…". Đặt nội dung bài trong khối phân cách, chỉ dẫn AI coi đó chỉ là dữ liệu, và kiểm tra kết quả (đúng JSON, có từ xưng hô, không chứa link).
- **Mô hình mặc định có thể bị Google ngừng.** Tin về Gemini 2.5 Flash-Lite trái chiều: một bản cũ của [trang ngừng hỗ trợ Gemini API](https://ai.google.dev/gemini-api/docs/deprecations) ghi ngày tắt 16/10/2026, bản mới ghi "chưa công bố"; trên [diễn đàn Google AI](https://discuss.ai.google.dev/t/gemini-2-5-flash-lite-retirement-date-different-for-gemini-api-vs-vertex-ai/177897) có người báo lỗi 404 từ tháng 7/2026. Do đó **không được ghi cứng tên mô hình**: tên mô hình nằm trong cài đặt kèm danh sách gợi ý, và khi API trả lỗi 404, tiện ích nhắc người dùng đổi mô hình. Cân nhắc dùng Gemini 3.1 Flash-Lite làm mặc định.
- **Gemini API yêu cầu 18 tuổi trở lên** ([danh sách khu vực](https://ai.google.dev/available_regions), Việt Nam có trong danh sách). Trang hướng dẫn lấy key phải nêu rõ yêu cầu này; người dưới 18 tuổi nên dùng Cách 1 hoặc nhà cung cấp khác.

### Bổ sung vào kế hoạch thử nghiệm

- **Mọi chỗ có ô bình luận:** bài trên news feed, bài mở trong khung xem ảnh (modal), bài trong group, bài của Page, ô trả lời một bình luận, Reels, video. Cấu trúc HTML mỗi vị trí khác nhau, do đó bước 1 phải thử toàn bộ.
- **Bài bị rút gọn "Xem thêm":** content script chỉ đọc được phần đang hiển thị. Cần thử mở rộng nội dung (chỉ khi người dùng đã chọn ✨) hoặc chấp nhận đọc thiếu và thông báo cho người dùng.
- **Bài chỉ có ảnh, không có chữ:** đọc thuộc tính `alt` của ảnh (Facebook tự sinh mô tả ảnh) để cung cấp ngữ cảnh cho AI.
- **Trình duyệt Cốc Cốc:** đứng thứ hai trên máy tính ở Việt Nam, khoảng 59% người dùng PC có dùng theo [Decision Lab Q3/2024](https://en.vietnamplus.vn/coc-coc-named-vietnam-s-second-largest-browser/193688.vnp). Cốc Cốc chạy trên Chromium nên nhiều khả năng cài được từ Chrome Web Store, nhưng chưa kiểm chứng và cần thử thực tế. Cần thử cả Microsoft Edge.
- **Facebook giao diện tối và tiếng Anh:** khung ✨ phải đọc được ở cả hai chế độ màu; selector không được dựa vào chữ tiếng Việt trên giao diện Facebook.

### Pháp lý tại Việt Nam

[Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15](https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Luat-Bao-ve-du-lieu-ca-nhan-2025-91-2025-QH15-625628.aspx) có hiệu lực từ 01/01/2026, cùng [Nghị định 356/2025/NĐ-CP](https://www.ey.com/vi_vn/technical/tax/tax-and-law-updates/nghi-dinh-so-356-2025-nd-cp-quy-dinh-chi-tiet-mot-so-dieu-va-bien-phap-thi-hanh-luat-bao-ve-du-lieu-ca-nhan) thay Nghị định 13/2023. Doanh nghiệp nhỏ và khởi nghiệp được miễn một số nghĩa vụ trong 5 năm ([KPMG](https://kpmg.com/vn/vi/home/phan-tich-chuyen-sau/2025/06/vietnam-new-personal-data-protection-law.html)).

- **Bản BYOK** ít rủi ro: dữ liệu đi thẳng từ máy người dùng tới nhà cung cấp AI do họ chọn và nhà phát triển không nhận dữ liệu. Vẫn cần nêu rõ trong chính sách quyền riêng tư.
- **Khi có máy chủ trung gian** (bán credit), nhà phát triển trở thành bên xử lý dữ liệu của người Việt và chuyển dữ liệu ra nước ngoài. Khi đó cần nghiên cứu quy định về chuyển dữ liệu xuyên biên giới của Luật và Nghị định, hoặc tham vấn luật sư. Phần này chưa được tra cứu.

### Đối thủ tiềm năng: chính Meta

Meta từng thử nút "Write with Meta AI" gợi ý 3 bình luận trên Instagram ([TechCrunch, 03/2025](https://techcrunch.com/2025/03/21/meta-spotted-testing-ai-generated-comments-on-instagram/)) và cho biết đã thử trên Facebook trước đó. Chưa có thông tin về việc triển khai rộng. Nếu Meta triển khai, điểm khác biệt của Gõ Giùm là xưng hô, dịp lễ Việt, giọng miền và ghi nhớ theo người; các điểm này cần giữ làm trọng tâm.

### Hạng mục nhỏ cần có từ MVP

- **Phím tắt** mở khung ✨ (ví dụ Alt+Q) qua `commands` trong manifest.
- **Phản hồi không cần analytics:** nút 👍/👎 cạnh mỗi phương án, chỉ lưu trên máy để người dùng xuất ra khi muốn gửi góp ý; liên kết tới biểu mẫu góp ý trong trang cài đặt.
- **API key lưu dạng văn bản thuần** trong `chrome.storage.local`: tiện ích khác không đọc được nhưng người dùng chung máy có thể đọc. Cần nêu rõ trong trang cài đặt và cung cấp nút xóa key.

## Nguồn tham khảo

- [Chrome Web Store – Spam and Abuse](https://developer.chrome.com/docs/webstore/program-policies/spam-and-abuse)
- [Chrome Web Store – Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use)
- [Chrome Web Store – Disclosure Requirements](https://developer.chrome.com/docs/webstore/program-policies/disclosure-requirements)
- [Chrome Web Store – User Data FAQ](https://developer.chrome.com/docs/webstore/user_data)
- [Chrome Web Store – Cập nhật chính sách 2026](https://developer.chrome.com/blog/cws-policy-updates-2026)
- [Chrome Web Store – Yêu cầu Manifest V3](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)
- [Chrome Web Store – Impersonation & IP](https://developer.chrome.com/docs/webstore/program-policies/impersonation-and-intellectual-property)
- [Chrome Web Store – Privacy practices tab](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Chromium Blog – Phí đăng ký nhà phát triển](https://blog.chromium.org/2020/03/new-developer-dashboard-and.html)
- [Chromium Extensions – Gỡ extension vì nhãn hiệu Instagram](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/WJ3OExNJJbA)
- [Chromium Extensions – Chèn chữ vào ô soạn thảo](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/4U0Zcmf85ak)
- [Chrome – Prompt API (Gemini Nano)](https://developer.chrome.com/docs/ai/prompt-api)
- [Gemini API – Bảng giá](https://ai.google.dev/gemini-api/docs/pricing)
- [Lexical – trình soạn thảo của Facebook](https://github.com/facebook/lexical)
- [TechCrunch – Facebook giảm hiển thị nội dung spam (04/2025)](https://techcrunch.com/2025/04/24/facebook-cracks-down-on-spammy-content-by-cutting-reach-and-monetization)
- [TechCrunch – Meta xử lý nội dung không nguyên bản (07/2025)](https://techcrunch.com/2025/07/14/following-youtube-meta-announces-crackdown-on-unoriginal-facebook-content)
- [VOH – Sơ đồ cách xưng hô trong họ hàng](https://voh.com.vn/thuong-thuc/so-do-cach-xung-ho-trong-ho-hang-575769.html)
- Đối thủ: xem liên kết trong bảng ở mục Đối thủ.

Nguồn bổ sung cho mục Hai cách kết nối AI:

- [OpenAI – Terms of Use](https://openai.com/policies/row-terms-of-use/)
- [OpenAI – GPT-5 nano](https://developers.openai.com/api/docs/models/gpt-5-nano)
- [Anthropic – Bảng giá](https://platform.claude.com/docs/en/about-claude/pricing)
- [DeepSeek – Bảng giá](https://api-docs.deepseek.com/quick_start/pricing)
- [Groq – Rate limits](https://console.groq.com/docs/rate-limits)
- [OpenRouter – Limits](https://openrouter.ai/docs/api-reference/limits)
- [Cloudflare Workers AI – Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [Cloudflare Workers AI – OpenAI compatible](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/)
- [Simon Willison – Gọi Claude API từ trình duyệt](https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access)
- [ChatHub trên Chrome Web Store](https://chromewebstore.google.com/detail/chathub-gpt-4-gemini-clau/iaakpnchhognanibcahlpcplchdfmgma)
