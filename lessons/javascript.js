'use strict';

window.Codley = window.Codley || {};
window.Codley.LESSON_PACKS = window.Codley.LESSON_PACKS || {};

window.Codley.LESSON_PACKS.javascript = {
  id: 'javascript',
  name: 'JavaScript',
  icon: 'symbol-event',
  tagline: 'The language of the web',
  language: 'js',
  fileExt: '.js',
  folder: 'learn-javascript',
  lessons: [
    {
      id: 'js-hello',
      title: 'Say hello',
      concept: 'io',
      explain: 'JavaScript talks with `console.log(...)` — whatever\'s inside appears in the Output panel.\n\nText goes in quotes, and lines traditionally end with a semicolon `;` (a period for code).',
      example: 'console.log("Hello, world!");\nconsole.log("JavaScript powers almost every website!");',
      task: 'Print **two lines**: your own greeting, then a line that says `JavaScript, here I come`.',
      starter: '// Lines starting with // are notes — JavaScript skips them.\n// Change this message, then add a second console.log\n\nconsole.log("Hello!");\n',
      check: { type: 'output_contains', values: ['JavaScript, here I come'] },
      xp: 10
    },
    {
      id: 'js-variables',
      title: 'let there be variables',
      concept: 'variables',
      explain: 'Create variables with `let` (changeable) or `const` (locked):\n\n```\nlet score = 0;\nconst playerName = "Ada";\nscore = score + 10;   // fine\n// playerName = "Eve" — error! const can\'t change\n```',
      example: 'let level = 1;\nconst game = "Codley Quest";\nconsole.log(game);\nlevel = level + 1;\nconsole.log(level);',
      task: 'Make a `const` called `city` with your dream city, and a `let` called `visits` starting at 0. Add 1 to visits, then print both.',
      starter: '// const city = ...\n// let visits = 0\n// add 1 to visits, print both\n\n',
      check: { type: 'code_regex', pattern: 'const\\s+city[\\s\\S]*let\\s+visits', alsoRun: true },
      xp: 10
    },
    {
      id: 'js-strings',
      title: 'Template strings',
      concept: 'strings',
      explain: 'The slickest way to mix values into text is a **template string** — use backticks `` ` `` instead of quotes, and `${ }` to drop values in:\n\n```\nconst name = "Ada";\nconsole.log(`Hi ${name}, welcome back!`);\n```\nThe backtick key is usually at the top-left of your keyboard.',
      example: 'const animal = "capybara";\nconst count = 7;\nconsole.log(`I saw ${count} ${animal}s today!`);',
      task: 'Print `NAME is learning JavaScript at age AGE` using ONE template string with both variables.',
      starter: 'const name = "Sam";\nconst age = 12;\n\n// one console.log with a template string using both\n\n',
      check: { type: 'output_regex', pattern: 'is learning JavaScript at age', codeMust: ['`', '${'] },
      xp: 15
    },
    {
      id: 'js-numbers',
      title: 'Number crunching',
      concept: 'numbers',
      explain: 'Math works like a calculator: `+ - * /`, plus `%` which gives the **remainder** (`10 % 3` is `1`) — great for checking even/odd.\n\n```\nconsole.log(2 ** 10);  // ** is "to the power of" → 1024\n```',
      example: 'const price = 4.5;\nconst quantity = 3;\nconsole.log(`Total: $${price * quantity}`);',
      task: 'A movie ticket costs $12 and snacks cost $7 per person. Print the total cost for 4 friends (tickets + snacks), using variables and math.',
      starter: 'const ticket = 12;\nconst snacks = 7;\nconst friends = 4;\n\n// print the total cost for everyone\n\n',
      check: { type: 'output_contains', values: ['76'], codeMust: ['ticket', 'snacks', 'friends'] },
      xp: 15
    },
    {
      id: 'js-conditions',
      title: 'Making decisions',
      concept: 'conditions',
      explain: 'JavaScript `if` uses parentheses for the question and curly braces for the body:\n\n```\nif (score >= 100) {\n  console.log("You win!");\n} else {\n  console.log("Keep going!");\n}\n```\nCompare with `===` (three equals — the safe one in JS).',
      example: 'const hour = 14;\nif (hour < 12) {\n  console.log("Good morning!");\n} else {\n  console.log("Good afternoon!");\n}',
      task: 'The variable `battery` holds a phone battery percent. Print `Charge me!` if it\'s below 20, otherwise print `All good`.',
      starter: 'const battery = 15;\n\n// if battery < 20 -> "Charge me!" else -> "All good"\n\n',
      check: { type: 'output_contains', values: ['Charge me!'], codeMust: ['if', 'else'] },
      xp: 20
    },
    {
      id: 'js-loops',
      title: 'Loops',
      concept: 'loops',
      explain: 'The classic `for` loop has three parts: start, keep-going-while, and step:\n\n```\nfor (let i = 1; i <= 5; i++) {\n  console.log(`Lap ${i}`);\n}\n```\n`i++` means "add 1 to i". Everything in the `{ }` repeats.',
      example: 'for (let i = 10; i >= 1; i--) {\n  console.log(i);\n}\nconsole.log("Liftoff! 🚀");',
      task: 'Print the **5 times table**: `5 x 1 = 5` up to `5 x 10 = 50`, using one loop and a template string.',
      starter: '// for (let n = 1; n <= 10; n++) { ... }\n\n',
      check: { type: 'output_contains', values: ['5 x 1 = 5', '5 x 10 = 50'], codeMust: ['for'] },
      xp: 20
    },
    {
      id: 'js-arrays',
      title: 'Arrays',
      concept: 'lists',
      explain: 'An **array** is JavaScript\'s list:\n\n```\nconst pets = ["cat", "dog", "fish"];\nconsole.log(pets[0]);       // cat\npets.push("axolotl");       // add to the end\nconsole.log(pets.length);   // 4\n```\nLoop every item with `for (const pet of pets) { ... }`.',
      example: 'const band = ["drums", "bass", "guitar"];\nfor (const instrument of band) {\n  console.log(`🎵 The ${instrument} joins in!`);\n}',
      task: 'Make an array of **4 favorite movies**, then loop and print each one with a star `⭐ ` in front.',
      starter: 'const movies = []; // add your 4 movies in quotes, separated by commas\n\n// loop with for...of and print each with a star\n\n',
      check: { type: 'output_regex', pattern: '(⭐ .+\\n){3}⭐ .+', codeMust: ['for', 'of'] },
      xp: 20
    },
    {
      id: 'js-functions',
      title: 'Functions',
      concept: 'functions',
      explain: 'Functions wrap reusable logic:\n\n```\nfunction shout(word) {\n  return word.toUpperCase() + "!!!";\n}\nconsole.log(shout("hooray"));\n```\nInputs go in the parentheses, `return` sends back the answer.',
      example: 'function area(width, height) {\n  return width * height;\n}\nconsole.log(area(3, 4));\nconsole.log(area(10, 10));',
      task: 'Write a function `greet(name)` that **returns** `Hello, NAME!`, then print `greet("Ada")` and `greet("Grace")`.',
      starter: 'function greet(name) {\n  // return the greeting\n}\n\nconsole.log(greet("Ada"));\nconsole.log(greet("Grace"));\n',
      check: { type: 'output_contains', values: ['Hello, Ada!', 'Hello, Grace!'], codeMust: ['function greet', 'return'] },
      xp: 25
    }
  ]
};
