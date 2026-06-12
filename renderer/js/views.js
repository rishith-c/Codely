'use strict';

// Activity rail switching + the Build, Awards and Setup side views.

(function (C) {

  C.switchView = function (view, opts = {}) {
    const side = document.getElementById('side-panel');
    const current = document.querySelector('.rail-btn.active')?.dataset.view;
    if (opts.fromRail && view === current && !side.classList.contains('collapsed')) {
      side.classList.add('collapsed');   // VS Code behavior: re-click collapses the panel
      return;
    }
    side.classList.remove('collapsed');
    document.querySelectorAll('.rail-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.side-view').forEach((v) => v.classList.add('hidden'));
    const host = document.getElementById('view-' + view);
    if (host) host.classList.remove('hidden');
    if (view === 'files') C.refreshExplorer();
    if (view === 'learn') C.renderLearn();
    if (view === 'build') C.renderBuild();
    if (view === 'awards') C.renderAwards();
    if (view === 'settings') C.renderSettings();
  };

  C.bootViews = function () {
    document.querySelectorAll('.rail-btn').forEach((b) =>
      b.addEventListener('click', () => C.switchView(b.dataset.view, { fromRail: true })));
    document.querySelectorAll('[data-quick]').forEach((b) =>
      b.addEventListener('click', () => C.quickCreate(b.dataset.quick)));
  };

  // ---------- status bar ----------

  C.setStatus = function (text, cls) {
    const el = document.getElementById('sb-status');
    if (!el) return;
    el.innerHTML = `<i class="codicon codicon-${cls === 'bad' ? 'error' : cls === 'run' ? 'loading codicon-modifier-spin' : 'check'}"></i> ${C.esc(text)}`;
    el.className = 'sb-item' + (cls === 'ok' ? ' ok' : cls === 'bad' ? ' bad' : '');
  };

  C.setStatusLang = function (label) {
    const el = document.getElementById('sb-lang');
    if (el) el.textContent = label || '';
  };

  C.setStatusXP = function (xp) {
    const el = document.getElementById('sb-xp');
    if (el) el.innerHTML = `<i class="codicon codicon-star-full"></i> ${xp} XP`;
  };

  // ---------- Build (templates) ----------

  C.renderBuild = function () {
    const host = document.getElementById('view-build');
    host.innerHTML = '';
    host.append(
      C.el('h3', {}, 'Start a project'),
      C.el('p', { class: 'side-sub' }, 'One click creates real files you fully own. Every template ends with "ideas to try" — that\'s where the fun starts.'));
    for (const tpl of C.TEMPLATES) {
      const card = C.el('button', { class: 'tpl-card' },
        C.el('div', { class: 'tpl-head' },
          C.el('i', { class: `codicon codicon-${tpl.icon}` }),
          C.el('span', { class: 'tpl-name' }, tpl.name)),
        C.el('div', { class: 'tpl-desc' }, tpl.desc),
        C.el('span', { class: 'tpl-lang' }, tpl.lang));
      card.addEventListener('click', async () => {
        const openPath = await C.createTemplate(tpl);
        C.grantAward('first-project');
        await C.refreshExplorer();
        await C.openFile(openPath);
        C.switchView('files');
        C.toast(`${tpl.name} created`, 'Press Run to try it, then make it yours.');
        C.coachSay(`You just created **${tpl.name}**. Press **Run** to see it work, then scroll to the bottom of the code — I left *ideas to try* there. Change things and see what happens; you can't break anything.`);
      });
      host.append(card);
    }
  };

  // ---------- Awards ----------

  C.renderAwards = function () {
    const host = document.getElementById('view-awards');
    if (!host) return;
    host.innerHTML = '';
    const p = C.state.progress;
    const got = Object.keys(p.awards).length;
    host.append(
      C.el('h3', {}, 'Achievements'),
      C.el('p', { class: 'side-sub' }, `${p.xp} XP earned · ${Object.keys(p.lessonsDone).length} lessons done · ${p.runs} programs run · ${got}/${C.AWARDS.length} awards`));
    for (const a of C.AWARDS) {
      const unlocked = !!p.awards[a.id];
      host.append(C.el('div', { class: 'award' + (unlocked ? '' : ' locked') },
        C.el('span', { class: 'award-ic' }, C.el('i', { class: `codicon codicon-${a.ic}` })),
        C.el('div', {},
          C.el('div', { class: 'award-name' }, a.name),
          C.el('div', { class: 'award-desc' }, a.desc))));
    }
  };

  // ---------- Setup ----------

  C.renderSettings = function () {
    const host = document.getElementById('view-settings');
    host.innerHTML = '';
    const s = C.state.settings;

    const keyInput = C.el('input', { type: 'password', placeholder: 'sk-ant-…', value: s.anthropicKey || '' });
    const nvInput = C.el('input', { type: 'password', placeholder: 'nvapi-… (built-in key used if empty)', value: s.nvidiaKey || '' });
    const nameInput = C.el('input', { type: 'text', placeholder: 'Your name', value: C.state.profile?.name || '' });

    host.append(
      C.el('h3', {}, 'Settings'),
      C.el('div', { class: 'set-group' },
        C.el('label', {}, 'Your name'),
        nameInput,
        C.el('div', { class: 'set-note' }, 'Pip uses it to cheer you on.')),
      C.el('div', { class: 'set-group' },
        C.el('label', {}, 'AI key (optional)'),
        keyInput,
        C.el('div', { class: 'set-note' }, 'Paste an Anthropic API key to give Pip a much bigger brain: full explanations of any code, real fixes for your projects, and complete solutions when you ask. Without a key, Pip still helps with built-in hints, concepts and error translations. The key is stored only on this computer.')),
      C.el('div', { class: 'set-group' },
        C.el('label', {}, 'NVIDIA key (voice + daily lessons)'),
        nvInput,
        C.el('div', { class: 'set-note' }, 'Powers the Listen button and the Lesson of the day. A built-in key is included; paste your own from build.nvidia.com to use it instead.')),
      C.el('button', {
        class: 'side-btn', onclick: async () => {
          s.anthropicKey = keyInput.value.trim();
          s.nvidiaKey = nvInput.value.trim();
          if (!C.state.profile) C.state.profile = {};
          C.state.profile.name = nameInput.value.trim();
          await C.saveSettings();
          await C.saveProgress();
          C.toast('Saved ✓', s.anthropicKey ? 'Pip\'s big brain is connected!' : undefined);
        }
      }, 'Save settings'),
      C.el('div', { class: 'set-group', style: 'margin-top:22px' },
        C.el('label', {}, 'Fresh start'),
        C.el('button', {
          class: 'side-btn', onclick: async () => {
            const ok = await C.modalConfirm({
              title: 'Restart onboarding?',
              body: 'Your files, XP and achievements are kept — this just shows the welcome screens again.',
              okLabel: 'Show welcome'
            });
            if (ok) { C.state.profile.onboarded = false; C.saveProgress(); location.reload(); }
          }
        }, 'Show the welcome screens again')));
  };

})(window.Codley);
