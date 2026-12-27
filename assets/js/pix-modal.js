(function () {
  function getModal() {
    return document.getElementById('pix-modal-overlay');
  }

  window.openPixModal = function () {
    var modal = getModal();
    if (!modal) return;
    if (typeof modal.showModal === 'function') {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
    document.documentElement.classList.add('pix-modal-open');
    document.body.classList.add('pix-modal-open');
  };

  window.closePixModal = function () {
    var modal = getModal();
    if (!modal) return;
    if (typeof modal.close === 'function') {
      if (modal.open) modal.close();
    } else {
      modal.removeAttribute('open');
    }
    document.documentElement.classList.remove('pix-modal-open');
    document.body.classList.remove('pix-modal-open');
  };

  window.copyPixKey = function () {
    var pixInput = document.getElementById('pix-key-input');
    var copyBtn = document.getElementById('pix-copy-btn');
    var copyIcon = document.getElementById('pix-copy-icon');
    var copyText = document.getElementById('pix-copy-text');
    if (!pixInput) return;

    var textToCopy = pixInput.value;

    function onCopied() {
      if (copyBtn) copyBtn.classList.add('is-copied');
      if (copyIcon) copyIcon.textContent = '✓';
      if (copyText) copyText.textContent = 'Copiado!';

      setTimeout(function () {
        if (copyBtn) copyBtn.classList.remove('is-copied');
        if (copyIcon) copyIcon.textContent = '📋';
        if (copyText) copyText.textContent = 'Copiar';
      }, 2500);
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(textToCopy).then(onCopied).catch(function () {
        pixInput.select();
        document.execCommand('copy');
        onCopied();
      });
    } else {
      pixInput.select();
      document.execCommand('copy');
      onCopied();
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var modal = getModal();
    if (!modal) return;

    modal.addEventListener('click', function (e) {
      if (e.target === modal) {
        window.closePixModal();
      }
    });

    modal.addEventListener('close', function () {
      document.documentElement.classList.remove('pix-modal-open');
      document.body.classList.remove('pix-modal-open');
    });
  });
})();
