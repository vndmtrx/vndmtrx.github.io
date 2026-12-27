  (function () {
    var indexData = null;
    var isLoading = false;
    var modal = document.getElementById('search-modal');
    var input = document.getElementById('search-input');
    var resultsEl = document.getElementById('search-results');
    var activeIndex = -1;

    function normalize(str) {
      return (str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    }

    function escapeHtml(str) {
      return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function loadIndex() {
      if (indexData !== null || isLoading) return Promise.resolve(indexData);
      isLoading = true;
      var searchUrl = modal.dataset.searchUrl || '/search.json';
      return fetch(searchUrl)
        .then(function (res) { return res.json(); })
        .then(function (data) {
          indexData = data.map(function (item) {
            return {
              raw: item,
              title: normalize(item.title),
              subtitle: normalize(item.subtitle),
              tags: normalize((item.tags || []).concat(item.categories || []).join(' ')),
              excerpt: normalize(item.excerpt)
            };
          });
          isLoading = false;
          return indexData;
        })
        .catch(function () {
          isLoading = false;
          resultsEl.innerHTML = '<p class="search-empty">Erro ao carregar o índice de busca.</p>';
          return [];
        });
    }

    function renderResults(query) {
      var q = normalize(query).trim();
      if (!q) {
        resultsEl.innerHTML = '<p class="search-hint">Digite para buscar nos posts do blog. Atalho: <kbd>Ctrl</kbd> + <kbd>K</kbd></p>';
        return;
      }
      if (!indexData) {
        resultsEl.innerHTML = '<p class="search-hint">Carregando...</p>';
        return;
      }

      var terms = q.split(/\s+/).filter(Boolean);
      var scored = [];

      indexData.forEach(function (entry) {
        var score = 0;
        var allMatch = terms.every(function (t) {
          var matched = false;
          if (entry.title.indexOf(t) !== -1) { score += 10; matched = true; }
          if (entry.subtitle.indexOf(t) !== -1) { score += 6; matched = true; }
          if (entry.tags.indexOf(t) !== -1) { score += 5; matched = true; }
          if (entry.excerpt.indexOf(t) !== -1) { score += 2; matched = true; }
          return matched;
        });
        if (allMatch && score > 0) {
          scored.push({ item: entry.raw, score: score });
        }
      });

      scored.sort(function (a, b) { return b.score - a.score; });

      if (scored.length === 0) {
        activeIndex = -1;
        resultsEl.innerHTML = '<p class="search-empty">Nenhum post encontrado para "' + escapeHtml(query) + '".</p>';
        return;
      }

      activeIndex = -1;
      var countLabel = scored.length === 1 ? '1 resultado' : scored.length + ' resultados';
      var html = '<div class="search-count">' + countLabel + '</div>' + scored.slice(0, 12).map(function (s) {
        var p = s.item;
        var meta = [p.date].concat(p.categories || []).filter(Boolean).join(' · ');
        return (
          '<a class="search-result-item" href="' + escapeHtml(p.url) + '">' +
            '<div class="search-result-title">' + escapeHtml(p.title) + '</div>' +
            (meta ? '<div class="search-result-meta">' + escapeHtml(meta) + '</div>' : '') +
            (p.excerpt ? '<div class="search-result-excerpt">' + escapeHtml(p.excerpt) + '</div>' : '') +
          '</a>'
        );
      }).join('');

      resultsEl.innerHTML = html;
    }

    function updateActiveItem(items) {
      items.forEach(function (el, idx) {
        if (idx === activeIndex) {
          el.classList.add('is-active');
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('is-active');
        }
      });
    }

    window.openSearchModal = function () {
      if (typeof modal.showModal === 'function') {
        if (!modal.open) modal.showModal();
      } else {
        modal.setAttribute('open', '');
      }
      document.body.style.overflow = 'hidden';
      loadIndex().then(function () {
        if (input.value) renderResults(input.value);
      });
      setTimeout(function () { input.focus(); }, 30);
    };

    window.closeSearchModal = function () {
      if (typeof modal.close === 'function') {
        if (modal.open) modal.close();
      } else {
        modal.removeAttribute('open');
      }
      document.body.style.overflow = '';
      input.value = '';
      renderResults('');
    };

    input.addEventListener('input', function () {
      if (!indexData) {
        loadIndex().then(function () { renderResults(input.value); });
      } else {
        renderResults(input.value);
      }
    });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) window.closeSearchModal();
    });

    modal.addEventListener('close', function () {
      document.body.style.overflow = '';
      input.value = '';
      renderResults('');
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!modal.open) window.openSearchModal();
        else window.closeSearchModal();
        return;
      }
      if (!modal.open) return;
      var items = resultsEl.querySelectorAll('.search-result-item');
      if (!items.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % items.length;
        updateActiveItem(items);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = activeIndex <= 0 ? items.length - 1 : activeIndex - 1;
        updateActiveItem(items);
      } else if (e.key === 'Enter' && activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].click();
      }
    });
  })();
