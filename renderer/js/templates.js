'use strict';

// Project templates: one click → real files in the workspace, opened and ready.

(function (C) {

  C.TEMPLATES = [
    {
      id: 'calculator',
      icon: 'symbol-operator',
      name: 'Calculator',
      lang: 'Python',
      desc: 'A talking calculator that adds, subtracts, multiplies and divides.',
      folder: 'my-calculator',
      open: 'calculator.py',
      files: {
        'calculator.py':
`# === My Calculator ===
# Type two numbers and an operation in the "Program input" tab, like:
#   12
#   4
#   *

print("=== CALCULATOR ===")

a = float(input("First number: "))
b = float(input("Second number: "))
op = input("Operation (+ - * /): ")

if op == "+":
    result = a + b
elif op == "-":
    result = a - b
elif op == "*":
    result = a * b
elif op == "/":
    if b == 0:
        print("Can't divide by zero! Try again.")
        result = None
    else:
        result = a / b
else:
    print(f"I don't know the operation '{op}' yet.")
    result = None

if result is not None:
    print(f"{a} {op} {b} = {result}")

# IDEAS TO TRY:
# - Add a power operation: a ** b
# - Round the result to 2 decimals with round(result, 2)
`
      }
    },
    {
      id: 'todo',
      icon: 'checklist',
      name: 'Todo list',
      lang: 'JavaScript',
      desc: 'A tiny task manager that adds, finishes and shows your tasks.',
      folder: 'my-todo',
      open: 'todo.js',
      files: {
        'todo.js':
`// === My Todo List ===

const tasks = [];

function addTask(name) {
  tasks.push({ name: name, done: false });
  console.log(\`Added: \${name}\`);
}

function finishTask(name) {
  for (const task of tasks) {
    if (task.name === name) {
      task.done = true;
      console.log(\`Finished: \${name} 🎉\`);
      return;
    }
  }
  console.log(\`Hmm, I couldn't find "\${name}"\`);
}

function showTasks() {
  console.log("--- MY TASKS ---");
  for (const task of tasks) {
    const box = task.done ? "[x]" : "[ ]";
    console.log(\`\${box} \${task.name}\`);
  }
}

// --- try it out! ---
addTask("learn JavaScript");
addTask("feed the cat");
addTask("build something cool");
finishTask("feed the cat");
showTasks();

// IDEAS TO TRY:
// - Add a deleteTask(name) function
// - Count how many tasks are done and print "2 of 3 done"
`
      }
    },
    {
      id: 'game',
      icon: 'game',
      name: 'Guessing game',
      lang: 'Python',
      desc: 'The computer picks a secret number — can you guess it?',
      folder: 'my-game',
      open: 'game.py',
      files: {
        'game.py':
`# === Guess The Number ===
# Put your guesses in the "Program input" tab, one per line, like:
#   50
#   25
#   37

import random

secret = random.randint(1, 100)
print("I'm thinking of a number from 1 to 100...")

tries = 0
while tries < 7:
    guess = int(input("Your guess: "))
    tries = tries + 1

    if guess == secret:
        print(f"🎉 GOT IT in {tries} tries! It was {secret}.")
        break
    elif guess < secret:
        print("Higher! ⬆️")
    else:
        print("Lower! ⬇️")
else:
    print(f"Out of tries! It was {secret}. Run again!")

# IDEAS TO TRY:
# - Give the player more or fewer tries
# - Print "warm!" when the guess is within 5 of the secret
`
      }
    },
    {
      id: 'website',
      icon: 'globe',
      name: 'Personal website',
      lang: 'HTML/CSS',
      desc: 'A stylish one-page site about you. Run it to see it live!',
      folder: 'my-website',
      open: 'index.html',
      files: {
        'index.html':
`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My Corner of the Internet</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="hero">
    <h1>Hi, I'm <span class="accent">Your Name</span> 👋</h1>
    <p>I'm learning to code with Codley — and this page proves it.</p>
  </div>

  <div class="card">
    <h2>Three facts about me</h2>
    <ul>
      <li>Edit this list…</li>
      <li>…with your own facts…</li>
      <li>…then press Run!</li>
    </ul>
  </div>

  <div class="card">
    <h2>Things I want to build</h2>
    <p>A game? An app? A robot? Write your dreams here.</p>
  </div>
</body>
</html>
`,
        'style.css':
`/* Make it yours — change every color! */
body {
  margin: 0;
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  background: #14121a;
  color: #f1edff;
}
.hero {
  padding: 70px 30px;
  text-align: center;
  background: radial-gradient(circle at 30% 20%, #2d2350, #14121a 70%);
}
.hero h1 { font-size: 42px; margin: 0 0 10px; }
.accent { color: #ffba4d; }
.card {
  background: #1e1a2b;
  border: 1px solid #322a4d;
  border-radius: 14px;
  max-width: 560px;
  margin: 18px auto;
  padding: 8px 24px 20px;
}
h2 { color: #9d8cff; }
`
      }
    },
    {
      id: 'cli',
      icon: 'terminal',
      name: 'Quiz bot',
      lang: 'Python',
      desc: 'A command-line quiz that keeps score. Add your own questions!',
      folder: 'my-quizbot',
      open: 'quiz.py',
      files: {
        'quiz.py':
`# === Quiz Bot ===
# Answer in the "Program input" tab, one answer per line.

questions = [
    ("What planet do we live on?", "earth"),
    ("How many legs does a spider have?", "8"),
    ("What language are you learning right now?", "python"),
]

score = 0
print("=== QUIZ TIME ===")

for question, answer in questions:
    reply = input(question + " ")
    if reply.strip().lower() == answer:
        print("Correct! ✅")
        score = score + 1
    else:
        print(f"Not quite — it was '{answer}'")

print(f"You scored {score} out of {len(questions)}!")

# IDEAS TO TRY:
# - Add 3 more questions to the list
# - Print a special message for a perfect score
`
      }
    },
    {
      id: 'sandbox',
      icon: 'beaker',
      name: 'Empty sandbox',
      lang: 'Any',
      desc: 'A blank project with one file of each kind, for free play.',
      folder: 'sandbox',
      open: 'play.py',
      files: {
        'play.py': '# Free play! Write any Python here and press Run.\n\nprint("Sandbox time!")\n',
        'play.js': '// Free play! Write any JavaScript here and press Run.\n\nconsole.log("Sandbox time!");\n',
        'play.html': '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Sandbox page</h1>\n</body>\n</html>\n'
      }
    }
  ];

  // Creates the template files (skipping ones that already exist) and
  // returns the path of the file to open.
  C.createTemplate = async function (tpl) {
    for (const [rel, content] of Object.entries(tpl.files)) {
      const full = tpl.folder + '/' + rel;
      if (!(await window.codley.fs.exists(full))) {
        await window.codley.fs.write(full, content);
      }
    }
    return tpl.folder + '/' + tpl.open;
  };

})(window.Codley);
