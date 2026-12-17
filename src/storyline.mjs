import { clues, dialogues, scenes, sodaChoices, lineFor } from './content.mjs?v=magnifier-clues-1';

// Only playable content belongs here. Authoring-canvas proposals are deliberately separate.
const chapter = (id, row, title, dialogueIds, extra = {}) => ({ id, row, column: 1, title, dialogueIds, ...extra });
const implementedNodes = [
  chapter('wake', 0, '庆功宴后醒来', ['opening']),
  chapter('backstage', 1, '回想演出后台', ['opening-backstage']),
  chapter('party', 2, '庆功宴上的交谈', ['party-soda']),
  chapter('hallway', 3, '照亮楼梯与走廊', ['opening-return', 'phone'], { sceneIds: ['landing'] }),
  chapter('body', 4, '楼梯下的发现', ['discovery', 'examination', 'hand']),
  chapter('phone', 4, '查看亚瑟的手机', [], { column: 3, optional: true, clueIds: ['arthur-phone'] }),
  chapter('tony', 5, '叫醒托尼并询问', ['tony-arrival', 'wake-tony', 'milk']),
  chapter('pillow', 6, '托尼的睡前回忆', ['pillow-observation'], { sceneIds: ['tony-memory'], clueIds: ['tony-pillow'] }),
  chapter('backyard', 7, '后门与庭院的证词', ['backdoor', 'lili-discovery', 'lili-testimony', 'drink', 'yard-report', 'yard-return']),
  chapter('search', 8, '搜查房间与停车处', [], { sceneIds: ['bedroom-hall', 'tony-car', 'tony-tire-tracks', 'band-bedroom', 'miko-lili-bedroom'] }),
  chapter('car', 9, '检查停车处', [], { column: 0, sceneIds: ['tony-car', 'tony-tire-tracks'] }),
  chapter('shared-room', 9, '检查三人的房间', ['band-room-entry'], { sceneIds: ['band-bedroom'], clueIds: ['bedroom-shoe'] }),
  chapter('miko-room', 9, '检查小柔与小莉的房间', ['girls-room-entry'], { column: 2, sceneIds: ['miko-lili-bedroom'], clueIds: ['miko-pill-box', 'miko-diagnosis-prescription', 'miko-injury-record', 'miko-pregnancy-test'] }),
  chapter('rescue', 10, '玉米地里的求救', ['danzai-return', 'cornfield'], { sceneIds: ['cornfield'] }),
  chapter('jammer-search', 11, '寻找屏蔽器', [], { flag: 'searchingJammer' }),
  chapter('signal', 12, '找到设备并恢复通讯', ['jammer', 'call-police']),
  chapter('witness', 13, '询问蛋仔的经过', ['danzai-arrival', 'danzai-testimony']),
  chapter('police', 14, '警方抵达与检查', ['police-arrival', 'inspect-clip', 'ask-tony-photo']),
  chapter('photo', 15, '核对当晚的合照', ['compare-clip'], { sceneIds: ['group-photo'] }),
  chapter('old-photo', 15, '翻看去年夏天的合照', [], { column: 3, optional: true, sceneIds: ['old-photo'], clueIds: ['old-photo'] }),
  chapter('news', 16, '新的调查结果', ['willy-crash']),
  chapter('hospital', 17, '医院里的交谈', ['hospital-arrival', 'hospital-followup', 'hospital-aftermath', 'miko-memory']),
  chapter('message', 17, '阅读小柔的短信', ['miko-text'], { column: 3, optional: true, clueIds: ['miko-text'] }),
  chapter('theory', 18, '核对证词与现场', ['police-conclusion', 'fall-reconstruction']),
  chapter('review', 19, '重新调查，顺序自选', [], { sceneIds: ['review'] }),
  chapter('review-drinks', 20, '复查饮料与尸检', ['review-drinks'], { column: 0, review: true }),
  chapter('review-vehicle', 20, '复查威利的车', ['review-vehicle'], { review: true }),
  chapter('review-extortion', 20, '警方发现的内幕', ['review-extortion'], { column: 2, review: true }),
  chapter('review-feather', 20, '复查指甲里的黑色碎屑', ['review-feather'], { column: 3, review: true }),
  chapter('accuse', 21, '指认蛋仔', ['solve-success', 'rehearsal-arrival']),
  chapter('confrontation', 22, '排练室的质询', ['confrontation']),
  chapter('reconstruction', 23, '还原作案经过', ['final-reconstruction']),
  chapter('arrest', 24, '警方带走蛋仔', ['arrest']),
  chapter('sunset', 25, '山坡上的日落', ['sunset']),
  chapter('private', 26, '回到医院之后', ['kat-miko-private']),
  chapter('ending', 27, '故事结束', [], { ending: true }),
];

// Investigations are details of a chapter, never alternative story routes.
const detailParents = {
  phone: 'body', car: 'search', 'shared-room': 'search', 'miko-room': 'search',
  'old-photo': 'photo', message: 'hospital', 'review-drinks': 'review',
  'review-vehicle': 'review', 'review-extortion': 'review', 'review-feather': 'review',
};
const mainNodes = implementedNodes.filter(node => !detailParents[node.id]).map((node, row) => {
  const details = implementedNodes.filter(detail => detailParents[detail.id] === node.id);
  return { ...node, row, thumbnailIndex: row, column: 0, details,
    dialogueIds: [...node.dialogueIds, ...details.flatMap(detail => detail.dialogueIds)] };
});
const sodaFork = [
  { id: 'soda-lili', row: 3, column: 0, lane: 'upper', title: sodaChoices[0].label,
    dialogueIds: ['party-soda-taken'], details: [], choiceId: 'lili', thumbnail: 'party-soda-closeup.jpg', chapter: 0 },
  { id: 'soda-fridge', row: 3, column: 0, lane: 'lower', title: sodaChoices[1].label,
    dialogueIds: ['party-soda-fridge', 'opening-memory'], details: [], choiceId: 'fridge', thumbnail: 'party-locke-lili-couch.jpg', chapter: 0 },
];
export const storylineNodes = mainNodes.flatMap(node => node.id === 'party' ? [node, ...sodaFork] :
  [{ ...node, row: node.row >= 3 ? node.row + 1 : node.row }]);
export const storylineEdges = mainNodes.slice(1).flatMap((node, index) => node.id === 'hallway' ?
  [['party', 'soda-lili'], ['party', 'soda-fridge'], ['soda-fridge', 'hallway']] : [[mainNodes[index].id, node.id]]);

// The two investigations share the opening, but different evidence and endings.
const awakeChapter = (id, title, image, ...ids) => ({
  id, title, thumbnail: image + '.jpg', dialogueIds: ids.map(key => 'awake-' + key), details: [], column: 0,
});
const shared = id => storylineNodes.find(node => node.id === id);
const awakeRows = [
  [awakeChapter('gear', '搬运器材', 'gear-unloading', 'load')],
  [awakeChapter('talkAdam', '和蛋仔聊返场', 'gear-unloading', 'talkAdam'),
   awakeChapter('talkMiko', '帮小柔收线', 'gear-unloading', 'talkMiko')],
  [{ ...shared('hallway'), dialogueIds: ['opening-memory', ...shared('hallway').dialogueIds] }],
  [{ ...shared('body'), dialogueIds: ['discovery', 'examination', 'awake-silver'] }],
  [shared('tony')], [shared('pillow')],
  [{ ...awakeChapter('backyard', '清醒的小莉', 'lili-awake-encounter'),
    dialogueIds: ['awake-doorAwake', 'awake-casePocket', 'yard-report', 'yard-return'] }],
  [shared('search')],
  [awakeChapter('rescue', '屋后求救', 'miko-behind-house', 'edgeReturn', 'edgeFind', 'trail', 'urgency')],
  [shared('jammer-search')], [shared('signal')],
  [{...awakeChapter('witness', '核对消息时间', 'backyard-rear-door-awake', 'solo', 'meet', 'messageTime'),
    dialogueIds: ['danzai-arrival', 'awake-solo', 'awake-meet', 'awake-messageTime']}],
  [awakeChapter('rescued', '等待救护车', 'ambulance', 'rescued'),
   awakeChapter('lost', '等待救护车', 'kate-call', 'lost')],
  [{ ...shared('police'), dialogueIds: ['inspect-clip', 'ask-tony-photo'] }], [shared('photo')],
  [awakeChapter('cliff', '山路事故', 'mountain-search', 'cliff'),
   awakeChapter('custody', '警方扣押的手机', 'willy-custody', 'custody')],
  [awakeChapter('visitMiko', '病床旁的谈话', 'bedside-locke', 'visitMiko'),
   awakeChapter('lastNote', '未发送的语音', 'voice-memo', 'lastNote')],
  [awakeChapter('findings', '核对案卷', 'twin-tracks', 'lab', 'tracks', 'seam', 'carSolo', 'carMeet')],
  [awakeChapter('question', '询问小莉', 'lili-question', 'question', 'admitSolo', 'admitMeet', 'admit')],
  [awakeChapter('onlyMiko', '窗边的椅子', 'bedside-locke', 'onlyMiko'),
   awakeChapter('bothLive', '一罐新汽水', 'bedside-soda', 'bothLive'),
   awakeChapter('bothGone', '最后一趟器材', 'last-load', 'bothGone'),
   awakeChapter('onlyWilly', '追悼会后', 'miko-memorial', 'onlyWilly')],
];
export const awakeNodes = [
  ...storylineNodes.filter(node => node.row <= 3).map(node => node.id === 'soda-fridge'
    ? {...node, dialogueIds: ['party-soda-fridge']} : node),
  ...awakeRows.flatMap((row, i) => row.map((node, j) => ({
    ...node, row: i + 4, chapter: Math.min(5, 1 + Math.floor(i / 4)),
    lane: row.length === 4 ? 'end' + j : row.length === 2 ? ['upper','lower'][j] : null,
    ending: row.length === 4,
  }))),
];
const awakeEdges = [['wake','backstage'], ['backstage','party'], ['party','soda-lili'], ['party','soda-fridge']];
for (const [i, row] of awakeRows.entries()) {
  const previous = i ? awakeRows[i - 1] : [shared('soda-lili')];
  for (const from of previous) for (const to of row) awakeEdges.push([from.id, to.id]);
}

const chapterStarts = [0, 4, 8, 12, 16, 20];
export const storylineChapters = ['序幕', '发现', '搜查', '警方调查', '证词', '余波'];
const thumbnails = [
  'upstairs-wake-up.jpg', 'opening-backstage.jpg', 'party-locke-lili-couch.jpg', 'upstairs-hallway.jpg',
  'arthur-dead.jpg', 'tony-bedroom.jpg', 'tony-before-sleep-extra-pillow.jpg', 'lili-backdoor.jpg',
  'band-shared-bedroom.jpg', 'miko-cornfield.jpg', 'living-room-fireplace.jpg', 'fireplace-jammer-closeup.jpg',
  'backyard-rear-door.jpg', 'police-staircase-cordon.jpg', 'band-group-photo.jpg', 'willy-wall-crash.jpg',
  'hospital-visit.jpg', 'upstairs-hallway.jpg', 'police-staircase-cordon.jpg', 'rehearsal-confrontation.jpg',
  'rehearsal-confrontation.jpg', 'staircase-final-reconstruction.jpg', 'adam-custody.jpg',
  'hilltop-sunset.jpg', 'hospital-kat-miko.jpg', 'hilltop-sunset.jpg',
];

// The two calls share a setup. Even the lane on the chart gives away the
// result, so the fork opens only when the doctor speaks.
const pendingCall = dialogue => dialogue?.line === 0 &&
  ['awake-rescued', 'awake-lost'].includes(dialogue.id);
const dialogueLabels = new Map();
for (const [id, rows] of Object.entries(dialogues)) rows.forEach(([speaker, text], line) => {
  if (pendingCall({ id, line })) return;
  for (const clueIds of [[], ['old-photo']]) {
    const variant = lineFor({ dialogue: { id, line }, clues: clueIds })[1];
    const label = speaker ? `${speaker}：「${variant}」` : variant;
    const ids = dialogueLabels.get(label) ?? new Set();
    ids.add(id);
    dialogueLabels.set(label, ids);
  }
});

function factsFrom(game, includeArchive = true) {
  const states = includeArchive ? [game.progress, ...(game.past ?? []), ...(game.future ?? []),
    ...(game.history ?? []).map(row => row.checkpoint).filter(Boolean)] : [game.progress];
  const facts = { dialogues: new Set(), scenes: new Set(), clues: new Set(), flags: new Set(), finished: false, sodaChoices: new Set() };
  for (const state of states) {
    if (!state) continue;
    if (state.dialogue && !pendingCall(state.dialogue)) facts.dialogues.add(state.dialogue.id);
    facts.scenes.add(state.visiting ?? state.scene);
    for (const id of state.clues ?? []) facts.clues.add(id);
    for (const id of state.reviewedGroups ?? []) facts.dialogues.add(id);
    if (state.sodaChoice) facts.sodaChoices.add(state.sodaChoice);
    if (state.searchingJammer) facts.flags.add('searchingJammer');
    facts.finished ||= state.finished === true;
  }
  if (includeArchive) for (const row of game.history ?? []) {
    const ids = dialogueLabels.get(row.label);
    if (ids?.size === 1) facts.dialogues.add([...ids][0]);
    for (const id of Object.keys(clues)) {
      if (row.label === `已记录 · ${clues[id].label}` || row.label === `已记录：${clues[id].label}`) facts.clues.add(id);
    }
    for (const scene of Object.keys(scenes)) {
      const room = scenes[scene];
      if ([room.label, `前往 · ${scenes[scene].label}`, `已检查 · ${room.label}`].includes(row.label)) facts.scenes.add(scene);
    }
    if (row.label === '关闭屏蔽器，手机恢复信号') facts.flags.add('searchingJammer');
    if (row.label === '剧情结束') facts.finished = true;
  }
  return facts;
}
const reached = (node, facts) => node.dialogueIds.some(id => facts.dialogues.has(id)) ||
  node.sceneIds?.some(id => facts.scenes.has(id)) || node.clueIds?.some(id => facts.clues.has(id)) ||
  (node.flag && facts.flags.has(node.flag)) || (node.ending && facts.finished);

function currentId(progress) {
  if (progress.finished) {
    if (!progress.liliAwake) return 'ending';
    if (progress.mikoSaved) return progress.gearTalk === 'adam' ? 'onlyMiko' : 'bothLive';
    return progress.gearTalk === 'adam' ? 'bothGone' : 'onlyWilly';
  }
  if (progress.scene === 'party' && progress.partyRoutePaused) return 'soda-lili';
  if (pendingCall(progress.dialogue)) return 'witness';
  // Scouting a location does not advance the chapter taking place there.
  if (progress.visiting && !progress.searchingJammer && !progress.dialogue)
    return currentId({ ...progress, visiting: undefined });
  const dialogue = progress.dialogue?.id;
  const exact = (progress.liliAwake ? awakeNodes : storylineNodes).find(node => node.dialogueIds.includes(dialogue));
  if (exact) return exact.id;
  const location = progress.visiting ?? progress.scene;
  if (progress.searchingJammer) {
    if (progress.policeCalled) return 'signal';
    return progress.jammer === 'found' ? 'signal' : 'jammer-search';
  }
  if (progress.liliAwake) {
    if (location === 'yard') return progress.danzaiReturned ? 'rescue' : 'search';
    if (location === 'awakeDoor') return 'backyard';
    if (location === 'edge') return 'rescue';
    if (location === 'gear' || location === 'findings') return location;
  }
  if (location === 'yard') return progress.danzaiReturned ? 'rescue' : progress.clues.includes('drink') ? 'search' : 'backyard';
  const ids = { party: 'party', wake: 'hallway', landing: 'hallway', arthur: 'body', tony: 'tony', 'tony-memory': 'pillow',
    lili: 'backyard', 'bedroom-hall': 'search', 'band-bedroom': 'shared-room', 'miko-lili-bedroom': 'miko-room',
    'tony-car': 'car', 'tony-tire-tracks': 'car', cornfield: 'rescue', 'danzai-statement': 'witness',
    police: 'police', 'clip-detail': 'police', 'group-photo': 'photo', 'old-photo': 'old-photo',
    'willy-crash': 'news', hospital: 'hospital', 'police-conclusion': 'theory', 'fall-reconstruction': 'theory',
    review: 'review', rehearsal: 'confrontation', 'final-reconstruction': 'reconstruction', sunset: 'sunset', 'hospital-ending': 'private' };
  return ids[location] ?? null;
}

// Some chapters start with a report before Locke sees the scene himself.
function preview(node, known, awake) {
  const original = node.thumbnail ?? thumbnails[node.thumbnailIndex];
  const frame = (image, title = node.title) => ({ image, title });
  switch (node.id) {
    case 'backyard':
      if (!awake && !known.dialogues.has('lili-discovery') && !known.scenes.has('lili'))
        return frame('backyard-rear-door.jpg');
      break;
    case 'rescue':
      if (!known.scenes.has(awake ? 'edge' : 'cornfield') &&
          !known.dialogues.has(awake ? 'awake-edgeFind' : 'cornfield'))
        return frame(awake ? 'adam-return.jpg' : 'backyard-rear-door.jpg', scenes.yard.label);
      break;
    case 'hospital':
      if (!known.dialogues.has('hospital-followup')) return frame('hospital-waiting.jpg');
      break;
    case 'search':
      if (!known.scenes.has('band-bedroom')) return frame('upstairs-hallway.jpg');
      break;
    case 'findings':
      if (!known.dialogues.has('awake-tracks')) return frame('police-staircase-cordon.jpg');
      break;
    case 'reconstruction':
      if (!known.dialogues.has('arrest')) return frame('upstairs-hallway.jpg');
      break;
    case 'bothLive':
      if (!known.finished) return frame('bedside-locke.jpg', scenes.bedside.label);
      break;
  }
  return frame(original);
}

export function storylineFor(game) {
  const known = factsFrom(game);
  const present = factsFrom(game, false);
  const location = currentId(game.progress);
  const active = detailParents[location] ?? location;
  const awake = game.progress.liliAwake;
  const nodes = (awake ? awakeNodes : storylineNodes).map(node => {
    const unlocked = Boolean((node.choiceId && known.sodaChoices.has(node.choiceId)) || (awake && node.ending ? node.dialogueIds.some(id => known.dialogues.has(id)) : reached(node, known)) || node.details.some(detail => reached(detail, known)) || node.id === active);
    const checkpointIndex = unlocked ? (game.history ?? []).findIndex(row => node.dialogueIds.includes(row.checkpoint?.dialogue?.id)) : -1;
    // The returned model contains no titles or descriptions for undiscovered nodes.
    return { id: node.id, row: node.row, column: node.column, lane: node.lane ?? null, unlocked, current: node.id === active,
      ...(unlocked ? preview(node, known, awake) : { title: null, image: null }),
      chapter: node.chapter ?? chapterStarts.findLastIndex(start => node.thumbnailIndex >= start), optional: unlocked && Boolean(node.optional),
      choice: unlocked && Boolean(node.choiceId), paused: unlocked && Boolean(node.paused),
      chosen: Boolean(node.choiceId ? present.sodaChoices.has(node.choiceId) : node.optional && node.clueIds?.some(id => present.clues.has(id))), review: unlocked && Boolean(node.review),
      details: unlocked ? node.details.map(detail => {
        const revealed = Boolean(reached(detail, known));
        return { id: detail.id, title: revealed ? detail.title : null, unlocked: revealed,
          recorded: Boolean(detail.clueIds?.some(id => present.clues.has(id))) };
      }) : [],
      checkpointIndex, ending: unlocked && Boolean(node.ending) };
  });
  const byId = new Map(nodes.map(node => [node.id, node]));
  const edges = (awake ? awakeEdges : storylineEdges).map(([from, to]) => ({ from, to, unlocked: byId.get(from).unlocked && byId.get(to).unlocked }));
  return { nodes, edges, currentId: active, unlockedCount: nodes.filter(node => node.unlocked).length };
}
