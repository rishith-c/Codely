'use strict';

// Practice problems per course — studydsa-style table: difficulty-coded,
// completion-tracked, each opens a real starter file in the editor.

window.Codley = window.Codley || {};

window.Codley.PRACTICE = {
  python: [
    { id: 'pr-py-evens', title: 'Even numbers only', difficulty: 'easy',
      desc: 'Print every even number from 2 to 20, one per line.',
      file: 'practice/evens.py',
      starter: '# Print every even number from 2 to 20, one per line.\n# Hint: range(start, stop, step) can count in steps.\n\n' },
    { id: 'pr-py-vowels', title: 'Vowel counter', difficulty: 'easy',
      desc: 'Count how many vowels are in a word the user types.',
      file: 'practice/vowels.py',
      starter: '# Ask for a word with input(), then print how many vowels it has.\n# Hint: loop the letters; check  if letter in "aeiou"\n\nword = input("A word: ")\n' },
    { id: 'pr-py-fizz', title: 'FizzBuzz', difficulty: 'medium',
      desc: 'The classic: 1–30, but multiples of 3 say Fizz, of 5 say Buzz, of both say FizzBuzz.',
      file: 'practice/fizzbuzz.py',
      starter: '# Print 1 to 30, but:\n#  - multiples of 3 print "Fizz"\n#  - multiples of 5 print "Buzz"\n#  - multiples of both print "FizzBuzz"\n# Hint: % gives the remainder. 9 % 3 == 0 means 9 is a multiple of 3.\n\n' },
    { id: 'pr-py-reverse', title: 'Reverse a list by hand', difficulty: 'medium',
      desc: 'Reverse a list without using .reverse() or slicing — swap from both ends.',
      file: 'practice/reverse.py',
      starter: 'numbers = [1, 2, 3, 4, 5, 6]\n\n# Swap items from both ends moving inward, then print the result.\n# Hint: left starts at 0, right at len(numbers) - 1.\n#       a, b = b, a  swaps two values in Python.\n\n' },
    { id: 'pr-py-cipher', title: 'Secret message cipher', difficulty: 'hard',
      desc: 'Shift every letter of a message forward by 1 (a→b, z→a) — a Caesar cipher.',
      file: 'practice/cipher.py',
      starter: '# Turn "hello" into "ifmmp": shift each letter forward by one.\n# Hints: ord("a") gives a letter\'s number code, chr(98) turns 98 back into "b".\n#        Watch out for "z" — it should wrap around to "a"!\n\nmessage = input("Secret message: ")\n' }
  ],
  javascript: [
    { id: 'pr-js-countdown', title: 'Rocket countdown', difficulty: 'easy',
      desc: 'Count down from 10 to 1, then print Liftoff!',
      file: 'practice/countdown.js',
      starter: '// Count down from 10 to 1, then print "Liftoff!"\n// Hint: a for loop can count down with i--\n\n' },
    { id: 'pr-js-longest', title: 'Longest word', difficulty: 'medium',
      desc: 'Given an array of words, print the longest one.',
      file: 'practice/longest.js',
      starter: 'const words = ["sun", "galaxy", "moon", "supernova", "star"];\n\n// Print the longest word. Hint: track the best one as you loop.\n\n' },
    { id: 'pr-js-scores', title: 'Grade the class', difficulty: 'medium',
      desc: 'Average an array of scores and print a letter grade.',
      file: 'practice/scores.js',
      starter: 'const scores = [88, 94, 73, 65, 91];\n\n// 1) Compute the average.\n// 2) Print "A" for 90+, "B" for 80+, "C" for 70+, otherwise "Keep trying".\n\n' },
    { id: 'pr-js-palindrome', title: 'Palindrome detector', difficulty: 'hard',
      desc: 'Check if a word reads the same backwards — without using .reverse().',
      file: 'practice/palindrome.js',
      starter: 'const word = "racecar";\n\n// Print true if word reads the same backwards, false otherwise.\n// Hint: compare word[i] with word[word.length - 1 - i].\n\n' }
  ],
  web: [
    { id: 'pr-web-card', title: 'Profile card', difficulty: 'easy',
      desc: 'Build a centered card with a title, a photo and a short bio.',
      file: 'practice/card.html',
      starter: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    /* Make a .card class: background, padding, border-radius, max-width, margin: auto */\n  </style>\n</head>\n<body>\n  <!-- One div.card with an h1, an img and a p -->\n\n</body>\n</html>\n' },
    { id: 'pr-web-nav', title: 'Navigation bar', difficulty: 'medium',
      desc: 'A horizontal nav bar with 4 links that change color on hover.',
      file: 'practice/nav.html',
      starter: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    /* Hints: nav a { } styles every link inside <nav>.\n       a:hover { } styles a hovered link.\n       display: inline-block keeps them in a row. */\n  </style>\n</head>\n<body>\n  <nav>\n    <!-- four <a> links -->\n  </nav>\n</body>\n</html>\n' },
    { id: 'pr-web-gallery', title: 'Photo grid', difficulty: 'hard',
      desc: 'A responsive 3-column photo grid using CSS grid.',
      file: 'practice/gallery.html',
      starter: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    /* Hint: .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; } */\n  </style>\n</head>\n<body>\n  <div class="grid">\n    <!-- six <img src="https://picsum.photos/300?1"> with different numbers -->\n  </div>\n</body>\n</html>\n' }
  ]
};
