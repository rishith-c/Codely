'use strict';

// Boot sequence: load state → onboarding (first launch) → editor → views.

(async function (C) {
  try {
    await C.loadState();
    await C.bootEditor();
    C.bootRunner();
    C.bootViews();

    const firstLaunch = !C.state.profile || !C.state.profile.onboarded;

    // signal the smoke test before onboarding, which waits for user clicks
    window.codley.app.smokeBooted();

    if (window.codley.app.isE2E) { await runE2E(); return; }

    document.getElementById('app').classList.remove('hidden');
    document.getElementById('xp-count').textContent = C.state.progress.xp;
    C.setStatusXP(C.state.progress.xp);

    if (firstLaunch) {
      await C.runOnboarding();
      C.bootCoach();
      // drop the learner straight into lesson 1 of their chosen path
      const pack = C.LESSON_PACKS[C.state.profile.learnPath] || C.LESSON_PACKS.python;
      await C.startLesson(pack, 0);
      C.coachSay(`Your first lesson is open, ${C.state.profile.name}! Read the lesson on the left, write your code in the editor on the right, then press **Run**. When it works, hit **Check my work**. I'm right here the whole time.`);
    } else {
      C.bootCoach();
      C.switchView('learn');
      const resumed = await C.resumeLesson();
      if (!resumed) C.refreshExplorer();
      const next = C.nextLessonSuggestion();
      if (next && !resumed) {
        C.coachSay(`Welcome back${C.state.profile.name ? ', ' + C.state.profile.name : ''}! Want to continue with **${next.lesson.title}**? It's waiting in the Learn tab.`);
      }
    }
  } catch (err) {
    console.error('Boot failed:', err);
    document.body.insertAdjacentHTML('beforeend',
      `<div style="position:fixed;inset:0;background:#1f1f1f;color:#f14c4c;display:flex;align-items:center;justify-content:center;font-family:sans-serif;z-index:999">
        Codley failed to start: ${String(err && err.message || err)}</div>`);
    if (window.codley?.app?.isE2E) window.codley.app.e2eDone(false, 'boot failed: ' + String(err && err.message || err));
  }

  // Headless end-to-end check of the editor→runner→tutor pipeline.
  // Runs only with `npm run e2e`; writes into a dot-folder the explorer hides.
  async function runE2E() {
    const logs = [];
    const ok = (name, cond) => { logs.push(`${cond ? '✓' : '✗'} ${name}`); return !!cond; };
    let pass = true;
    try {
      document.getElementById('app').classList.remove('hidden');

      await window.codley.fs.write('.codley-e2e/hello.py', 'print("E2E_PY_OK")');
      await C.openFile('.codley-e2e/hello.py');
      let run = await C.runCurrent({ silent: true });
      pass = ok('python runs and prints', run && run.code === 0 && run.stdout.includes('E2E_PY_OK')) && pass;

      await window.codley.fs.write('.codley-e2e/hello.js', 'console.log("E2E_JS_OK")');
      await C.openFile('.codley-e2e/hello.js');
      run = await C.runCurrent({ silent: true });
      pass = ok('javascript runs and prints', run && run.code === 0 && run.stdout.includes('E2E_JS_OK')) && pass;

      await window.codley.fs.write('.codley-e2e/stdin.py', 'name = input()\nprint("HI " + name)');
      document.getElementById('stdin-box').value = 'E2E_FRIEND';
      await C.openFile('.codley-e2e/stdin.py');
      run = await C.runCurrent({ silent: true });
      pass = ok('stdin reaches input()', run && run.stdout.includes('HI E2E_FRIEND')) && pass;
      document.getElementById('stdin-box').value = '';

      await window.codley.fs.write('.codley-e2e/broken.py', 'print(mystery_name)');
      await C.openFile('.codley-e2e/broken.py');
      run = await C.runCurrent({ silent: true });
      const friendly = C.translateError(run.stderr || '');
      pass = ok('error run fails and is translated', run.code !== 0 && friendly && friendly.title.includes('mystery_name')) && pass;

      pass = ok('monaco editor is live', !!C.currentCode().includes('mystery_name')) && pass;

      for (const sel of ['.side', '.coach', '.tabs', '.rail', '.topbar', 'body']) {
        const el = document.querySelector(sel);
        logs.push(`  style ${sel}: bg=${getComputedStyle(el).backgroundColor} color=${getComputedStyle(el).color}`);
      }
      pass = ok('lesson packs loaded', Object.keys(C.LESSON_PACKS).length >= 3) && pass;
      const checkRegex = C.LESSON_PACKS.python.lessons.every((l) => !l.check.pattern || new RegExp(l.check.pattern));
      pass = ok('lesson check patterns compile', checkRegex) && pass;

      // leave the app showing lesson 1 with the reader pane for the screenshot
      C.state.profile = { name: 'Ada', learnPath: 'python', onboarded: true };
      await C.startLesson(C.LESSON_PACKS.python, 0);
      pass = ok('lesson reader pane opens', !document.getElementById('editor-host').classList.contains('no-reader')) && pass;
    } catch (err) {
      pass = false;
      logs.push('✗ exception: ' + String(err && err.message || err));
    }
    window.codley.app.e2eDone(pass, logs.join('\n'));
  }
})(window.Codley);
