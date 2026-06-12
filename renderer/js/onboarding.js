'use strict';

// First-launch flow: name → what to learn → what to build → first lesson.

(function (C) {

  const LEARN_OPTIONS = [
    { id: 'python', icon: 'code', name: 'Python', desc: 'The friendliest first language. Great for games, tools and science.' },
    { id: 'javascript', icon: 'symbol-event', name: 'JavaScript', desc: 'The language that powers websites and apps.' },
    { id: 'web', icon: 'globe', name: 'Websites', desc: 'HTML & CSS — build pages you can actually see.' },
    { id: 'unsure', icon: 'question', name: 'Not sure yet', desc: 'No problem — we\'ll start with Python. It reads almost like English.' }
  ];

  const BUILD_OPTIONS = [
    { id: 'game', icon: 'game', name: 'A game', desc: 'Guessing games, quizzes, adventures.' },
    { id: 'website', icon: 'browser', name: 'A website', desc: 'A page about you or something you love.' },
    { id: 'tool', icon: 'tools', name: 'A useful tool', desc: 'Calculators, todo lists, quiz bots.' },
    { id: 'explore', icon: 'compass', name: 'Just exploring', desc: 'Poke around and see what coding is like.' }
  ];

  C.runOnboarding = function () {
    return new Promise((resolve) => {
      const overlay = document.getElementById('onboarding');
      const steps = document.getElementById('ob-steps');
      overlay.classList.remove('hidden');
      C.setMascot('ob-mascot', 'happy');
      const profile = { onboarded: true };

      function stepName() {
        steps.innerHTML = '';
        const input = C.el('input', { class: 'ob-name-input', type: 'text', placeholder: 'What should we call you?', maxlength: '24' });
        const go = () => { profile.name = input.value.trim() || 'friend'; stepLearn(); };
        steps.append(
          C.el('h1', { html: 'Welcome to <em>Codley</em>' }),
          C.el('div', { class: 'ob-sub' }, 'The code editor that teaches you as you build.\nNo experience needed. Nothing here can break.'),
          input,
          C.el('button', { class: 'ob-continue', onclick: go }, 'Let\'s go →'));
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        setTimeout(() => input.focus(), 100);
      }

      function stepLearn() {
        steps.innerHTML = '';
        C.setMascot('ob-mascot', 'happy');
        steps.append(
          C.el('h1', { html: `Hi ${C.esc(profile.name)}! What do you want to <em>learn</em>?` }),
          C.el('div', { class: 'ob-sub' }, 'You can switch any time — every path is open to you.'),
          C.el('div', { class: 'ob-options' }, ...LEARN_OPTIONS.map((o) =>
            C.el('button', {
              class: 'ob-opt', onclick: () => { profile.learnPath = o.id === 'unsure' ? 'python' : o.id; stepBuild(); }
            },
              C.el('div', { class: 'oo-emoji', html: `<i class="codicon codicon-${o.icon}"></i>` }),
              C.el('div', { class: 'oo-name' }, o.name),
              C.el('div', { class: 'oo-desc' }, o.desc)))));
      }

      function stepBuild() {
        steps.innerHTML = '';
        C.setMascot('ob-mascot', 'happy');
        steps.append(
          C.el('h1', { html: 'And what do you dream of <em>building</em>?' }),
          C.el('div', { class: 'ob-sub' }, 'This helps Pip (your coach) point you at the right projects.'),
          C.el('div', { class: 'ob-options' }, ...BUILD_OPTIONS.map((o) =>
            C.el('button', {
              class: 'ob-opt', onclick: () => finish(o.id)
            },
              C.el('div', { class: 'oo-emoji', html: `<i class="codicon codicon-${o.icon}"></i>` }),
              C.el('div', { class: 'oo-name' }, o.name),
              C.el('div', { class: 'oo-desc' }, o.desc)))),
          C.el('button', { class: 'ob-skip', onclick: () => finish('explore') }, 'Skip — just let me in'));
      }

      function finish(buildGoal) {
        profile.buildGoal = buildGoal;
        C.state.profile = profile;
        C.saveProgress();
        overlay.classList.add('hidden');
        resolve(profile);
      }

      stepName();
    });
  };

})(window.Codley);
