'use strict';

// The offline tutor brain: friendly translations for the errors beginners
// actually hit, a small concept library, and the symbol toolbar entries.
// This is what makes Codley helpful even with no AI key configured.

(function (C) {

  // Each pattern: re (against raw stderr), title, why, fix.
  // {1},{2}… are replaced with regex capture groups.
  C.ERROR_PATTERNS = [
    // ---------- Python ----------
    { re: /NameError: name '([^']+)' is not defined/, lang: 'py',
      title: 'Python doesn\'t know what `{1}` is',
      why: 'You used the name `{1}`, but it was never created. Usually this means a typo, or you used a variable before the line that creates it.',
      fix: 'Check the spelling of `{1}` (capital letters matter!), and make sure the line that creates it runs first.' },
    { re: /IndentationError: expected an indented block/, lang: 'py',
      title: 'Python expected the next line to be indented',
      why: 'After a line ending in `:` (like `if`, `for` or `def`), Python expects the lines that belong to it to be pushed right by 4 spaces.',
      fix: 'Add 4 spaces (one Tab) at the start of the line right after the `:` line.' },
    { re: /IndentationError: unexpected indent/, lang: 'py',
      title: 'A line is indented when it shouldn\'t be',
      why: 'Python uses indentation to know which lines belong together. This line has extra spaces at the start that Python wasn\'t expecting.',
      fix: 'Remove the spaces at the beginning of that line so it lines up with the lines around it.' },
    { re: /SyntaxError: invalid syntax. Perhaps you forgot a comma/, lang: 'py',
      title: 'Something is missing — maybe a comma',
      why: 'Python read your line and got confused partway through. It thinks a comma might be missing between two items.',
      fix: 'Look at the line in the error. If you\'re listing several things, put a `,` between each one.' },
    { re: /SyntaxError: unterminated string literal/, lang: 'py',
      title: 'A quote was opened but never closed',
      why: 'Text in code must be wrapped in matching quotes: `"like this"`. One of your strings starts with a quote but never ends with one.',
      fix: 'Find the string on that line and add the missing `"` or `\'` at the end.' },
    { re: /SyntaxError: '\(' was never closed/, lang: 'py',
      title: 'An opening `(` has no matching `)`',
      why: 'Every opening parenthesis needs a closing one. Python reached the end of your code still waiting for `)`.',
      fix: 'Go to the line in the error and add the missing `)`.' },
    { re: /SyntaxError: invalid syntax/, lang: 'py',
      title: 'Python couldn\'t read that line',
      why: 'Something on this line breaks Python\'s grammar — often a missing `:` at the end of an `if`/`for`/`def` line, or a missing quote or bracket.',
      fix: 'Check the line number in the error. Does it need a `:` at the end? Are all quotes and brackets closed?' },
    { re: /TypeError: can only concatenate str \(not "(\w+)"\) to str/, lang: 'py',
      title: 'You can\'t glue text and a {1} together with `+`',
      why: 'In Python, `+` joins two pieces of **text** or adds two **numbers** — but it can\'t mix them. One side here is text, the other is a {1}.',
      fix: 'Wrap the number in `str(...)` like `"Score: " + str(score)` — or use an f-string: `f"Score: {score}"`.' },
    { re: /TypeError: '(\w+)' object is not callable/, lang: 'py',
      title: 'You used `()` on something that isn\'t a function',
      why: 'Adding `()` after a name means "call this like a function". But `{1}` here is a value, not a function — maybe you reused a name like `print` or `list` for a variable.',
      fix: 'Rename your variable so it doesn\'t clash with a function name, or remove the `()`.' },
    { re: /ZeroDivisionError/, lang: 'py',
      title: 'Your program divided by zero',
      why: 'Dividing by zero has no answer in math, so Python stops. Some value in your division was 0 when the line ran.',
      fix: 'Before dividing, check the bottom number: `if total != 0:` — or make sure it can never be zero.' },
    { re: /IndexError: list index out of range/, lang: 'py',
      title: 'You asked for a list item that doesn\'t exist',
      why: 'Lists start counting at **0**. If a list has 3 items, the positions are 0, 1 and 2 — asking for position 3 goes past the end.',
      fix: 'Remember the last item is at `len(my_list) - 1`. Print `len(my_list)` to see how big it really is.' },
    { re: /KeyError: '?([^'\n]+)'?/, lang: 'py',
      title: 'The dictionary has no key called `{1}`',
      why: 'You tried to look up `{1}` in a dictionary, but no entry with that exact name exists (spelling and capitals matter).',
      fix: 'Print the dictionary to see its real keys, or use `.get("{1}")` which returns `None` instead of crashing.' },
    { re: /ValueError: invalid literal for int\(\) with base 10: '([^']*)'/, lang: 'py',
      title: '`int()` couldn\'t turn "{1}" into a number',
      why: '`int()` only works on text that looks like a whole number, like `"42"`. The text "{1}" has other characters in it.',
      fix: 'Check what the user typed. For decimals use `float(...)`. You can test first: `if text.isdigit():`.' },
    { re: /ModuleNotFoundError: No module named '([^']+)'/, lang: 'py',
      title: 'Python can\'t find a module called `{1}`',
      why: 'The `import {1}` line asks Python to load extra tools, but nothing with that name is installed or in your folder.',
      fix: 'Check the spelling first. If it\'s a real package, it needs installing with `pip3 install {1}` in a terminal.' },
    { re: /AttributeError: '(\w+)' object has no attribute '(\w+)'/, lang: 'py',
      title: 'A {1} value has no `.{2}`',
      why: 'You used `.{2}` on something that is a **{1}** — and {1}s don\'t have that. Often the variable just isn\'t what you think it is.',
      fix: 'Print the variable right before that line with `print(type(my_var))` to see what it really holds.' },
    { re: /RecursionError/, lang: 'py',
      title: 'A function kept calling itself forever',
      why: 'A function that calls itself needs a stopping point (a "base case"). Without one it loops until Python gives up.',
      fix: 'Add an `if` at the top of the function that returns a plain value for the simplest input.' },
    { re: /EOFError: EOF when reading a line/, lang: 'py',
      title: 'Your program asked for input that never came',
      why: '`input()` waits for typed text. In Codley you provide answers ahead of time in the **Program input** tab below — your program asked for more answers than you typed.',
      fix: 'Open the Program input tab and add one line for every `input()` your program calls, then Run again.' },

    // ---------- JavaScript ----------
    { re: /ReferenceError: (\w+) is not defined/, lang: 'js',
      title: 'JavaScript doesn\'t know what `{1}` is',
      why: 'The name `{1}` was used, but nothing with that name exists yet. It\'s usually a typo or a variable declared later/elsewhere.',
      fix: 'Check the spelling and capitals of `{1}`, and make sure `let {1} = ...` runs before this line.' },
    { re: /TypeError: (\S+) is not a function/, lang: 'js',
      title: '`{1}` isn\'t a function, so it can\'t be called',
      why: 'Adding `()` calls something as a function. `{1}` is currently some other kind of value — maybe a typo in a method name (like `.lenght()`)?',
      fix: 'Double-check the spelling. If it\'s a property like `.length`, drop the `()`.' },
    { re: /TypeError: Cannot read propert(?:y|ies) (?:of (undefined|null)| '([^']+)' of (undefined|null))/, lang: 'js',
      title: 'You used a dot on something that is empty',
      why: 'A variable here is `undefined` or `null` (it has no value), and you tried to read a property from it with `.` — like asking for the color of a car that doesn\'t exist.',
      fix: 'Find which variable is empty (add `console.log` just before the line) and make sure it gets a value first.' },
    { re: /SyntaxError: Unexpected end of input/, lang: 'js',
      title: 'Something wasn\'t closed before the file ended',
      why: 'JavaScript reached the end of your file while still waiting for a closing `}` or `)` — every opener needs a matching closer.',
      fix: 'Count your `{` and `}`. Codley\'s editor highlights matching brackets when you click next to one.' },
    { re: /SyntaxError: Unexpected token/, lang: 'js',
      title: 'JavaScript tripped over an unexpected character',
      why: 'There\'s a symbol where JavaScript didn\'t expect one — often an extra bracket, a missing comma, or a missing quote nearby.',
      fix: 'Look at the line in the error **and the line just above it** — the real mistake is often one line earlier.' },
    { re: /RangeError: Maximum call stack size exceeded/, lang: 'js',
      title: 'A function kept calling itself forever',
      why: 'A function that calls itself needs a stopping condition. Without one, it loops until JavaScript runs out of room.',
      fix: 'Add an `if` at the top of the function that `return`s for the simplest case.' },

    // ---------- C++ ----------
    { re: /error: expected ';'/, lang: 'cpp',
      title: 'A semicolon is missing',
      why: 'In C++, almost every statement must end with `;`. The compiler points at where it noticed — the missing `;` is usually on the line **above**.',
      fix: 'Add `;` to the end of the previous statement and run again.' },
    { re: /error: '(\w+)' was not declared in this scope/, lang: 'cpp',
      title: 'C++ doesn\'t know what `{1}` is',
      why: 'Every variable in C++ must be declared with a type before use, like `int {1} = 0;`. The compiler never saw a declaration for `{1}`.',
      fix: 'Declare it first (e.g. `int {1} = 0;`), check spelling, or add the right `#include` if it\'s from a library.' },
    { re: /error: 'cout' was not declared|error: 'std' has not been declared/, lang: 'cpp',
      title: '`cout` needs its toolbox included',
      why: '`cout` lives in the `<iostream>` library and the `std` namespace — C++ doesn\'t load these automatically.',
      fix: 'Add `#include <iostream>` at the top, and write `std::cout`, or add `using namespace std;` after the include.' },
    { re: /undefined reference to `main'/, lang: 'cpp',
      title: 'Your program has no starting point',
      why: 'Every C++ program starts from a function called `main`. The compiler couldn\'t find one.',
      fix: 'Wrap your code in:\n```\nint main() {\n    // your code\n    return 0;\n}\n```' },

    // ---------- Java ----------
    { re: /error: ';' expected/, lang: 'java',
      title: 'A semicolon is missing',
      why: 'Java statements end with `;`. The compiler noticed one missing near the shown line.',
      fix: 'Add `;` at the end of the statement on (or just above) that line.' },
    { re: /error: cannot find symbol[\s\S]{0,80}symbol:\s+\w+ (\w+)/, lang: 'java',
      title: 'Java can\'t find `{1}`',
      why: 'Java doesn\'t recognize the name `{1}` — usually a typo (capitals matter!) or a variable that was never declared.',
      fix: 'Check the spelling of `{1}` and make sure it\'s declared, e.g. `int {1} = 0;`.' },
    { re: /class (\w+) is public, should be declared in a file named/, lang: 'java',
      title: 'The file name must match the class name',
      why: 'Java requires a public class called `{1}` to live in a file called exactly `{1}.java`.',
      fix: 'Rename the file to `{1}.java`, or rename the class to match your file name.' },

    // ---------- generic ----------
    { re: /Traceback \(most recent call last\)/, lang: 'py',
      title: 'Your Python program stopped on an error',
      why: 'The lines above show the path Python took. The **last line** is the actual error; the line numbers show where to look.',
      fix: 'Read the very last line of the error first — that\'s the real problem. Ask Pip to explain it!' }
  ];

  C.translateError = function (stderrText) {
    if (!stderrText) return null;
    for (const p of C.ERROR_PATTERNS) {
      const m = stderrText.match(p.re);
      if (m) {
        const sub = (s) => s.replace(/\{(\d)\}/g, (_, i) => m[+i] || '');
        return { title: sub(p.title), why: sub(p.why), fix: sub(p.fix), lang: p.lang, raw: stderrText };
      }
    }
    return null;
  };

  // ---------- concept library (used by "Teach me" + lessons) ----------
  C.CONCEPTS = {
    variables: {
      name: 'Variables',
      text: 'A **variable** is a labeled box that stores a value so you can use it later.\n\n```\nscore = 10        # Python\nlet score = 10;   // JavaScript\n```\nYou choose the name. When you use the name later, the computer swaps in the stored value. Changing the box changes what every later line sees.'
    },
    strings: {
      name: 'Strings (text)',
      text: 'A **string** is text inside quotes: `"hello"`. The quotes tell the computer "this is text, not code".\n\nYou can join strings (`"Hi " + name`), measure them (`len(name)` / `name.length`), and put values inside them with f-strings (`f"Hi {name}"`) or template strings (`` `Hi ${name}` ``).'
    },
    numbers: {
      name: 'Numbers & math',
      text: 'Computers are great at math: `+` `-` `*` `/` work like a calculator.\n\nTwo gotchas: `/` gives decimals (`7 / 2` → `3.5`), and text that *looks* like a number (`"5"`) isn\'t one — convert with `int("5")` or `Number("5")` first.'
    },
    conditions: {
      name: 'If / else (decisions)',
      text: 'An **if statement** lets your program choose between paths:\n```\nif age >= 13:\n    print("Welcome!")\nelse:\n    print("Too young, sorry!")\n```\nThe condition must be a yes/no question. Use `==` to compare (one `=` *assigns*!), plus `<`, `>`, `<=`, `>=`, `!=`.'
    },
    loops: {
      name: 'Loops (repeating)',
      text: 'A **loop** repeats lines so you don\'t copy-paste them.\n\n```\nfor i in range(5):      # Python: 0,1,2,3,4\n    print(i)\n\nfor (let i = 0; i < 5; i++) {  // JavaScript\n  console.log(i);\n}\n```\n`while` loops repeat as long as a condition stays true — make sure something inside changes, or it loops forever!'
    },
    functions: {
      name: 'Functions',
      text: 'A **function** is a named recipe you can run whenever you like:\n```\ndef greet(name):\n    return "Hello, " + name\n\nprint(greet("Ada"))\n```\nInputs go in the parentheses (**parameters**), and `return` hands a result back. Define once, use many times.'
    },
    lists: {
      name: 'Lists / arrays',
      text: 'A **list** holds many values in order:\n```\ncolors = ["red", "green", "blue"]\nprint(colors[0])   # "red" — counting starts at 0!\n```\nAdd with `colors.append(x)` / `colors.push(x)`, count with `len(colors)` / `colors.length`, and loop over items with a `for` loop.'
    },
    dictionaries: {
      name: 'Dictionaries / objects',
      text: 'A **dictionary** stores labeled values — like a mini form:\n```\nplayer = {"name": "Ada", "score": 99}\nprint(player["name"])\n```\nIn JavaScript the same idea is an **object**: `player.name`. Great for grouping facts about one thing.'
    },
    io: {
      name: 'Input & output',
      text: '**Output** is your program talking: `print(...)` / `console.log(...)`.\n**Input** is the user talking back: `input("Your name? ")` in Python.\n\nIn Codley, type answers in the **Program input** tab *before* pressing Run — one line per question.'
    },
    errors: {
      name: 'Reading error messages',
      text: 'Errors are not failures — they\'re the computer **asking for clarification**.\n\nRead the **last line first** (the what), then the **line number** (the where). Fix one error, run again, repeat. Every programmer on Earth does this all day.'
    },
    debugging: {
      name: 'Debugging',
      text: '**Debugging** = finding out why the program does something you didn\'t expect.\n\nThe #1 tool is printing: sprinkle `print(x)` / `console.log(x)` to see what values *really* are at each step. If a value surprises you, you\'ve found the trail to the bug.'
    },
    files: {
      name: 'Files & projects',
      text: 'A **file** holds code (`.py` = Python, `.js` = JavaScript, `.html` = web page). A **folder** groups files into a project.\n\nBig programs split code across files; `import` (Python) lets one file borrow tools from another. Codley keeps every project in your CodleyProjects folder.'
    }
  };

  // ---------- symbol toolbar ----------
  C.SYMBOLS = [
    { label: '( )',  insert: '($0)' },
    { label: '[ ]',  insert: '[$0]' },
    { label: '{ }',  insert: '{$0}' },
    { label: '" "',  insert: '"$0"' },
    { label: '=',    insert: ' = ' },
    { label: '==',   insert: ' == ' },
    { label: ':',    insert: ':' },
    { label: ',',    insert: ', ' },
    { label: '# note', insert: '# ', jsAlt: '// ' },
    { label: 'Tab →', action: 'indent' }
  ];

  // ---------- encouragements ----------
  C.CHEERS = [
    'Nice work!', 'You\'re getting it.', 'That\'s exactly right.',
    'Look at you go.', 'Clean code — well done.', 'Pip is proud of you.'
  ];
  C.cheer = () => C.CHEERS[Math.floor(Math.random() * C.CHEERS.length)];

})(window.Codley);
