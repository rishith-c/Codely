'use strict';

// Central app state + persistence (progress.json / settings.json via main).

(function (C) {

  C.state = {
    profile: null,        // { name, learnPath, buildGoal, onboarded }
    progress: null,       // { xp, lessonsDone: {id:true}, awards: {id:ts}, runs, errorsFixed, currentLesson: {pack, index} }
    settings: null,       // { anthropicKey, aiModel }
    openFile: null,       // path of the active editor file
    lastRun: null,        // { stderr, stdout, code, file }
    failStreak: 0,        // consecutive failed runs (stuck detection)
    lastErrorSig: null
  };

  const DEFAULT_PROGRESS = {
    xp: 0, runs: 0, errorsFixed: 0,
    lessonsDone: {}, awards: {}, practiceDone: {},
    currentLesson: null
  };

  C.loadState = async function () {
    const [progress, settings] = await Promise.all([
      window.codley.store.get('progress'),
      window.codley.store.get('settings')
    ]);
    C.state.progress = Object.assign({}, DEFAULT_PROGRESS, progress);
    C.state.settings = settings || {};
    C.state.profile = C.state.progress.profile || null;
  };

  C.saveProgress = function () {
    C.state.progress.profile = C.state.profile;
    return window.codley.store.set('progress', C.state.progress);
  };

  C.saveSettings = function () {
    return window.codley.store.set('settings', C.state.settings);
  };

  // ---------- XP + achievements ----------

  // ic = codicon name
  C.AWARDS = [
    { id: 'first-run',    ic: 'rocket',             name: 'Liftoff',       desc: 'Ran your first program' },
    { id: 'first-error',  ic: 'bug',                name: 'Bug hunter',    desc: 'Hit your first error — every coder does' },
    { id: 'error-fixed',  ic: 'wrench',             name: 'Bug squasher',  desc: 'Fixed an error and ran clean' },
    { id: 'first-lesson', ic: 'mortar-board',       name: 'Student',       desc: 'Finished your first lesson' },
    { id: 'five-lessons', ic: 'library',            name: 'Scholar',       desc: 'Finished five lessons' },
    { id: 'pack-done',    ic: 'verified',           name: 'Path champion', desc: 'Finished a whole learning path' },
    { id: 'first-project',ic: 'tools',              name: 'Builder',       desc: 'Created a project from a template' },
    { id: 'ten-runs',     ic: 'refresh',            name: 'Experimenter',  desc: 'Ran programs 10 times' },
    { id: 'asked-pip',    ic: 'comment-discussion', name: 'Curious mind',  desc: 'Asked Pip a question' },
    { id: 'xp-100',       ic: 'star-full',          name: 'Century',       desc: 'Earned 100 XP' }
  ];

  C.addXP = function (amount) {
    C.state.progress.xp += amount;
    document.getElementById('xp-count').textContent = C.state.progress.xp;
    if (C.setStatusXP) C.setStatusXP(C.state.progress.xp);
    if (C.state.progress.xp >= 100) C.grantAward('xp-100');
    C.saveProgress();
  };

  C.grantAward = function (id) {
    const p = C.state.progress;
    if (p.awards[id]) return false;
    const a = C.AWARDS.find((x) => x.id === id);
    if (!a) return false;
    p.awards[id] = Date.now();
    C.saveProgress();
    C.toast(`Achievement unlocked: ${a.name}`, a.desc, 'green');
    C.confetti();
    if (C.renderAwards) C.renderAwards();
    return true;
  };

  C.markLessonDone = function (lessonId) {
    const p = C.state.progress;
    if (p.lessonsDone[lessonId]) return false;
    p.lessonsDone[lessonId] = Date.now();
    const doneCount = Object.keys(p.lessonsDone).length;
    C.grantAward('first-lesson');
    if (doneCount >= 5) C.grantAward('five-lessons');
    for (const pack of Object.values(C.LESSON_PACKS)) {
      if (pack.lessons.every((l) => p.lessonsDone[l.id])) C.grantAward('pack-done');
    }
    C.saveProgress();
    return true;
  };

})(window.Codley);
