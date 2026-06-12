'use strict';

// Run button, console output, friendly error cards, stuck detection.

(function (C) {

  let consoleOut, runStatus, runBtn, stopBtn;
  let lastStdout = '', lastStderr = '';

  C.bootRunner = function () {
    consoleOut = document.getElementById('console-output');
    runStatus = document.getElementById('run-status');
    runBtn = document.getElementById('btn-run');
    stopBtn = document.getElementById('btn-stop');

    runBtn.addEventListener('click', () => C.runCurrent());
    stopBtn.addEventListener('click', () => window.codley.run.stop());
    document.getElementById('btn-clear-console').addEventListener('click', () => {
      consoleOut.innerHTML = '';
    });
    document.getElementById('btn-console-collapse').addEventListener('click', (e) => {
      const c = document.getElementById('console');
      c.classList.toggle('collapsed');
      document.getElementById('btn-console-collapse').innerHTML = `<i class="codicon codicon-${c.classList.contains('collapsed') ? 'chevron-up' : 'chevron-down'}"></i>`;
    });
    document.querySelectorAll('.ctab').forEach((t) => t.addEventListener('click', () => {
      document.querySelectorAll('.ctab').forEach((x) => x.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('console-output').classList.toggle('hidden', t.dataset.ctab !== 'output');
      document.getElementById('console-input').classList.toggle('hidden', t.dataset.ctab !== 'input');
    }));

    window.codley.run.onOutput(({ stream, text }) => {
      if (stream === 'stdout') lastStdout += text; else lastStderr += text;
      appendOut(text, stream);
    });
  };

  function appendOut(text, cls) {
    const hint = consoleOut.querySelector('.console-hint');
    if (hint) hint.remove();
    const span = C.el('span', { class: 'out-line ' + (cls || '') }, text);
    consoleOut.append(span);
    consoleOut.scrollTop = consoleOut.scrollHeight;
  }

  function appendMeta(text, cls) { appendOut(text + '\n', 'meta ' + (cls || '')); }

  // ---------- the run ----------

  C.runCurrent = async function (opts = {}) {
    const file = C.state.openFile;
    if (!file) { C.toast('Open a file first', 'Pick a lesson or create a file, then press Run.'); return null; }
    await C.saveCurrent(false);

    lastStdout = ''; lastStderr = '';
    consoleOut.innerHTML = '';
    document.getElementById('console').classList.remove('collapsed');
    runBtn.classList.add('running');
    stopBtn.classList.remove('hidden');
    runStatus.textContent = 'running…';
    runStatus.className = 'run-status';
    if (C.setStatus) C.setStatus('Running…', 'run');
    appendMeta(`Running ${file}…`);

    const stdin = document.getElementById('stdin-box').value;
    const result = await window.codley.run.file(file, stdin);

    runBtn.classList.remove('running');
    stopBtn.classList.add('hidden');

    C.state.progress.runs += 1;
    C.grantAward('first-run');
    if (C.state.progress.runs >= 10) C.grantAward('ten-runs');

    // the result carries the authoritative output; streamed events are display-only
    if (typeof result.stdout === 'string') lastStdout = result.stdout;
    if (typeof result.stderr === 'string') lastStderr = result.stderr;
    C.state.lastRun = { file, stdout: lastStdout, stderr: lastStderr, code: result.code, error: result.error };

    if (result.preview) {
      runStatus.textContent = 'preview opened';
      runStatus.classList.add('ok');
      if (C.setStatus) C.setStatus('Preview opened', 'ok');
      appendMeta('Opened your page in the preview window. Edit your code and press Run again to refresh it.', 'ok');
    } else if (result.error) {
      runStatus.textContent = 'couldn\'t run';
      runStatus.classList.add('bad');
      if (C.setStatus) C.setStatus("Couldn't run", 'bad');
      appendMeta(`Codley couldn't start the program: ${result.error}`);
    } else if (result.timedOut) {
      runStatus.textContent = 'stopped (too long)';
      runStatus.classList.add('bad');
      if (C.setStatus) C.setStatus('Stopped — ran too long', 'bad');
      showFriendly({
        title: 'Your program ran for more than 20 seconds, so Codley paused it',
        why: 'Usually this means a loop never finished, or the program is waiting for input that never arrived.',
        fix: 'Check your `while` loops — does something inside change the condition? If you use input(), add answers in the Program input tab.'
      });
    } else if (result.code !== 0) {
      runStatus.textContent = `finished with an error`;
      runStatus.classList.add('bad');
      if (C.setStatus) C.setStatus('Finished with an error — see below', 'bad');
      handleError();
    } else {
      runStatus.textContent = `done in ${(result.durationMs / 1000).toFixed(1)}s ✓`;
      runStatus.classList.add('ok');
      if (C.setStatus) C.setStatus(`Done in ${(result.durationMs / 1000).toFixed(1)}s`, 'ok');
      if (!lastStdout.trim()) {
        appendMeta('The program finished but printed nothing. Add a print to see something here.');
      } else {
        appendMeta('Program finished ✓', 'ok');
      }
      handleSuccess();
    }

    C.saveProgress();
    if (!opts.silent && C.onRunFinished) C.onRunFinished(C.state.lastRun);
    return C.state.lastRun;
  };

  function handleSuccess() {
    if (C.state.failStreak > 0) {
      C.state.progress.errorsFixed += 1;
      C.grantAward('error-fixed');
      C.coachSay(`${C.cheer()} You fixed it — that's real debugging.`);
    }
    C.state.failStreak = 0;
    C.state.lastErrorSig = null;
  }

  function handleError() {
    C.grantAward('first-error');
    const friendly = C.translateError(lastStderr);
    if (friendly) showFriendly(friendly);
    else {
      showFriendly({
        title: 'The program stopped on an error',
        why: 'The message above (in red) is the computer explaining what went wrong — it looks scary but it\'s just very literal.',
        fix: 'Read the last red line first, and check the line number it mentions. Or just ask Pip! →'
      });
    }

    // stuck detection: same error twice or 3 fails in a row → Pip steps in
    const sig = (lastStderr.match(/\w+Error[^\n]*/) || [lastStderr.slice(-80)])[0];
    C.state.failStreak += 1;
    const sameAgain = C.state.lastErrorSig === sig;
    C.state.lastErrorSig = sig;
    if (sameAgain || C.state.failStreak >= 3) {
      C.coachOfferHelp(friendly);
      C.state.failStreak = 0;
    }
  }

  function showFriendly(f) {
    const card = C.el('div', { class: 'friendly-error' },
      C.el('div', { html: `<b>${C.esc(f.title)}</b>` }),
      C.el('div', { class: 'fe-fix', html: '<span class="fe-k">Why:</span> ' + C.mdLite(f.why) }),
      C.el('div', { class: 'fe-fix', html: '<span class="fe-k">Fix:</span> ' + C.mdLite(f.fix) }),
      C.el('button', { class: 'fe-btn', onclick: () => C.coachExplainError() }, 'Ask Pip to explain more'));
    consoleOut.append(card);
    consoleOut.scrollTop = consoleOut.scrollHeight;
  }

  C.lastOutput = () => ({ stdout: lastStdout, stderr: lastStderr });

})(window.Codley);
