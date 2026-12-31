/* Web Component <ml-lab> com Shadow DOM + teleporte para <dialog> nativo.
 * Preserva 100% do estado interno ao alternar entre inline e tela cheia.
 */
(function (root) {
  'use strict';

  var NS = (root.MenteLatenteLabs = root.MenteLatenteLabs || {});
  var REGISTRY = (NS._widgets = NS._widgets || {});

  NS.registerWidget = function (name, factory) {
    REGISTRY[name] = factory;
    if (typeof document !== 'undefined') {
      document.querySelectorAll('ml-lab[widget="' + name + '"]').forEach(function (el) {
        if (typeof el._mountWidget === 'function') el._mountWidget();
      });
    }
  };

  var BASE_CSS = [
    ':host { display: block; font-family: var(--lab-font-sans, system-ui, sans-serif); color: var(--lab-fg, #212529); }',
    '*, *::before, *::after { box-sizing: border-box; }',
    '.shell { border: 1px solid var(--lab-border, #dee2e6); border-radius: var(--lab-radius, 6px); background: var(--lab-bg, #fff); overflow: hidden; }',
    ':host([expanded]) .shell { border: 0; border-radius: 0; min-height: 100%; display: flex; flex-direction: column; }',
    '.header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 0.75rem; padding: 0.65rem 0.9rem; background: var(--lab-surface, #f8f9fa); border-bottom: 1px solid var(--lab-border, #dee2e6); }',
    '.title-wrap { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; min-width: 0; }',
    '.badge { font-family: var(--lab-font-mono, monospace); font-size: 0.68rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; padding: 0.16rem 0.45rem; border-radius: var(--lab-radius-sm, 4px); background: var(--lab-accent-soft); color: var(--lab-accent); border: 1px solid var(--lab-accent); }',
    '.title { font-size: 0.95rem; font-weight: 700; color: var(--lab-fg); margin: 0; }',
    '.actions { display: flex; align-items: center; gap: 0.35rem; flex-shrink: 0; }',
    '.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; padding: 0; font-size: 0.95rem; line-height: 1; border-radius: var(--lab-radius-sm, 4px); border: 1px solid var(--lab-border); background: var(--lab-bg); color: var(--lab-fg); text-decoration: none; cursor: pointer; transition: border-color 120ms ease, background-color 120ms ease, transform 100ms ease; }',
    '.icon-btn:hover { border-color: var(--lab-accent); background: var(--lab-accent-soft); color: var(--lab-accent); }',
    '.icon-btn:active { transform: scale(0.95); }',
    '.icon-btn:focus-visible { outline: 2px solid var(--lab-accent); outline-offset: 2px; }',
    '.icon-btn[aria-pressed="true"] { background: var(--lab-accent-soft); border-color: var(--lab-accent); color: var(--lab-accent); }',
    '.btn, .link-btn { display: inline-flex; align-items: center; gap: 0.3rem; font-family: var(--lab-font-sans, system-ui, sans-serif); font-size: 0.78rem; font-weight: 600; line-height: 1.2; padding: 0.35rem 0.62rem; border-radius: var(--lab-radius-sm, 4px); border: 1px solid var(--lab-border); background: var(--lab-bg); color: var(--lab-fg); text-decoration: none; cursor: pointer; transition: border-color 120ms ease, background-color 120ms ease; }',
    '.btn:hover, .link-btn:hover { border-color: var(--lab-accent); color: var(--lab-accent); }',
    '.btn:focus-visible, .link-btn:focus-visible, input:focus-visible, select:focus-visible, button:focus-visible { outline: 2px solid var(--lab-accent); outline-offset: 2px; }',
    '.btn[aria-pressed="true"] { background: var(--lab-accent-soft); border-color: var(--lab-accent); color: var(--lab-accent); }',
    '.btn-warn[aria-pressed="true"], .btn-warn:hover { border-color: var(--lab-warn); color: var(--lab-warn); }',
    '.btn-err:hover { border-color: var(--lab-err); color: var(--lab-err); }',
    '.body { padding: 0.95rem; background: var(--lab-bg); background-image: linear-gradient(to right, var(--lab-grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--lab-grid-line) 1px, transparent 1px); background-size: 20px 20px; }',
    ':host([expanded]) .body { flex: 1 1 auto; }',
    '.mono { font-family: var(--lab-font-mono, monospace); font-variant-numeric: tabular-nums; }',
    '.controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.45rem; margin-bottom: 0.85rem; }',
    '.panel { background: var(--lab-surface); border: 1px solid var(--lab-border); border-radius: var(--lab-radius-sm, 4px); padding: 0.7rem 0.85rem; }',
    '.panel-alt { background: var(--lab-surface-alt); border: 1px solid var(--lab-border); border-radius: var(--lab-radius-sm, 4px); padding: 0.65rem 0.8rem; }',
    '.status-row { display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center; margin-bottom: 0.75rem; font-size: 0.8rem; }',
    '.pill { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.18rem 0.5rem; border-radius: var(--lab-radius-sm, 4px); border: 1px solid var(--lab-border); background: var(--lab-surface); font-family: var(--lab-font-mono, monospace); font-size: 0.76rem; font-variant-numeric: tabular-nums; }',
    '.pill-accent { border-color: var(--lab-accent); background: var(--lab-accent-soft); color: var(--lab-accent); }',
    '.pill-ok { border-color: var(--lab-ok); background: var(--lab-ok-soft); color: var(--lab-ok); }',
    '.pill-warn { border-color: var(--lab-warn); background: var(--lab-warn-soft); color: var(--lab-warn); }',
    '.pill-err { border-color: var(--lab-err); background: var(--lab-err-soft); color: var(--lab-err); }',
    '.pill-purple { border-color: var(--lab-purple); background: var(--lab-purple-soft); color: var(--lab-purple); }',
    '.scroll-x { overflow-x: auto; padding-bottom: 0.25rem; }',
    '.muted { color: var(--lab-muted); font-size: 0.82rem; }',
    '.callout-err { border: 1px solid var(--lab-err); background: var(--lab-err-soft); color: var(--lab-fg); border-radius: var(--lab-radius-sm, 4px); padding: 0.65rem 0.8rem; font-size: 0.82rem; }',
    '.callout-warn { border: 1px solid var(--lab-warn); background: var(--lab-warn-soft); color: var(--lab-fg); border-radius: var(--lab-radius-sm, 4px); padding: 0.65rem 0.8rem; font-size: 0.82rem; }',
    '.callout-ok { border: 1px solid var(--lab-ok); background: var(--lab-ok-soft); color: var(--lab-fg); border-radius: var(--lab-radius-sm, 4px); padding: 0.65rem 0.8rem; font-size: 0.82rem; }',
    '.sym-pill { display: inline-flex; align-items: center; padding: 0.1rem 0.4rem; margin: 0 0.12rem; border-radius: var(--lab-radius-sm, 4px); border: 1px solid var(--lab-border); background: var(--lab-surface); color: var(--lab-fg); font-family: var(--lab-font-mono, monospace); font-size: 0.82rem; cursor: pointer; }',
    '.sym-pill:hover, .sym-pill[aria-pressed="true"] { border-color: var(--lab-accent); background: var(--lab-accent-soft); color: var(--lab-accent); }',
    '.check-box { margin-top: 0.85rem; padding: 0.75rem 0.85rem; border: 1px dashed var(--lab-border); border-radius: var(--lab-radius-sm, 4px); background: var(--lab-surface); }',
    '.check-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 0.45rem; }',
    '.num-input { width: 5.5rem; padding: 0.3rem 0.45rem; border: 1px solid var(--lab-border); border-radius: var(--lab-radius-sm, 4px); background: var(--lab-bg); color: var(--lab-fg); font-family: var(--lab-font-mono, monospace); font-size: 0.86rem; font-variant-numeric: tabular-nums; }',
    'details.lab-details { margin-top: 0.5rem; font-size: 0.82rem; }',
    'details.lab-details summary { cursor: pointer; color: var(--lab-accent); font-weight: 600; }'
  ].join('\n');

  var sharedDialog = null;
  var activeTeleport = null;

  function ensureDialog() {
    if (sharedDialog) return sharedDialog;
    sharedDialog = document.createElement('dialog');
    sharedDialog.className = 'ml-lab-dialog';
    sharedDialog.setAttribute('aria-label', 'Laboratório interativo em tela cheia');
    var mount = document.createElement('div');
    mount.className = 'ml-lab-dialog-mount';
    sharedDialog.appendChild(mount);

    sharedDialog.addEventListener('close', function () {
      document.documentElement.classList.remove('ml-lab-modal-open');
      document.body.classList.remove('ml-lab-modal-open');
      if (!activeTeleport) return;
      var info = activeTeleport;
      activeTeleport = null;
      info.el.removeAttribute('expanded');
      if (info.placeholder.parentNode) {
        info.placeholder.parentNode.replaceChild(info.el, info.placeholder);
      }
      if (typeof info.el._syncExpandBtn === 'function') {
        info.el._syncExpandBtn(false);
      }
      if (info.returnFocus && typeof info.returnFocus.focus === 'function') {
        info.returnFocus.focus();
      }
    });

    sharedDialog.addEventListener('click', function (ev) {
      if (ev.target === sharedDialog) {
        sharedDialog.close();
      }
    });

    document.body.appendChild(sharedDialog);
    return sharedDialog;
  }

  class MlLabElement extends HTMLElement {
    constructor() {
      super();
      this._mounted = false;
      this._root = this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
      if (this._shellBuilt) return;
      this._shellBuilt = true;

      var title = this.getAttribute('title') || 'Laboratório Interativo';
      var badge = this.getAttribute('badge') || 'LAB INTERATIVO';
      var standaloneUrl = this.getAttribute('standalone-url') || '';
      var isStandalone = this.hasAttribute('standalone');

      var styleEl = document.createElement('style');
      styleEl.textContent = BASE_CSS;
      this._root.appendChild(styleEl);

      var shell = document.createElement('section');
      shell.className = 'shell';
      shell.setAttribute('aria-label', title);

      var header = document.createElement('header');
      header.className = 'header';

      var titleWrap = document.createElement('div');
      titleWrap.className = 'title-wrap';
      var badgeEl = document.createElement('span');
      badgeEl.className = 'badge';
      badgeEl.textContent = badge;
      var titleEl = document.createElement('h4');
      titleEl.className = 'title';
      titleEl.textContent = title;
      titleWrap.appendChild(badgeEl);
      titleWrap.appendChild(titleEl);
      header.appendChild(titleWrap);

      if (!isStandalone) {
        var actions = document.createElement('div');
        actions.className = 'actions';

        var expandBtn = document.createElement('button');
        expandBtn.type = 'button';
        expandBtn.className = 'icon-btn';
        expandBtn.textContent = '⛶';
        expandBtn.title = 'Expandir em tela cheia';
        expandBtn.setAttribute('aria-label', 'Expandir em tela cheia');
        expandBtn.addEventListener('click', this._toggleExpand.bind(this));
        this._expandBtn = expandBtn;
        actions.appendChild(expandBtn);

        if (standaloneUrl) {
          var link = document.createElement('a');
          link.className = 'icon-btn';
          link.href = standaloneUrl;
          link.target = '_blank';
          link.rel = 'noopener';
          link.textContent = '↗️';
          link.title = 'Abrir em página dedicada';
          link.setAttribute('aria-label', 'Abrir em página dedicada');
          actions.appendChild(link);
        }
        header.appendChild(actions);
      }

      var body = document.createElement('div');
      body.className = 'body';
      this._bodyEl = body;

      shell.appendChild(header);
      shell.appendChild(body);
      this._root.appendChild(shell);

      this._mountWidget();
    }

    _syncExpandBtn(isOpen) {
      if (!this._expandBtn) return;
      this._expandBtn.textContent = isOpen ? '✖️' : '⛶';
      var label = isOpen ? 'Fechar (Esc)' : 'Expandir em tela cheia';
      this._expandBtn.title = label;
      this._expandBtn.setAttribute('aria-label', label);
      this._expandBtn.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
    }

    _toggleExpand() {
      var dlg = ensureDialog();
      if (activeTeleport && activeTeleport.el === this) {
        dlg.close();
        return;
      }
      if (activeTeleport) {
        dlg.close();
      }
      var placeholder = document.createComment('ml-lab-placeholder');
      if (this.parentNode) {
        this.parentNode.insertBefore(placeholder, this);
      }
      activeTeleport = {
        el: this,
        placeholder: placeholder,
        returnFocus: this._expandBtn
      };
      this.setAttribute('expanded', '');
      this._syncExpandBtn(true);
      var mount = dlg.querySelector('.ml-lab-dialog-mount');
      mount.appendChild(this);
      document.documentElement.classList.add('ml-lab-modal-open');
      document.body.classList.add('ml-lab-modal-open');
      dlg.showModal();
    }

    _mountWidget() {
      if (this._mounted || !this._bodyEl) return;
      var widgetName = this.getAttribute('widget') || 'tensor-grid';
      var preset = this.getAttribute('preset') || this.getAttribute('lab-id') || '';
      var factory = REGISTRY[widgetName];
      if (typeof factory !== 'function') return;
      this._mounted = true;
      factory({
        container: this._bodyEl,
        shadowRoot: this._root,
        preset: preset,
        host: this
      });
    }
  }

  if (typeof customElements !== 'undefined' && !customElements.get('ml-lab')) {
    customElements.define('ml-lab', MlLabElement);
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
