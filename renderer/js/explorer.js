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
