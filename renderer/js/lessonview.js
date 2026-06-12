'use strict';

// The Learn tab: learning paths, lesson list, the lesson document with
// concept → example → task → auto-check, and "Check my work".

(function (C) {

  let activePack = null;
  let activeIndex = -1;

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

  // ---------- Learn tab root ----------

  C.renderLearn = function () {
    const host = document.getElementById('view-learn');
    host.innerHTML = '';
    if (activePack) { renderLessonDoc(host); return; }

    host.append(
      C.el('h3', {}, 'Learning paths'),
      C.el('p', { class: 'side-sub' }, 'Short lessons, real code. Each one: a tiny idea, a tiny example, then you build it yourself.'));

    for (const pack of Object.values(C.LESSON_PACKS)) {
      const doneCount = pack.lessons.filter((l) => C.state.progress.lessonsDone[l.id]).length;
      const pct = Math.round((doneCount / pack.lessons.length) * 100);
      const card = C.el('div', { class: 'path-card' },
        C.el('div', { class: 'path-title' },
          C.el('i', { class: `codicon codicon-${pack.icon}` }), pack.name,
          C.el('span', { style: 'margin-left:auto;color:var(--faint);font-size:12px' }, `${doneCount}/${pack.lessons.length}`)),
        C.el('div', { class: 'path-progressbar' }, C.el('div', { style: `width:${pct}%` })),
        C.el('div', { class: 'path-meta' }, pack.tagline));
      const list = C.el('div', { style: 'margin-top:8px' });
      pack.lessons.forEach((lesson, i) => {
        const done = !!C.state.progress.lessonsDone[lesson.id];
        const prevDone = i === 0 || !!C.state.progress.lessonsDone[pack.lessons[i - 1].id];
        const locked = !done && !prevDone;
        const item = C.el('button', {
          class: 'lesson-item' + (done ? ' done' : '') + (locked ? ' locked' : ''),
          title: locked ? 'Finish the lesson above to unlock this one' : lesson.title
        },
          C.el('span', { class: 'li-check' }, done ? C.el('i', { class: 'codicon codicon-check' }) : String(i + 1)),
          C.el('span', {}, lesson.title),
          C.el('span', { style: 'margin-left:auto;color:var(--faint);font-size:11px' }, `+${lesson.xp} XP`));
        item.addEventListener('click', () => { if (!locked) C.startLesson(pack, i); });
        list.append(item);
      });
      card.append(list);
      host.append(card);
    }
  };

  // ---------- starting + rendering a lesson ----------

  C.startLesson = async function (pack, index) {
    activePack = pack;
    activeIndex = index;
    const lesson = pack.lessons[index];
    C.state.progress.currentLesson = { pack: pack.id, index };
    C.saveProgress();

    // each lesson gets its own real file in the workspace
    const file = `${pack.folder}/${String(index + 1).padStart(2, '0')}-${lesson.id}${pack.fileExt}`;
    if (!(await window.codley.fs.exists(file))) {
      await window.codley.fs.write(file, lesson.starter || '');
    }
    await C.refreshExplorer();
    await C.openFile(file);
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

  function renderLessonDoc(host) {
    const lesson = activePack.lessons[activeIndex];
    const done = !!C.state.progress.lessonsDone[lesson.id];
    const concept = C.CONCEPTS[lesson.concept];

    const doc = C.el('div', { class: 'lesson-doc' });
    doc.append(
      C.el('button', { class: 'mini-btn', onclick: () => { activePack = null; activeIndex = -1; C.renderLearn(); } },
        C.el('i', { class: 'codicon codicon-arrow-left' }), 'All lessons'),
      C.el('h3', { style: 'margin-top:10px' }, lesson.title, done ? ' ✓' : ''),
      C.el('div', { class: 'concept', html: C.mdLite(lesson.explain) }));

    if (concept) {
      doc.append(C.el('button', {
        class: 'side-btn', style: 'margin-bottom:12px',
        onclick: () => C.coachSay(`**${concept.name}**\n\n${concept.text}`, 'concept')
      }, C.el('i', { class: 'codicon codicon-book' }), `Teach me more about ${concept.name.toLowerCase()}`));
    }

    doc.append(
      C.el('div', {}, C.el('b', {}, 'Tiny example')),
      C.el('pre', {}, lesson.example),
      C.el('div', { class: 'lesson-task' },
        C.el('div', { class: 'lt-tag' }, 'Your turn'),
        C.el('div', { html: C.mdLite(lesson.task) })),
      C.el('div', { class: 'lesson-actions' },
        C.el('button', { class: 'btn btn-check', onclick: () => C.checkLesson() }, C.el('i', { class: 'codicon codicon-check' }), 'Check my work'),
        C.el('button', { class: 'btn btn-ghost btn-small', onclick: () => C.coachWhatNext() }, 'I\'m lost')));

    const nav = C.el('div', { class: 'lesson-nav' });
    if (activeIndex > 0) nav.append(C.el('button', { class: 'mini-btn', onclick: () => C.startLesson(activePack, activeIndex - 1) }, 'Previous'));
    if (done && activeIndex < activePack.lessons.length - 1) {
      nav.append(C.el('button', { class: 'mini-btn', style: 'margin-left:auto', onclick: () => C.startLesson(activePack, activeIndex + 1) }, 'Next lesson'));
    }
    doc.append(nav);
    host.append(doc);
  }

  // ---------- auto-check ----------

  C.checkLesson = async function () {
    const lesson = C.currentLesson();
    if (!lesson) return;
    const code = C.currentCode();
    const check = lesson.check || {};

    // 1) code requirements (cheap, no run needed)
    const codeMust = check.codeMust || (check.type === 'code_contains' ? check.values : null);
    if (codeMust) {
      for (const frag of codeMust) {
        if (!code.includes(frag)) {
          return checkFailed(`I peeked at your code and didn't find \`${frag}\` yet — the task needs it. Give it another go!`);
        }
      }
    }
    if (check.type === 'code_regex' && !new RegExp(check.pattern, 'm').test(code)) {
      return checkFailed('Your code is close, but it doesn\'t quite match the task yet. Re-read the **Your turn** box — every part of it matters. Ask me for a **Hint** if you want!');
    }

    // 2) run-based checks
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

    // success!
    const first = C.markLessonDone(lesson.id);
    if (first) C.addXP(lesson.xp);
    C.setMascot('coach-mascot', 'celebrate', 44);
    setTimeout(() => C.setMascot('coach-mascot', 'happy', 44), 4500);
    C.confetti();
    C.toast(`Lesson complete: ${lesson.title}`, first ? `+${lesson.xp} XP` : 'Already mastered — nice review!', 'green');

    const next = activeIndex < activePack.lessons.length - 1 ? activePack.lessons[activeIndex + 1] : null;
    C.coachSay(next
      ? `${C.cheer()} **${lesson.title}** is done. Next up: **${next.title}** — it builds right on this. Ready when you are!`
      : `${C.cheer()} That was the last lesson in the ${activePack.name} path. Head to the **Build** tab and make something of your own — you're ready.`);
    C.renderLearn();
  };

  function checkFailed(message) {
    C.setMascot('coach-mascot', 'oops', 44);
    setTimeout(() => C.setMascot('coach-mascot', 'happy', 44), 3000);
    C.coachSay(message, 'check result');
    C.toast('Not quite yet — keep going!', 'Pip left you a note in the coach panel. →');
  }

})(window.Codley);
