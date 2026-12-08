import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../src/index.js';
import { findBrowser } from '../src/browser.js';

// What the check says of text that goes past its box, and of pages that move, in a real browser: the one
// the canvas would open out of sight. Without one, these tests are skipped.
const browser = findBrowser();

// Content that goes past its box on purpose: the check has nothing to say of these
const MEANT = {
  // The count sits on the bell's corner, half outside it
  badge: `<style>
      .bell { position: relative; width: 40px; height: 40px; padding: 8px; border: 0; }
      .badge { position: absolute; top: -10px; right: -10px; min-width: 20px; height: 20px; border-radius: 10px; background: #b00020; color: #fff; font-size: 12px; line-height: 20px; text-align: center; }
    </style>
    <button class="bell"><svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg><span class="badge">12</span></button>`,
  // The menu opens below its button, out of the dropdown's box
  dropdown: `<style>
      .dropdown { position: relative; display: inline-block; }
      .menu { position: absolute; top: 100%; left: 0; width: 160px; margin: 4px 0 0; padding: 4px 0; list-style: none; }
    </style>
    <div class="dropdown"><button>Sort by</button><ul class="menu"><li>Newest first</li><li>Oldest first</li></ul></div>`,
  // The tip shows above its field, out of the field's box
  tooltip: `<style>
      .field { position: relative; width: 200px; }
      .tip { position: absolute; bottom: 100%; left: 0; margin: 0 0 8px; font-size: 12px; line-height: 16px; white-space: nowrap; }
    </style>
    <div class="field"><label for="name">Name</label> <input id="name" value="Ana Souza"><p class="tip">As it is on your ID</p></div>`,
  // One slide shows; the others are to its right, hidden by the viewport
  carousel: `<style>
      .viewport { overflow: hidden; }
      .track { display: flex; }
      .slide { flex: 0 0 100%; height: 120px; margin: 0; }
    </style>
    <div class="viewport"><div class="track"><p class="slide">Pizza</p><p class="slide">Tacos</p><p class="slide">Sushi</p></div></div>`,
  // Three cards show at a time: one is to their left, where its track moved it, and one to their right
  cards: `<style>
      .viewport { width: 294px; overflow: hidden; }
      .track { display: flex; gap: 8px; transform: translateX(-98px); }
      .card { flex: none; width: 90px; }
    </style>
    <div class="viewport"><div class="track"><span class="card">Pizza</span><span class="card">Tacos</span><span class="card">Sushi</span><span class="card">Pasta</span><span class="card">Salad</span></div></div>`,
  // A counter moves its digits up to the one it shows
  counter: `<style>
      .digit { width: 16px; height: 24px; overflow: hidden; }
      .digits { transform: translateY(-48px); }
    </style>
    <div class="digit"><div class="digits"><div>0</div><div>1</div><div>2</div><div>3</div><div>4</div></div></div>`,
  // The drawer is closed: it waits past the side of the app
  drawer: `<div style="position: relative; height: 120px; border: 4px solid; overflow: hidden">
      <p>Votes</p>
      <nav style="position: absolute; top: 0; left: 100%; width: 160px">Settings</nav>
    </div>`,
  // The chips go on past their row, and the scroller scrolls to them
  chips: `<style>
      .scroller { overflow-x: auto; }
      .row { display: flex; gap: 8px; }
      .chip { flex: none; width: 120px; }
    </style>
    <div class="scroller"><div class="row"><span class="chip">Pizza</span><span class="chip">Tacos</span><span class="chip">Sushi</span><span class="chip">Pasta</span></div></div>`,
  // The toast is fixed to the window, and the flag placed by a box outside the frame that hides its overflow
  escapes: `<div style="height: 60px; overflow: hidden"><p style="position: fixed; top: 100px; left: 48px; margin: 0">Saved</p></div>
    <div style="position: relative"><div style="height: 40px; overflow: hidden"><span style="position: absolute; top: 28px; left: 0">New</span></div></div>`,
  // Nobody sees the answers until they open: text in the <details>, a paragraph too faint, a wide picture
  closed: `<details><summary>When does voting end?</summary>On Friday.<p style="color: #eee">At noon.</p><svg width="900" height="900"></svg></details>
    <div hidden="until-found">On Saturday.<p>At night.</p></div>`,
  // An ellipsis, a clamp, and text for screen readers alone
  shortened: `<p style="width: 80px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis">Pepperoni with extra cheese</p>
    <p style="display: -webkit-box; width: 80px; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2">Pepperoni with extra cheese and a lot of basil</p>
    <span style="position: absolute; width: 1px; height: 1px; overflow: hidden; white-space: nowrap">Votes for pizza</span>`,
  // A card slides in, a title fades in and a script opens a toast: fine once they're there
  arriving: `<style>
      @keyframes slide { from { transform: translateX(300px); } }
      @keyframes fade { from { opacity: 0.2; } }
      .card, .toast { width: 200px; }
      .card { animation: slide 60s both; }
      .title { animation: fade 60s both; }
      .toast { transform: translateX(300px); transition: transform 60s; }
      .toast.open { transform: none; }
    </style>
    <p class="card">Pizza</p><p class="title">Tacos</p><p class="toast">Saved</p>
    <script>const toast = document.querySelector('.toast'); toast.offsetWidth; toast.classList.add('open');</script>`,
  // A hint sways without end, now at its farthest: past its box
  swaying: `<style>
      @keyframes sway { 50% { transform: translateX(60px); } }
      .box { width: 100px; overflow: hidden; }
      .hint { width: max-content; animation: sway 8000s -4000s linear infinite; }
    </style>
    <div class="box"><p class="hint">Swipe left</p></div>`,
  // Letters round a seal, right up to its edge: the space above them goes past it on every side
  seal: `<svg style="display: block" width="200" viewBox="0 0 200 200">
      <path id="ring" fill="none" d="M100 100m-85 0a85 85 0 1 1 170 0a85 85 0 1 1-170 0"/>
      <text font-size="20"><textPath href="#ring" textLength="526">Put your event on the calendar</textPath></text>
    </svg>`,
  // It all shows in turn: a ticker, one that a script moves, words on a line, a title that slides to its end
  passing: `<style>
      @keyframes pass { to { transform: translateX(-50%); } }
      @keyframes turn { 0%, 30% { translate: 0 0; } 35%, 65% { translate: 0 -24px; } 70%, 100% { translate: 0 -48px; } }
      @keyframes reveal { to { transform: translateX(calc(120px - 100%)); } }
      .box { overflow: hidden; }
      .row { display: flex; width: max-content; }
      .row span { flex: none; width: 140px; }
      .ticker { animation: pass 20s linear infinite; }
      .line { height: 24px; }
      .words { animation: turn 6s infinite; }
      .title { width: max-content; animation: reveal 4s infinite alternate; }
    </style>
    <div class="box"><div class="row ticker">${'<span>Pizza</span><span>Tacos</span><span>Sushi</span>'.repeat(2)}</div></div>
    <div class="box"><div class="row script">${'<span>Pizza</span><span>Tacos</span><span>Sushi</span>'.repeat(2)}</div></div>
    <div class="box line"><div class="words"><div>Pizza</div><div>Tacos</div><div>Sushi</div></div></div>
    <div class="box" style="width: 120px"><p class="title">Pepperoni with extra cheese</p></div>
    <script>document.querySelector('.script').animate([{ transform: 'none' }, { transform: 'translateX(-50%)' }], { duration: 20000, iterations: Infinity });</script>`,
};

// Content that doesn't fit, and what the check says of it
const WRONG = {
  'a word wider than its box': {
    html: '<div class="tile" style="width: 60px">Supercalifragilistic</div>',
    problems: [{ level: 'layout', kind: 'spill', selector: '.tile', text: 'Supercalifragilistic' }],
  },
  'a word wider than its box, in an open <details>': {
    html: '<details open><summary>What is it?</summary><p class="answer" style="width: 60px">Supercalifragilistic</p></details>',
    problems: [{ level: 'layout', kind: 'spill', selector: 'p.answer', text: 'Supercalifragilistic' }],
  },
  'a label its box cuts off': {
    html: '<p class="label" style="width: 80px; overflow: hidden; white-space: nowrap">Pepperoni with extra cheese</p>',
    problems: [{ level: 'layout', kind: 'cut', selector: 'p.label', overflow: 'hidden', text: 'Pepperoni with extra cheese' }],
  },
  'a word wider than the tooltip it is in': {
    html: '<div style="position: relative; height: 40px"><p class="tip" style="position: absolute; top: 0; left: 0; width: 40px; margin: 0">Supercalifragilistic</p></div>',
    problems: [{ level: 'layout', kind: 'spill', selector: 'p.tip', text: 'Supercalifragilistic' }],
  },
  // The card's edge falls between two lines: the last one doesn't show at all
  'a line its card has no room for': {
    html: '<div class="card" style="height: 48px; overflow: hidden"><div>Design Systems</div><div>$249.00</div><div>One-time payment</div></div>',
    problems: [{ level: 'layout', kind: 'cut', selector: '.card', overflow: 'hidden', text: 'One-time payment' }],
  },
  'a button its toolbar has no room for': {
    html: `<style>.toolbar { display: flex; width: 210px; overflow: hidden } .toolbar button { flex: none; width: 100px }</style>
      <div class="toolbar"><button>Save</button><button>Share</button><button>Delete</button></div>`,
    problems: [{ level: 'layout', kind: 'cut', selector: '.toolbar', overflow: 'hidden', text: 'Delete' }],
  },
  'a line the card has no room for, in a box laid over it': {
    html: `<div class="card" style="position: relative; height: 48px; overflow: hidden">
        <div style="position: absolute; inset: 0"><div>Design Systems</div><div>$249.00</div><div>One-time payment</div></div>
      </div>`,
    problems: [{ level: 'layout', kind: 'cut', selector: '.card', overflow: 'hidden', text: 'One-time payment' }],
  },
  // Its track moves sideways, not down to the line
  "a line its carousel's slide has no room for": {
    html: `<div class="viewport" style="height: 48px; overflow: hidden">
        <div style="display: flex; transform: translateX(0)"><div style="flex: 0 0 100%"><div>Design Systems</div><div>$249.00</div><div>One-time payment</div></div></div>
      </div>`,
    problems: [{ level: 'layout', kind: 'cut', selector: '.viewport', overflow: 'hidden', text: 'One-time payment' }],
  },
  // The card cuts the first item off, and hides the other
  'a menu cut off by the card it opens in': {
    html: `<div class="card" style="position: relative; height: 60px; overflow: hidden">
        <ul style="position: absolute; top: 48px; left: 0; margin: 0; padding: 0; list-style: none"><li>Newest first</li><li>Oldest first</li></ul>
      </div>`,
    problems: [{ level: 'layout', kind: 'cut', selector: '.card', overflow: 'hidden', text: 'Newest first', count: 2 }],
  },
  // The page scrolls down to the card, where its word spills sideways all the same
  'a word wider than a card below the fold': {
    html: `<main style="height: 60px; overflow-y: auto">
        <div style="height: 80px"></div>
        <div class="card" style="width: 60px">Supercalifragilistic</div>
      </main>`,
    problems: [{ level: 'layout', kind: 'spill', selector: '.card', text: 'Supercalifragilistic' }],
  },
  "a carousel that shows the start of its next slide's text": {
    html: `<div class="peek" style="width: 300px; overflow: hidden">
        <div style="display: flex"><p style="flex: 0 0 260px; margin: 0">Pizza</p><p style="flex: 0 0 260px; margin: 0">Tacos and more</p></div>
      </div>`,
    problems: [{ level: 'layout', kind: 'cut', selector: '.peek', overflow: 'hidden', text: 'Tacos and more' }],
  },
  'letters round a seal that is too small for them': {
    html: `<svg class="seal" style="display: block" width="200" viewBox="0 0 200 200">
        <path id="ring" fill="none" d="M100 100m-96 0a96 96 0 1 1 192 0a96 96 0 1 1-192 0"/>
        <text font-size="18"><textPath href="#ring" textLength="595">Put your event on the calendar</textPath></text>
      </svg>`,
    problems: [{ level: 'layout', kind: 'cut', selector: 'svg.seal', overflow: 'hidden', text: 'Put your event on the calendar' }],
  },
  'a label its box cuts off, though it wiggles': {
    html: `<style>@keyframes wiggle { 50% { transform: translateX(4px); } }</style>
      <div class="box" style="width: 80px; overflow: hidden"><p style="width: max-content; animation: wiggle 1s infinite">Pepperoni with extra cheese</p></div>`,
    problems: [{ level: 'layout', kind: 'cut', selector: '.box', overflow: 'hidden', text: 'Pepperoni with extra cheese' }],
  },
  // The check doesn't wait for it: it sees the page as it is once its animations are over
  'a word wider than its box, which fades in a minute later': {
    html: `<style>@keyframes fade { from { opacity: 0; } }</style>
      <p>Votes</p>
      <div class="tile" style="width: 60px; animation: fade 1s 60s both">Supercalifragilistic</div>`,
    problems: [{ level: 'layout', kind: 'spill', selector: '.tile', text: 'Supercalifragilistic' }],
  },
  'a card that slides past the edge of the frame, and stays there': {
    html: `<style>@keyframes slide { to { transform: translateX(300px); } }</style>
      <p class="card" style="width: 200px; animation: slide 60s both">Pizza</p>`,
    problems: [{ level: 'layout', kind: 'beyond', frame: 390, elements: [{ selector: 'p.card', right: 548 }] }],
  },
};

const page = (body, size = 'width=390, height=600') => `<!DOCTYPE html>
<html>
<head>
<title>Layout</title>
<meta name="htmlboard" content="${size}">
<style>body { margin: 0; padding: 48px; background: #fff; color: #111; font: 16px/24px sans-serif; }</style>
</head>
<body>${body}</body>
</html>
`;

// A card rises from far below a frame that fits its page
const RISING = page(`<style>@keyframes rise { from { transform: translateY(1200px); } }</style>
  <p class="card" style="margin: 0; animation: rise 60s both">Pizza</p>`, 'width=390');

describe('Layout, in a real browser', { skip: !browser && 'no browser to check it in' }, () => {
  let dir;
  let server;
  let found; // a design's file → its problems
  before(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'htmlboard-layout-'));
    for (const [name, html] of Object.entries(MEANT)) fs.writeFileSync(path.join(dir, `${name}.html`), page(html));
    Object.values(WRONG).forEach(({ html }, i) => fs.writeFileSync(path.join(dir, `wrong-${i}.html`), page(html)));
    fs.writeFileSync(path.join(dir, 'rising.html'), RISING);
    server = await startServer({ dir, port: 3984, browser });
    const res = await fetch(`${server.url}/api/check`);
    const report = await res.json();
    assert.equal(res.status, 200, report.error);
    found = new Map(report.designs.map((design) => [design.file, design.problems]));
  });
  after(async () => {
    await server?.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  for (const name of Object.keys(MEANT)) {
    test(`on purpose: ${name}`, () => assert.deepEqual(found.get(`${name}.html`), []));
  }
  Object.entries(WRONG).forEach(([name, { problems }], i) => {
    test(`by mistake: ${name}`, () => assert.deepEqual(found.get(`wrong-${i}.html`), problems));
  });

  test('inspect measures a page, and the frame that fits it, once its animations are over', async () => {
    const res = await fetch(`${server.url}/api/inspect?file=rising.html&selector=.card`);
    const { height, rows, error } = await res.json();
    assert.equal(res.status, 200, error);
    assert.equal(height, 800); // a frame with room to spare, as the canvas starts it
    assert.deepEqual(rows, [{ depth: 0, selector: 'p.card', x: 48, y: 48, width: 294, height: 24, text: 'Pizza', problems: [] }]);
  });
});
