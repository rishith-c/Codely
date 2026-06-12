'use strict';

// Visual file explorer with plain-language helpers.

(function (C) {

  // codicon name per file type
  const FILE_BADGES = {
    '.py': 'file-code', '.js': 'file-code', '.mjs': 'file-code',
    '.html': 'globe', '.htm': 'globe', '.css': 'symbol-color',
    '.json': 'json', '.md': 'markdown', '.txt': 'file',
    '.cpp': 'file-binary', '.cc': 'file-binary', '.c': 'file-binary', '.java': 'file-binary'
  };

  const FILE_HINTS = {
    '.py': 'A Python program — press Run to execute it.',
    '.js': 'A JavaScript program — press Run to execute it.',
    '.html': 'A web page — press Run to preview it.',
    '.css': 'Styles that make web pages pretty.',
    '.md': 'Notes written in Markdown.',
    '.cpp': 'A C++ program — Codley compiles it, then runs it.',
    '.java': 'A Java program — the file name must match its class name.'
  };

  function badge(name) {
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
    return C.el('i', { class: `codicon codicon-${FILE_BADGES[ext] || 'file'}` });
  }

  C.fileHint = function (name) {
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
    return FILE_HINTS[ext] || '';
  };

  function renderNode(node) {
    if (node.type === 'dir') {
      const kids = C.el('div', { class: 'tree-kids' }, ...node.children.map(renderNode));
      const row = C.el('div', { class: 'tree-row', title: 'A folder groups related files into one project.' },
        C.el('i', { class: 'codicon codicon-folder' }), C.el('span', {}, node.name));
      row.addEventListener('click', () => kids.classList.toggle('hidden'));
      return C.el('div', {}, row, kids);
    }
    const row = C.el('div', {
      class: 'tree-row' + (C.state.openFile === node.path ? ' active' : ''),
      title: C.fileHint(node.name) || node.name,
      'data-path': node.path
    }, badge(node.name), C.el('span', {}, node.name));
    row.addEventListener('click', () => C.openFile(node.path));
    row.addEventListener('contextmenu', async (e) => {
      e.preventDefault();
      const ok = await C.modalConfirm({
        title: `Delete ${node.name}?`,
        body: 'It will move to your computer\'s Trash, so you can always get it back.',
        okLabel: 'Move to Trash'
      });
      if (ok) {
        await window.codley.fs.remove(node.path);
        if (C.state.openFile === node.path) C.closeTab(node.path);
        C.refreshExplorer();
        C.toast('Moved to Trash', node.name);
      }
    });
    return row;
  }

  C.refreshExplorer = async function () {
    const host = document.getElementById('view-files');
    const tree = await window.codley.fs.list();
    host.innerHTML = '';
    host.append(
      C.el('h3', {}, 'Your files'),
      C.el('p', { class: 'side-sub' }, 'Everything lives in your CodleyProjects folder. Click a file to open it. Right-click to delete (it just goes to the Trash).'),
      C.el('div', { class: 'tree-actions' },
        C.el('button', { class: 'side-btn', onclick: () => newFileFlow() }, C.el('i', { class: 'codicon codicon-new-file' }), 'New file'),
        C.el('button', { class: 'side-btn', onclick: () => newFolderFlow() }, C.el('i', { class: 'codicon codicon-new-folder' }), 'New folder')),
      tree.length
        ? C.el('div', { class: 'tree' }, ...tree.map(renderNode))
        : C.el('div', { class: 'tree-empty' }, 'No files yet. Create one above, start a lesson, or pick a Build template.'),
      C.el('button', { class: 'side-btn', style: 'margin-top:14px', onclick: () => window.codley.app.openWorkspace() }, 'Show folder on my computer')
    );
  };

  async function newFileFlow() {
    const name = await C.modalPrompt({
      title: 'New file',
      body: 'End the name with .py for Python, .js for JavaScript, or .html for a web page. Example: rocket.py',
      placeholder: 'my-program.py'
    });
    if (!name) return;
    const safe = name.replace(/[^\w./-]/g, '-');
    if (await window.codley.fs.exists(safe)) { C.toast('That file already exists', 'Pick a different name.'); return; }
    await window.codley.fs.create(safe, false);
    await C.refreshExplorer();
    C.openFile(safe);
    C.toast('File created', C.fileHint(safe) || 'Write some code and press Run.');
  }

  // One-click "just let me code" files from the empty state
  const QUICK_STARTERS = {
    py: '# Your Python playground — write code and press Run.\n\nprint("Hello!")\n',
    js: '// Your JavaScript playground — write code and press Run.\n\nconsole.log("Hello!");\n',
    html: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>My page</h1>\n</body>\n</html>\n'
  };

  C.quickCreate = async function (ext) {
    let name;
    for (let i = 1; i < 100; i++) {
      name = `playground-${i}.${ext}`;
      if (!(await window.codley.fs.exists(name))) break;
    }
    await window.codley.fs.write(name, QUICK_STARTERS[ext] || '');
    await C.refreshExplorer();
    await C.openFile(name);
    C.toast('File created', 'Write some code and press Run — Pip is right there if you get stuck.');
  };


  // ---------- browser-style "+" new file picker with language logos ----------

  const LANG_LOGOS = {
    py: { name: 'Python', ext: '.py', svg: `<svg viewBox="0 0 48 48" width="30" height="30"><path fill="#4B8BBE" d="M23.6 4c-5 0-8.4 2.2-8.4 6v4.4h9v1.8H10.4C6.4 16.2 4 19.6 4 24s2.4 7.8 6.4 7.8h3.4v-5.2c0-4 3.3-7 7.4-7h9.2c3.3 0 6-2.7 6-6V10c0-3.8-3.5-6-8.4-6h-4.4zm-3.2 3.4a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z"/><path fill="#FFD43B" d="M24.4 44c5 0 8.4-2.2 8.4-6v-4.4h-9v-1.8h13.8c4 0 6.4-3.4 6.4-7.8s-2.4-7.8-6.4-7.8h-3.4v5.2c0 4-3.3 7-7.4 7h-9.2c-3.3 0-6 2.7-6 6V38c0 3.8 3.5 6 8.4 6h4.4zm3.2-3.4a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z"/></svg>` },
    js: { name: 'JavaScript', ext: '.js', svg: `<svg viewBox="0 0 48 48" width="30" height="30"><rect width="48" height="48" rx="6" fill="#F7DF1E"/><text x="24" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="22" fill="#000">JS</text></svg>` },
    html: { name: 'HTML', ext: '.html', svg: `<svg viewBox="0 0 48 48" width="30" height="30"><path fill="#E44D26" d="M7 4l3.1 35L24 44l13.9-5L41 4H7z"/><path fill="#F16529" d="M24 7.5V40.6l11.2-4L37.9 7.5H24z"/><path fill="#fff" d="M24 19.5h-7.2l-.4-4.4H24v-4.3H11.6l1.2 13h11.2v-4.3zm0 11.2l-5.9-1.6-.4-4.2h-4.3l.7 8.2 9.9 2.8v-5.2z"/><path fill="#EBEBEB" d="M24 19.5v4.3h6.7l-.6 7-6.1 1.7v4.5l9.9-2.8 1.5-16.2.2-2.8H24v4.3z"/></svg>` },
    css: { name: 'CSS', ext: '.css', svg: `<svg viewBox="0 0 48 48" width="30" height="30"><path fill="#1572B6" d="M7 4l3.1 35L24 44l13.9-5L41 4H7z"/><path fill="#33A9DC" d="M24 7.5V40.6l11.2-4L37.9 7.5H24z"/><path fill="#fff" d="M24 15h-9l.4 4.4H24v4.2h-8.2l.4 4.3H24v4.4l-5.9-1.6-.3-3.5h-4.3l.6 7.4 9.9 2.8V15z"/><path fill="#EBEBEB" d="M24 15v4.4h8.6l-.3 4.2H24v4.3h7.9l-.7 6.6-7.2 2v4.4l9.9-2.8 1.8-19.7.2-3.4H24z"/></svg>` },
    txt: { name: 'Plain text', ext: '.txt', svg: `<svg viewBox="0 0 48 48" width="30" height="30"><rect x="8" y="4" width="32" height="40" rx="4" fill="#ffffff" stroke="#cfcfd6" stroke-width="2"/><path d="M14 14h20M14 21h20M14 28h14" stroke="#6e6e73" stroke-width="2.6" stroke-linecap="round"/></svg>` }
  };

  C.newFilePicker = function () {
    return new Promise((resolve) => {
      let chosen = 'py';
      const input = C.el('input', { class: 'nf-name', type: 'text', placeholder: 'my-program', spellcheck: 'false' });
      const extLabel = C.el('span', { class: 'np-ext' }, LANG_LOGOS.py.ext);

      const grid = C.el('div', { class: 'lang-grid nf-grid' }, ...Object.entries(LANG_LOGOS).map(([key, l]) => {
        const opt = C.el('button', { class: 'lang-opt' + (key === chosen ? ' active' : ''), html: l.svg + `<span>${l.name}</span>` });
        opt.addEventListener('click', () => {
          chosen = key;
          grid.querySelectorAll('.lang-opt').forEach((o) => o.classList.remove('active'));
          opt.classList.add('active');
          extLabel.textContent = l.ext;
          input.focus();
        });
        return opt;
      }));

      const close = (v) => { screen.remove(); resolve(v); };
      const create = async () => {
        const base = (input.value.trim() || 'untitled').replace(/[^\w./-]/g, '-').replace(/\.(py|js|html|css|txt)$/i, '');
        const file = base + LANG_LOGOS[chosen].ext;
        if (await window.codley.fs.exists(file)) { C.toast('That file already exists', 'Pick a different name.'); return; }
        const starters = {
          py: '# ' + base + '.py — write Python and press Run\n\n',
          js: '// ' + base + '.js — write JavaScript and press Run\n\n',
          html: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>' + base + '</h1>\n</body>\n</html>\n',
          css: '/* ' + base + '.css */\n\n',
          txt: ''
        };
        await window.codley.fs.write(file, starters[chosen]);
        await C.refreshExplorer();
        await C.openFile(file);
        close(file);
      };

      const screen = C.el('div', { class: 'newfile-screen' },
        C.el('button', { class: 'mini-btn nf-cancel', onclick: () => close(null) },
          C.el('i', { class: 'codicon codicon-arrow-left' }), 'Back'),
        C.el('div', { class: 'nf-inner' },
          C.el('h1', {}, 'Create a new file'),
          C.el('p', { class: 'nf-sub' }, 'Pick a language, give it a name. It opens in the editor, ready to run.'),
          grid,
          C.el('div', { class: 'np-row' }, input, extLabel),
          C.el('button', { class: 'btn btn-check nf-create', onclick: create }, C.el('i', { class: 'codicon codicon-add' }), 'Create file')));

      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') create(); if (e.key === 'Escape') close(null); });
      document.body.append(screen);
      setTimeout(() => input.focus(), 60);
    });
  };

  async function newFolderFlow() {
    const name = await C.modalPrompt({
      title: 'New folder',
      body: 'Folders keep a project\'s files together — like a binder for one school subject.',
      placeholder: 'my-project'
    });
    if (!name) return;
    await window.codley.fs.create(name.replace(/[^\w./-]/g, '-'), true);
    C.refreshExplorer();
  }

})(window.Codley);
