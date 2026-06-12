'use strict';

// Monaco editor: boot, warm theme, tabs, symbol toolbar, autosave.

(function (C) {

  let editor = null;
  const models = new Map();   // path -> { model, savedVersion }
  const tabOrder = [];

  const LANG_BY_EXT = {
    '.py': 'python', '.js': 'javascript', '.mjs': 'javascript',
    '.html': 'html', '.htm': 'html', '.css': 'css', '.json': 'json',
    '.md': 'markdown', '.cpp': 'cpp', '.cc': 'cpp', '.c': 'c',
    '.java': 'java', '.txt': 'plaintext'
  };

  function langFor(p) {
    const ext = p.slice(p.lastIndexOf('.')).toLowerCase();
    return LANG_BY_EXT[ext] || 'plaintext';
  }

  C.bootEditor = function () {
    return new Promise((resolve) => {
      require.config({ paths: { vs: '../node_modules/monaco-editor/min/vs' } });
      require(['vs/editor/editor.main'], () => {
        monaco.editor.defineTheme('codley-warm', {
          base: 'vs-dark',
          inherit: true,
          rules: [
            { token: 'comment', foreground: '7d6f5d', fontStyle: 'italic' },
            { token: 'string', foreground: '97cc82' },
            { token: 'number', foreground: 'ffc56e' },
            { token: 'keyword', foreground: 'f5a93f' },
            { token: 'identifier', foreground: 'f3ead9' },
            { token: 'type', foreground: '87b8e8' },
            { token: 'delimiter', foreground: 'c9b89f' },
            { token: 'tag', foreground: 'ff8f7d' },
            { token: 'attribute.name', foreground: 'ffc56e' },
            { token: 'attribute.value', foreground: '97cc82' }
          ],
          colors: {
            'editor.background': '#16120f',
            'editor.foreground': '#f3ead9',
            'editor.lineHighlightBackground': '#1f1913',
            'editorLineNumber.foreground': '#574a3b',
            'editorLineNumber.activeForeground': '#f5a93f',
            'editorCursor.foreground': '#f5a93f',
            'editor.selectionBackground': '#3d3120',
            'editorIndentGuide.background1': '#2c241b',
            'editorBracketHighlight.foreground1': '#f5a93f',
            'editorBracketHighlight.foreground2': '#87b8e8',
            'editorBracketHighlight.foreground3': '#97cc82',
            'editorWidget.background': '#1d1813',
            'editorWidget.border': '#382e23',
            'editorSuggestWidget.selectedBackground': '#33291d',
            'scrollbarSlider.background': '#3b312766'
          }
        });

        editor = monaco.editor.create(document.getElementById('monaco-mount'), {
          theme: 'codley-warm',
          fontFamily: '"JetBrains Mono", Menlo, monospace',
          fontSize: 15,
          lineHeight: 1.7,
          minimap: { enabled: false },
          fontLigatures: true,
          padding: { top: 14 },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 4,
          wordWrap: 'on',
          renderWhitespace: 'none',
          smoothScrolling: true,
          cursorSmoothCaretAnimation: 'on',
          bracketPairColorization: { enabled: true },
          quickSuggestions: { other: true, comments: false, strings: false },
          model: null
        });

        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => C.runCurrent());
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => C.saveCurrent(true));

        // gentle autosave
        editor.onDidChangeModelContent(() => {
          markDirty(C.state.openFile, true);
          clearTimeout(C._autosaveT);
          C._autosaveT = setTimeout(() => C.saveCurrent(false), 900);
        });

        buildSymbolbar();
        resolve();
      });
    });
  };

  // ---------- open / save / tabs ----------

  C.openFile = async function (relPath) {
    let entry = models.get(relPath);
    if (!entry) {
      let content = '';
      try { content = await window.codley.fs.read(relPath); }
      catch { C.toast('Couldn\'t open that file', relPath); return; }
      const model = monaco.editor.createModel(content, langFor(relPath));
      entry = { model, dirty: false };
      models.set(relPath, entry);
      tabOrder.push(relPath);
    }
    C.state.openFile = relPath;
    editor.setModel(entry.model);
    document.getElementById('editor-empty').classList.add('hidden');
    renderTabs();
    document.getElementById('crumb').textContent = '›  ' + relPath;
    document.querySelectorAll('.tree-row[data-path]').forEach((r) =>
      r.classList.toggle('active', r.dataset.path === relPath));
    editor.focus();
  };

  C.saveCurrent = async function (announce) {
    const p = C.state.openFile;
    if (!p) return;
    const entry = models.get(p);
    if (!entry) return;
    await window.codley.fs.write(p, entry.model.getValue());
    markDirty(p, false);
    if (announce) C.toast('Saved ✓', p);
  };

  C.currentCode = function () {
    const entry = models.get(C.state.openFile);
    return entry ? entry.model.getValue() : '';
  };

  C.setCurrentCode = function (code) {
    const entry = models.get(C.state.openFile);
    if (entry) entry.model.setValue(code);
  };

  C.selectedCode = function () {
    if (!editor) return '';
    const sel = editor.getSelection();
    if (!sel || sel.isEmpty()) return '';
    return editor.getModel().getValueInRange(sel);
  };

  C.closeTab = function (relPath) {
    const entry = models.get(relPath);
    if (entry) { entry.model.dispose(); models.delete(relPath); }
    const i = tabOrder.indexOf(relPath);
    if (i >= 0) tabOrder.splice(i, 1);
    if (C.state.openFile === relPath) {
      C.state.openFile = null;
      if (tabOrder.length) C.openFile(tabOrder[tabOrder.length - 1]);
      else {
        editor.setModel(null);
        document.getElementById('editor-empty').classList.remove('hidden');
        document.getElementById('crumb').textContent = '';
      }
    }
    renderTabs();
  };

  function markDirty(p, dirty) {
    const entry = models.get(p);
    if (entry) entry.dirty = dirty;
    renderTabs();
  }

  function renderTabs() {
    const host = document.getElementById('tabs');
    host.innerHTML = '';
    for (const p of tabOrder) {
      const entry = models.get(p);
      const name = p.split('/').pop();
      const tab = C.el('button', { class: 'tab' + (p === C.state.openFile ? ' active' : ''), title: p },
        entry.dirty ? C.el('span', { class: 'dot', title: 'Unsaved changes (auto-saves in a moment)' }) : null,
        name,
        C.el('button', {
          class: 'tab-x', title: 'Close',
          onclick: (e) => { e.stopPropagation(); C.closeTab(p); }
        }, '✕'));
      tab.addEventListener('click', () => C.openFile(p));
      host.append(tab);
    }
  }

  // ---------- symbol toolbar ----------

  function buildSymbolbar() {
    const bar = document.getElementById('symbolbar');
    bar.append(C.el('span', { class: 'sym-label' }, 'QUICK SYMBOLS'));
    for (const s of C.SYMBOLS) {
      bar.append(C.el('button', {
        class: 'sym-btn',
        title: s.action === 'indent' ? 'Indent the current line' : `Insert ${s.label}`,
        onclick: () => {
          if (!editor || !C.state.openFile) return;
          if (s.action === 'indent') { editor.trigger('codley', 'editor.action.indentLines', null); editor.focus(); return; }
          let text = s.insert;
          if (s.jsAlt && /javascript|cpp|java/.test(editor.getModel().getLanguageId())) text = s.jsAlt;
          const cursorMark = text.indexOf('$0');
          const clean = text.replace('$0', '');
          const sel = editor.getSelection();
          editor.executeEdits('codley', [{ range: sel, text: clean }]);
          if (cursorMark >= 0) {
            const pos = editor.getPosition();
            editor.setPosition({ lineNumber: pos.lineNumber, column: pos.column - (clean.length - cursorMark) });
          }
          editor.focus();
        }
      }, s.label));
    }
  }

})(window.Codley);
