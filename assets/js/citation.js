(function () {
  var ABNT_MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

  function formatAbntToday() {
    var d = new Date();
    return d.getDate() + ' ' + ABNT_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function updateAccessDates() {
    var today = formatAbntToday();
    document.querySelectorAll('.citation-access-date').forEach(function (el) {
      el.textContent = today;
    });
    var bibEl = document.getElementById('citation-bibtex-code');
    if (bibEl) {
      bibEl.textContent = bibEl.textContent.replace(/urlaccessdate\s*=\s*\{[^}]*\}/, 'urlaccessdate = {' + today + '}');
    }
  }

  function positionBeforeReferences() {
    var citation = document.getElementById('post-citation');
    if (!citation) return;
    var content = document.querySelector('.e-content');
    if (!content) return;

    var anchor = null;
    var headings = content.querySelectorAll('h2, h3');
    for (var i = 0; i < headings.length; i++) {
      var id = (headings[i].id || '').toLowerCase();
      var txt = (headings[i].textContent || '').trim().toLowerCase();
      if (id === 'referências' || id === 'referencias' || txt === 'referências' || txt === 'referencias') {
        anchor = headings[i];
        break;
      }
    }
    if (!anchor) {
      anchor = content.querySelector('.footnotes');
    }
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(citation, anchor);
    }
  }

  function bindDownload() {
    var btn = document.getElementById('citation-download-btn');
    var bibEl = document.getElementById('citation-bibtex-code');
    if (!btn || !bibEl) return;
    btn.addEventListener('click', function () {
      var text = bibEl.textContent.replace(/\n?$/, '\n');
      var blob = new Blob([text], { type: 'application/x-bibtex;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = btn.getAttribute('data-filename') || 'citation.bib';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  }

  function initCitation() {
    updateAccessDates();
    positionBeforeReferences();
    bindDownload();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCitation);
  } else {
    initCitation();
  }
})();
