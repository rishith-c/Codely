'use strict';

// Learning UI, studydsa-style inside the VS Code chrome:
//  - Learn side panel = curriculum tree (courses → lessons → practice)
//  - Lessons open as a rich READER PANE beside the editor (serif headings,
//    prose, code cards with filename bars, task card, auto-check)
//  - Each course ends with a practice-problems table (difficulty-coded).

(function (C) {

  let activePack = null;
  let activeIndex = -1;
  let activeLessonFile = null;
  let practicePack = null;

  const reader = () => document.getElementById('lesson-reader');
  const host = () => document.getElementById('editor-host');

  C.currentLesson = function () {
    if (!activePack || activeIndex < 0) return null;
    return activePack.lessons[activeIndex] || null;
  };

  C.nextLessonSuggestion = function () {
    const done = C.state.progress.lessonsDone;
    const preferred = C.state.profile?.learnPath;
    const packs = Object.values(C.LESSON_PACKS)
      .sort((a, b) => (a.id === preferred ? -1 : 0) - (b.id === preferred ? -1 : 0));
    for (const pack of packs) {
      const i = pack.lessons.findIndex((l) => !done[l.id]);
      if (i >= 0) return { pack, lesson: pack.lessons[i], index: i };
    }
    return null;
  };

  // editor.js calls this on every file open: hide the reader when the user
  // opens a file that isn't the active lesson/practice file.
  C.readerSync = function (path) {
    if (path !== activeLessonFile) hideReader();
  };

  function showReader() {
    host().classList.remove('no-reader');
    const saved = C.state.settings?.readerWidth;
    if (saved) reader().style.width = saved + 'px';
  }
  function hideReader() {
    host().classList.add('no-reader');
    host().classList.remove('reader-full');
    activeLessonFile = null;
    activePack = null; activeIndex = -1; practicePack = null;
    C.renderLearn();
  }

  // crumb + expand/close window controls at the top of the reader
  function readerBar(...crumbChildren) {
    const expanded = host().classList.contains('reader-full');
    const expandBtn = C.el('button', {
      class: 'rb-btn', title: expanded ? 'Back to split view' : 'Expand the lesson (reading mode)',
      onclick: () => {
        host().classList.toggle('reader-full');
        const on = host().classList.contains('reader-full');
        C._manualFull = on;
        expandBtn.innerHTML = `<i class="codicon codicon-${on ? 'screen-normal' : 'screen-full'}"></i>`;
        expandBtn.title = on ? 'Back to split view' : 'Expand the lesson (reading mode)';
      }
    }, C.el('i', { class: `codicon codicon-${expanded ? 'screen-normal' : 'screen-full'}` }));
    const listenBtn = C.el('button', { class: 'rb-btn', title: 'Read this lesson aloud' },
      C.el('i', { class: 'codicon codicon-unmute' }));
    listenBtn.addEventListener('click', () => C.ttsToggle(() => {
      const clone = reader().cloneNode(true);
      clone.querySelectorAll('.coach-card, .code-card, .lesson-nav, .reader-bar, .practice-table').forEach((n) => n.remove());
      return clone.innerText;
    }, listenBtn));
    return C.el('div', { class: 'reader-bar' },
      C.el('div', { class: 'reader-crumb' }, ...crumbChildren),
      listenBtn,
      expandBtn,
      C.el('button', { class: 'rb-btn', title: 'Close the lesson', onclick: () => { C.ttsStop(); hideReader(); } },
        C.el('i', { class: 'codicon codicon-close' })));
  }

  // small screens: the lesson takes the whole editor area automatically
  new ResizeObserver(() => {
    const h = host();
    if (!h || h.classList.contains('no-reader')) return;
    if (h.getBoundingClientRect().width < 880) h.classList.add('reader-full');
    else if (!C._manualFull) h.classList.remove('reader-full');
  }).observe(document.getElementById('editor-host'));

  // draggable splitter between reader and editor; width persists
  (function wireResizer() {
    const rz = document.getElementById('reader-resizer');
    if (!rz) return;
    rz.addEventListener('mousedown', (e) => {
      e.preventDefault();
      rz.classList.add('dragging');
      const move = (ev) => {
        const rect = host().getBoundingClientRect();
        const w = Math.min(Math.max(ev.clientX - rect.left, 360), rect.width - 360);
        reader().style.width = w + 'px';
      };
      const up = () => {
        rz.classList.remove('dragging');
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        if (C.state.settings) {
          C.state.settings.readerWidth = Math.round(reader().getBoundingClientRect().width);
          C.saveSettings();
        }
      };
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    });
  })();

  // ============================================================
  // Learn side panel — curriculum tree
  // ============================================================
  C.renderLearn = function () {
    const hostEl = document.getElementById('view-learn');
    if (!hostEl) return;
    hostEl.innerHTML = '';
    const today = new Date().toISOString().slice(0, 10);
    const dailyDone = C.state.progress.daily?.date === today && C.state.progress.daily?.doneAt;
    const dailyCard = C.el('button', { class: 'daily-card' },
      C.el('i', { class: 'codicon codicon-calendar' }),
      C.el('div', {},
        C.el('div', { class: 'dc-title' }, 'Lesson of the day'),
        C.el('div', { class: 'dc-sub' }, dailyDone ? 'Done for today — nice!' : 'A fresh mini-lesson, written for you')),
      C.el('i', { class: 'codicon codicon-chevron-right', style: 'margin-left:auto' }));
    dailyCard.addEventListener('click', () => C.openDailyLesson());

    hostEl.append(
      C.el('h3', {}, 'Curriculum'),
      dailyCard,
      C.el('p', { class: 'side-sub', style: 'margin-top:12px' }, 'Lessons open beside your code. Each course ends with practice problems.'));

    for (const pack of Object.values(C.LESSON_PACKS)) {
      const done = C.state.progress.lessonsDone;
      const doneCount = pack.lessons.filter((l) => done[l.id]).length;
      const items = C.el('div', { class: 'curr-items' });
      const group = C.el('div', { class: 'curr-group' });

      const head = C.el('button', { class: 'curr-head' },
        C.el('i', { class: `codicon codicon-${pack.icon}` }),
        pack.name,
        C.el('span', { class: 'curr-count' }, `${doneCount}/${pack.lessons.length}`));
      head.addEventListener('click', () => items.classList.toggle('hidden'));

      pack.lessons.forEach((lesson, i) => {
        const isDone = !!done[lesson.id];
        const isActive = activePack === pack && activeIndex === i;
        const item = C.el('button', {
          class: 'curr-item' + (isDone ? ' done' : '') + (isActive ? ' active' : ''),
          title: lesson.title
        }, lesson.title);
        item.addEventListener('click', () => C.startLesson(pack, i));
        items.append(item);
      });

      if ((C.PRACTICE[pack.id] || []).length) {
        const pDone = C.PRACTICE[pack.id].filter((p) => C.state.progress.practiceDone?.[p.id]).length;
        const pItem = C.el('button', { class: 'curr-item' + (practicePack === pack ? ' active' : '') },
          C.el('i', { class: 'codicon codicon-beaker' }),
          ` Practice problems (${pDone}/${C.PRACTICE[pack.id].length})`);
        pItem.addEventListener('click', () => C.openPractice(pack));
        items.append(pItem);
      }

      const startOpen = pack.id === (C.state.profile?.learnPath || 'python') || (activePack === pack);
      if (!startOpen) items.classList.add('hidden');
      group.append(head, items);
      hostEl.append(group);
    }
  };

  // ============================================================
  // Lesson reader
  // ============================================================
  C.startLesson = async function (pack, index) {
    activePack = pack;
    activeIndex = index;
    practicePack = null;
    const lesson = pack.lessons[index];
    C.state.progress.currentLesson = { pack: pack.id, index };
    C.saveProgress();

    const file = `${pack.folder}/${String(index + 1).padStart(2, '0')}-${lesson.id}${pack.fileExt}`;
    if (!(await window.codley.fs.exists(file))) {
      await window.codley.fs.write(file, lesson.starter || '');
    }
    activeLessonFile = file;
    await C.refreshExplorer();
    await C.openFile(file);
    renderLessonDoc(pack, index);
    showReader();
    C.renderLearn();
    C.switchView('learn');
  };

  C.resumeLesson = async function () {
    const cur = C.state.progress.currentLesson;
    if (!cur) return false;
    const pack = C.LESSON_PACKS[cur.pack];
    if (!pack || !pack.lessons[cur.index]) return false;
    await C.startLesson(pack, cur.index);
    return true;
  };

  function codeCard(filename, lang, code, withTry) {
    const card = C.el('div', { class: 'code-card' },
      C.el('div', { class: 'cc-head' },
        C.el('span', {}, filename),
        C.el('span', { class: 'cc-lang' }, lang)),
      C.el('pre', {}, code));
    if (withTry) {
      card.append(C.el('button', {
        class: 'cc-try',
        onclick: () => { C.setCurrentCode(code); C.toast('Example loaded', 'It replaced your code — press Run to see it work.'); }
      }, 'Load into editor →'));
    }
    return card;
  }

  function renderLessonDoc(pack, index) {
    const lesson = pack.lessons[index];
    const done = !!C.state.progress.lessonsDone[lesson.id];
    const concept = C.CONCEPTS[lesson.concept];
    const r = reader();
    r.innerHTML = '';
    r.scrollTop = 0;

    const crumbPack = C.el('a', { onclick: () => C.openPractice(pack) }, pack.name);
    r.append(
      readerBar(crumbPack, `  ›  Lesson ${index + 1} of ${pack.lessons.length}`),
      C.el('h1', {}, lesson.title + (done ? ' ✓' : '')),
      C.el('p', { class: 'reader-sub' }, pack.tagline + ` · +${lesson.xp} XP`),
      C.el('div', { class: 'reader-body', html: C.mdLite(lesson.explain) }));

    if (concept) {
      r.append(C.el('h2', {}, 'The concept'),
        C.el('div', { class: 'reader-body', html: C.mdLite(concept.text) }));
    }

    r.append(C.el('h2', {}, 'Tiny example'),
      codeCard(`example${pack.fileExt}`, pack.name, lesson.example, pack.language !== 'web'));

    r.append(C.el('h2', {}, 'Your turn'),
      C.el('div', { class: 'lesson-task' },
        C.el('div', { class: 'lt-tag' }, 'Task'),
        C.el('div', { html: C.mdLite(lesson.task) })),
      C.el('div', { class: 'reader-body' }, 'Write it in the editor on the right, press Run, then check your work.'),
      C.el('div', { class: 'lesson-actions' },
        C.el('button', { class: 'btn btn-check', onclick: () => C.checkLesson() }, C.el('i', { class: 'codicon codicon-check' }), 'Check my work'),
        C.el('button', { class: 'btn btn-ghost btn-small', onclick: () => C.coachWhatNext() }, 'I\'m lost')));

    const nav = C.el('div', { class: 'lesson-nav' });
    if (index > 0) {
      nav.append(C.el('button', { class: 'btn btn-nav', onclick: () => C.startLesson(pack, index - 1) },
        C.el('i', { class: 'codicon codicon-arrow-left' }), 'Previous'));
    }
    if (index < pack.lessons.length - 1) {
      nav.append(C.el('button', { class: 'btn btn-nav next', onclick: () => C.startLesson(pack, index + 1) },
        `Next: ${pack.lessons[index + 1].title}`, C.el('i', { class: 'codicon codicon-arrow-right' })));
    } else {
      nav.append(C.el('button', { class: 'btn btn-nav next', onclick: () => C.openPractice(pack) },
        'Practice problems', C.el('i', { class: 'codicon codicon-arrow-right' })));
    }
    r.append(nav);

    C.renderCoachInto(r);
  }

  // ============================================================
  // Practice problems (studydsa-style table)
  // ============================================================
  C.openPractice = function (pack) {
    activePack = null; activeIndex = -1;
    practicePack = pack;
    activeLessonFile = '~practice~';   // keep reader visible while problems open files
    const problems = C.PRACTICE[pack.id] || [];
    const r = reader();
    r.innerHTML = '';
    r.scrollTop = 0;

    const pDone = C.state.progress.practiceDone || (C.state.progress.practiceDone = {});

    const rows = problems.map((p) => {
      const check = C.el('button', {
        class: 'pt-check' + (pDone[p.id] ? ' on' : ''), title: 'Mark as completed',
        onclick: (e) => {
          if (pDone[p.id]) delete pDone[p.id];
          else { pDone[p.id] = Date.now(); C.confetti(); }
          C.saveProgress();
          e.target.closest('.pt-check').classList.toggle('on', !!pDone[p.id]);
          C.renderLearn();
        }
      }, '✓');
      const title = C.el('span', {
        class: 'pt-title',
        title: p.desc,
        onclick: async () => {
          if (!(await window.codley.fs.exists(p.file))) await window.codley.fs.write(p.file, p.starter);
          await C.refreshExplorer();
          await C.openFile(p.file);
          C.toast('Problem opened', 'Read the hints in the file, write your solution, press Run.');
        }
      }, p.title);
      return C.el('tr', {},
        C.el('td', {}, check),
        C.el('td', {}, title),
        C.el('td', {}, C.el('span', { class: 'diff ' + p.difficulty }, p.difficulty[0].toUpperCase() + p.difficulty.slice(1))),
        C.el('td', { style: 'color:var(--muted);font-size:12px' }, p.desc));
    });

    r.append(
      readerBar(`${pack.name}  ›  Practice`),
      C.el('h1', {}, 'Practice problems'),
      C.el('p', { class: 'reader-sub' }, `Apply what you learned in ${pack.name}. Click a problem to open its starter file — hints are inside. Mark it done when your solution runs.`),
      C.el('table', { class: 'practice-table' },
        C.el('thead', {}, C.el('tr', {},
          C.el('th', {}, 'Done'), C.el('th', {}, 'Problem'), C.el('th', {}, 'Difficulty'), C.el('th', {}, 'What you\'ll build'))),
        C.el('tbody', {}, ...rows)));

    C.renderCoachInto(r);
    showReader();
    C.renderLearn();
  };

  // ============================================================
  // Lesson of the day — generated by NVIDIA (llama-3.3-70b), cached per day
  // ============================================================
  C.openDailyLesson = async function () {
    const today = new Date().toISOString().slice(0, 10);
    activePack = null; activeIndex = -1; practicePack = null;
    activeLessonFile = '~daily~';
    showReader();
    const cached = C.state.progress.daily;
    if (cached && cached.date === today && cached.lesson) { renderDaily(cached.lesson, today); return; }

    const r = reader();
    r.innerHTML = '';
    r.append(
      readerBar('Lesson of the day'),
      C.el('h1', {}, 'Writing today\'s lesson…'),
      C.el('p', { class: 'reader-sub' }, 'Pip is preparing a fresh mini-lesson just for you. This takes a few seconds.'),
      C.el('div', { class: 'daily-spinner' }, C.el('i', { class: 'codicon codicon-loading codicon-modifier-spin' })));

    const doneTitles = Object.values(C.LESSON_PACKS).flatMap((pk) =>
      pk.lessons.filter((l) => C.state.progress.lessonsDone[l.id]).map((l) => `${pk.name}: ${l.title}`));
    const path = C.state.profile?.learnPath || 'python';
    const lang = path === 'web' ? 'HTML/CSS' : path === 'javascript' ? 'JavaScript' : 'Python';
    const ext = path === 'web' ? '.html' : path === 'javascript' ? '.js' : '.py';

    const res = await window.codley.ai.nvidia({
      system: 'You write one short, delightful coding mini-lesson for a beginner inside the Codley IDE. Output STRICT JSON only — no markdown fences, no commentary.',
      messages: [{
        role: 'user',
        content: `Learner: studying ${lang}. Completed lessons: ${doneTitles.slice(-8).join('; ') || 'none yet'}.
Write today's mini-lesson (5 minute read) about ONE practical ${lang} idea they likely haven't met yet — something fun and real (e.g. string tricks, random, simple algorithms, neat patterns). Date seed: ${today}.
JSON shape:
{"title": "...", "intro": "2-3 sentences, friendly, plain English",
 "sections": [{"heading": "...", "body": "2-5 sentences. **bold** and \`code\` allowed."}, ... 2-3 sections],
 "example": {"filename": "example${ext}", "code": "10-18 lines, runnable, well commented"},
 "task": "one concrete thing to build with it, 1-3 sentences",
 "starter": "starter file contents with the task as comments"}`
      }],
      maxTokens: 1600
    });

    if (!res.ok) {
      r.querySelector('h1').textContent = 'Couldn\'t reach the lesson writer';
      r.querySelector('.reader-sub').textContent = `(${res.detail || res.reason}) Check your internet and try again.`;
      r.querySelector('.daily-spinner')?.remove();
      r.append(C.el('button', { class: 'btn btn-check', onclick: () => { C.state.progress.daily = null; C.openDailyLesson(); } }, 'Try again'));
      return;
    }
    let lesson;
    try {
      lesson = JSON.parse(res.text.replace(/^[^{]*/, '').replace(/[^}]*$/, ''));
      if (!lesson.title || !lesson.sections) throw new Error('bad shape');
    } catch {
      C.state.progress.daily = null;
      r.querySelector('h1').textContent = 'That draft came out scrambled';
      r.querySelector('.daily-spinner')?.remove();
      r.append(C.el('button', { class: 'btn btn-check', onclick: () => C.openDailyLesson() }, 'Try again'));
      return;
    }
    C.state.progress.daily = { date: today, lesson };
    C.saveProgress();
    renderDaily(lesson, today);
    C.renderLearn();
  };

  function renderDaily(lesson, today) {
    const r = reader();
    r.innerHTML = '';
    r.scrollTop = 0;
    const ext = (lesson.example?.filename || 'example.py').split('.').pop();

    r.append(
      readerBar('Lesson of the day  ›  ' + today),
      C.el('h1', {}, lesson.title),
      C.el('p', { class: 'reader-sub' }, 'A fresh five-minute idea, written for you today.'),
      C.el('div', { class: 'reader-body', html: C.mdLite(lesson.intro || '') }));

    for (const sec of lesson.sections || []) {
      r.append(C.el('h2', {}, sec.heading || ''),
        C.el('div', { class: 'reader-body', html: C.mdLite(sec.body || '') }));
    }

    if (lesson.example?.code) {
      r.append(C.el('h2', {}, 'Try it'),
        codeCard(lesson.example.filename || ('example.' + ext), ext.toUpperCase(), lesson.example.code, false));
    }

    const dailyFile = `daily/${today}.${ext}`;
    r.append(
      C.el('h2', {}, 'Your turn'),
      C.el('div', { class: 'lesson-task' },
        C.el('div', { class: 'lt-tag' }, 'Task'),
        C.el('div', { html: C.mdLite(lesson.task || 'Play with the example and make it yours.') })),
      C.el('div', { class: 'lesson-actions' },
        C.el('button', {
          class: 'btn btn-check', onclick: async () => {
            if (!(await window.codley.fs.exists(dailyFile))) {
              await window.codley.fs.write(dailyFile, lesson.starter || (lesson.example?.code ?? ''));
            }
            activeLessonFile = dailyFile;
            await C.refreshExplorer();
            await C.openFile(dailyFile);
            C.toast('Starter file opened', 'Write your solution and press Run.');
          }
        }, C.el('i', { class: 'codicon codicon-file-code' }), 'Open the starter file'),
        C.el('button', {
          class: 'btn btn-ghost btn-small', onclick: () => {
            const p = C.state.progress;
            if (p.daily && !p.daily.doneAt) {
              p.daily.doneAt = Date.now();
              C.addXP(15);
              C.confetti();
              C.toast('Daily lesson done', '+15 XP — see you tomorrow!');
              C.saveProgress();
              C.renderLearn();
            } else C.toast('Already counted for today');
          }
        }, 'Mark as done · +15 XP')));

    C.renderCoachInto(r);
  }

  // ============================================================
  // Auto-check (unchanged logic, reader-aware feedback)
  // ============================================================
  C.checkLesson = async function () {
    const lesson = C.currentLesson();
    if (!lesson) return;
    const code = C.currentCode();
    const check = lesson.check || {};

    const codeMust = check.codeMust || (check.type === 'code_contains' ? check.values : null);
    if (codeMust) {
      for (const frag of codeMust) {
        if (!code.includes(frag)) {
          return checkFailed(`I peeked at your code and didn't find \`${frag}\` yet — the task needs it. Give it another go!`);
        }
      }
    }
    if (check.type === 'code_regex' && !new RegExp(check.pattern, 'm').test(code)) {
      return checkFailed('Your code is close, but it doesn\'t quite match the task yet. Re-read the **Task** card — every part of it matters. Ask me for a **Hint** if you want!');
    }

    const needsRun = ['output_contains', 'output_regex'].includes(check.type) || check.alsoRun || check.runMust;
    if (needsRun) {
      const run = await C.runCurrent({ silent: true });
      if (!run) return;
      if (run.code !== 0 && !run.preview) {
        return checkFailed('The program hits an error when it runs — fix that first (the red card below explains it), then check again. You\'ve got this!');
      }
      if (check.type === 'output_contains') {
        for (const v of check.values) {
          if (!run.stdout.includes(v)) {
            return checkFailed(`It runs — great! — but the output should include \`${v}\` and I don't see it yet. Capitals and spaces count!`);
          }
        }
      }
      if (check.type === 'output_regex' && !new RegExp(check.pattern).test(run.stdout)) {
        return checkFailed('It runs without errors — nice! — but the output doesn\'t match the task yet. Compare your Output panel with what the task asks for.');
      }
    }

    const first = C.markLessonDone(lesson.id);
    if (first) C.addXP(lesson.xp);
    C.confetti();
    C.toast(`Lesson complete: ${lesson.title}`, first ? `+${lesson.xp} XP` : 'Already mastered — nice review!', 'green');

    const pack = activePack, index = activeIndex;
    const next = index < pack.lessons.length - 1 ? pack.lessons[index + 1] : null;
    C.coachSay(next
      ? `${C.cheer()} **${lesson.title}** is done. Next up: **${next.title}** — it builds right on this.`
      : `${C.cheer()} That was the last lesson in ${pack.name}. The **practice problems** are waiting — that's where it sticks.`);
    renderLessonDoc(pack, index);
    C.renderLearn();
  };

  function checkFailed(message) {
    C.coachOpen();
    C.coachSay(message, 'check result');
  }

})(window.Codley);
