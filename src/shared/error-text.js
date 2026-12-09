import { deepFreeze } from './deep-freeze.js';

/** Vietnamese messages for ERROR_CODE values, shared by the panel and options page. */
export const ERROR_TEXT = deepFreeze({
  'no-consent': 'Bạn chưa đồng ý cách xử lý dữ liệu. Mở cài đặt để bắt đầu.',
  'no-api-key': 'Chưa có API key hoặc mô hình. Mở cài đặt để nhập.',
  'no-permission': 'Chưa cấp quyền gọi nhà cung cấp AI. Mở cài đặt và bấm Lưu.',
  'invalid-key': 'API key không đúng hoặc đã bị thu hồi.',
  'model-not-found': 'Không tìm thấy mô hình. Chọn mô hình khác trong cài đặt.',
  'rate-limited': 'Hết lượt hoặc gọi quá nhanh. Thử lại sau ít phút.',
  timeout: 'AI trả lời quá lâu. Thử lại.',
  network: 'Lỗi mạng. Kiểm tra kết nối rồi thử lại.',
  'bad-response': 'AI trả kết quả không đọc được. Thử lại.',
  'bad-request': 'Yêu cầu không hợp lệ. Kiểm tra lại mô hình và cài đặt.',
  'provider-error': 'Nhà cung cấp AI báo lỗi. Thử lại sau.',
  'context-invalidated': 'Gõ Giùm vừa được cập nhật. Tải lại trang Facebook.',
});
