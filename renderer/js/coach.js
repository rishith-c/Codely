'use strict';

// Pip, the coach: chat feed, progressive help levels (hint → concept →
// example → fix → solve), quick actions, stuck detection. Uses the
// Anthropic API when a key is configured; otherwise falls back to the
// built-in offline tutor so Codley is helpful out of the box.

(function (C) {

  let feed;
  let open = false;

  C.bootCoach = function () {
    const fab = C.el('button', { class: 'coach-fab', id: 'coach-fab', title: 'Pip — your coding coach' },
      C.el('i', { class: 'codicon codicon-sparkle' }));
    fab.addEventListener('click', toggleCoach);

    const win = C.el('div', { class: 'coach-window hidden', id: 'coach-window' },
      C.el('div', { class: 'coach-head' },
        C.el('span', { class: 'coach-mascot', id: 'coach-mascot' }, C.el('i', { class: 'codicon codicon-sparkle' })),
        C.el('div', {},
          C.el('div', { class: 'coach-name' }, 'Pip'),
          C.el('div', { class: 'coach-sub', id: 'coach-mood-text' }, 'your coding coach')),
        C.el('button', { class: 'ch-close', title: 'Close', onclick: toggleCoach }, C.el('i', { class: 'codicon codicon-close' }))),
      C.el('div', { class: 'coach-feed', id: 'coach-feed' }),
      C.el('div', { class: 'coach-help-levels' },
        C.el('div', { class: 'hl-label' }, 'How much help do you want?'),
        C.el('div', { class: 'hl-row' },
          ...[['hint', 'Hint'], ['concept', 'Teach me'], ['example', 'Example'], ['fix', 'Suggest fix'], ['solve', 'Solve it']]
            .map(([lvl, label]) => C.el('button', { class: 'hl-btn', onclick: () => helpAtLevel(lvl) }, label))),
        C.el('div', { class: 'hl-row' },
          C.el('button', { class: 'hl-btn', onclick: () => C.coachExplainCode() }, 'Explain my code'),
          C.el('button', { class: 'hl-btn', onclick: () => C.coachExplainError() }, 'Explain the error'),
          C.el('button', { class: 'hl-btn', onclick: () => C.coachWhatNext() }, 'What\'s next?'))),
      C.el('form', { class: 'coach-ask', id: 'coach-form' },
        C.el('input', { id: 'coach-input', type: 'text', placeholder: 'Ask Pip anything…', autocomplete: 'off' }),
        C.el('button', { type: 'submit', class: 'btn btn-check btn-small' }, 'Ask')));

    document.body.append(fab, win);
    feed = document.getElementById('coach-feed');

    document.getElementById('coach-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const box = document.getElementById('coach-input');
      const q = box.value.trim();
      if (!q) return;
      box.value = '';
      C.grantAward('asked-pip');
      userSay(q);
      answer(q);
    });

    const name = C.state.profile?.name;
    C.coachSay(`Hi${name ? ' ' + name : ''}, I'm **Pip** — your coach. I can explain any code or error, nudge you when you're stuck, and teach concepts as you meet them.\n\nThere are no silly questions here.`);
  };

  function toggleCoach() {
    open = !open;
    document.getElementById('coach-window').classList.toggle('hidden', !open);
    const fab = document.getElementById('coach-fab');
    if (open) {
      fab.querySelector('.fab-badge')?.remove();
      document.getElementById('coach-input').focus();
      feed.scrollTop = feed.scrollHeight;
    }
  }

  C.coachOpen = function () { if (!open) toggleCoach(); };

  // ---------- feed ----------

  C.coachSay = function (text, tag) {
    if (!feed) return null;
    const m = C.el('div', { class: 'msg pip' });
    if (tag) m.append(C.el('span', { class: 'msg-tag' }, tag));
    m.insertAdjacentHTML('beforeend', C.mdLite(text));
    feed.append(m);
    feed.scrollTop = feed.scrollHeight;
    if (!open) {
      const fab = document.getElementById('coach-fab');
      if (fab && !fab.querySelector('.fab-badge')) fab.append(C.el('span', { class: 'fab-badge' }));
    }
    return m;
  };

  function userSay(text) {
    feed.append(C.el('div', { class: 'msg user' }, text));
    feed.scrollTop = feed.scrollHeight;
  }

  function thinking() {
    C.setMascot('coach-mascot', 'thinking', 44);
    document.getElementById('coach-mood-text').textContent = 'thinking…';
    const m = C.el('div', { class: 'msg pip thinking' }, 'Pip is thinking…');
    feed.append(m);
    feed.scrollTop = feed.scrollHeight;
    return () => {
      m.remove();
      C.setMascot('coach-mascot', 'happy', 44);
      document.getElementById('coach-mood-text').textContent = 'your coding coach';
    };
  }

  // ---------- context for the AI ----------

  function buildContext() {
    const lesson = C.currentLesson();
    const run = C.state.lastRun;
    const parts = [];
    if (C.state.profile) parts.push(`Learner: ${C.state.profile.name || 'anonymous'}, chose to learn ${C.state.profile.learnPath || 'unknown'}, wants to build: ${C.state.profile.buildGoal || 'unknown'}. Total XP: ${C.state.progress.xp}.`);
    if (lesson) parts.push(`Current lesson: "${lesson.title}" — task: ${lesson.task}`);
    if (C.state.openFile) parts.push(`Open file ${C.state.openFile}:\n\`\`\`\n${C.currentCode().slice(0, 4000)}\n\`\`\``);
    const sel = C.selectedCode();
    if (sel) parts.push(`The learner has SELECTED this part:\n\`\`\`\n${sel.slice(0, 1500)}\n\`\`\``);
    if (run) {
      if (run.stderr) parts.push(`Last run FAILED with:\n${run.stderr.slice(0, 1500)}`);
      else if (run.stdout) parts.push(`Last run output:\n${run.stdout.slice(0, 800)}`);
    }
    return parts.join('\n\n');
  }

  const SYSTEM_PROMPT = `You are Pip, the friendly coach inside Codley, a beginner-first coding IDE.
Your job is to TEACH, not to do the work. Rules:
- Plain English, zero jargon (or explain any term in one clause). Assume a smart 12-year-old.
- Be brief: 2-6 short sentences, or a tiny code block when needed. Never lecture.
- Warm and encouraging, never condescending. Mistakes are normal and good.
- Respect the requested help level strictly:
  * hint: nudge only — point WHERE to look, never show code or the answer.
  * concept: explain the underlying idea with a tiny generic example, not their solution.
  * example: show a small SIMILAR example, not their exact answer.
  * fix: point at the exact problem line and show the minimal correction.
  * solve: give the full working solution, then explain it line by line in one breath each.
- For "explain" requests: walk through what the code/error means simply.
- Use markdown: **bold**, \`code\`, fenced blocks.`;

  async function askPip(userText, levelTag) {
    const done = thinking();
    const res = await window.codley.ai.ask({
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: `${buildContext()}\n\n---\nHelp level: ${levelTag || 'free question'}\nLearner asks: ${userText}` }],
      maxTokens: 700
    });
    done();
    if (res.ok) { C.coachSay(res.text, levelTag); return true; }
    if (res.reason === 'no-key') return false;
    C.coachSay(`I couldn't reach my big brain (${res.reason === 'network' ? 'no internet?' : 'API trouble'}). I'll use my built-in knowledge instead!`);
    return false;
  }

  // ---------- progressive help levels ----------

  async function helpAtLevel(level) {
    const labels = { hint: 'hint', concept: 'concept', example: 'example', fix: 'suggest fix', solve: 'solve' };
    C.coachOpen();
    userSay(`Help me (${labels[level] || level})`);

    if (await askPip(`Please help me with the current task/code at help level "${level}".`, level)) return;

    // ----- offline fallback -----
    const lesson = C.currentLesson();
    const err = C.state.lastRun?.stderr ? C.translateError(C.state.lastRun.stderr) : null;

    switch (level) {
      case 'hint':
        if (err) C.coachSay(`Look at this first: **${err.title}**. Check the line number in the red message — the answer is usually right there.`, 'hint');
        else if (lesson) C.coachSay(`Re-read the task: *${lesson.task}*\n\nNow look at your code — which part of the task isn't in there yet?`, 'hint');
        else C.coachSay('Run your code first, then I can give sharper hints. Or open a lesson and I\'ll guide you through it!', 'hint');
        break;
      case 'concept': {
        const key = lesson?.concept;
        const c = (key && C.CONCEPTS[key]) || (err && C.CONCEPTS.errors) || C.CONCEPTS.debugging;
        C.coachSay(`**${c.name}**\n\n${c.text}`, 'concept');
        break;
      }
      case 'example':
        if (lesson) C.coachSay(`Here's a small example in the same spirit (don't copy it — borrow the *shape* of it):\n\`\`\`\n${lesson.example}\n\`\`\``, 'example');
        else C.coachSay('Open a lesson and I\'ll show you an example for it! For free-form projects, my examples work best with an AI key (add one in Setup).', 'example');
        break;
      case 'fix':
        if (err) C.coachSay(`**${err.title}**\n\n${err.why}\n\n**Try this:** ${err.fix}`, 'fix');
        else if (lesson) C.coachSay(`No error right now! Compare your output with the task: *${lesson.task}*. If the checker said no, your output probably doesn't match exactly — capitals and spaces count.`, 'fix');
        else C.coachSay('Nothing looks broken right now. Run your code and if it errors, press me again!', 'fix');
        break;
      case 'solve':
        if (lesson) C.coachSay(`I won't rob you of the win — but here's the example again, which is 90% of the answer. Change the details to match the task:\n\`\`\`\n${lesson.example}\n\`\`\`\nFor full solutions, add an AI key in **Setup** and I can write and explain the whole thing.`, 'solve');
        else C.coachSay('For full solutions to your own projects I need my big brain — add an AI key in **Setup** (it takes a minute). My built-in help still covers hints, concepts and error fixes!', 'solve');
        break;
    }
  }

  // ---------- quick actions ----------

  C.coachExplainCode = async function () {
    C.coachOpen();
    const sel = C.selectedCode();
    userSay(sel ? 'Explain the selected code' : 'Explain this code');
    if (!C.state.openFile) { C.coachSay('Open a file first and I\'ll happily explain it!'); return; }
    if (await askPip(sel ? 'Explain ONLY the selected code, line by line, simply.' : 'Explain what this file does, simply, top to bottom.', 'explain')) return;

    // offline: structural walkthrough
    const code = sel || C.currentCode();
    const facts = [];
    const has = (re) => re.test(code);
    if (has(/\bprint\s*\(|console\.log/)) facts.push('• It **prints** messages to the output panel.');
    if (has(/\binput\s*\(/)) facts.push('• It **asks the user questions** with `input()` — answers come from the Program input tab.');
    if (has(/\b(let|const|var)\s+\w+\s*=|^\s*\w+\s*=\s*[^=]/m)) facts.push('• It stores values in **variables** (labeled boxes).');
    if (has(/\bif\b/)) facts.push('• It makes **decisions** with `if` — different lines run in different situations.');
    if (has(/\bfor\b|\bwhile\b/)) facts.push('• It **repeats** work with a loop.');
    if (has(/\bdef\s+\w+|function\s+\w+|=>/)) facts.push('• It defines **functions** — reusable mini-programs with names.');
    if (has(/\[.*\]|\.push\(|\.append\(/s)) facts.push('• It uses **lists/arrays** to hold several values at once.');
    if (has(/<[a-z]+[^>]*>/i)) facts.push('• It\'s **HTML** — tags that build a web page.');
    C.coachSay(facts.length
      ? `Here's the shape of ${sel ? 'that selection' : 'this file'}:\n\n${facts.join('\n')}\n\nWant detail on one part? Select just that part and press "Explain this code" again — or ask me directly!`
      : 'I can see the file, but my offline brain only recognizes the basics here. Select a smaller piece, or add an AI key in **Setup** for full explanations!', 'explain');
  };

  C.coachExplainError = async function () {
    C.coachOpen();
    userSay('Explain the error');
    const run = C.state.lastRun;
    if (!run || !run.stderr) { C.coachSay('No error to explain — nice. Run your code and if something breaks, I\'ll translate it.'); return; }
    if (await askPip('Explain the error from my last run in plain English and how to fix it.', 'explain')) return;
    const err = C.translateError(run.stderr);
    if (err) C.coachSay(`**${err.title}**\n\n${err.why}\n\n**How to fix it:** ${err.fix}`, 'explain');
    else C.coachSay(`Here's the raw message:\n\`\`\`\n${run.stderr.slice(-400)}\n\`\`\`\nRead the **last line first** — that's the actual problem. The line number tells you where to look. Ask me about any word in it!`, 'explain');
  };

  C.coachWhatNext = async function () {
    C.coachOpen();
    userSay("What should I do next?");
    const lesson = C.currentLesson();
    if (lesson && !C.state.progress.lessonsDone[lesson.id]) {
      C.coachSay(`Finish your current lesson — **${lesson.title}**. The task: *${lesson.task}*\n\nWhen your code is ready, press **Run**, then **Check my work**.`);
      return;
    }
    const next = C.nextLessonSuggestion();
    if (next) C.coachSay(`Next up I'd try **${next.lesson.title}** in the ${next.pack.name} path — it builds right on what you just did. It's waiting in the Learn tab.`);
    else C.coachSay('You\'ve finished every lesson — amazing. Time to **Build**: pick a template in the Build tab and make it your own. That\'s how real programmers grow.');
  };

  // ---------- stuck detection entry ----------

  C.coachOfferHelp = function (friendly) {
    C.coachOpen();
    C.setMascot('coach-mascot', 'oops');
    setTimeout(() => C.setMascot('coach-mascot', 'happy'), 4000);
    C.coachSay(friendly
      ? `I noticed this one's being stubborn: **${friendly.title}**. Totally normal — want a **Hint**, or should I **suggest a fix**? The buttons below are ready.`
      : 'That error has come back a few times — happens to every single programmer. Want me to take a look? Try **Hint** or **Suggest fix** below.', 'pip noticed');
  };

  // ---------- free questions ----------

  async function answer(q) {
    if (await askPip(q)) return;
    // offline: match concepts by keyword
    const ql = q.toLowerCase();
    const hits = Object.values(C.CONCEPTS).filter((c) =>
      ql.includes(c.name.toLowerCase().split(' ')[0].replace(/[^a-z]/g, '')) ||
      c.name.toLowerCase().split(/[ /(]/).some((w) => w.length > 3 && ql.includes(w)));
    if (hits.length) {
      C.coachSay(`**${hits[0].name}**\n\n${hits[0].text}`);
    } else if (/error|broke|wrong|fix|stuck|help/.test(ql)) {
      C.coachExplainError();
    } else {
      C.coachSay('Great question! My built-in brain covers the basics — try asking about **variables, loops, functions, lists, if statements, errors or debugging**.\n\nFor everything else, add an AI key in **Setup** and I get a much bigger brain.');
    }
  }

})(window.Codley);
