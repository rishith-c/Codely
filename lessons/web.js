'use strict';

window.Codley = window.Codley || {};
window.Codley.LESSON_PACKS = window.Codley.LESSON_PACKS || {};

window.Codley.LESSON_PACKS.web = {
  id: 'web',
  name: 'Websites',
  icon: 'globe',
  tagline: 'Build pages you can see',
  language: 'web',
  fileExt: '.html',
  folder: 'learn-web',
  lessons: [
    {
      id: 'web-first-page',
      title: 'Your first web page',
      concept: 'files',
      explain: 'Web pages are written in **HTML** — content wrapped in **tags**. Tags come in pairs: `<h1>` opens a big heading, `</h1>` closes it.\n\n```\n<h1>My Page</h1>\n<p>A paragraph of text.</p>\n```\nWhen you press **Run** on an HTML file, Codley opens it in a preview window — a real web page!',
      example: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Welcome to my page!</h1>\n  <p>I made this myself.</p>\n</body>\n</html>',
      task: 'Change the heading to **your own page title** and add a second `<p>` paragraph about yourself. Press Run to see your page!',
      starter: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>My First Page</h1>\n  <p>Hello, internet!</p>\n  <!-- add another paragraph below -->\n\n</body>\n</html>\n',
      check: { type: 'code_regex', pattern: '<p>[\\s\\S]*</p>[\\s\\S]*<p>[\\s\\S]*</p>' },
      xp: 15
    },
    {
      id: 'web-lists-headings',
      title: 'Headings & lists',
      concept: 'files',
      explain: 'Headings go from `<h1>` (biggest) to `<h6>` (smallest).\n\nA bulleted list is a `<ul>` holding `<li>` items:\n```\n<ul>\n  <li>First thing</li>\n  <li>Second thing</li>\n</ul>\n```',
      example: '<h1>My Hobbies</h1>\n<h2>Things I love</h2>\n<ul>\n  <li>Drawing</li>\n  <li>Football</li>\n  <li>Coding (new!)</li>\n</ul>',
      task: 'Build a page with an `<h1>` title, an `<h2>` subtitle, and a `<ul>` list of **at least 3** favorite things.',
      starter: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>Top 3 Favorite Things</h1>\n  <!-- add an h2 and a ul with 3 li items -->\n\n</body>\n</html>\n',
      check: { type: 'code_regex', pattern: '<h2>[\\s\\S]*<ul>[\\s\\S]*(<li>[\\s\\S]*){3}</ul>' },
      xp: 15
    },
    {
      id: 'web-links-images',
      title: 'Links & images',
      concept: 'files',
      explain: 'A **link** uses `<a>` with an `href` (the destination):\n```\n<a href="https://example.com">Click me</a>\n```\nAn **image** uses `<img>` with a `src` — it has no closing tag:\n```\n<img src="https://picsum.photos/300" alt="a random photo">\n```\nThe `alt` text describes the image for people who can\'t see it.',
      example: '<h1>Cool stuff</h1>\n<a href="https://www.wikipedia.org">Read everything</a>\n<br>\n<img src="https://picsum.photos/300/200" alt="a surprise photo">',
      task: 'Add a link to any website you like, and an image (you can use `https://picsum.photos/300` for a random one). Don\'t forget the `alt` text!',
      starter: '<!DOCTYPE html>\n<html>\n<body>\n  <h1>My Links Page</h1>\n  <!-- add an <a> link and an <img> with alt text -->\n\n</body>\n</html>\n',
      check: { type: 'code_regex', pattern: '<a\\s+href=[\\s\\S]*<img[\\s\\S]*alt=' },
      xp: 20
    },
    {
      id: 'web-css-colors',
      title: 'Adding style with CSS',
      concept: 'files',
      explain: '**CSS** controls how things look. Put rules inside a `<style>` tag in your page:\n```\n<style>\n  body { background: #1d1813; color: #f3ead9; }\n  h1 { color: hotpink; }\n</style>\n```\nEach rule says: *select* something, then set its properties.',
      example: '<style>\n  body { background: midnightblue; color: white; font-family: sans-serif; }\n  h1 { color: gold; }\n</style>\n<h1>Night mode!</h1>\n<p>CSS makes everything pretty.</p>',
      task: 'Give your page a `<style>` block that changes the **background color** of `body` and the **color** of your `h1`. Pick colors you love!',
      starter: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    /* style body and h1 here */\n\n  </style>\n</head>\n<body>\n  <h1>My Colorful Page</h1>\n  <p>Now with style!</p>\n</body>\n</html>\n',
      check: { type: 'code_regex', pattern: 'body\\s*\\{[\\s\\S]*background[\\s\\S]*\\}[\\s\\S]*h1\\s*\\{[\\s\\S]*color' },
      xp: 20
    },
    {
      id: 'web-css-boxes',
      title: 'Boxes & classes',
      concept: 'files',
      explain: 'A `<div>` is an invisible box for grouping. Give it a `class` name, then style every box with that class:\n```\n<style>\n  .card { background: white; padding: 16px; border-radius: 12px; }\n</style>\n<div class="card">I\'m in a card!</div>\n```\nThe dot in `.card` means "things with class card".',
      example: '<style>\n  body { background: #eee; font-family: sans-serif; }\n  .card {\n    background: white; padding: 16px; margin: 10px;\n    border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,.2);\n  }\n</style>\n<div class="card"><h2>Card one</h2></div>\n<div class="card"><h2>Card two</h2></div>',
      task: 'Make **two** `<div class="card">` boxes with different text inside, and style `.card` with a background, padding and border-radius.',
      starter: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    .card {\n      /* background, padding, border-radius */\n    }\n  </style>\n</head>\n<body>\n  <!-- two divs with class="card" -->\n\n</body>\n</html>\n',
      check: { type: 'code_regex', pattern: 'class="card"[\\s\\S]*class="card"' },
      xp: 25
    },
    {
      id: 'web-project',
      title: 'Mini project: About Me page',
      concept: 'files',
      explain: 'Put it all together: build a small **About Me** page with everything you\'ve learned — headings, a list, a link, an image, and your own CSS style.\n\nThis is a real web page. You could send this file to a friend and it would open in their browser!',
      example: '<!-- Your page, your rules! Mix headings, lists, links, images and style. -->',
      task: 'Build an About Me page with: an `<h1>` with your name, a `<ul>` of 3 facts about you, one link, one image, and a `<style>` block. Make it yours!',
      starter: '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    /* your style here */\n  </style>\n</head>\n<body>\n  <h1>About Me</h1>\n  <!-- 3-fact list, a link, an image -->\n\n</body>\n</html>\n',
      check: { type: 'code_regex', pattern: '<h1>[\\s\\S]*<ul>[\\s\\S]*<a [\\s\\S]*<img ' },
      xp: 40
    }
  ]
};
