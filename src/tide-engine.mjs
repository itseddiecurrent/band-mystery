import { discoveryArt, finaleArt } from './illustrations.mjs';
import { tide as words, dialogues, clues } from './content.mjs';

export const visits = {
  hall: ['equipment-case', ['h0', 'A:h1', 'L:h2', 'A:h3'], 'hold', 'free'],
  house: ['miko-stairs', ['b0', 'M:b1', 'M:b2', 'L:b3'], 'sit', 'space'],
  lot: ['willy-windshield', ['l0', 'W:l1'], 'keys', 'drive'],
  well: ['mixing-desk', ['w0', 'w1', 'w2'], 'feed', 'mute'],
  field: ['arthur-receipt', ['f0', 'R:f1', 'f2'], 'give', 'keep'],
  pier: ['lili-steps', ['p0', 'I:p1', 'I:p2'], 'listen', 'smoke'],
  inn: ['tony-deck', ['i0', 'T:i1', 'T:i2'], 'call', 'deck'],
};
export const speakers = {
  A: '蛋仔',
  W: '威利',
  T: '托尼',
  L: '洛克',
  M: '小柔',
  I: '小莉',
  R: '亚瑟',
  K: '凯特医生',
};
export const name = (id) => words[id] || clues[id]?.label || speakers[id];
export const detail = (id) => words[id + 'D'] || clues[id]?.detail;
export const has = (s, id) => s.flags.includes(id);
const lines = (...ids) =>
  ids.flatMap((id) => (dialogues[id] ? dialogues[id].map((_, line) => ({ id, line })) : [{ key: id }]));
export const start = () => ({
  flags: [],
  clues: [],
  phase: 'intro',
  place: 'hall',
  art: 'opening-backstage',
  script: lines('opening', 'opening-backstage', 'I:pro3', 'T:pro4', 'T:pro5', 'I:pro6'),
  options: [],
  label: 'intro',
});
export function clock(s) {
  if (s.phase === 'intro') return ['22:00', '22:30', '23:00', '23:30'][Math.min(s.flags.length, 3)];
  if (s.phase === 'night') return s.early ? '00:17' : '02:08';
  return s.phase === 'dawn' ? '06:15' : '∿';
}
// Saved nodes may still contain the old unloading shot or Tony's damaged SUV.
export function sceneArt(s) {
  if (s.place === 'lot' && ['lot', 'drive', 'keys', 'seat'].includes(s.label)) return visits.lot[0];
  if (s.phase === 'end') return finaleArt[s.label] || s.art;
  if (s.phase === 'intro' && visits[s.place] && (s.place === s.label || visits[s.place].slice(2).includes(s.label))) return visits[s.place][0];
  return s.art;
}
export function visit(s, id) {
  if (s.phase === 'end') return s;
  const [art, script, ...options] = visits[id];
  return { ...s, label: id, place: id, art, script: lines(...script), options };
}
export function decide(prev, id) {
  if (prev.phase === 'end') return prev;
  const s = { ...prev, label: id, options: [], flags: [...prev.flags, id], script: [] };
  const on = (k) => has(s, k);
  if (id === 'fade')
    return {
      ...s,
      mixer: false,
      art: 'party-locke-lili-couch',
      script: lines(...(on('hold') ? ['pass'] : ['party-soda'])),
      options: ['take', 'fridge'],
    };
  if (id.startsWith('send')) return divergence(s, id.at(-1));
  if (id === 'askTape' || id === 'askPage') {
    const entry = id === 'askTape' ? 'hear' : 'paper';
    return {
      ...s,
      clues: [...s.clues, entry],
      script: [...lines(outcomes[s.bay][2] + ':' + entry + '1'), { entry }],
    };
  }
  if (id === 'stairs' || id === 'yard') {
    s.art = 'upstairs-hallway';
    s.script = lines(...(id === 'stairs' ? ['rescue', 'save'] : ['away', 'dead']));
    return dawn(s);
  }
  if (id === 'take' || id === 'fridge') {
    s.phase = 'night';
    s.route = on('give') && !on('call') ? 'T' : on('hold') ? 'W' : 'A';
    s.crash = s.route === 'A' && !on('keys');
    s.early = on('fridge') && (on('sit') || (on('feed') && on('listen')));
    s.art = 'upstairs-wake-up';
    s.script = lines(
      on('take') ? 'party-soda-taken' : 'party-soda-fridge',
      ...(on('sit') ? ['M:wait'] : ['opening-memory']),
      'fall',
      s.early ? (on('sit') ? 'near' : 'live') : 'far',
    );
    if (!s.early) {
      s.script.push(...lines('discovery', 'examination'));
      return dawn(s);
    }
    s.options = ['stairs', 'yard'];
    return s;
  }
  const voice = { sit: 'M:', give: 'T:' };
  s.script = lines((voice[id] || '') + id + '1');
  if (s.flags.length === 3) {
    if (on('feed')) {
      s.mixer = true;
      s.script.push(...lines('tune1', 'tune2', 'I:tune3'));
      return s;
    }
    s.script.push(...lines(...(on('hold') ? ['pass'] : ['party-soda'])));
    s.options = ['take', 'fridge'];
  }
  return s;
}
function dawn(s) {
  if (has(s, 'stairs')) s.route = 'safe';
  s.phase = 'dawn';
  s.script.push(...lines(s.crash ? 'gone' : 'stay', 'help', has(s, 'take') ? 'can' : 'cold'));
  return s;
}

export const rooms = {
  girls: ['miko-lili-shared-bedroom', ['bagBefore', 49, 58, 24, 32]],
  room: ['band-shared-bedroom', ['caseBefore', 9, 12, 83, 80]],
  lounge: ['upstairs-wake-up', ['phoneBefore', 60, 55, 26, 30]],
};
// Normalized hit areas on photographs. No markers are drawn over unexamined objects.
export function sites(s) {
  if (s.phase === 'end') return {};
  if (s.phase === 'intro') return rooms;
  if (s.bay) return baySites(s);
  const a = s.route === 'A',
    w = s.route === 'W',
    safe = s.route === 'safe';
  return {
    fieldAfter: ['miko-cornfield', ['fieldTrail', 75, 34, 25, 62]],
    girls: ['miko-lili-shared-bedroom', ['miko-injury-record', 49, 58, 24, 32]],
    house: ['upstairs-hallway', ['glass', 19, 55, 22, 23], ['wire', 56, 39, 38, 46]],
    hall: ['band-group-photo', ['photo', 14, 12, 76, 75], ['old-photo', 0, 79, 30, 21]],
    inn: [
      a ? 'tony-bedroom-empty' : 'sealed-pillow',
      a ? [s.crash ? 'milk' : 'cup', 49, 49, 13, 22] : ['cup', 84, 36, 11, 17],
      a ? ['tony-pillow', 8, 27, 40, 50] : ['bed', 45, 39, 27, 21],
    ],
    lot: [
      s.crash ? 'willy-wall-crash' : 'willy-windshield',
      [s.crash ? 'willy-crash' : 'seat', 10, 17, 82, 75],
    ],
    field: [
      has(s, 'take') ? 'bagged-can' : 'backyard-rear-door',
      ['lil', 15, 20, 44, 70],
      has(s, 'take') ? ['canister', 41, 48, 24, 26] : ['drink', 61, 30, 14, 25],
    ],
    well: ['living-room-fireplace', ['jam', 72, 36, 20, 32], ['port', 4, 9, 40, 45]],
    pier: [a && s.crash ? 'hospital-visit' : 'hospital-waiting', [a && s.crash ? 'miko-testimony' : 'quiet', 14, 10, 72, 81]],
    base: [
      safe ? 'police-staircase-cordon' : 'arthur-dead',
      [a ? 'hand' : 'handB', 54, 10, 21, 29],
      ['arthur-phone', 52, 53, 26, 28],
      [safe ? 'detail' : a ? 'autopsy' : 'time', 8, 10, 44, 64],
    ],
    room: [
      'band-shared-bedroom',
      ['key', 12, 58, 64, 41],
      [w ? 'ring' : a ? (s.crash ? 'danzai-testimony' : 'denial') : safe ? 'steps' : 'strip', 19, 9, 67, 47],
    ],
    lounge: [
      'upstairs-wake-up',
      [w ? 'tape' : s.route === 'T' ? 'voice' : 'pond', 60, 55, 26, 30],
      ['bedroom-shoe', 0, 65, 38, 34],
    ],
  };
}
export const siteLabel = (id) =>
  ({ well: 'lounge', pier: 'ward', house: 'landing', field: 'yardSite', lounge: 'loft', room: 'shared' })[
    id
  ] || id;
export function collect(prev, id, place) {
  if (prev.phase === 'end') return prev;
  const s = {
    ...prev,
    place,
    label: id,
    art: sites(prev)[place][0],
    options: [],
    clues: [...prev.clues, id],
  };
  const canonical = s.route === 'A' && s.crash;
  const events = {
    cup: has(s, 'call') ? ['note'] : [],
    milk: canonical ? ['milk'] : has(s, 'call') ? ['note'] : [],
    'willy-crash': ['willy-crash'],
    'miko-testimony': ['hospital-arrival', 'hospital-followup', 'hospital-aftermath'],
    'danzai-testimony': canonical ? ['danzai-testimony'] : [],
    lil: has(s, 'smoke') ? ['ask'] : [],
    autopsy: ['inspect-clip'],
    jam: ['jammer'],
    voice: has(s, 'deck') ? ['deck1'] : [],
  };
  s.script = lines(...(events[id] || []));
  s.script.push({ entry: id });
  if (s.bay && id === 'trace') s.options = ['askTape', 'askPage'];
  return s;
}
export function comparisons(s) {
  if (s.phase === 'end') return [];
  if (s.bay) return bayRules(s);
  const rules = [
    ['wire', 'jam', 'echoes'],
    ['photo', s.route === 'A' ? 'hand' : 'handB', 'tie-clip', 'compare-clip'],
    ['key', 'arthur-phone', 'fraud', 'review-extortion'],
    ['port', 'wire', 'vow'],
    [has(s, 'take') ? 'canister' : 'drink', s.route === 'A' && s.crash ? 'milk' : 'cup', 'drink-analysis'],
  ];
  if (s.route === 'A')
    rules.push(
      ['hand', 'photo', 'feather', 'review-feather'],
      ...['key', 'fraud', 'jam'].map((context) => [
        s.crash ? 'willy-crash' : 'seat',
        context,
        'carcheck',
        s.crash ? 'review-vehicle' : 'unfit',
      ]),
    );
  if (s.route === 'W') rules.push(['ring', 'handB', 'print']);
  if (s.route === 'T') rules.push(['strip', 'voice', 'fiber']);
  if (s.route === 'safe') rules.push(['detail', 'fraud', 'file', 'R:dec']);
  return rules;
}
export function compare(s, pair) {
  if (pair.length !== 2 || !pair.every((k) => s.clues.includes(k))) return null;
  const found = comparisons(s).filter(
    ([a, b, out]) => pair.includes(a) && pair.includes(b) && !s.clues.includes(out),
  );
  if (!found.length) return null;
  return {
    ...s,
    label: found[0][2],
    art: 'police-staircase-cordon',
    clues: [...s.clues, ...found.map((r) => r[2])],
    script: found.flatMap(([, , entry, ...events]) => [...lines(...events), { entry }]),
  };
}
export const proofs = { A: ['feather', 'autopsy'], W: ['print', 'tape'], T: ['fiber', 'vow'] };
export function finish(s, who, pair, archive) {
  if (s.phase === 'end') return s;
  if (s.bay) return bayEnding(s, who, pair);
  if (Array.isArray(who)) who = who.length === 1 ? who[0] : null;
  const all = (...ids) => ids.every((id) => s.clues.includes(id));
  let ending,
    script,
    art = 'police-staircase-cordon';
  if (s.route === 'safe') {
    const full =
      !s.crash && all('file', 'vow', 'echoes') && ['adam', 'will', 'tony'].every((k) => archive.includes(k));
    ending = full ? 'truth' : s.crash ? 'half' : 'safe';
    script = full ? ['truth1', 'truth2', 'T:truth3', 'truth4', 'truth5'] : [ending + 'D'];
    art = 'hilltop-sunset';
  } else if (who !== s.route) {
    ending = 'unsolved';
    script = ['wrong'];
  } else if (
    !proofs[who].every((k) => pair.includes(k)) ||
    !all(...proofs[who]) ||
    (who === 'A' &&
      !all(
        'fraud',
        'tony-pillow',
        'carcheck',
        'drink-analysis',
        s.crash ? 'danzai-testimony' : 'denial',
        ...(s.crash ? ['miko-testimony'] : []),
      )) ||
    (who === 'W' && !all('time', 'fraud')) ||
    (who === 'T' && !all('time'))
  ) {
    ending = 'thin';
    script = ['thinD'];
  } else if (who === 'A') {
    ending = s.crash ? 'adam' : 'adam2';
    art = 'rehearsal-confrontation';
    script = s.crash
      ? [
          'fall-reconstruction',
          'rehearsal-arrival',
          'confrontation',
          'final-reconstruction',
          'arrest',
          'sunset',
          'kat-miko-private',
        ]
      : ['adam2D', 'final-reconstruction'];
  } else if (who === 'W') {
    ending = 'will';
    script = ['W:will1', 'L:will2', 'will3', 'will4'];
  } else {
    ending = 'tony';
    script = ['T:tony1', 'T:tony2', 'tony3', 'T:tony4'];
  }
  return { ...s, phase: 'end', label: ending, art: finaleArt[ending] || art, script: lines(...script), options: [] };
}

// The recording determines the conflict. The delivery decision determines who is exposed.
// The third element is the witness whose words the player can test against the tape.
export const tapes = {
  one: ['sendL', 'sendW'],
  two: ['sendT', 'sendR'],
  three: ['sendA', 'sendX'],
  four: ['sendK', 'sendM'],
};
export const outcomes = {
  L: ['W', 'I', 'T'],
  W: ['L', 'W', 'I'],
  T: ['I', 'T', 'M'],
  R: ['T', 'R', 'I'],
  A: ['R', 'A', 'T'],
  X: ['A', 'L', 'I'],
  K: ['M', 'K', 'L'],
  M: ['K', 'M', 'T'],
};
export const suspects = Object.keys(speakers);
export const delay = { one: 14, two: 28, three: 35, four: 42 };
export function tune(s, track, offset) {
  if (!s.mixer || delay[track] !== offset) return null;
  const speaker = { one: 'L', two: 'T', three: 'L', four: 'L' }[track];
  return {
    ...s,
    mixer: false,
    art: 'party-locke-lili-couch',
    label: track,
    options: tapes[track],
    script: lines(
      track + '0',
      ...(track === 'one'
        ? [track + '1', 'L:one2']
        : track === 'three'
          ? ['L:three1', 'A:three2']
          : [speaker + ':' + track + '1', track + '2']),
    ),
  };
}
function divergence(s, code) {
  const [killer, victim] = outcomes[code];
  if (victim === 'L') {
    return {
      ...s,
      phase: 'end',
      label: 'bayXEnd',
      bay: code,
      victim,
      culprits: [killer],
      art: finaleArt.bayXEnd,
      options: [],
      script: lines('bayXScene', 'shardX', 'A:lastVoice', 'lastSound'),
    };
  }
  const accomplice = code === 'W' && has(s, 'sit') ? 'M' : code === 'A' && has(s, 'drive') ? 'W' : null;
  const culprits = accomplice ? [killer, accomplice] : [killer];
  return {
    ...s,
    phase: 'dawn',
    route: 'bay',
    bay: code,
    victim,
    culprits,
    art: discoveryArt[code],
    script: lines('otherFall', code === 'R' ? 'otherR' : 'otherSave', 'bay' + code + 'Scene'),
  };
}
function baySites(s) {
  const k = 'bay' + s.bay;
  const [first, second, third, fourth] = {
    L: ['field', 'hall', 'lounge', 'house'],
    W: ['lot', 'hall', 'lounge', 'house'],
    T: ['field', 'room', 'inn', 'house'],
    R: ['house', 'inn', 'room', 'hall'],
    A: ['hall', 'pier', 'room', 'lounge'],
    K: ['pier', 'room', 'inn', 'lounge'],
    M: ['field', 'pier', 'lot', 'inn'],
  }[s.bay];
  const locations = {
    fieldAfter: ['backyard-rear-door', ['fieldTrail', 75, 34, 25, 62]],
    girls: ['miko-lili-shared-bedroom', ['miko-injury-record', 49, 58, 24, 32]],
    house: ['upstairs-hallway', ['glass', 20, 50, 21, 27]],
    hall: ['equipment-case', ['lamp', 0, 14, 30, 54]],
    inn: ['tony-bedroom-empty', ['list', 10, 30, 34, 47]],
    lot: [s.bay === 'W' ? 'parking-steps' : 'villa-keys', ['stub', 0, 14, 33, 66]],
    field: [({L:'folded-glasses',T:'torn-slip',M:'carbon-copy'})[s.bay] || 'backyard-rear-door-awake', ['trace', 5, 12, 36, 70]],
    well: ['living-room-fireplace', ['acid', 70, 35, 26, 42]],
    pier: ['hospital-records', ['badge', 3, 44, 38, 41]],
    room: ['band-shared-bedroom', ['old-photo', 9, 19, 25, 62]],
    lounge: ['upstairs-wake-up', ['wire', 60, 54, 27, 30]],
    base: ['police-staircase-cordon', ['photo', 7, 17, 71, 65]],
  };
  for (const [index, id] of [first, second, third, fourth].entries()) {
    locations[id].push([k + 'ABCD'[index], id === 'lounge' ? 7 : 45, 18, 45, 65]);
  }
  return locations;
}
function bayRules(s) {
  const k = 'bay' + s.bay;
  const voices = {
    L: ['', 'T:'],
    W: ['', 'I:'],
    T: ['I:', ''],
    R: ['T:', ''],
    A: ['T:', 'T:'],
    K: ['', 'M:'],
    M: ['', 'T:'],
  };
  const interview = voices[s.bay].map((voice, i) => voice + 'check' + s.bay + (i + 1));
  return [
    [k + 'A', k + 'B', k + 'First', ...interview],
    [k + 'C', k + 'D', k + 'Second'],
    ...(s.culprits.length === 2 ? [['trace', 'hear', 'duet', 'duoVoice' + s.culprits[1]]] : []),
  ];
}
function bayEnding(s, accused, pair) {
  const k = 'bay' + s.bay;
  const both = s.culprits.length === 2;
  const right = s.culprits.every((id) => accused.includes(id)) && accused.length === s.culprits.length;
  const supported = ['First', 'Second'].every((id) => pair.includes(k + id) && s.clues.includes(k + id));
  const missing = both && accused.length === 1 && s.culprits.includes(accused[0]);
  const ending = missing
    ? 'short'
    : !right || !supported || (both && !s.clues.includes('duet'))
      ? 'echoFail'
      : both
        ? 'joint' + s.culprits[1]
        : k + 'End';
  const solved = ending === k + 'End' || ending.startsWith('joint');
  return {
    ...s,
    phase: 'end',
    label: ending,
    art: finaleArt[ending],
    options: [],
    script: solved
      ? lines(
          k + 'Exit',
          ...(both ? [ending + '1', s.culprits[1] + ':' + ending + '2'] : []),
          k + 'Post',
          'shard' + s.bay,
        )
      : lines(ending + 'D'),
  };
}

export function fragments(archive) {
  return Object.keys(outcomes).filter(
    (id) =>
      archive.includes('bay' + id + 'End') ||
      (id === 'W' && archive.includes('jointM')) ||
      (id === 'A' && archive.includes('jointW')),
  );
}
export function chorus(s, archive) {
  if (!s.mixer || fragments(archive).length !== 8) return null;
  return {
    ...s,
    mixer: false,
    label: 'chorus',
    phase: 'end',
    art: finaleArt.chorus,
    script: lines(
      'choir0',
      'choir1',
      'T:choir2',
      'I:choir3',
      'choir4',
      'L:choir5',
      'K:choir6',
      'K:choir7',
      'choir8',
      'T:choir9',
      'choir10',
      'choir11',
      'choir12',
    ),
  };
}

// Older charts allowed a second investigator after Locke's death. Collapse only
// that subtree, retaining sibling routes and their parent links.
export function migrateLockeDeath(book) {
  if (!book.nodes.some((n) => n.state.bay === 'X' && n.state.label === 'sendX')) return book;
  const nodes = [],
    indices = [];
  book.nodes.forEach(({ parent, state, ...rest }, i) => {
    const nextParent = parent < 0 ? -1 : indices[parent];
    if (state.bay === 'X') {
      if (state.label === 'sendX') {
        indices[i] = nodes.length;
        nodes.push({ parent: nextParent, state: decide(nodes[nextParent].state, 'sendX'), completed: true });
      } else indices[i] = nextParent;
    } else {
      indices[i] = nodes.length;
      nodes.push({ parent: nextParent, state, ...rest });
    }
  });
  const at = indices[book.at];
  const result = { ...book, nodes, at };
  if (nodes[at].state.bay === 'X') {
    result.line = nodes[at].state.script.length;
    result.site = null;
  }
  return result;
}
