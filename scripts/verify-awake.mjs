import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { localizedLine, t } from '../src/i18n.mjs';
import { dialogues } from '../src/content.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader'],
  executablePath: process.env.CHROMIUM,
});
try {
  for (const lang of ['zh', 'en'])
    for (const [solo, saved] of [
      [null, true],
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ]) {
      const fridge = solo === null;
      const ending = fridge
        ? 'ending'
        : saved
          ? solo
            ? 'onlyMiko'
            : 'bothLive'
          : solo
            ? 'bothGone'
            : 'onlyWilly';
      const p = await browser.newPage({
        viewport: lang === 'zh' ? { width: 1162, height: 750 } : { width: 390, height: 844 },
      });
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('response', (r) => {
        if (r.status() >= 400 && r.url().includes('/assets/')) errors.push(r.url());
      });
      p.setDefaultTimeout(3000);
      const label = (s) => t(s, {}, lang);
      const click = (sel) => p.locator(sel).first().click();
      const act = async (s, area = '#actions') =>
        p
          .locator(area + ' button')
          .filter({
            hasText: s.startsWith('去') && label(s) === s && lang === 'en' ? label(s.slice(1)) : label(s),
          })
          .first()
          .click();
      // Deterministic short taps through the real map keyboard handler.
      const walk = async (...steps) => {
        await act('住宅地图');
        const map = p.locator('#house-map');
        await map.locator('canvas[data-floor]').waitFor({ timeout: 10000 });
        await map.evaluate((el, steps) => {
          for (const [key, count] of steps) for (let i = 0; i < count; i++)
            for (const type of ['keydown', 'keyup'])
              el.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
        }, steps);
        await map.waitFor({ state: 'hidden' });
      };
      const hot = (id) => click('[data-hotspot="' + id + '"]');
      const close = () => click('#panel form button');
      const read = () =>
        p.evaluate(() => {
          const lines = [];
          for (let i = 0; i < 110 && !document.querySelector('#dialogue').hidden; i++) {
            lines.push(document.querySelector('#line').textContent);
            document.querySelector('#dialogue').click();
          }
          return lines;
        });
      const lens = async (x, y) => {
        if ((await p.locator('#lens-toggle').getAttribute('aria-pressed')) !== 'true')
          await click('#lens-toggle');
        const stage = p.locator('#stage');
        await stage.scrollIntoViewIfNeeded();
        const b = await stage.boundingBox();
        await p.mouse.click(b.x + (x * b.width) / 100, b.y + (y * b.height) / 100);
      };
      try {
        await p.clock.install();
        await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8124/');
        await p.selectOption('#language', lang);
        await p.fill('#invite-code', process.env.GAME_INVITE || 'BANDMYSTERY902');
        await click('#invite-submit');
        await click('#new');
        assert.equal(await p.locator('#timeline').innerText(), label('凌晨 · 楼上'));
        if (process.env.SHOTS && fridge) await p.screenshot({ path: '/tmp/waking-' + lang + '.jpg' });
        await read();
        assert.equal(await p.locator('#timeline').innerText(), label('昨晚 · 庆功宴'));
        assert.equal(await p.locator('#actions button').count(), 2);
        if (fridge) await act('我去冰箱再拿一罐。');
        else {
          await act('不介意的话，这罐我拿啦！');
          await read();
          await act(solo ? '和蛋仔聊返场' : '帮小柔收线');
          for (let line = 0; line < 3; line++) {
            assert.match(await p.locator('#scene').getAttribute('src'), /gear-unloading\.jpg/);
            if (process.env.SHOTS && line === 2 && saved && !solo)
              await p.screenshot({ path: '/tmp/unloading-' + lang + '.jpg' });
            await click('#dialogue');
          }
        }
        await read();
        await close();
        await hot('phone');
        await read();
        await act('打开手电筒', '#panel-body');
        await hot('stairs');
        assert.match(await p.locator('#scene').getAttribute('src'), /upstairs-hallway\.jpg/);
        await click('[data-panel=storyline]');
        assert.equal(await p.locator('[data-story-node=body] img').count(), 0);
        assert.ok(await p.locator('[data-story-node=body]').isDisabled());
        await close();
        await click('#back');
        await lens(30, 66);
        await close();
        await click('#lens-toggle');
        if (fridge) await walk(['s', 90]);
        else await hot('stairs');
        await read();
        await close();
        await hot('body');
        await read();
        await lens(65, 25);
        assert.match(await p.locator(fridge ? '#panel-body img' : '#scene').getAttribute('src'), /arthur-right-hand\.jpg/);
        await read();
        if (fridge) await close();
        const walking = fridge || (solo && saved);
        if (walking) await walk(['d', 28], ['w', 62], ['d', 22]);
        else await act('去隔间');
        await read();
        await close();
        if (walking) {
          await p.locator('#dialogue').waitFor();
          assert.equal(await p.locator('#line').innerText(), label(dialogues['wake-tony'][0][1]));
          if (process.env.SHOTS) await p.screenshot({ path: '/tmp/entry-tony-' + lang + '.jpg' });
        } else await act('叫醒托尼');
        await read();
        await hot('milk');
        await read();
        await hot('tony-pillow');
        await read();
        await close();
        if (walking) await walk(['s', 14], ['a', 50], ['w', 34], ['a', 71], ['w', 34]);
        else await act('去后门');
        if (fridge) {
          await click('[data-panel=storyline]');
          assert.match(await p.locator('[data-story-node=backyard] img').getAttribute('src'), /backyard-rear-door\.jpg/);
          await close();
        }
        await read();
        await p.locator('#scene').evaluate((el) => el.decode());
        if (process.env.SHOTS && solo && saved) await p.screenshot({ path: '/tmp/awake-' + lang + '.jpg' });
        if (fridge) {
          await hot('lili-testimony');
          await read();
          await lens(67, 42);
          await read();
        } else {
          await act('查看调音箱');
          await read();
        }
        if (fridge) {
          await act('住宅地图');
          const map = p.locator('#house-map');
          await map.locator('canvas[data-floor="1"]').waitFor({ timeout: 10000 });
          assert.ok(await map.locator('canvas:focus').count(), 'WASD must work without a click');
          assert.deepEqual(
            await map.locator('.rooms button').evaluateAll((items) => items.map((el) => el.dataset.id)),
            ['house', 'lot'],
          );
          await map.getByText(label('俯瞰'), { exact: true }).click();
          if (process.env.SHOTS) await p.screenshot({ path: '/tmp/house-' + lang + '.jpg' });
          await map.locator('[data-id="lot"]').click();
        } else await act('去托尼车那里看看');
        await hot('tony-tire-tracks');
        await act('回后院');
        await act('去其他房间看看');
        if (walking) {
          await walk(['a', 28], ['s', 22], ['a', 21]);
          assert.equal((await read())[0], label(dialogues['band-room-entry'][0][1]));
          await act('看看床铺', '#house-map .room-actions');
          await p.locator('#house-map p.observation').waitFor();
          if (process.env.SHOTS) await p.screenshot({ path: '/tmp/boys-map-' + lang + '.jpg' });
          await act('查看门口地面', '#house-map .room-actions');
          await close();
          await walk(['d', 42], ['s', 62], ['a', 21]);
          assert.equal(await p.locator('#line').innerText(), label(dialogues['girls-room-entry'][0][1]));
          if (process.env.SHOTS) await p.screenshot({ path: '/tmp/entry-girls-' + lang + '.jpg' });
          await read();
        } else {
          await act('去亚瑟、威利和蛋仔的房间');
          await act('检查房间');
          await act('回走廊');
          await act('去小柔和小莉的房间');
        }
        if (walking) {
          await act('看看床底', '#house-map .room-actions');
          await p.locator('#house-map p.observation').waitFor();
          if (process.env.SHOTS) await p.screenshot({ path: '/tmp/girls-map-' + lang + '.jpg' });
          await act('查看小柔的挎包', '#house-map .room-actions');
        } else await hot('miko-purse');
        await act('打开挎包', '#panel-body');
        for (const id of [
          'miko-pill-box',
          'miko-diagnosis-prescription',
          'miko-injury-record',
          'miko-pregnancy-test',
        ]) {
          await hot(id);
          await act('返回挎包', '#panel-body');
        }
        await close();
        if (!walking) await act('检查房间');
        await act('回走廊');
        await act('回后院');
        await click('[data-panel=storyline]');
        const report = p.locator('[data-story-node=rescue]');
        assert.equal(await report.locator('strong').innerText(), label('后院'));
        assert.match(await report.locator('img').getAttribute('src'), fridge ? /backyard-rear-door\.jpg/ : /adam-return\.jpg/);
        await report.locator('img').evaluate(img => img.decode());
        if (process.env.SHOTS && saved && !solo) await p.screenshot({ path: '/tmp/report-' + ending + '-' + lang + '.jpg' });
        await close();
        await read();
        if (fridge) {
          await act('去小柔那里看看');
          await read();
          await hot('miko-breathing');
          await close();
          for (const [x, y] of [
            [67, 39],
            [31, 77],
            [89, 72],
          ]) {
            await lens(x, y);
            await close();
          }
          await act('返回屋内');
        } else {
          await act('屋后的空地');
          await read();
          await hot('miko-breathing');
          await close();
          await lens(84, 84);
          await close();
          await act('查看屋后的血迹');
          await read();
          await act('回屋求救');
          await read();
          if (!saved) await p.clock.runFor(241000);
        }
        if (walking) await walk(['s', 55], ['a', 13]);
        else await act('去客厅');
        await hot('jammer');
        await read();
        await hot('disable-jammer');
        await read();
        await act('去后院');
        await act('去后门等待救援');
        await read();
        await hot('danzai-testimony');
        if (!fridge) assert.match(await p.locator('#scene').getAttribute('src'), /backyard-rear-door-awake\.jpg/);
        await read();
        await act('询问警方亚瑟状况');
        await click('[data-panel=history]');
        const history = await p.locator('#panel-body').innerText();
        assert.ok(history.includes(label('警方现场通报')));
        assert.doesNotMatch(history, /领带夹|tie clip/i);
        await close();
        await read();
        await act('问托尼');
        await read();
        await lens(55, 56);
        await read();
        if (fridge) {
          await act('查看警方调查结果，随后去医院');
          await read();
          await act('去医院看小柔');
          await read();
          await act('陪小柔坐一会儿');
          await read();
          await act('离开医院，继续调查');
          await read();
          for (const name of ['复查饮料与尸检', '复查威利的车', '警方发现的内幕', '复查指甲里的黑色碎屑']) {
            await act(name);
            await read();
          }
          await click('[data-panel=clues]');
          await act('威利的车辆复检', '#panel-body');
          assert.doesNotMatch(await p.locator('#panel-body').innerText(), /蛋仔|Adam/);
          if (process.env.SHOTS) await p.screenshot({ path: '/tmp/vehicle-' + lang + '.jpg' });
          await close();
          await click('[data-panel=solve]');
          await act('蛋仔', '#panel-body');
        } else {
          await act('听取警方通报');
          await read();
          for (const name of ['复查死因与药检', '复听两路录音', '复查枕套', '核对车边录像']) {
            await act(name);
            if (name === '核对车边录像') {
              const file = solo ? 'lot-alone.jpg' : 'lot-meeting.jpg';
              assert.ok((await p.locator('#scene').getAttribute('src')).includes(file));
            }
            await read();
          }
          await click('[data-panel=solve]');
          await act('小莉', '#panel-body');
        }
        const lines = await read();
        const id = fridge ? 'kat-miko-private' : 'awake-' + ending;
        assert.equal(
          lines.at(-1),
          localizedLine({ dialogue: { id, line: dialogues[id].length - 1 }, clues: [] }, lang)[1],
        );
        assert.ok(await p.locator('#ending').isVisible());
        await click('[data-panel=storyline]');
        await p.waitForSelector('.storyline-node.current[data-story-node="' + ending + '"]');
        assert.deepEqual(errors, []);
        console.log(lang, ending, lines.at(-1));
      } catch (e) {
        console.log(
          errors,
          await p
            .locator('body')
            .innerText()
            .then((s) => s.slice(-420)),
        );
        throw e;
      } finally {
        await p.close();
      }
    }
} finally {
  await browser.close();
}
