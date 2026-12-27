(function () {
  // Botão voltar ao topo
  var btn = document.getElementById('back-to-top');
  if (btn) {
    var toggleBtn = function () {
      btn.hidden = window.scrollY < 400;
    };
    window.addEventListener('scroll', toggleBtn, { passive: true });
    toggleBtn();
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Âncoras nos títulos (h2, h3) dentro de posts
  var content = document.querySelector('.e-content');
  if (content) {
    content.querySelectorAll('h2[id], h3[id]').forEach(function (heading) {
      var anchor = document.createElement('a');
      anchor.className = 'heading-anchor';
      anchor.href = '#' + heading.id;
      anchor.textContent = '#';
      anchor.title = 'Copiar link da seção';
      anchor.setAttribute('aria-label', 'Link para ' + heading.textContent.trim());
      anchor.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          var url = window.location.origin + window.location.pathname + '#' + heading.id;
          navigator.clipboard.writeText(url).catch(function () {});
        }
      });
      heading.appendChild(anchor);
    });
  }

  // Atalho Alt+T para alternar tema
  document.addEventListener('keydown', function (e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 't') {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      var themeBtn = document.getElementById('theme-toggle');
      if (themeBtn) {
        e.preventDefault();
        themeBtn.click();
      }
    }
  });
})();
