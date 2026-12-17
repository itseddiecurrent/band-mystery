import { roomObservations, restoreHistoryLabel, characterProfileNames, clues, dialogues, jammerSearchRoutes, lineFor, nearbyScenes, purseHotspots, reviewGroups, scenes, sodaChoices, storyTransitions } from './content.mjs?v=party-choice-1';
import { magnifierClues, requiresMagnifier, validLensInspection } from './magnifier.mjs?v=magnifier-clues-1';
import { awakeReviews, canSolve } from './evidence_list.mjs';

export const bedrooms = ['band-bedroom', 'miko-lili-bedroom'];

export function canEnterCornfield(progress) {
  return progress.danzaiReturned === true;
}

export function canSearchBedrooms(progress) {
  return progress.scene === 'yard' && progress.clues.includes(progress.liliAwake ? 'awake-casePocket' : 'drink') && !canEnterCornfield(progress);
}

export function visitDestinations(progress) {
  const location = progress.visiting ?? progress.scene;
  if (progress.searchingJammer) return (jammerSearchRoutes[location] ?? []).filter(id => !progress.liliAwake || id !== 'cornfield');
  if (location === 'yard' && (!progress.tonyAwake || progress.scene === 'tony')) return ['tony'];
  if (progress.scene === 'tony') {
    if (location === 'tony') return ['landing', 'arthur', 'yard'];
    if (location === 'landing') return ['arthur', 'tony'];
  }
  return (nearbyScenes[location] ?? []).filter(scene => scene !== 'cornfield' || canEnterCornfield(progress));
}

export const SAVE_KEY = 'band-mystery.opening.v1';

function record(game, label) {
  game.history.push({ label });
}

function showLine(game) {
  const { id, line } = game.progress.dialogue;
  const [speaker, message] = lineFor(game.progress);
  record(game, speaker ? `${speaker}：「${message}」` : message);
}

function startDialogue(game, id, line = 0) {
  game.progress.dialogue = { id, line };
  game.history.push({
    label: `对话 · ${scenes[game.progress.scene].label}`,
    checkpoint: structuredClone(game.progress),
  });
  showLine(game);
}

function enter(game, scene) {
  game.progress.scene = scene;
  record(game, scenes[scene].label);
}

export function newGame() {
  const game = {
    version: 3,
    progress: { scene: 'wake', dialogue: null, clues: [], examined: false, finished: false },
    history: [],
    past: [],
    future: [],
  };
  enter(game, 'wake');
  startDialogue(game, 'opening');
  return game;
}

function collect(game, id) {
  game.progress.clues.push(id);
  record(game, `已记录 · ${clues[id].label}`);
}

export function timingRescue(p) {
  return Boolean(p?.liliAwake && p.searchingJammer && p.mikoSaved === undefined);
}

export function dispatch(game, action) {
  if (timingRescue(game.progress) && ['back','rewind','forward'].includes(action.type)) return { game };
  if (action.type === 'back' || (action.type === 'forward' && game.future.length)) {
    const backward = action.type === 'back';
    const source = backward ? 'past' : 'future';
    const destination = backward ? 'future' : 'past';
    if (!game[source].length) return { game };
    const next = structuredClone(game);
    next[destination].push(next.progress);
    next.progress = next[source].pop();
    return { game: next };
  }

  const result = applyAction(game, action.type === 'forward' ? { type: 'advance' } : action);
  if (result.game !== game) {
    result.game.past.push(structuredClone(game.progress));
    result.game.future = [];
  }
  return result;
}

// Walking may cross several navigation-only links. Apply them as one move,
// stopping at any story beat, without granting a clue or skipping dialogue.
function enterRoom(game, room) {
  const p = game.progress;
  const stay = { game };
  if (p.dialogue || p.finished || p.profilesPending || p.sodaChoicePending) return stay;
  const go = (type, scene) => applyAction(game, { type, scene });
  if (p.searchingJammer) {
    if (room === 'yard' && p.policeCalled && p.scene === 'yard') return go('danzai-statement');
    if (room === p.scene || !Object.hasOwn(jammerSearchRoutes, room) ||
        (p.liliAwake && room === 'cornfield')) return stay;
    const next = structuredClone(game);
    delete next.progress.visiting;
    enter(next, room);
    if (room === 'yard' && p.policeCalled) return applyAction(next, { type: 'danzai-statement' });
    const notice = room === 'tony' ? roomObservations.emptyTony : scenes[room].inspection ??
      (['fireplace', 'wake'].includes(room) ? roomObservations[room] : null);
    return notice ? { game: next, effect: { notice } } : { game: next };
  }
  if (room === 'arthur' && p.scene === 'landing' && p.clues.includes('glass')) {
    const start = structuredClone(game);
    delete start.progress.visiting;
    return applyAction(start, { type: 'stairs' });
  }
  if (room === 'arthur' && p.scene === 'arthur' && !p.examined) return go('body');
  if (room === 'tony' && p.scene === 'arthur' && p.examined &&
      p.clues.includes(p.liliAwake ? 'awake-silver' : 'hand')) {
    const start = structuredClone(game);
    delete start.progress.visiting;
    start.progress.wakeOnEntry = true;
    return applyAction(start, { type: 'tony' });
  }
  if (p.scene === 'tony' && (room === 'tony' || room === 'yard')) {
    const start = structuredClone(game);
    delete start.progress.visiting;
    if (room === 'yard') return p.clues.includes('milk') ? applyAction(start, { type: 'backdoor' }) : stay;
    if (!p.tonyAwake) return applyAction(start, { type: 'wake-tony' });
    if (!p.clues.includes('milk')) return applyAction(start, { type: 'milk' });
    return p.visiting ? { game: start } : stay;
  }
  if (room === 'cornfield' && p.scene === 'yard' && p.danzaiReturned) return go('cornfield');
  const fromCar = ['tony-car', 'tony-tire-tracks'].includes(p.scene);
  if (!canSearchBedrooms(p) && !bedrooms.includes(p.scene) && !fromCar && p.scene !== 'bedroom-hall') return stay;
  if (room === 'yard') {
    if (p.scene === 'yard') return stay;
    const start = bedrooms.includes(p.scene) ? go('return-bedroom-hall').game : game;
    return applyAction(start, { type: 'return-yard' });
  }
  // The front drive and the upstairs rooms connect without passing the back
  // door. Only an actual return to the yard can start the next encounter.
  if (room !== 'tony-car' && !bedrooms.includes(room)) return stay;
  const next = structuredClone(game);
  enter(next, room);
  if (bedrooms.includes(room) && !p.searchedBedrooms?.includes(room))
    startDialogue(next, room === 'band-bedroom' ? 'band-room-entry' : 'girls-room-entry');
  return { game: next };
}

function applyAction(game, action) {
  if (action.type === 'room-entry') return enterRoom(game, action.scene);
  const next = structuredClone(game);
  const progress = next.progress;
  const result = (effect = null) => ({ game: next, effect });
  const unchanged = (effect = null) => ({ game, effect });
  const arrive = (scene, dialogue) => {
    enter(next, scene);
    if (dialogue) startDialogue(next, dialogue);
  };
  const recordClue = (id, effect) => {
    collect(next, id);
    return result({ notice: `已记录：${clues[id].label}`, ...effect });
  };
  const visit = scene => {
    if (scene === progress.scene) delete progress.visiting;
    else progress.visiting = scene;
    record(next, `前往 · ${scenes[scene].label}`);
    return result();
  };

  if (requiresMagnifier(action.type) && !progress.clues.includes(magnifierClues[action.type]) &&
      !validLensInspection(progress, action)) return unchanged();

  if (action.type === 'solve') {
    if (progress.dialogue || progress.finished || !canSolve(progress, action.suspect)) return unchanged({ notice: '解密失败，请继续调查' });
    delete progress.visiting;
    delete progress.profilesPending;
    progress.finished = false;
    if (progress.liliAwake) arrive('empty', 'awake-question');
    else startDialogue(next, 'solve-success');
    return result();
  }

  if (action.type === 'rewind') {
    const checkpoint = next.history[action.index]?.checkpoint;
    if (!checkpoint) return unchanged();
    next.progress = structuredClone(checkpoint);
    record(next, `从此处继续 · ${scenes[checkpoint.scene].label}`);
    if (next.progress.dialogue) showLine(next);
    return result();
  }
  if (action.type === 'choose-soda') {
    if (!progress.sodaChoicePending || progress.dialogue || !sodaChoices.some(choice => choice.id === action.id)) return unchanged();
    delete progress.sodaChoicePending;
    progress.sodaChoice = action.id;
    progress.liliAwake = action.id === 'lili';
    startDialogue(next, action.id === 'lili' ? 'party-soda-taken' : 'party-soda-fridge');
    return result();
  }
  if (progress.sodaChoicePending) return unchanged();
  if (progress.scene === 'gear' && !progress.dialogue) {
    if (action.type !== 'talk' || !['adam', 'miko'].includes(action.id)) return unchanged();
    progress.gearTalk = action.id;
    startDialogue(next, action.id === 'adam' ? 'awake-talkAdam' : 'awake-talkMiko');
    return result();
  }
  const solo = progress.gearTalk === 'adam';
  if (action.type === 'advance') {
    if (!progress.dialogue) return unchanged();
    const current = progress.dialogue;
    if (current.id === 'milk' && current.line === 1 && !progress.clues.includes('tony-pillow')) {
      progress.dialogue = null;
      progress.pillowReturnScene = 'tony';
      progress.pillowResumeMilk = true;
      arrive('tony-memory');
      return result();
    }
    if (++current.line < dialogues[current.id].length) {
      showLine(next);
      return result();
    }
    progress.dialogue = null;
    if (current.id.startsWith('awake-')) {
      if (Object.hasOwn(clues, current.id) && !progress.clues.includes(current.id)) collect(next, current.id);
      switch (current.id) {
        case 'awake-talkAdam': case 'awake-talkMiko': arrive('party', 'opening-memory'); break;
        case 'awake-casePocket': arrive('yard', 'yard-report'); break;
        case 'awake-edgeReturn': progress.danzaiReturned = true; break;
        case 'awake-urgency':
          progress.searchingJammer = true;
          progress.searchMs = 0;
          enter(next, 'yard');
          break;
        case 'awake-solo': case 'awake-meet': startDialogue(next, 'awake-messageTime'); break;
        case 'awake-messageTime': arrive('police', progress.mikoSaved ? 'awake-rescued' : 'awake-lost'); break;
        case 'awake-cliff': case 'awake-custody':
          if (progress.mikoSaved) arrive('bedside', 'awake-visitMiko');
          else arrive('empty', 'awake-lastNote');
          break;
        case 'awake-visitMiko': case 'awake-lastNote': enter(next, 'findings'); break;
        case 'awake-question': startDialogue(next, solo ? 'awake-admitSolo' : 'awake-admitMeet'); break;
        case 'awake-admitSolo': case 'awake-admitMeet': startDialogue(next, 'awake-admit'); break;
        case 'awake-admit':
          if (progress.mikoSaved) arrive('bedside', solo ? 'awake-onlyMiko' : 'awake-bothLive');
          else arrive('empty', solo ? 'awake-bothGone' : 'awake-onlyWilly');
          break;
        case 'awake-onlyMiko': case 'awake-bothLive': case 'awake-bothGone': case 'awake-onlyWilly':
          progress.finished = true;
          record(next, '剧情结束');
          return result({ notice: '剧情结束' });
      }
      return result();
    }
    if (current.id === 'opening-return') progress.profilesPending = true;
    if (current.id === 'discovery') progress.profilesPending = 'arthur-profile';
    if (current.id === 'tony-arrival') progress.profilesPending = 'tony-profile';
    if (current.id === 'examination') progress.examined = true;
    if (current.id === 'wake-tony') progress.tonyAwake = true;
    if (current.id === 'jammer') progress.jammer = 'found';
    if (current.id === 'call-police') progress.policeCalled = true;
    if (current.id === 'danzai-return') progress.danzaiReturned = true;
    if (Object.hasOwn(reviewGroups, current.id)) {
      for (const id of reviewGroups[current.id].clues) {
        if (!progress.clues.includes(id)) collect(next, id);
      }
      const reviewed = progress.reviewedGroups ??= [];
      if (!reviewed.includes(current.id)) reviewed.push(current.id);
      return result({ notice: '复查完成' });
    }
    if (Object.hasOwn(storyTransitions, current.id)) {
      const [scene, dialogue] = storyTransitions[current.id];
      arrive(scene, dialogue);
      return result();
    }
    if (current.id === 'kat-miko-private') {
      progress.finished = true;
      record(next, '剧情结束');
      return result({ notice: '剧情结束' });
    }
    switch (current.id) {
      case 'band-room-entry': case 'girls-room-entry':
        return applyAction(next, { type: 'search-bedroom' });
      case 'solve-success':
        arrive('rehearsal', 'rehearsal-arrival');
        break;
      case 'willy-crash':
        for (const id of ['willy-crash', 'willy-phone']) {
          if (!progress.clues.includes(id)) collect(next, id);
        }
        return result({ notice: '已记录：威利的车祸记录、威利手机里的施暴记录' });
      case 'hospital-followup':
        progress.hospitalFollowupDone = true;
        startDialogue(next, 'hospital-aftermath');
        break;
      case 'miko-text':
        break;
      case 'miko-memory':
        startDialogue(next, 'hospital-aftermath');
        break;
      case 'hospital-aftermath':
        if (!progress.clues.includes('miko-testimony')) collect(next, 'miko-testimony');
        return result({ notice: '已记录：小柔的证词' });
      case 'opening':
        startDialogue(next, 'opening-backstage');
        break;
      case 'opening-backstage':
        arrive('party', 'party-soda');
        break;
      case 'party-soda':
        progress.sodaChoicePending = true;
        next.history.push({ label: '选择饮料', checkpoint: structuredClone(progress) });
        break;
      case 'party-soda-taken':
        arrive('gear', 'awake-load');
        break;
      case 'party-soda-fridge':
        startDialogue(next, 'opening-memory');
        break;
      case 'opening-memory':
        arrive('wake', 'opening-return');
        break;
      case 'hand':
        return recordClue(current.id);
      case 'pillow-observation': {
        const destination = progress.pillowReturnScene ?? 'tony';
        const resumeMilk = progress.pillowResumeMilk;
        delete progress.pillowReturnScene;
        delete progress.pillowResumeMilk;
        arrive(destination);
        if (resumeMilk) startDialogue(next, 'milk', 4);
        break;
      }
      case 'milk':
        return recordClue(current.id, { panel: current.id });
      case 'backdoor':
        arrive('lili', 'lili-discovery');
        break;
      case 'lili-testimony': {
        const recorded = recordClue(current.id);
        arrive('yard');
        return recorded;
      }
      case 'yard-report':
        startDialogue(next, 'yard-return');
        break;
      case 'drink': {
        const recorded = recordClue(current.id);
        startDialogue(next, 'yard-report');
        return recorded;
      }
      case 'danzai-testimony': {
        const recorded = recordClue(current.id);
        arrive('police', 'police-arrival');
        return recorded;
      }
      case 'phone':
        return result({ panel: 'phone' });
      case 'ask-tony-photo':
        enter(next, 'group-photo');
        break;
      case 'compare-clip':
        return recordClue('tie-clip');
    }
    return result();
  }
  if (progress.profilesPending) {
    if (action.type !== 'dismiss-profiles') return unchanged();
    const name = characterProfileNames[progress.profilesPending];
    record(next, name ? `查看${name}的人物档案` : '查看人物档案');
    if (progress.profilesPending === 'tony-profile') progress.tonyProfileSeen = true;
    delete progress.profilesPending;
    if (progress.wakeOnEntry && progress.scene === 'tony' && !progress.tonyAwake) {
      delete progress.wakeOnEntry;
      startDialogue(next, 'wake-tony');
    }
    return result();
  }
  if (progress.liliAwake && !progress.dialogue && !progress.finished) {
    const id = action.type;
    if (progress.scene === 'findings') {
      if (id !== 'review-group' || !awakeReviews(progress).includes(action.group) || progress.clues.includes(action.group)) return unchanged();
      startDialogue(next, action.group);
      return result();
    }
    if ((id === 'awake-casePocket' && progress.scene === 'awakeDoor') ||
        (id === 'awake-trail' && progress.scene === 'edge' && !progress.clues.includes(id))) {
      startDialogue(next, id);
      return result();
    }
    if (id === 'search-jammer' && progress.scene === 'edge' && progress.clues.includes('awake-trail')) {
      startDialogue(next, 'awake-urgency');
      return result();
    }
    if (id === 'danzai-testimony' && progress.scene === 'danzai-statement') {
      startDialogue(next, solo ? 'awake-solo' : 'awake-meet');
      return result();
    }
    if (id === 'hospital' && ['group-photo','old-photo'].includes(progress.scene) && progress.clues.includes('tie-clip')) {
      arrive('findings', solo ? 'awake-cliff' : 'awake-custody');
      return result();
    }
    if (['drink','hospital','lili-testimony','hospital-followup','miko-text','continue-investigation'].includes(id)) return unchanged();
  }
  if (action.type === 'hospital-followup') {
    if (progress.dialogue || progress.scene !== 'hospital' || progress.hospitalFollowupDone) return unchanged();
    startDialogue(next, 'hospital-followup');
    return result();
  }
  if (action.type === 'miko-text') {
    if (progress.dialogue || progress.scene !== 'hospital' || !progress.clues.includes('miko-testimony')) return unchanged();
    if (!progress.clues.includes('miko-text')) collect(next, 'miko-text');
    startDialogue(next, 'miko-text');
    return result({ notice: '已记录：小柔发给威利的短信' });
  }
  if (progress.dialogue || progress.finished) return unchanged();
  if (action.type === 'search-jammer' || action.type === 'fireplace') {
    if (progress.scene === 'cornfield' && !progress.searchingJammer) {
      progress.searchingJammer = true;
      delete progress.visiting;
      arrive('yard');
      return result();
    }
  }
  if (progress.searchingJammer) {
    if (action.type === 'visit' && visitDestinations(progress).includes(action.scene)) {
      delete progress.visiting;
      arrive(action.scene);
      return result();
    }
    if (action.type === 'jammer' && progress.scene === 'fireplace' && !progress.jammer) {
      if (timingRescue(progress)) progress.mikoSaved = progress.searchMs < 240000;
      startDialogue(next, 'jammer');
      return result();
    }
    if (action.type === 'disable-jammer' && progress.scene === 'fireplace' && progress.jammer === 'found') {
      progress.jammer = 'off';
      record(next, '关闭屏蔽器，手机恢复信号');
      startDialogue(next, 'call-police');
      return result();
    }
    if (action.type === 'danzai-statement' && progress.policeCalled && progress.scene === 'yard') {
      delete progress.searchingJammer;
      arrive('danzai-statement', 'danzai-arrival');
      return result();
    }
    if (action.type === 'bedroom-shoe' && progress.scene === 'band-bedroom') {
      if (progress.clues.includes('bedroom-shoe')) return unchanged({ panel: 'bedroom-shoe' });
      return recordClue('bedroom-shoe', { panel: 'bedroom-shoe' });
    }
    if (progress.scene === 'miko-lili-bedroom') {
      if (action.type === 'miko-purse') return unchanged({ panel: 'miko-purse' });
      if (purseHotspots.some(({ id }) => id === action.type)) {
        if (progress.clues.includes(action.type)) return unchanged({ panel: action.type });
        return recordClue(action.type, { panel: action.type });
      }
    }
    // Earlier clue/dialogue triggers must not replay or move the story backwards.
    return unchanged();
  }
  if (action.type === 'recall-pillow') {
    if (!['tony', 'hospital', 'review'].includes(progress.scene) || !progress.clues.includes('milk')) return unchanged();
    progress.pillowReturnScene = progress.scene;
    progress.pillowResumeMilk = false;
    arrive('tony-memory');
    return result();
  }
  if (action.type === 'tony-pillow') {
    if (progress.scene !== 'tony-memory') return unchanged();
    if (!progress.clues.includes('tony-pillow')) collect(next, 'tony-pillow');
    startDialogue(next, 'pillow-observation');
    return result({ notice: '已记录：不见的备用枕头' });
  }
  if (action.type === 'continue-investigation') {
    if (progress.scene !== 'hospital' || !progress.clues.includes('miko-testimony')) return unchanged();
    arrive('police-conclusion', 'police-conclusion');
    return result();
  }
  if (action.type === 'review-group') {
    if (progress.scene !== 'review' || !Object.hasOwn(reviewGroups, action.group) ||
        progress.reviewedGroups?.includes(action.group)) return unchanged();
    startDialogue(next, action.group);
    return result();
  }
  if (action.type === 'visit' && visitDestinations(progress).includes(action.scene)) {
    return visit(action.scene);
  }
  if (action.type === 'drink' && progress.visiting === 'yard' && (!progress.tonyAwake || progress.scene === 'tony')) {
    return unchanged({ notice: '喝了一半的饮料，没什么特别' });
  }
  const revisitingArthur = progress.scene === 'tony' && progress.visiting === 'arthur';
  if (action.type === 'hand' &&
      (revisitingArthur || (progress.scene === 'arthur' && !progress.visiting))) {
    if (progress.liliAwake) {
      if (progress.clues.includes('awake-silver')) return unchanged({ panel: 'awake-silver' });
      startDialogue(next, 'awake-silver');
      return result();
    }
    if (progress.clues.includes('hand')) return unchanged({ panel: 'hand' });
    return recordClue('hand', { panel: 'hand' });
  }
  if (action.type === 'arthur-phone' && progress.examined &&
      (revisitingArthur || (progress.scene === 'arthur' && !progress.visiting))) {
    if (progress.clues.includes('arthur-phone')) return unchanged({ panel: 'arthur-phone' });
    collect(next, 'arthur-phone');
    return result({ panel: 'arthur-phone', notice: '已记录：亚瑟的手机' });
  }
  if (revisitingArthur) {
    if (action.type === 'body') {
      startDialogue(next, 'examination');
      return result();
    }
  }
  if (progress.visiting) return unchanged();

  switch (action.type) {
    case 'phone':
      if (progress.scene !== 'wake') break;
      if (progress.phoneSeen) return unchanged({ panel: 'phone' });
      progress.phoneSeen = true;
      startDialogue(next, 'phone');
      return result();
    case 'flashlight':
      if (progress.scene !== 'wake' || !progress.phoneSeen) break;
      enter(next, 'landing');
      return result();
    case 'glass':
      if (progress.scene !== 'landing') break;
      if (progress.clues.includes('glass')) return unchanged({ panel: 'glass' });
      collect(next, 'glass');
      return result({ panel: 'glass', notice: '已记录：碎酒杯' });
    case 'stairs':
      if (progress.scene !== 'landing') break;
      if (!progress.clues.includes('glass')) return visit('arthur');
      enter(next, 'arthur');
      startDialogue(next, 'discovery');
      return result();
    case 'body':
      if (progress.scene !== 'arthur' || progress.examined) break;
      startDialogue(next, 'examination');
      return result();
    case 'tony':
      if (progress.scene !== 'arthur') break;
      if (!progress.examined || !progress.clues.includes(progress.liliAwake ? 'awake-silver' : 'hand')) return visit('tony');
      arrive('tony', 'tony-arrival');
      return result();
    case 'wake-tony':
      if (progress.scene !== 'tony' || progress.tonyAwake) break;
      startDialogue(next, 'wake-tony');
      return result();
    case 'milk':
      if (progress.scene !== 'tony') break;
      if (!progress.tonyAwake) return unchanged({ notice: '床头柜上搁着一杯牛奶。' });
      if (progress.clues.includes('milk')) return unchanged({ panel: 'milk' });
      startDialogue(next, 'milk');
      return result();
    case 'backdoor':
      if (progress.scene !== 'tony') break;
      if (!progress.clues.includes('milk')) return visit('yard');
      if (progress.liliAwake) arrive('awakeDoor', 'awake-doorAwake');
      else startDialogue(next, 'backdoor');
      return result();
    case 'lili-testimony':
      if (progress.scene !== 'lili') break;
      startDialogue(next, 'lili-testimony');
      return result();
    case 'drink':
      if (progress.scene !== 'yard') break;
      if (progress.clues.includes('drink')) return unchanged({ panel: 'drink' });
      startDialogue(next, 'drink');
      return result();
    case 'tony-car':
      if (!canSearchBedrooms(progress) && progress.scene !== 'tony-tire-tracks') break;
      enter(next, 'tony-car');
      return result();
    case 'tony-tire-tracks':
      if (progress.scene !== 'tony-car') break;
      progress.sawTireTracks = true;
      enter(next, 'tony-tire-tracks');
      return result();
    case 'search-rooms':
      if (!canSearchBedrooms(progress)) break;
      enter(next, 'bedroom-hall');
      return result();
    case 'bedroom-shoe':
      if (progress.scene !== 'band-bedroom') break;
      if (progress.clues.includes('bedroom-shoe')) return unchanged({ panel: 'bedroom-shoe' });
      return recordClue('bedroom-shoe', { panel: 'bedroom-shoe' });
    case 'miko-purse':
      if (progress.scene === 'miko-lili-bedroom') return unchanged({ panel: 'miko-purse' });
      break;
    case 'miko-pill-box':
    case 'miko-diagnosis-prescription':
    case 'miko-injury-record':
    case 'miko-pregnancy-test':
      if (progress.scene !== 'miko-lili-bedroom') break;
      if (progress.clues.includes(action.type)) return unchanged({ panel: action.type });
      return recordClue(action.type, { panel: action.type });
    case 'enter-bedroom':
      if (progress.scene !== 'bedroom-hall' || !bedrooms.includes(action.scene)) break;
      enter(next, action.scene);
      return result();
    case 'search-bedroom': {
      if (!bedrooms.includes(progress.scene)) break;
      const room = scenes[progress.scene];
      const searched = progress.searchedBedrooms ??= [];
      if (searched.includes(progress.scene)) return unchanged({ notice: room.inspection });
      searched.push(progress.scene);
      record(next, `已检查 · ${room.label}`);
      return result({ notice: room.inspection });
    }
    case 'return-bedroom-hall':
      if (!bedrooms.includes(progress.scene)) break;
      enter(next, 'bedroom-hall');
      return result();
    case 'return-yard':
      if (!['bedroom-hall', 'tony-car', 'tony-tire-tracks'].includes(progress.scene)) break;
      enter(next, 'yard');
      if (canSearchBedrooms(progress) && progress.sawTireTracks === true &&
          bedrooms.every(scene => progress.searchedBedrooms?.includes(scene)) &&
          purseHotspots.every(({ id }) => progress.clues.includes(id))) {
        startDialogue(next, progress.liliAwake ? 'awake-edgeReturn' : 'danzai-return');
      }
      return result();
    case 'cornfield':
      if (progress.scene !== 'yard' || !canEnterCornfield(progress)) break;
      if (progress.liliAwake) arrive('edge', 'awake-edgeFind');
      else arrive('cornfield', 'cornfield');
      return result();
    case 'miko-knife':
    case 'miko-wrist':
    case 'miko-breathing':
    case 'miko-missing-shoe':
      if (progress.scene !== 'cornfield' && !(progress.scene === 'edge' && scenes.edge.hotspots.some(h => h.id === action.type))) break;
      if (progress.clues.includes(action.type)) return unchanged({ panel: action.type });
      collect(next, action.type);
      return result({ panel: action.type });
    case 'fireplace':
      break;
    case 'jammer':
      if (progress.scene !== 'fireplace' || progress.jammer) break;
      if (timingRescue(progress)) progress.mikoSaved = progress.searchMs < 240000;
      startDialogue(next, 'jammer');
      return result();
    case 'disable-jammer':
      if (progress.scene !== 'fireplace' || progress.jammer !== 'found') break;
      progress.jammer = 'off';
      record(next, '关闭屏蔽器，手机恢复信号');
      startDialogue(next, 'call-police');
      return result();
    case 'danzai-statement':
      if (progress.scene !== 'fireplace') break;
      if (!progress.policeCalled) return visit('yard');
      arrive('danzai-statement', 'danzai-arrival');
      return result();
    case 'danzai-testimony':
      if (progress.scene !== 'danzai-statement') break;
      startDialogue(next, 'danzai-testimony');
      return result();
    case 'inspect-clip':
      if (progress.scene !== 'police') break;
      arrive('clip-detail', 'inspect-clip');
      return result();
    case 'ask-tony-photo':
      if (progress.scene !== 'clip-detail') break;
      startDialogue(next, 'ask-tony-photo');
      return result();
    case 'compare-clip':
      if (progress.scene !== 'group-photo') break;
      if (progress.clues.includes('tie-clip')) return unchanged({ panel: 'tie-clip' });
      startDialogue(next, 'compare-clip');
      return result();
    case 'open-old-photo':
      if (progress.scene !== 'group-photo' || !progress.clues.includes('tie-clip')) break;
      enter(next, 'old-photo');
      return result();
    case 'record-old-photo':
      if (progress.scene !== 'old-photo') break;
      if (progress.clues.includes('old-photo')) return unchanged({ panel: 'old-photo' });
      collect(next, 'old-photo');
      return result({ panel: 'old-photo' });
    case 'hospital':
      if (!['group-photo', 'old-photo', 'willy-crash', 'hospital'].includes(progress.scene) ||
          !progress.clues.includes('tie-clip')) break;
      if (!progress.clues.includes('willy-phone')) {
        arrive('willy-crash', 'willy-crash');
        return result();
      }
      if (progress.scene === 'hospital') break;
      arrive('hospital', 'hospital-arrival');
      return result();
  }
  return unchanged();
}

function validProgress(progress) {
  if (!progress || !Object.hasOwn(scenes, progress.scene) ||
      (progress.gearTalk !== undefined && (!progress.liliAwake || !['adam','miko'].includes(progress.gearTalk))) ||
      (progress.searchMs !== undefined && (!Number.isFinite(progress.searchMs) || progress.searchMs < 0)) ||
      (progress.mikoSaved !== undefined && typeof progress.mikoSaved !== 'boolean') ||
      (progress.sodaChoice !== undefined && !sodaChoices.some(choice => choice.id === progress.sodaChoice)) ||
      ['sodaChoicePending', 'partyRoutePaused', 'liliAwake', 'wakeOnEntry'].some(key => progress[key] !== undefined && typeof progress[key] !== 'boolean') ||
      (progress.sodaChoice !== undefined && progress.liliAwake !== (progress.sodaChoice === 'lili')) ||
      (progress.sodaChoicePending && (progress.scene !== 'party' || progress.dialogue !== null || progress.sodaChoice !== undefined)) ||
      (progress.partyRoutePaused && (progress.scene !== 'party' || progress.dialogue !== null || progress.sodaChoice !== 'lili')) ||
      (progress.visiting !== undefined && !Object.hasOwn(nearbyScenes, progress.visiting)) ||
      (progress.reviewedGroups !== undefined && (!Array.isArray(progress.reviewedGroups) || !progress.reviewedGroups.every(id => Object.hasOwn(reviewGroups, id)))) ||
      (progress.pillowReturnScene !== undefined && !['tony', 'hospital', 'review'].includes(progress.pillowReturnScene)) ||
      (progress.pillowResumeMilk !== undefined && typeof progress.pillowResumeMilk !== 'boolean') ||
      !Array.isArray(progress.clues) || !progress.clues.every(id => Object.hasOwn(clues, id)) ||
      (progress.sawTireTracks !== undefined && typeof progress.sawTireTracks !== 'boolean') ||
      (progress.searchingJammer !== undefined && typeof progress.searchingJammer !== 'boolean') ||
      (progress.searchedBedrooms !== undefined && (!Array.isArray(progress.searchedBedrooms) ||
        !progress.searchedBedrooms.every(scene => bedrooms.includes(scene)))) ||
      typeof progress.examined !== 'boolean' || typeof progress.finished !== 'boolean') return false;
  if (progress.dialogue === null) return true;
  const { id, line } = progress.dialogue ?? {};
  return Object.hasOwn(dialogues, id) && Number.isInteger(line) && line >= 0 && line < dialogues[id].length;
}

export function parseSave(raw) {
  try {
    const game = JSON.parse(raw);
    if (![1, 2, 3].includes(game?.version) || !Array.isArray(game.history)) return null;
    if (game.version < 3) {
      const oldSteps = [game.progress, ...game.history.map(row => row?.checkpoint),
        ...(Array.isArray(game.past) ? game.past : []), ...(Array.isArray(game.future) ? game.future : [])];
      for (const progress of oldSteps) {
        const dialogue = progress?.dialogue;
        if (game.version === 1) {
          if (dialogue?.id === 'opening' && Number.isInteger(dialogue.line) && dialogue.line > 3) dialogue.line = 3;
          if (dialogue?.id === 'discovery' && dialogue.line === 1) dialogue.line = 0;
        }
        if (dialogue?.id === 'yard-report' && Number.isInteger(dialogue.line) && dialogue.line >= 3) {
          // Older saves kept Danzai's return at the end of Tony's report.
          dialogue.id = 'danzai-return';
          dialogue.line -= 3;
        } else if (Array.isArray(progress?.clues) && progress.clues.includes('drink') &&
            (progress.scene !== 'yard' || dialogue === null)) {
          progress.danzaiReturned = true;
        }
      }
      game.version = 3;
    }
    if (!validProgress(game.progress)) return null;
    if (!game.history.every(row => typeof row?.label === 'string' &&
      (!Object.hasOwn(row, 'checkpoint') || validProgress(row.checkpoint)))) return null;
    for (const row of game.history) row.label = restoreHistoryLabel(row.label);
    for (const key of ['past', 'future']) {
      if (!Object.hasOwn(game, key)) game[key] = [];
      if (!Array.isArray(game[key]) || !game[key].every(validProgress)) return null;
    }
    const timeline = [...game.past, game.progress, ...game.future.slice().reverse()];
    let sawTireTracks = false;
    for (const progress of timeline) {
      // Older saves recorded the tire-track visit as a scene, without a progress flag.
      // Rewinding to a dialogue checkpoint can start a new path before that visit.
      if (progress.dialogue) sawTireTracks = false;
      if (progress.scene === 'tony-tire-tracks') sawTireTracks = true;
      if (sawTireTracks) progress.sawTireTracks ??= true;
    }
    const steps = [...timeline, ...game.history.map(row => row.checkpoint)];
    for (const progress of steps) {
      if (progress?.partyRoutePaused) {
        delete progress.partyRoutePaused;
        progress.scene = 'gear';
        progress.dialogue = { id: 'awake-load', line: 0 };
      }
      // Old saves may already be in the living room or scouting its backyard.
      if (progress?.scene === 'fireplace') {
        progress.searchingJammer ??= true;
        if (progress.visiting && Object.hasOwn(jammerSearchRoutes, progress.visiting)) {
          progress.scene = progress.visiting;
          delete progress.visiting;
        }
      }
      // Resume saves from the opening demo and from before Tony's profile was added.
      if (progress?.scene === 'arthur' && progress.finished) progress.finished = false;
      if (progress?.scene === 'tony' && !progress.searchingJammer && !progress.dialogue && !progress.tonyAwake && !progress.tonyProfileSeen) {
        progress.profilesPending = 'tony-profile';
      }
    }
    return game;
  } catch {
    return null;
  }
}
