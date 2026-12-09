import { deepFreeze } from '../shared/deep-freeze.js';
import { ERROR_TEXT } from '../shared/error-text.js';

/**
 * Runtime configuration for the content script: tunables and UI copy only.
 * Never put secrets here. API keys are entered on the options page, kept in
 * chrome.storage.local and used only by the service worker.
 */
export const CONFIG = deepFreeze({
  appName: 'Gõ Giùm',
  verboseLogging: false,

  timing: {
    /** How long to wait for the editor to reflect an insertion. */
    verifyTimeoutMs: 1000,
    verifyPollMs: 50,
    /** Pause after inserting before pressing Enter, so the editor settles. */
    submitDelayMs: 150,
    /** How long to wait for the comment box to empty after pressing Enter. */
    submitTimeoutMs: 2500,
    /** Delay before hiding the button after the comment box loses focus. */
    hideDelayMs: 200,
  },

  reader: {
    maxPostChars: 3000,
    maxComments: 10,
    maxCommentChars: 300,
    maxImageDescriptions: 3,
  },

  ui: {
    buttonSizePx: 28,
    gapPx: 6,
    panelWidthPx: 720,
    panelMaxHeightPx: 620,
    viewportMarginPx: 8,
    zIndex: 2147483000,
  },

  text: {
    triggerLabel: 'Mở Gõ Giùm (Alt+G)',
    panelTitle: 'Gõ Giùm',
    brand: 'Gõ Giùm',
    tabTemplates: 'Mẫu',
    tabCustom: 'Tùy chỉnh',
    settings: 'Cài đặt',
    close: 'Đóng',
    openSettings: 'Mở cài đặt',
    noTemplates: 'Chưa có mẫu nào. Tạo mẫu trong tab Tùy chỉnh hoặc trang cài đặt.',
    rememberFor: (name) => `Luôn dùng mẫu này cho ${name}`,
    remembered: 'đã nhớ',
    addressLine: (call, self) => `Gọi ${call}, xưng ${self}`,
    occasionDetected: (label) => `${label}, tự nhận ra`,
    occasionChosen: (label) => label,
    fields: {
      relation: 'Người nhận',
      gender: 'Giới tính người nhận',
      personality: 'Tính cách của bạn',
      occasion: 'Dịp',
      style: 'Style',
      length: 'Độ dài',
      emoji: 'Emoji',
      region: 'Giọng',
      readComments: 'Đọc bình luận có sẵn (ẩn tên người bình luận)',
    },
    write: 'Viết',
    saveAsTemplate: 'Lưu thành mẫu',
    templateNamePlaceholder: 'Tên mẫu, ví dụ Cô Ba',
    save: 'Lưu',
    cancel: 'Hủy',
    templateSaved: 'Đã lưu mẫu.',
    loading: 'Đang viết…',
    retry: 'Thử lại',
    pickHint: 'Bấm một câu để điền vào ô. Bạn tự xem lại và nhấn Enter để gửi.',
    pickHintAutoSend: 'Bấm một câu là bình luận được gửi ngay.',
    autoSend: 'Gửi luôn khi bấm chọn câu',
    sendFailed: 'Đã điền vào ô nhưng chưa gửi được. Bấm vào ô rồi nhấn Enter.',
    inserted: 'Đã điền vào ô bình luận.',
    copiedPaste: 'Đã chép. Bấm Ctrl+V để dán vào ô.',
    insertFailed: 'Không điền được. Hãy bấm vào ô bình luận rồi thử lại.',
    boxGone: 'Ô bình luận không còn trên trang. Bấm lại vào ô rồi thử lại.',
    errors: ERROR_TEXT,
  },
});

/** Error codes that the user fixes on the options page. */
export const SETUP_ERRORS = Object.freeze(['no-consent', 'no-api-key', 'no-permission', 'invalid-key', 'model-not-found']);
