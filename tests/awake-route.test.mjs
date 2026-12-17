import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dispatch, newGame, parseSave, timingRescue } from '../src/game.mjs';
import { canSolve, awakeReviews } from '../src/evidence_list.mjs';
import { localizedHistory } from '../src/i18n.mjs';
import { storylineFor } from '../src/storyline.mjs';
import { lensAction } from './lens-actions.mjs';

const step = (game, type, options = {}) => dispatch(game, lensAction(game, { type, ...options })).game;
function play(game, ...actions) {
  for (const action of actions) {
    const next = typeof action === 'string' ? step(game, action) : step(game, action.type, action);
    assert.notEqual(next, game, JSON.stringify(action) + ' at ' + game.progress.scene);
    game = next;
    while (game.progress.dialogue) {
      const advanced = step(game, 'advance');
      assert.notEqual(advanced, game, game.progress.dialogue.id);
      game = advanced;
    }
  }
  return game;
}
const restore = (game) => parseSave(JSON.stringify(game));
const choice = () => play(newGame(), 'advance', { type: 'choose-soda', id: 'lili' });
test('old paused party saves resume at the equipment scene', () => {
  const game = choice();
  game.progress.scene = 'party';
  game.progress.partyRoutePaused = true;
  const resumed = restore(game);
  assert.equal(resumed.progress.dialogue.id, 'awake-load');
  assert.equal(play(resumed, 'advance', { type: 'talk', id: 'adam' }).progress.scene, 'wake');
});
for (const id of ['adam', 'miko'])
  test('awake investigation and four-minute cutoff after talking to ' + id, () => {
    const search = play(
      choice(),
      { type: 'talk', id },
      'dismiss-profiles',
      'phone',
      'flashlight',
      'glass',
      'stairs',
      'dismiss-profiles',
      'body',
      'hand',
      'tony',
      'dismiss-profiles',
      'wake-tony',
      'milk',
      'tony-pillow',
      'backdoor',
      'awake-casePocket',
      'tony-car',
      'tony-tire-tracks',
      'return-yard',
      'search-rooms',
      { type: 'enter-bedroom', scene: 'band-bedroom' },
      'search-bedroom',
      'return-bedroom-hall',
      { type: 'enter-bedroom', scene: 'miko-lili-bedroom' },
      'miko-pill-box',
      'miko-diagnosis-prescription',
      'miko-injury-record',
      'miko-pregnancy-test',
      'search-bedroom',
      'return-bedroom-hall',
      'return-yard',
      'cornfield',
      'miko-breathing',
      'miko-missing-shoe',
      'awake-trail',
      'search-jammer',
    );
    assert.ok(timingRescue(search.progress));
    assert.equal(search.progress.searchMs, 0);
    assert.equal(step(search, 'back'), search);
    assert.equal(step(search, 'rewind', { index: 0 }), search);
    for (const ms of [239999, 240000]) {
      const saved = ms < 240000;
      search.progress.searchMs = ms;
      const room = play(restore(search), { type: 'visit', scene: 'fireplace' });
      assert.equal(room.progress.searchMs, ms);
      const found = step(room, 'jammer');
      assert.equal(found.progress.mikoSaved, saved);
      assert.ok(!timingRescue(found.progress));
      let game = play(
        restore(found),
        'advance',
        'disable-jammer',
        { type: 'visit', scene: 'yard' },
        'danzai-statement',
        'danzai-testimony',
        'inspect-clip',
        'ask-tony-photo',
        'compare-clip',
        'hospital',
      );
      assert.equal(game.progress.scene, 'findings');
      assert.ok(game.progress.clues.includes(saved ? 'awake-visitMiko' : 'awake-lastNote'));
      assert.ok(!game.progress.clues.includes(saved ? 'awake-lastNote' : 'awake-visitMiko'));
      assert.ok(game.progress.clues.includes(id === 'adam' ? 'awake-cliff' : 'awake-custody'));
      assert.equal(step(game, 'review-group', { group: 'review-feather' }), game);
      for (const group of awakeReviews(game.progress).reverse()) {
        assert.ok(!canSolve(game.progress, '小莉'));
        game = play(game, { type: 'review-group', group });
      }
      assert.ok(canSolve(game.progress, '小莉'));
      assert.ok(!canSolve(game.progress, '蛋仔'));
      assert.ok(
        !game.progress.clues.some((key) =>
          ['hand', 'drink', 'feather', 'lili-testimony', 'willy-phone', 'miko-testimony'].includes(key),
        ),
      );
      game = play(restore(game), { type: 'solve', suspect: '小莉' });
      assert.ok(restore(game).progress.finished);
      const map = storylineFor(game);
      assert.equal(
        map.currentId,
        id === 'adam' ? (saved ? 'onlyMiko' : 'bothGone') : saved ? 'bothLive' : 'onlyWilly',
      );
      assert.equal(map.nodes.filter((node) => node.ending).length, 1);
      assert.ok(localizedHistory(game.history, 'en').every((text) => !/\p{Script=Han}/u.test(text)));
      const index = game.history.findIndex((row) => row.checkpoint?.dialogue?.id === 'awake-load');
      const changed = play(
        game,
        { type: 'rewind', index },
        { type: 'talk', id: id === 'adam' ? 'miko' : 'adam' },
      );
      assert.deepEqual(changed.progress.clues, []);
      assert.equal(changed.progress.mikoSaved, undefined);
    }
  });

test('unloading memories and restored history leave the car encounter for the investigation', () => {
  for (const [id, oldLabel] of [
    ['miko', '我蹲下帮她找插头。威利的车灯亮了一下，照见小莉和蛋仔面对面站着。两个人各退了一步。'],
    ['adam', '唱完他又拉着我听了一遍录音。等他走到威利的车旁，小莉已经从前门进来了。'],
  ]) {
    const game = step(step(step(choice(), 'talk', { id }), 'advance'), 'advance');
    const last = game.history.at(-1);
    const current = last.label;
    assert.doesNotMatch(current, /车灯|威利|小莉/);
    last.label = oldLabel;
    const resumed = restore(game);
    assert.deepEqual(resumed.progress, game.progress);
    assert.equal(resumed.history.at(-1).label, current);
    const english = localizedHistory(resumed.history, 'en').at(-1);
    assert.doesNotMatch(english, /Willy|Lili|[\u4e00-\u9fff]/);
    assert.match(english, id === 'adam' ? /encore/ : /cable/);
    const nodes = storylineFor(resumed).nodes;
    assert.equal(nodes.find(node => node.id === (id === 'miko' ? 'talkMiko' : 'talkAdam')).image, 'gear-unloading.jpg');
  }
});
