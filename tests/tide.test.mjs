import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dialogues, tide } from '../src/content.mjs';
import { t } from '../src/i18n.mjs';
import * as g from '../src/tide-engine.mjs';

function verify(s) {
  const check = (value) => {
    assert.ok(value, s.label);
    assert.doesNotMatch(t(value, {}, 'en'), /\p{Script=Han}/u);
  };
  check(g.name(s.label));
  s.options.forEach((id) => check(g.name(id)));
  for (const row of s.script) {
    if (row.key) check(g.name(row.key.split(':').at(-1)));
    else if (row.entry) {
      check(g.name(row.entry));
      check(g.detail(row.entry));
    } else assert.ok(dialogues[row.id][row.line]);
  }
  if (s.art) assert.ok(existsSync('assets/' + s.art + '.jpg'), s.art);
  return JSON.parse(JSON.stringify(s));
}
function play(flags) {
  let s = verify(g.start());
  for (const id of flags) {
    const location = Object.keys(g.visits).find((k) => g.visits[k].slice(2).includes(id));
    if (location) s = verify(g.visit(s, location));
    assert.ok(s.options.includes(id), id);
    s = verify(g.decide(s, id));
  }
  return s;
}
function search(s, choice = 'askTape') {
  for (const [id, [file, ...spots]] of Object.entries(g.sites(s))) {
    assert.ok(existsSync('assets/' + file + '.jpg'), file);
    assert.ok(g.name(g.siteLabel(id)));
    for (const [entry] of spots) {
      s = verify(g.collect(s, entry, id));
      if (s.options.length) s = verify(g.decide(s, choice));
    }
  }
  for (const [a, b, out] of g.comparisons(s)) {
    if (!s.clues.includes(out) && s.clues.includes(a) && s.clues.includes(b))
      s = verify(g.compare(s, [b, a]));
  }
  return s;
}

test('all eight characters can kill alone and all eight can die in reachable cases', () => {
  const killed = new Set(),
    killers = new Set();
  const deck = play(['feed', 'keep', 'listen']);
  assert.equal(g.tune(deck, 'four', 1), null);
  for (const track of Object.keys(g.tapes)) {
    const event = verify(g.tune(deck, track, g.delay[track]));
    for (const option of event.options) {
      const s = search(verify(g.decide(event, option)));
      killed.add(s.victim);
      assert.equal(s.culprits.length, 1);
      killers.add(s.culprits[0]);
      assert.notEqual(s.culprits[0], s.victim);
      const k = 'bay' + s.bay;
      if (s.victim === 'L') {
        assert.equal(s.phase, 'end');
        assert.equal(s.label, 'bayXEnd');
        assert.deepEqual(s.options, []);
        assert.deepEqual(g.sites(s), {});
        assert.deepEqual(g.comparisons(s), []);
        assert.equal(g.finish(s, ['A'], [], []), s);
        assert.equal(g.collect(s, 'glass', 'house'), s);
        assert.deepEqual(g.fragments([s.label]), ['X']);
        continue;
      }
      const evidence = [k + 'First', k + 'Second'];
      assert.equal(verify(g.finish(s, s.culprits, evidence, [])).label, k + 'End');
      assert.equal(verify(g.finish(s, [s.victim], evidence, [])).label, 'echoFail');
      assert.equal(g.finish(s, s.culprits, ['photo', 'glass'], []).label, 'echoFail');
    }
  }
  assert.equal(g.suspects.length, 8);
  assert.deepEqual(killed, new Set(g.suspects));
  assert.deepEqual(killers, killed);
});
test('joint crimes need both names and a corroborated recording', () => {
  for (const [flag, track, option, ids] of [
    ['sit', 'one', 'sendW', ['L', 'M']],
    ['drive', 'three', 'sendA', ['R', 'W']],
  ]) {
    const deck = play(['feed', 'keep', flag]);
    const initial = verify(g.decide(verify(g.tune(deck, track, g.delay[track])), option));
    const s = search(initial);
    assert.deepEqual(s.culprits, ids);
    const proof = ['First', 'Second'].map((x) => 'bay' + s.bay + x);
    assert.equal(verify(g.finish(s, ids.slice(0, 1), proof, [])).label, 'short');
    assert.equal(verify(g.finish(search(initial, 'askPage'), ids, proof, [])).label, 'echoFail');
    assert.equal(verify(g.finish(s, [...ids].reverse(), proof, [])).label, 'joint' + ids[1]);
  }
});
test('original crime, alternate murders, intervention and accumulated endings', () => {
  const archive = [];
  for (const [flags, route, end] of [
    [['free', 'keep', 'listen', 'take'], 'A', 'adam'],
    [['free', 'keys', 'deck', 'fridge'], 'A', 'adam2'],
    [['hold', 'space', 'listen', 'fridge'], 'W', 'will'],
    [['give', 'hold', 'sit', 'fridge', 'yard'], 'T', 'tony'],
  ]) {
    const s = search(play(flags));
    assert.equal(s.route, route);
    assert.equal(verify(g.finish(s, [route], g.proofs[route], archive)).label, end);
    archive.push(end);
    assert.equal(verify(g.finish(s, ['I'], g.proofs[route], archive)).label, 'unsolved');
    assert.equal(verify(g.finish(s, [route], ['glass', 'photo'], archive)).label, 'thin');
  }
  const rescued = search(play(['sit', 'keys', 'call', 'fridge', 'stairs']));
  assert.equal(verify(g.finish(rescued, [], [], [])).label, 'safe');
  assert.equal(verify(g.finish(rescued, [], [], archive)).label, 'truth');
  const deck = play(['feed', 'listen', 'free']);
  let s = g.decide(deck, 'fade');
  for (const id of ['fridge', 'stairs']) s = g.decide(s, id);
  assert.equal(verify(g.finish(s, [], [], archive)).label, 'half');
});
test('unseen evidence cannot be compared and decisions leave prior checkpoints intact', () => {
  const prev = play(['call', 'give', 'space', 'take']);
  assert.equal(prev.route, 'A');
  assert.equal(g.compare(prev, ['hand', 'photo']), null);
  const found = search(prev);
  assert.deepEqual(prev.clues, []);
  assert.ok(found.clues.includes('feather'));
});

test('the eight fragments require distinct cases, and a duet counts for the corresponding victim', () => {
  const s = play(['keep', 'listen', 'feed']);
  const seven = ['bayLEnd', 'jointM', 'bayTEnd', 'bayREnd', 'jointW', 'bayXEnd', 'bayKEnd'];
  assert.equal(g.chorus(s, [...seven, 'bayWEnd', 'echoFail']), null);
  const archive = [...seven, 'bayMEnd'];
  assert.equal(verify(g.chorus(s, archive)).label, 'chorus');
  assert.equal(g.chorus(g.start(), archive), null);
});

test('legacy investigations after Locke dies resume at game over and keep sibling branches', () => {
  const tape = g.tune(play(['feed', 'keep', 'listen']), 'three', g.delay.three);
  const old = { ...tape, phase: 'dawn', label: 'sendX', bay: 'X' };
  const other = g.decide(tape, 'sendA');
  const book = {
    at: 2,
    site: 'hall',
    line: 0,
    nodes: [
      { parent: -1, state: tape },
      { parent: 0, state: old },
      { parent: 1, state: { ...old, label: 'bayXA' } },
      { parent: 0, state: other },
      { parent: 3, state: g.collect(other, 'glass', 'house') },
    ],
  };
  const migrated = g.migrateLockeDeath(book);
  assert.equal(migrated.at, 1);
  assert.equal(migrated.site, null);
  assert.equal(migrated.nodes[1].state.phase, 'end');
  assert.equal(migrated.line, migrated.nodes[1].state.script.length);
  assert.equal(migrated.nodes[2].state, other);
  assert.equal(migrated.nodes[3].parent, 2);
  assert.equal(g.migrateLockeDeath(migrated), migrated);
});

test('the investigation opens with the original scene and backstage conversation', () => {
  const opening = ['opening', 'opening-backstage'].flatMap((id) =>
    dialogues[id].map((_, line) => ({ id, line })),
  );
  assert.deepEqual(g.start().script.slice(0, opening.length), opening);
  for (const source of Object.values(tide)) {
    assert.doesNotMatch(source, /返声|潮汐|渡船|井底|井盖|船票/);
    assert.doesNotMatch(t(source, {}, 'en'), /Echo Sound|tide chart|ferry|well cover/i);
  }
});
