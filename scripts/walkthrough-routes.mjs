// Independent inputs and expected results for the browser walkthrough.
// Each search pairs a location with the entry that must be found there.
const fraud = ['key', 'arthur-phone'];
const common = [
  ['room', 'key'],
  ['base', 'arthur-phone'],
];
const routes = [];
function add(end, visits, choices, search = [], pairs = [], who = [], proof = [], track) {
  routes.push({ end, visits, choices, search, pairs, who, proof, track });
}
const save = ['sit', 'keys', 'call'];
add('safe', save, ['fridge', 'stairs']);
add('half', ['sit', 'keep', 'listen'], ['fridge', 'stairs']);
for (const parked of [false, true]) {
  const visits = parked ? ['keys', 'free', 'deck'] : ['free', 'keep', 'listen'];
  const drink = parked ? 'canister' : 'drink';
  const cup = parked ? 'cup' : 'milk';
  const car = parked ? 'seat' : 'willy-crash';
  const search = [
    ...common,
    ['base', 'hand'],
    ['base', 'autopsy'],
    ['room', parked ? 'denial' : 'danzai-testimony'],
    ['hall', 'photo'],
    ['inn', 'tony-pillow'],
    ['inn', cup],
    ['field', drink],
    ['lot', car],
  ];
  if (!parked) search.push(['pier', 'miko-testimony']);
  add(
    parked ? 'adam2' : 'adam',
    visits,
    [parked ? 'take' : 'fridge'],
    search,
    [fraud, ['hand', 'photo'], [drink, cup], [car, 'key']],
    ['A'],
    ['feather', 'autopsy'],
  );
}
add(
  'will',
  ['hold', 'space', 'listen'],
  ['fridge'],
  [...common, ['room', 'ring'], ['base', 'handB'], ['base', 'time'], ['lounge', 'tape']],
  [fraud, ['ring', 'handB']],
  ['W'],
  ['print', 'tape'],
);
add(
  'tony',
  ['give', 'hold', 'sit'],
  ['fridge', 'yard'],
  [
    ['base', 'time'],
    ['well', 'port'],
    ['house', 'wire'],
    ['room', 'strip'],
    ['lounge', 'voice'],
  ],
  [
    ['strip', 'voice'],
    ['port', 'wire'],
  ],
  ['T'],
  ['fiber', 'vow'],
);
add(
  'truth',
  save,
  ['fridge', 'stairs'],
  [...common, ['base', 'detail'], ['house', 'wire'], ['well', 'port'], ['well', 'jam']],
  [fraud, ['detail', 'fraud'], ['port', 'wire'], ['wire', 'jam']],
);
for (const [who, end] of [
  ['I', 'unsolved'],
  ['A', 'thin'],
])
  add(
    end,
    ['free', 'keep', 'listen'],
    ['take'],
    [
      ['base', 'autopsy'],
      ['hall', 'photo'],
    ],
    [],
    [who],
    ['photo', 'autopsy'],
  );
const desk = ['feed', 'keep', 'listen'];
function recording(code, track, places, who, end = 'bay' + code + 'End', visits = desk, witness) {
  const k = 'bay' + code;
  const search = places.map((place, i) => [place, k + 'ABCD'[i]]);
  const proof = [k + 'First', k + 'Second'];
  const pairs = places.length
    ? [
        [k + 'A', k + 'B'],
        [k + 'C', k + 'D'],
      ]
    : [];
  if (witness) {
    search.push(['field', 'trace', witness]);
    if (witness === 'askTape') pairs.push(['trace', 'hear']);
  }
  add(end, visits, ['send' + code], search, pairs, who, who.length ? proof : [], track);
}
const cuffs = ['one', 14],
  fee = ['two', 28],
  iou = ['three', 35],
  chart = ['four', 42];
const w = ['lot', 'hall', 'lounge', 'house'],
  a = ['hall', 'pier', 'room', 'lounge'];
recording('L', cuffs, ['field', 'hall', 'lounge', 'house'], ['W']);
recording('W', cuffs, w, ['L']);
recording('T', fee, ['field', 'room', 'inn', 'house'], ['I']);
recording('R', fee, ['house', 'inn', 'room', 'hall'], ['T']);
recording('A', iou, a, ['R']);
recording('X', iou, [], []);
recording('K', chart, ['pier', 'room', 'inn', 'lounge'], ['M']);
recording('M', chart, ['field', 'pier', 'lot', 'inn'], ['K']);
add('chorus', desk, ['chorus']);
recording('W', cuffs, w, ['L', 'M'], 'jointM', ['feed', 'keep', 'sit'], 'askTape');
recording('A', iou, a, ['R', 'W'], 'jointW', ['feed', 'keep', 'drive'], 'askTape');
recording('W', cuffs, w, ['L'], 'short', ['feed', 'keep', 'sit'], 'askTape');
recording('A', iou, a, ['R', 'W'], 'echoFail', ['feed', 'keep', 'drive'], 'askPage');
export default routes;
