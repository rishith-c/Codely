'use strict';

// Pip — built directly INTO the lesson reader (studydsa-style), not a
// separate panel. Every lesson/practice page ends with the coach card:
// help levels, explain buttons, ask box, conversation inline.
// Real abilities: sees the code + last error, and can load fixes into
// the editor when the AI suggests one.

(function (C) {

  let feed = null;                 // the currently mounted feed element
  const transcript = [];           // persists across lesson renders

  C.bootCoach = function () {
    const name = C.state.profile?.name;
    C.coachSay(`Hi${name ? ' ' + name : ''}, I'm **Pip**. I live at the bottom of every lesson — ask me anything, or use the help buttons. There are no silly questions here.`);
  };

  // ---------------- the inline coach card ----------------

  C.renderCoachInto = function (container) {
    const feedEl = C.el('div', { class: 'coach-feed', id: 'coach-feed' });

    const card = C.el('div', { class: 'coach-card' },
      C.el('div', { class: 'coach-card-head' },
        C.el('span', { class: 'coach-mascot', id: 'coach-mascot' }, C.el('i', { class: 'codicon codicon-sparkle' })),
        C.el('div', {},
          C.el('div', { class: 'coach-name' }, 'Ask Pip'),
          C.el('div', { class: 'coach-sub', id: 'coach-mood-text' }, 'your coach — sees your code, your output and this lesson'))),
      feedEl,
      C.el('div', { class: 'coach-tools' },
        C.el('div', { class: 'hl-label' }, 'How much help do you want?'),
        C.el('div', { class: 'hl-row' },
          ...[['hint', 'Hint'], ['concept', 'Teach me'], ['example', 'Example'], ['fix', 'Suggest fix'], ['solve', 'Solve it']]
            .map(([lvl, label]) => C.el('button', { class: 'hl-btn', onclick: () => helpAtLevel(lvl) }, label))),
        C.el('div', { class: 'hl-row' },
          C.el('button', { class: 'hl-btn', onclick: () => C.coachExplainCode() }, 'Explain my code'),
          C.el('button', { class: 'hl-btn', onclick: () => C.coachExplainError() }, 'Explain the error'))),
      C.el('form', { class: 'coach-ask', id: 'coach-form' },
        C.el('input', { id: 'coach-input', type: 'text', placeholder: 'Ask Pip anything…', autocomplete: 'off' }),
        C.el('button', { type: 'submit', class: 'btn btn-check btn-small' }, 'Ask')));

    card.querySelector('#coach-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const box = card.querySelector('#coach-input');
      const q = box.value.trim();
      if (!q) return;
      box.value = '';
      C.grantAward('asked-pip');
      userSay(q);
      answer(q);
    });

    container.append(card);
    feed = feedEl;
    // replay the conversation so it follows the learner between lessons
    for (const m of transcript.slice(-12)) appendMsg(m, false);
    feedEl.scrollTop = feedEl.scrollHeight;
  };

  C.coachOpen = function () {
    const card = document.querySelector('.coach-card');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  // ---------------- feed ----------------

  function appendMsg(m, scroll = true) {
    if (!feed || !feed.isConnected) return null;
    const node = C.el('div', { class: 'msg ' + m.who });
    if (m.tag) node.append(C.el('span', { class: 'msg-tag' }, m.tag));
    node.insertAdjacentHTML('beforeend', m.html);
    feed.append(node);
    if (scroll) feed.scrollTop = feed.scrollHeight;
    return node;
  }

  C.coachSay = function (text, tag) {
    const m = { who: 'pip', html: C.mdLite(text), tag };
    transcript.push(m);
    return appendMsg(m);
  };

  function userSay(text) {
    const m = { who: 'user', html: C.esc(text) };
    transcript.push(m);
    appendMsg(m);
  }

  function thinking() {
    const mood = document.getElementById('coach-mood-text');
    if (mood) mood.textContent = 'thinking…';
    const node = appendMsg({ who: 'pip thinking', html: 'Pip is thinking…' });
    return () => {
      node?.remove();
      const mood2 = document.getElementById('coach-mood-text');
      if (mood2) mood2.textContent = 'your coach — sees your code, your output and this lesson';
    };
  }

  // ---------------- context for the AI ----------------

  function buildContext() {
    const lesson = C.currentLesson();
    const run = C.state.lastRun;
    const parts = [];
    if (C.state.profile) parts.push(`Learner: ${C.state.profile.name || 'anonymous'}, learning ${C.state.profile.learnPath || 'unknown'}. XP: ${C.state.progress.xp}.`);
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

  const SYSTEM_PROMPT = `You are Pip, the coach built into Codley, a beginner-first coding IDE.
Your job is to TEACH, not to do the work. Rules:
- Plain English, zero jargon (or explain any term in one clause). Assume a smart 12-year-old.
- Be brief: 2-6 short sentences, or a tiny code block when needed. Never lecture.
- Warm and encouraging, never condescending. Mistakes are normal and good.
- Respect the requested help level strictly:
  * hint: nudge only — point WHERE to look, never show code or the answer.
  * concept: explain the underlying idea with a tiny generic example, not their solution.
  * example: show a small SIMILAR example, not their exact answer.
  * fix: point at the exact problem line and show the minimal correction.
  * solve: give the full working solution, then explain it line by line briefly.
- When you include a complete corrected/solution code block, put it in a fenced block — the IDE shows a "Load into editor" button under it.
- Use markdown: **bold**, \`code\`, fenced blocks.`;

  async function askPip(userText, levelTag) {
    const done = thinking();
    const res = await window.codley.ai.ask({
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: `${buildContext()}\n\n---\nHelp level: ${levelTag || 'free question'}\nLearner asks: ${userText}` }],
      maxTokens: 700
    });
    done();
    if (res.ok) {
      const node = C.coachSay(res.text, levelTag);
      attachLoadButtons(node, res.text);
      return true;
    }
    if (res.reason === 'no-key') return false;
    C.coachSay(`I couldn't reach my big brain (${res.reason === 'network' ? 'no internet?' : 'API trouble'}). Using my built-in knowledge instead.`);
    return false;
  }

  // real ability: any full code block Pip writes can be loaded into the editor
  function attachLoadButtons(node, rawText) {
    if (!node) return;
    const blocks = [...rawText.matchAll(/```\w*\n([\s\S]*?)```/g)].map((m) => m[1]);
    if (!blocks.length) return;
    node.querySelectorAll('pre').forEach((pre, i) => {
      if (blocks[i] && blocks[i].trim().split('\n').length >= 2) {
        pre.after(C.el('button', {
          class: 'hl-btn', style: 'margin:4px 0 6px',
          onclick: () => { C.setCurrentCode(blocks[i].trimEnd() + '\n'); C.toast('Loaded into the editor', 'Press Run to try it.'); }
        }, 'Load into editor'));
      }
    });
  }

  // ---------------- progressive help ----------------

  async function helpAtLevel(level) {
    const labels = { hint: 'hint', concept: 'concept', example: 'example', fix: 'suggest fix', solve: 'solve' };
    userSay(`Help me (${labels[level] || level})`);
    if (await askPip(`Please help me with the current task/code at help level "${level}".`, level)) return;

    const lesson = C.currentLesson();
    const err = C.state.lastRun?.stderr ? C.translateError(C.state.lastRun.stderr) : null;

    switch (level) {
      case 'hint':
        if (err) C.coachSay(`Look at this first: **${err.title}**. Check the line number in the red message — the answer is usually right there.`, 'hint');
        else if (lesson) C.coachSay(`Re-read the task: *${lesson.task}*\n\nNow look at your code — which part of the task isn't in there yet?`, 'hint');
        else C.coachSay('Run your code first, then I can give sharper hints.', 'hint');
        break;
      case 'concept': {
        const c = (lesson?.concept && C.CONCEPTS[lesson.concept]) || (err && C.CONCEPTS.errors) || C.CONCEPTS.debugging;
        C.coachSay(`**${c.name}**\n\n${c.text}`, 'concept');
        break;
      }
      case 'example':
        if (lesson) C.coachSay(`Here's a small example in the same spirit (borrow the *shape*, not the words):\n\`\`\`\n${lesson.example}\n\`\`\``, 'example');
        else C.coachSay('Open a lesson and I\'ll show an example for it. For your own projects, add an AI key in Setup and I can write custom examples.', 'example');
        break;
      case 'fix':
        if (err) C.coachSay(`**${err.title}**\n\n${err.why}\n\n**Try this:** ${err.fix}`, 'fix');
        else if (lesson) C.coachSay(`Nothing's broken right now. Compare your output with the task: *${lesson.task}* — capitals and spaces count.`, 'fix');
        else C.coachSay('Nothing looks broken. Run your code, and if it errors I\'ll point at the fix.', 'fix');
        break;
      case 'solve':
        if (lesson) C.coachSay(`I won't rob you of the win — but the example is 90% of the answer. Change its details to match the task:\n\`\`\`\n${lesson.example}\n\`\`\`\nFor complete custom solutions, add an AI key in **Setup**.`, 'solve');
        else C.coachSay('For full solutions I need my big brain — add an AI key in **Setup**. My built-in help covers hints, concepts and error fixes.', 'solve');
        break;
    }
  }

  // ---------------- quick actions ----------------

  C.coachExplainCode = async function () {
    C.coachOpen();
    const sel = C.selectedCode();
    userSay(sel ? 'Explain the selected code' : 'Explain my code');
    if (!C.state.openFile) { C.coachSay('Open a file first and I\'ll explain it.'); return; }
    if (await askPip(sel ? 'Explain ONLY the selected code, line by line, simply.' : 'Explain what this file does, simply, top to bottom.', 'explain')) return;

    const code = sel || C.currentCode();
    const facts = [];
    const has = (re) => re.test(code);
    if (has(/\bprint\s*\(|console\.log/)) facts.push('• It **prints** messages to the output panel.');
    if (has(/\binput\s*\(/)) facts.push('• It **asks questions** with `input()` — answers come from the Program input tab.');
    if (has(/\b(let|const|var)\s+\w+\s*=|^\s*\w+\s*=\s*[^=]/m)) facts.push('• It stores values in **variables** (labeled boxes).');
    if (has(/\bif\b/)) facts.push('• It makes **decisions** with `if`.');
    if (has(/\bfor\b|\bwhile\b/)) facts.push('• It **repeats** work with a loop.');
    if (has(/\bdef\s+\w+|function\s+\w+|=>/)) facts.push('• It defines **functions** — reusable mini-programs.');
    if (has(/\[.*\]|\.push\(|\.append\(/s)) facts.push('• It uses **lists/arrays** to hold several values.');
    if (has(/<[a-z]+[^>]*>/i)) facts.push('• It\'s **HTML** — tags that build a web page.');
    C.coachSay(facts.length
      ? `Here's the shape of ${sel ? 'that selection' : 'your code'}:\n\n${facts.join('\n')}\n\nWant more depth on one part? Select just that part and ask again.`
      : 'My offline brain only spots the basics here. Select a smaller piece, or add an AI key in **Setup** for full explanations.', 'explain');
  };

  C.coachExplainError = async function () {
    C.coachOpen();
    userSay('Explain the error');
    const run = C.state.lastRun;
    if (!run || !run.stderr) { C.coachSay('No error to explain — nice. Run your code and if something breaks, I\'ll translate it.'); return; }
    if (await askPip('Explain the error from my last run in plain English and how to fix it.', 'explain')) return;
    const err = C.translateError(run.stderr);
    if (err) C.coachSay(`**${err.title}**\n\n${err.why}\n\n**How to fix it:** ${err.fix}`, 'explain');
    else C.coachSay(`Here's the raw message:\n\`\`\`\n${run.stderr.slice(-400)}\n\`\`\`\nRead the **last line first** — that's the real problem. The line number tells you where to look.`, 'explain');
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
    if (next) C.coachSay(`Next up I'd try **${next.lesson.title}** in the ${next.pack.name} path — it builds right on what you just did.`);
    else C.coachSay('You\'ve finished every lesson — amazing. The **practice problems** and the **Build** templates are where it sticks.');
  };

  C.coachOfferHelp = function (friendly) {
    C.coachOpen();
    C.coachSay(friendly
      ? `That one's being stubborn: **${friendly.title}**. Totally normal — want a **Hint**, or should I **suggest a fix**? The buttons below are ready.`
      : 'That error has come back a few times — happens to every programmer. Try **Hint** or **Suggest fix** below.', 'pip noticed');
  };

  // ---------------- free questions ----------------

  async function answer(q) {
    if (await askPip(q)) return;
    const ql = q.toLowerCase();
    const hits = Object.values(C.CONCEPTS).filter((c) =>
      c.name.toLowerCase().split(/[ /(]/).some((w) => w.length > 3 && ql.includes(w)));
    if (hits.length) C.coachSay(`**${hits[0].name}**\n\n${hits[0].text}`);
    else if (/error|broke|wrong|fix|stuck|help/.test(ql)) C.coachExplainError();
    else C.coachSay('My built-in brain covers the basics — ask about **variables, loops, functions, lists, if statements, errors or debugging**.\n\nFor everything else, add an AI key in **Setup** and I get much smarter.');
  }

})(window.Codley);
