# Codley

**The first code editor that actually teaches you to code.** A beginner-first IDE that looks and feels like VS Code, but every part of it — the editor, the file explorer, the terminal, the errors — is designed to teach, encourage, and keep you building.

```bash
npm install
npm start        # launch Codley
npm run smoke    # boot check (prints SMOKE OK)
npm run e2e      # full pipeline test: edit → run → error translation
```

Runs Python, JavaScript, HTML/CSS out of the box (plus C/C++ and Java when compilers are installed). All learner files live in `~/CodleyProjects`.

---

## 1. Product vision & positioning

Every code editor assumes you already know how to code. Every learning app teaches in a toy sandbox you eventually have to leave. **Codley is both**: a real editor (Monaco — the same engine as VS Code) wrapped in a teaching system, so the place where you learn is the place where you build, and there's no cliff between "tutorial" and "real programming."

Positioning: *"VS Code for your first 500 hours."* Familiar enough that skills transfer 1:1 to professional tools, friendly enough that an absolute beginner is running real code in their first two minutes.

**Principles**
- Teach while the user codes; never interrupt to lecture.
- Every action obvious; every mistake safe (files trash, never delete; programs sandboxed and time-limited).
- AI supports learning — progressive help levels make "do it for me" the last resort, not the first.
- Real files, real languages, real output. No fake sandbox.

## 2. Feature set (shipped in this MVP)

**Editor & files**
- Monaco editor, VS Code Dark Modern theme, official codicon icon set, VS Code chrome metrics (48px activity bar, 35px title bar/tabs, status bar)
- Tabbed editing, autosave, Cmd+Enter to run, Cmd+S to save
- Visual file explorer with plain-language tooltips per file type; create/delete (to Trash) files and folders
- One-click "New Python / JavaScript / web page" playground files from the empty state
- Quick-symbols toolbar: `()` `[]` `{}` `""` `=` `==` `:` `,` comment, indent

**Run & understand**
- One-click Run for `.py` `.js` `.html` `.c/.cpp` `.java` — streamed output, 20s timeout, kill switch
- HTML files open in a live preview window; Run again refreshes
- "Program input" tab feeds stdin so `input()` programs just work
- **Friendly error cards**: 25+ common Python/JS/C++/Java errors translated to *what happened / why / how to fix*, with an "Ask Pip to explain more" button

**Pip, the AI coach**
- Always-present panel; quick actions: *Explain this code* (file or selection), *Explain the error*, *What's next?*
- **Progressive help levels**: Hint → Teach me → Example → Suggest fix → Solve it
- **Stuck detection**: same error twice or 3 failed runs → Pip steps in with an offer, not an answer
- Anthropic API when a key is set (Setup tab); a built-in offline tutor (error translations, 12-concept library, code-shape explainer) otherwise

**Learning system**
- 3 learning paths (Python ×10, JavaScript ×8, Web ×6 lessons), each lesson: concept → tiny example → guided task in a *real file* → auto-check (runs your actual code) → next-lesson suggestion
- Lessons unlock in order; progress bars per path
- XP, 10 achievements, completion celebrations (restrained confetti)

**Build mode**
- One-click templates: Calculator, Todo list, Guessing game, Personal website, Quiz bot, Sandbox — each ends with "ideas to try"

**Onboarding**
- Name → *What do you want to learn?* → *What do you dream of building?* → dropped directly into lesson 1 with Pip narrating what to do

## 3. MVP scope (this repo)

Everything in §2 is implemented and E2E-tested. Deliberately deferred: accounts/cloud sync, LSP servers, debugger UI, plugin system, more language packs.

## 4. Architecture

```
Electron main (main/main.js)
├─ Workspace FS — path-jailed to ~/CodleyProjects (IPC: ws:*)
├─ Runner — spawn per language, streamed stdout/stderr, timeout, stdin (run:*)
├─ Preview window for HTML
├─ JSON stores: progress.json, settings.json in userData (store:*)
└─ AI proxy — Anthropic Messages API; key never enters the renderer (ai:ask)

Preload (contextBridge, contextIsolation on) → window.codley.{fs,run,store,ai,app}

Renderer (no framework, no bundler)
├─ editor.js   Monaco + tabs + symbol bar
├─ runner.js   console, friendly errors, stuck detection
├─ coach.js    Pip: help levels, quick actions, offline fallback
├─ lessonview.js  paths, lesson docs, auto-check
├─ explorer/views/onboarding/state/ui.js
├─ tutor-data.js  error patterns + concept library (the offline brain)
└─ lessons/*.js   lesson packs (drop a file in = new path)
```

Modularity: lesson packs, templates, error patterns, and concepts are all plain data — adding a language touches no app logic. Local-first: everything works offline except the optional AI.

## 5. Data model

```js
// Lesson pack
{ id, name, icon, language, fileExt, folder,
  lessons: [{ id, title, concept,           // key into concept library
              explain, example, task,        // markdown-lite
              starter,                       // initial file contents
              check: { type: output_contains|output_regex|code_regex,
                       values|pattern, codeMust[], alsoRun },
              xp }] }

// progress.json
{ xp, runs, errorsFixed,
  lessonsDone: { lessonId: timestamp },
  awards:      { awardId: timestamp },
  currentLesson: { pack, index },
  profile: { name, learnPath, buildGoal, onboarded } }

// settings.json
{ anthropicKey, aiModel }
```

Projects are just folders/files in `~/CodleyProjects` — portable, inspectable, yours.

## 6. AI tutor behavior spec

System prompt enforces: plain English for a smart 12-year-old; 2–6 sentences; teach, don't do; strict help-level semantics —

| Level | Contract |
|---|---|
| Hint | Point *where* to look. Never code, never the answer. |
| Teach me | The underlying concept + tiny generic example. |
| Example | A *similar* example, never their exact solution. |
| Suggest fix | Name the exact line + minimal correction. |
| Solve it | Full solution, then a one-breath explanation per line. |

Context sent per request: profile, current lesson + task, open file (≤4k chars), selection, last run output/error. Offline fallback mirrors the same levels from local data. Stuck detection triggers an *offer* of help, never an unrequested solution.

## 7. Roadmap

**v2** — debugger with plain-language stepping ("this line put 5 in the box called score"), Pyodide/Web-Worker sandboxed execution, more paths (C++, Java, SQL), lesson marketplace format, streaks & daily goals, AI "project from a prompt" scaffolding, shareable project export.

**v3** — accounts + cloud sync, classroom mode (teacher dashboards, assignments), real LSP integration as skills grow, plugin/extension API, community template gallery, "graduation mode" that progressively reveals full VS Code-grade UI.

## 8. Risks & mitigations

- **AI does the learning for the user** → progressive levels, hint-first defaults, solve-only-on-request, offline tutor that never writes solutions.
- **Arbitrary code execution** → workspace path-jail, 20s timeouts, process kill on close; v2 moves to in-process sandboxes (Pyodide) for untrusted sharing.
- **Lesson content goes stale/thin** → lessons are pure data files; community pack format planned.
- **API cost/availability** → app is fully functional offline; AI is an enhancement, not a dependency.
- **"Toy" perception** → real Monaco, real files, real interpreters, VS Code's actual look — skills and muscle memory transfer.

---

**Codley** — *Learn to code in the editor you'll never outgrow.* Codley looks like VS Code because one day you'll use VS Code — but today, it explains every error in plain English, teaches every concept the moment you meet it, and celebrates every small win. Pick what you want to learn, say what you dream of building, and you're running real code in two minutes — with a coach beside you who gives you a hint before an answer, and an answer only when you ask.
