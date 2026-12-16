// Optional Playwright smoke test. Uses only the rendered controls, never a seeded save.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { name, visits } from '../src/tide-engine.mjs';
import { t } from '../src/i18n.mjs';
import routes from './walkthrough-routes.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader'],
  executablePath: process.env.CHROMIUM,
});
try {
  for (const locale of process.argv.length > 2 ? process.argv.slice(2) : ['zh', 'en']) {
    const page = await browser.newPage({
      viewport: locale === 'zh' ? { width: 1162, height: 650 } : { width: 390, height: 844 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().includes('/assets/')) errors.push(r.url());
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8124/');
    await page.selectOption('#language', locale);
    await page.fill('#invite-code', process.env.GAME_INVITE || 'BANDMYSTERY902');
    await page.click('#invite-submit');
    await page.click('#echo-new');
    const label = (id) => t(name(id), {}, locale);
    const seen = new Set();
    for (const route of routes) {
      const { end, choices, search, pairs, who, proof, track } = route;
      const plan = {
        visits: route.visits.map((id) => [
          Object.keys(visits).find((k) => visits[k].includes(id)),
          label(id),
        ]),
        choices: choices.map(label),
        search: search.map(([place, id, option]) => [place, label(id), option && label(option)]),
        pairs: pairs.map((pair) => pair.map(label)),
        who: who.map(label),
        proof: proof.map(label),
        track: track && [label(track[0]), track[1]],
        repeat: label('repeat'),
        mix: label('mix'),
        wide: label('wide'),
        walk: label('walk'),
        notes: label('notes'),
      };
      const actual = await page.evaluate(async (plan) => {
        const get = (s) => document.querySelector(s);
        function click(s, label) {
          const el = Array.from(document.querySelectorAll(s)).find(
            (el) => !label || el.textContent === label || el.getAttribute('aria-label') === label,
          );
          if (!el || el.disabled || !el.getClientRects().length || el.closest('[inert]'))
            throw Error('Unavailable ' + s + ' ' + label + ' ' + document.body.innerText.slice(-240));
          if (s === '.spot') {
            const frame = el.parentElement.getBoundingClientRect();
            const x = Math.round(parseFloat(el.style.left) + parseFloat(el.style.width) / 2);
            const y = Math.round(parseFloat(el.style.top) + parseFloat(el.style.height) / 2);
            const target = document.elementFromPoint(
              frame.left + (frame.width * x) / 100,
              frame.top + (frame.height * y) / 100,
            );
            if (target !== el)
              throw Error(
                'Obstructed ' + label + ' at ' + x + ',' + y + ' by ' + target?.outerHTML.slice(0, 160),
              );
          }
          el.click();
        }
        function read() {
          for (let i = 0; i < 150 && get('.card:enabled'); i++) click('.nav button:last-child');
        }
        function choose(label) {
          click('.view .choices button', label);
          read();
        }
        function visit(place) {
          const pin = '.pins [data-id="' + place + '"]';
          if (get('.pad')) click('.dock button', plan.wide);
          if (get(pin).hidden) {
            const up = get('.tide>canvas').dataset.floor === '1';
            click('.dock button', plan.walk);
            for (let i = 0; i < 37; i++)
              for (const ev of ['keydown', 'keyup'])
                document.dispatchEvent(new KeyboardEvent(ev, { key: up ? 'w' : 's' }));
            click('.dock button', plan.wide);
          }
          click(pin);
        }
        function submit(pair) {
          for (const label of pair) click('.entry button', label);
          click('.comparison button');
          read();
        }
        if (get('.finale')) click('.finale button', plan.repeat);
        read();
        for (const [place, action] of plan.visits) {
          visit(place);
          if (place === 'lot') {
            const deadline = performance.now() + 5000;
            while (!get('.tide>.backdrop')?.src.includes('willy-windshield') && performance.now() < deadline)
              await new Promise(requestAnimationFrame);
            if (!get('.tide>.backdrop').src.includes('willy-windshield')) throw Error('wrong windshield');
          }
          read();
          choose(action);
        }
        if (plan.track) {
          choose(plan.track[0]);
          const range = get('.mixer input');
          range.value = plan.track[1];
          range.dispatchEvent(new Event('input'));
          choose(plan.mix);
        }
        for (const option of plan.choices) choose(option);
        for (const [place, entry, option] of plan.search) {
          visit(place);
          await get('.frame img').decode();
          click('.spot', entry);
          read();
          if (option) choose(option);
        }
        for (const pair of plan.pairs) {
          click('.bar button', plan.notes);
          submit(pair);
        }
        if (!get('.finale')) {
          click('.dock button:last-child');
          for (const person of plan.who) click('.paper .choices button', person);
          submit(plan.proof);
        }
        return get('.finale h1')?.textContent;
      }, plan);
      assert.equal(actual, label(end), end);
      seen.add(actual);
      console.log(locale, end, actual);
    }
    assert.equal(seen.size, 22);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
