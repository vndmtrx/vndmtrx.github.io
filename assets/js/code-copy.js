  (function () {
    var ICON_COPY =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
      '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>' +
      '</svg>';

    var ICON_CHECK =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="20 6 9 17 4 12"></polyline>' +
      '</svg>';

    var ICON_DOWNLOAD =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>' +
      '<polyline points="7 10 12 15 17 10"></polyline>' +
      '<line x1="12" y1="15" x2="12" y2="3"></line>' +
      '</svg>';

    var LANG_EXT = {
      bash: 'sh',
      sh: 'sh',
      shell: 'sh',
      zsh: 'sh',
      python: 'py',
      py: 'py',
      javascript: 'js',
      js: 'js',
      typescript: 'ts',
      ts: 'ts',
      yaml: 'yml',
      yml: 'yml',
      json: 'json',
      toml: 'toml',
      xml: 'xml',
      html: 'html',
      css: 'css',
      scss: 'scss',
      sql: 'sql',
      java: 'java',
      go: 'go',
      rust: 'rs',
      c: 'c',
      cpp: 'cpp',
      lean: 'lean',
      lean4: 'lean',
      dockerfile: 'Dockerfile',
      markdown: 'md',
      md: 'md'
    };

    function getFilename(container, codeEl) {
      if (container.dataset && container.dataset.filename) {
        return container.dataset.filename.trim();
      }
      var classes = (container.className || '') + ' ' + (codeEl.className || '');
      var match = classes.match(/language-([a-zA-Z0-9_-]+)/);
      if (match) {
        var lang = match[1].toLowerCase();
        var ext = LANG_EXT[lang] || lang;
        if (ext === 'Dockerfile') return 'Dockerfile';
        return 'codigo.' + ext;
      }
      return 'codigo.txt';
    }

    function downloadText(text, filename) {
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
      }
      return new Promise(function (resolve, reject) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try {
          document.execCommand('copy');
          resolve();
        } catch (err) {
          reject(err);
        } finally {
          document.body.removeChild(ta);
        }
      });
    }

    function attachCopyButtons() {
      var containers = [];

      document.querySelectorAll('div.highlighter-rouge').forEach(function (el) {
        if (el.classList.contains('language-mermaid')) return;
        containers.push(el);
      });

      document.querySelectorAll('pre > code').forEach(function (codeEl) {
        if (codeEl.classList.contains('language-mermaid')) return;
        if (codeEl.closest('div.highlighter-rouge') || codeEl.closest('.mermaid')) return;
        var pre = codeEl.parentElement;
        if (pre && containers.indexOf(pre) === -1) {
          pre.classList.add('has-copy-btn');
          containers.push(pre);
        }
      });

      containers.forEach(function (container) {
        if (container.querySelector('.code-actions')) return;
        var codeEl = container.querySelector('pre code') || container.querySelector('code');
        if (!codeEl) return;

        var actions = document.createElement('div');
        actions.className = 'code-actions';

        var hasExplicitFilename = Boolean(container.dataset && container.dataset.filename && container.dataset.filename.trim());
        if (hasExplicitFilename) {
          var dlBtn = document.createElement('button');
          dlBtn.type = 'button';
          dlBtn.className = 'code-download-btn';
          dlBtn.setAttribute('aria-label', 'Baixar código');
          dlBtn.innerHTML = ICON_DOWNLOAD + '<span>Baixar</span>';

          var dlResetTimer = null;
          dlBtn.addEventListener('click', function () {
            var text = codeEl.innerText.replace(/\n$/, '');
            var filename = getFilename(container, codeEl);
            dlBtn.blur();
            downloadText(text, filename);
            dlBtn.classList.add('is-copied');
            dlBtn.innerHTML = ICON_CHECK + '<span>Baixado!</span>';
            if (dlResetTimer) clearTimeout(dlResetTimer);
            dlResetTimer = setTimeout(function () {
              dlBtn.classList.remove('is-copied');
              dlBtn.innerHTML = ICON_DOWNLOAD + '<span>Baixar</span>';
            }, 1600);
          });

          actions.appendChild(dlBtn);
        }

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'code-copy-btn';
        btn.setAttribute('aria-label', 'Copiar código');
        btn.innerHTML = ICON_COPY + '<span>Copiar</span>';

        var resetTimer = null;

        btn.addEventListener('click', function () {
          var text = codeEl.innerText.replace(/\n$/, '');
          btn.blur();
          copyText(text).then(function () {
            btn.classList.add('is-copied');
            btn.innerHTML = ICON_CHECK + '<span>Copiado!</span>';
            if (resetTimer) clearTimeout(resetTimer);
            resetTimer = setTimeout(function () {
              btn.classList.remove('is-copied');
              btn.innerHTML = ICON_COPY + '<span>Copiar</span>';
            }, 1600);
          });
        });

        actions.appendChild(btn);
        container.appendChild(actions);
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachCopyButtons);
    } else {
      attachCopyButtons();
    }
  })();
