import { deepFreeze } from './deep-freeze.js';

/** Vietnamese messages for ERROR_CODE values, shared by the panel and options page. */
export const ERROR_TEXT = deepFreeze({
  'no-consent': 'Chưa đồng ý cách xử lý dữ liệu. Phần này nằm ở trang cài đặt.',
  'no-api-key': 'Chưa có API key hoặc mô hình.',
  'no-permission': 'Chưa cấp quyền gọi nhà cung cấp AI. Quyền được cấp khi lưu ở trang cài đặt.',
  'invalid-key': 'API key không đúng hoặc đã bị thu hồi.',
  'model-not-found': 'Không tìm thấy mô hình này.',
  'rate-limited': 'Hết lượt hoặc gọi quá nhanh.',
  timeout: 'AI trả lời quá lâu.',
  network: 'Lỗi mạng.',
  'bad-response': 'AI trả kết quả không đọc được.',
  'bad-request': 'Yêu cầu không hợp lệ (mô hình hoặc cài đặt chưa đúng).',
  'provider-error': 'Nhà cung cấp AI báo lỗi.',
  'catalog-unavailable': 'Chưa tải được danh mục từ máy chủ. Kiểm tra kết nối mạng rồi thử lại.',
  'context-invalidated': 'Gõ Giùm vừa được cập nhật; trang này đang dùng bản cũ.',
});
