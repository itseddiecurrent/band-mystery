// Replay in order so unlocks must be earned before they appear in the guide.
import assert from 'node:assert/strict';
import * as game from '../src/tide-engine.mjs';
import { destinations } from '../src/house.mjs';
import routes from './walkthrough-routes.mjs';
const { name } = game;
const pairText = (pair) => pair.map(name).join(' ＋ ');
function location(place, before = false) {
  return (
    (destinations(before)[place][2] ? '二楼' : '一楼') + ' · ' + name(before ? place : game.siteLabel(place))
  );
}
export function chapters() {
  const archive = [],
    lines = [];
  for (const [i, r] of routes.entries()) {
    let s = game.start();
    const choose = (id) => {
      assert.ok(s.options.includes(id), id);
      s = game.decide(s, id);
    };
    if (i === 0) lines.push('## 01–09　庆功宴与楼梯案', '');
    if (i === 9)
      lines.push(
        '## 10–18　四条音轨与隐藏结局',
        '',
        '每次都要重新选三个地点。进入调音台后先选音轨，再拖动滑块，核对「音轨偏移」的数值，最后点「合轨」。用键盘时可点滑块后用左右键微调。',
        '',
      );
    if (i === 18)
      lines.push(
        '## 19–22　共犯与证词分歧',
        '',
        '这四条的第三站和前面的单人路线不同。调查后院时点照片左侧，证人的回答会影响能否证明共犯在场。',
        '',
      );
    lines.push('### ' + String(i + 1).padStart(2, '0') + '　' + name(r.end), '');
    if (r.end === 'truth')
      lines.push('先在同一份存档完成 03「黑羽落尽」、05「卡带」和 06「收款人」。04 不能替代 03。', '');
    if (r.end === 'chorus')
      lines.push(
        '先完成 10–17，包括洛克死亡的 15。19 可以代替 11，20 可以代替 14。八条都记录后，调音台会多出一个按钮。',
        '',
      );
    let n = 0;
    const step = (text) => lines.push(++n + '. ' + text);
    for (const id of r.visits) {
      const place = Object.keys(game.visits).find((k) => game.visits[k].includes(id));
      assert.ok(!game.visits[place].slice(2).some((k) => game.has(s, k)));
      s = game.visit(s, place);
      choose(id);
      step(location(place, true) + ' → 「' + name(id) + '」');
    }
    if (r.track) {
      s = game.tune(s, ...r.track);
      assert.ok(s);
      step('「' + name(r.track[0]) + '」 → +' + r.track[1] + ' → 「合轨」');
    }
    for (const id of r.choices) {
      if (id === 'chorus') s = game.chorus(s, archive);
      else choose(id);
      step('选「' + name(id) + '」');
    }
    if (r.search.length) step('依次调查下列位置，确认线索已记入手记。');
    for (const [place, id, option] of r.search) {
      const [, x, y, w, h] = game
        .sites(s)
        [place].slice(1)
        .find(([key]) => key === id);
      lines.push(
        '   - ' +
          location(place) +
          '（' +
          Math.round(x + w / 2) +
          '%，' +
          Math.round(y + h / 2) +
          '%） → ' +
          name(id) +
          (option ? ' → 选「' + name(option) + '」' : ''),
      );
      s = game.collect(s, id, place);
      if (option) choose(option);
    }
    if (r.pairs.length) step('打开「手记」，按顺序逐组比对。');
    for (const pair of r.pairs) {
      const count = s.clues.length;
      s = game.compare(s, pair);
      assert.ok(s);
      lines.push('   - ' + pairText(pair) + ' → **' + s.clues.slice(count).map(name).join('、') + '**');
    }
    if (s.phase !== 'end') {
      for (const id of r.proof) assert.ok(s.clues.includes(id));
      step(
        r.who.length
          ? '「提交证词」 → 勾选 **' +
              r.who.map(name).join('、') +
              '** → 选「' +
              pairText(r.proof) +
              '」 → 「交给警方」'
          : '点「结束调查」，再点一次「结束调查」确认。',
      );
      s = game.finish(s, r.who, r.proof, archive);
    } else
      step(r.end === 'chorus' ? '读完对话，直接进入结局。' : '洛克死亡，本轮立即结束。无需调查或提交证词。');
    assert.equal(s.label, r.end);
    archive.push(s.label);
    lines.push('');
  }
  assert.equal(new Set(archive).size, 22);
  return lines.join('\n');
}
