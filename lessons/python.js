'use strict';

// Python learning path. Every lesson: concept → tiny example → guided task
// with starter code → auto-check that runs the learner's real file.

window.Codley = window.Codley || {};
window.Codley.LESSON_PACKS = window.Codley.LESSON_PACKS || {};

window.Codley.LESSON_PACKS.python = {
  id: 'python',
  name: 'Python',
  icon: 'code',
  tagline: 'The friendliest first language',
  language: 'py',
  fileExt: '.py',
  folder: 'learn-python',
  lessons: [
    {
      id: 'py-hello',
      title: 'Say hello',
      concept: 'io',
      explain: 'Programs talk to you with **print**. Whatever you put inside `print(...)` shows up in the Output panel below.\n\nText must be wrapped in quotes — `"like this"` — so Python knows it\'s words, not instructions.',
      example: 'print("Hello, world!")\nprint("I am writing real Python!")',
      task: 'Make the program print **your own greeting** — any message you like, then a second line that says `Coding is for me`.',
      starter: '# Lines starting with # are notes — Python skips them.\n# 1) Change the message below to your own greeting\n# 2) Add a second print that says: Coding is for me\n\nprint("Hello!")\n',
      check: { type: 'output_contains', values: ['Coding is for me'] },
      xp: 10
    },
    {
      id: 'py-variables',
      title: 'Boxes for values',
      concept: 'variables',
      explain: 'A **variable** stores a value under a name you choose. Create one with `=` (one equals sign means "put this in the box").\n\n```\nname = "Ada"\nage = 12\nprint(name)\n```\nOnce stored, use the name anywhere and Python swaps in the value.',
      example: 'favorite_food = "pizza"\nslices = 8\nprint(favorite_food)\nprint(slices)',
      task: 'Create a variable called `hero` with the name of someone you admire, and a variable `year` with the current year. Print them both.',
      starter: '# Create the two variables, then print each one\n\nhero = \nyear = \n\nprint(hero)\nprint(year)\n',
      check: { type: 'code_regex', pattern: 'hero\\s*=\\s*["\'].+["\']', alsoRun: true },
      xp: 10
    },
    {
      id: 'py-strings',
      title: 'Playing with text',
      concept: 'strings',
      explain: 'Strings can be **joined** with `+`, and the easiest way to mix values into text is an **f-string** — put `f` before the quotes and wrap names in `{ }`:\n\n```\nname = "Ada"\nprint(f"Hi {name}, you rock!")\n```',
      example: 'animal = "otter"\nsound = "squeak"\nprint(f"The {animal} says {sound}!")',
      task: 'Make the program print `My name is NAME and I am AGE` using an f-string with **both** variables inside one print.',
      starter: 'name = "Sam"\nage = 12\n\n# Use ONE print with an f-string that uses both variables:\n# My name is Sam and I am 12\n\n',
      check: { type: 'output_regex', pattern: 'My name is .+ and I am .+', codeMust: ['f"', '{'] },
      xp: 15
    },
    {
      id: 'py-numbers',
      title: 'Calculator brain',
      concept: 'numbers',
      explain: 'Python does math with `+ - * /`. No quotes around numbers!\n\n```\nprint(7 * 6)        # 42\ntotal = 10 + 5\nprint(total / 3)    # 5.0\n```\nQuoted "numbers" are text: `"5" + "5"` is `"55"`, not `10`.',
      example: 'pizzas = 3\nslices_each = 8\nfriends = 4\nprint(pizzas * slices_each)        # total slices\nprint(pizzas * slices_each / friends)  # slices per friend',
      task: 'You have saved 25 dollars and earn 8 dollars each week. Print how much money you\'ll have after 6 weeks (use math, don\'t just type 73!).',
      starter: 'saved = 25\nper_week = 8\nweeks = 6\n\n# Print the total using the three variables and math\n\n',
      check: { type: 'output_contains', values: ['73'], codeMust: ['saved', 'per_week', 'weeks'] },
      xp: 15
    },
    {
      id: 'py-input',
      title: 'Asking questions',
      concept: 'io',
      explain: '`input("question")` pauses your program and waits for the user to type an answer, which it hands back as text.\n\n```\nname = input("What is your name? ")\nprint(f"Nice to meet you, {name}!")\n```\n**In Codley:** type your answers ahead of time in the **Program input** tab below the editor — one line per question.',
      example: 'color = input("Favorite color? ")\nprint(f"{color} is a great choice!")',
      task: 'Ask the user for their favorite animal, then print `A ANIMAL? Awesome choice!`. Don\'t forget to put a test answer in the Program input tab!',
      starter: '# Ask with input(), store the answer, print the reply\n# Remember: add a test answer in the "Program input" tab below!\n\n',
      check: { type: 'output_regex', pattern: 'Awesome choice', codeMust: ['input('] },
      xp: 15
    },
    {
      id: 'py-conditions',
      title: 'Making decisions',
      concept: 'conditions',
      explain: 'An `if` lets your program react differently to different situations:\n\n```\nage = 14\nif age >= 13:\n    print("Teenager!")\nelse:\n    print("Not a teen.")\n```\nNotes: end the `if` line with `:`, indent the lines inside by 4 spaces, and compare with `==` (two equals signs).',
      example: 'temperature = 31\nif temperature > 25:\n    print("Ice cream weather! 🍦")\nelse:\n    print("Hot cocoa weather ☕")',
      task: 'The variable `score` holds a game score. Print `You win!` if it is 100 or more, otherwise print `Keep trying!`. Test it by changing the score.',
      starter: 'score = 120\n\n# if score is 100 or more -> "You win!"\n# otherwise -> "Keep trying!"\n\n',
      check: { type: 'output_contains', values: ['You win!'], codeMust: ['if', 'else'] },
      xp: 20
    },
    {
      id: 'py-loops',
      title: 'Repeat after me',
      concept: 'loops',
      explain: 'A `for` loop repeats lines a set number of times:\n\n```\nfor i in range(3):\n    print("Round", i)\n```\nprints rounds 0, 1, 2 — computers start counting at zero! Everything indented under the `for` line gets repeated.',
      example: 'for i in range(5):\n    print(f"{i} little ducks went swimming")\nprint("...and that\'s the song!")',
      task: 'Print the **3 times table**: lines for `3 x 1 = 3` up to `3 x 10 = 30`. Use one loop and an f-string — only 2 lines of code needed!',
      starter: '# for n in range(1, 11) gives you 1,2,3...10\n\n',
      check: { type: 'output_contains', values: ['3 x 1 = 3', '3 x 10 = 30'], codeMust: ['for', 'range'] },
      xp: 20
    },
    {
      id: 'py-lists',
      title: 'Lists of things',
      concept: 'lists',
      explain: 'A **list** keeps many values together, in order:\n\n```\npets = ["cat", "dog", "fish"]\nprint(pets[0])      # cat — positions start at 0\npets.append("axolotl")\nprint(len(pets))    # 4\n```\nLoop over every item with `for pet in pets:`.',
      example: 'todo = ["make bed", "feed cat", "write code"]\nfor task in todo:\n    print(f"☐ {task}")',
      task: 'Make a list of **4 of your favorite foods**, then use a loop to print each one with `I love ` in front of it.',
      starter: 'foods = []  # put your 4 foods inside the brackets, in quotes, separated by commas\n\n# now loop and print "I love ..." for each one\n\n',
      check: { type: 'output_regex', pattern: '(I love .+\\n){3}I love .+', codeMust: ['for', '[' ] },
      xp: 20
    },
    {
      id: 'py-functions',
      title: 'Your own commands',
      concept: 'functions',
      explain: 'A **function** is a recipe you write once and reuse:\n\n```\ndef shout(word):\n    return word.upper() + "!!!"\n\nprint(shout("hooray"))   # HOORAY!!!\n```\n`def` starts the recipe, the parentheses hold the **ingredients**, and `return` hands back the result.',
      example: 'def double(number):\n    return number * 2\n\nprint(double(5))\nprint(double(21))',
      task: 'Write a function `greet(name)` that **returns** `Hello, NAME!`. Then call it twice with two different names and print the results.',
      starter: 'def greet(name):\n    # return the greeting here\n\n\nprint(greet("Ada"))\nprint(greet("Grace"))\n',
      check: { type: 'output_contains', values: ['Hello, Ada!', 'Hello, Grace!'], codeMust: ['def greet', 'return'] },
      xp: 25
    },
    {
      id: 'py-project',
      title: 'Mini project: Mad Libs',
      concept: 'files',
      explain: 'Time to combine everything — variables, input, f-strings and a function — into a real little program: a **Mad Libs** story machine.\n\nIt asks for words, then drops them into a silly story. This is a complete program you built yourself. 🎉',
      example: '# A tiny version:\nanimal = input("An animal: ")\nplace = input("A place: ")\nprint(f"The {animal} moved to {place} and opened a bakery.")',
      task: 'Finish the Mad Libs program: ask for **3 words** (a name, an animal, a food), then print a 2-line story using all three with f-strings. Put 3 test answers in the Program input tab!',
      starter: 'print("=== MAD LIBS ===")\n\nname = input("A name: ")\nanimal = input("An animal: ")\nfood = input("A food: ")\n\n# Print a silly 2-line story that uses name, animal AND food\n\n',
      check: { type: 'output_regex', pattern: 'MAD LIBS', codeMust: ['input(', 'f"'] , runMust: true },
      xp: 40
    }
  ]
};
