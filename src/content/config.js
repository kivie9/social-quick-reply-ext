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
    /** How long to wait for a truncated post to expand after clicking "See more". */
    expandTimeoutMs: 800,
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
    inlineButtonSizePx: 24,
    gapPx: 6,
    panelWidthPx: 600,
    panelMaxHeightPx: 620,
    viewportMarginPx: 8,
    zIndex: 2147483000,
  },

  text: {
    triggerLabel: 'Mở Gõ Giùm (Alt+Q)',
    panelTitle: 'Gõ Giùm',
    brand: 'Gõ Giùm',
    tabTemplates: 'Kiểu nói chuyện',
    tabCustom: 'Tùy chỉnh',
    settings: 'Cài đặt',
    close: 'Đóng',
    theme: 'Đổi giao diện',
    openSettings: 'Mở cài đặt',
    noTemplates: 'Chưa có kiểu nói chuyện nào. Kiểu nói chuyện được tạo ở tab Tùy chỉnh hoặc trang cài đặt.',
    rememberFor: (name) => `Luôn dùng kiểu nói chuyện này cho ${name}`,
    rememberShort: (name) => `Nhớ cho ${name.length > 18 ? `${name.slice(0, 17)}…` : name}`,
    remembered: 'đã nhớ',
    options: 'Tùy chọn',
    addressLine: (call, self) => `Gọi ${call}, xưng ${self}`,
    occasionDetected: (label) => `${label}, tự nhận ra`,
    occasionChosen: (label) => label,
    fields: {
      relation: 'Người nhận',
      gender: 'Giới tính người nhận',
      personality: 'Tính cách của bạn',
      occasion: 'Dịp',
      style: 'Phong cách',
      length: 'Độ dài',
      emoji: 'Emoji',
      region: 'Giọng',
    },
    write: 'Viết',
    saveAsTemplate: 'Lưu thành kiểu nói chuyện',
    templateNamePlaceholder: 'Tên kiểu nói chuyện',
    save: 'Lưu',
    cancel: 'Hủy',
    templateSaved: 'Đã lưu kiểu nói chuyện.',
    loading: 'Đang viết…',
    retry: 'Thử lại',
    pickHint: 'Bấm một câu để điền vào ô; việc gửi do bạn tự bấm.',
    pickHintAutoSend: 'Bấm một câu là bình luận được gửi ngay.',
    autoSend: 'Gửi luôn khi bấm chọn câu',
    autoGenerate: 'Tự động viết khi mở khung',
    autoGenerateHint: 'Tắt: khung chỉ mở ra, AI chỉ được gọi khi bấm "Viết gợi ý".',
    lengthLabel: 'Độ dài',
    charsUnit: 'ký tự',
    writeNow: 'Viết gợi ý',
    writePrompt: 'Chưa có gợi ý nào cho bài này.',
    readComments: 'Đọc bình luận có sẵn, viết theo số đông',
    readCommentsHint: 'AI xem các bình luận đang hiện (ẩn tên) và viết cùng hướng với đa số.',
    autoRemember: 'Tự nhớ kiểu nói chuyện cho người đăng bài',
    autoRememberHint: 'Chọn kiểu nói chuyện nào là nhớ kiểu nói chuyện đó cho người này, lần sau tự chọn.',
    cannotRemember: 'Chưa nhận ra người đăng bài này nên chưa nhớ được.',
    postTruncated: 'Bài dài và chưa mở hết được, AI chỉ đọc phần đang hiện.',
    usedFallback: (name) => `AI chính đang lỗi, câu này do AI dự phòng viết (${name}).`,
    addressWarning: 'AI chưa giữ đúng xưng hô trong các câu này.',
    voteUp: 'Câu này hay',
    voteDown: 'Câu này chưa hay',
    sendFailed: 'Đã điền vào ô, chưa gửi được.',
    inserted: 'Đã điền vào ô bình luận.',
    copiedPaste: 'Đã chép vào bộ nhớ tạm (dán bằng Ctrl+V).',
    insertFailed: 'Không điền được vào ô bình luận.',
    boxGone: 'Ô bình luận không còn trên trang.',
    errors: ERROR_TEXT,
  },
});

/** Error codes that the user fixes on the options page. */
export const SETUP_ERRORS = Object.freeze(['no-consent', 'no-api-key', 'no-permission', 'invalid-key', 'model-not-found']);
