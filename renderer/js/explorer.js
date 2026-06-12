'use strict';

// Visual file explorer with plain-language helpers.

(function (C) {

  const FILE_BADGES = {
    '.py': '🐍', '.js': '⚡', '.mjs': '⚡', '.html': '🌐', '.htm': '🌐',
    '.css': '🎨', '.json': '🗂️', '.md': '📝', '.txt': '📄',
    '.cpp': '⚙️', '.cc': '⚙️', '.c': '⚙️', '.java': '☕'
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
    return FILE_BADGES[ext] || '📄';
  }

  C.fileHint = function (name) {
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
    return FILE_HINTS[ext] || '';
  };

  function renderNode(node) {
    if (node.type === 'dir') {
      const kids = C.el('div', { class: 'tree-kids' }, ...node.children.map(renderNode));
      const row = C.el('div', { class: 'tree-row', title: 'A folder groups related files into one project.' },
        C.el('span', {}, '📁'), C.el('span', {}, node.name));
      row.addEventListener('click', () => kids.classList.toggle('hidden'));
      return C.el('div', {}, row, kids);
    }
    const row = C.el('div', {
      class: 'tree-row' + (C.state.openFile === node.path ? ' active' : ''),
      title: C.fileHint(node.name) || node.name,
      'data-path': node.path
    }, C.el('span', {}, badge(node.name)), C.el('span', {}, node.name));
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
        C.el('button', { class: 'side-btn', onclick: () => newFileFlow() }, '+ New file'),
        C.el('button', { class: 'side-btn', onclick: () => newFolderFlow() }, '+ New folder')),
      tree.length
        ? C.el('div', { class: 'tree' }, ...tree.map(renderNode))
        : C.el('div', { class: 'tree-empty' }, 'No files yet! Create one above, start a lesson, or pick a Build template. 🌱'),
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
    C.toast('File created! ✨', C.fileHint(safe) || 'Write some code and press Run.');
  }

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
