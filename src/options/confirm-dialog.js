/**
 * Hộp thoại xác nhận của trang tùy chọn. Dùng thay cho window.confirm,
 * vì hộp thoại của trình duyệt không khớp giao diện của trang.
 *
 * Cần có <dialog id="confirm-dialog"> trong options.html.
 */

/**
 * @typedef {{
 *   message: string,
 *   title?: string,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   danger?: boolean,
 * }} ConfirmOptions
 */

/**
 * Hiện hộp thoại và chờ người dùng chọn.
 * @param {ConfirmOptions} options
 * @returns {Promise<boolean>} true nếu bấm nút xác nhận; false nếu hủy, bấm Esc hoặc bấm ra ngoài.
 */
export function confirmDialog({ message, title = 'Xác nhận', confirmLabel = 'Xác nhận', cancelLabel = 'Hủy', danger = false }) {
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById('confirm-dialog'));
  const titleNode = /** @type {HTMLElement} */ (dialog.querySelector('[data-confirm-title]'));
  const messageNode = /** @type {HTMLElement} */ (dialog.querySelector('[data-confirm-message]'));
  const okButton = /** @type {HTMLButtonElement} */ (dialog.querySelector('[data-confirm-ok]'));
  const cancelButton = /** @type {HTMLButtonElement} */ (dialog.querySelector('[data-confirm-cancel]'));

  titleNode.textContent = title;
  messageNode.textContent = message;
  okButton.textContent = confirmLabel;
  okButton.className = danger ? 'btn danger-solid' : 'btn primary';
  cancelButton.textContent = cancelLabel;

  return new Promise((resolve) => {
    /** Form method="dialog" sets returnValue to the button's value: "ok" or "cancel". Esc leaves it empty. */
    const onClose = () => {
      dialog.removeEventListener('close', onClose);
      resolve(dialog.returnValue === 'ok');
    };
    dialog.addEventListener('close', onClose);
    dialog.returnValue = '';
    dialog.showModal();
    // Destructive actions start on Cancel, so Enter does not delete by accident.
    (danger ? cancelButton : okButton).focus();
  });
}

/** Bấm vào lớp nền (ngoài hộp) thì coi như hủy. Gắn một lần khi trang tải xong. */
export function initConfirmDialog() {
  const dialog = /** @type {HTMLDialogElement | null} */ (document.getElementById('confirm-dialog'));
  if (!dialog) return;
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
