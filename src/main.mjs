import { canShowActor, classicArt, evidenceArt, seriousPortraits } from './illustrations.mjs';
import { openHouse } from './house-ui.mjs';
import { arthurRelationships, characterProfileNames, clues, dialogues, nearbyScenes, portrait, portraitFor, profiles, reviewGroups, purseHotspots, purseImages, scenes, sodaChoices, storyTransitions } from './content.mjs?v=magnifier-clues-1';
import { timingRescue, bedrooms, canEnterCornfield, canSearchBedrooms, dispatch, newGame, parseSave, SAVE_KEY, visitDestinations } from './game.mjs?v=magnifier-clues-1';
import { pointInHotspot, requiresMagnifier } from './magnifier.mjs?v=magnifier-clues-1';
import { awakeReviews, canSolve } from './evidence_list.mjs';
import { createPortraitCache, portraitFilename } from './portrait-cache.mjs';
import { installAnalytics } from './analytics.mjs';
import { t, readLanguage, setLanguage, applyPageLanguage, localizedLine, localizedHistory } from './i18n.mjs?v=party-2';
import { renderStoryline } from './storyline-view.mjs?v=magnifier-clues-1';

setLanguage(readLanguage());
applyPageLanguage(document);

const analytics = installAnalytics();

const byId = id => document.getElementById(id);
// Refresh URLs after the custom-domain rollback so browsers do not reuse cached redirects.
const assetFilename = name => name === 'arthur-phone-lock-screen.png' ? name : name.replace(/\.png$/, '.jpg');
const asset = name => new URL('../assets/' + assetFilename(name).split('/').map(encodeURIComponent).join('/'), import.meta.url).href + (name === 'title-screen.png' ? '?v=title-faces-2' : name === 'living-room-fireplace.png' ? '?v=magnifier-clues-1' : '?v=scene-images-1');
const portraitAsset = name => asset(portraitFilename(name));
const portraitCache = createPortraitCache(portraitAsset);
const loader = byId('asset-loader');
const stage = byId('stage');
const lens = byId('lens');
const panel = byId('panel');
const SESSION_KEY = 'band-mystery.web-session.v1';
const INVITE_CODE = 'BANDMYSTERY902';
const INVITE_KEY = 'band-mystery.invite.v1';
let accessGranted = false;
try { accessGranted = sessionStorage.getItem(INVITE_KEY) === 'granted'; } catch {}

let sessionId = null;
let game = null;
let saved = null;
let lensEnabled = false;
let lensPoint = [50, 50];
let lensTargets = [];
let lensTarget = null;
let image = null;
let portraitTarget = null;
const preloadedSceneImages = new Map();

function collectArtworkFiles(value, files, seen = new WeakSet()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) collectArtworkFiles(item, files, seen);
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    if (typeof child === 'string' && child.endsWith('.png')) files.add(asset(child));
    collectArtworkFiles(child, files, seen);
  }
}

function gameImageUrls() {
  const files = new Set([asset('title-screen.png'), asset('bitcoin-wallet.png'), asset('danzai-flashback.png')]);
  for (const content of [scenes, dialogues, clues, purseImages]) collectArtworkFiles(content, files);
  return [...files, ...new Set([...Object.values(portrait), ...Object.values(seriousPortraits), '蛋仔.png'].map(portraitAsset))];
}

function updateAssetProgress(done, total) {
  byId('asset-progress').max = total;
  byId('asset-progress').value = done;
  byId('asset-load-count').textContent = `${done} / ${total}`;
}

function decodeImageUrl(url) {
  const warmed = new Image();
  warmed.decoding = 'async';
  warmed.src = url;
  return warmed.decode().catch(() => false);
}

async function warmImageCache(urls, loaded, total = urls.length) {
  let cursor = 0;
  const failed = new Set();
  updateAssetProgress(loaded.size, total);
  const worker = async () => {
    while (cursor < urls.length) {
      const url = urls[cursor++];
      if (loaded.has(url)) continue;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      try {
        const response = await fetch(url, { cache: 'force-cache', credentials: 'same-origin', signal: controller.signal });
        if (!response.ok) throw new Error(`Image request failed: ${response.status}`);
        await response.blob();
        loaded.add(url);
      } catch {
        failed.add(url);
      } finally {
        clearTimeout(timeout);
      }
      updateAssetProgress(loaded.size, total);
    }
  };
  await Promise.all(Array.from({ length: Math.min(3, urls.length) }, worker));
  return failed;
}

async function loadGameImages() {
  const urls = gameImageUrls();
  const loaded = new Set();
  const actions = byId('asset-load-actions');
  const failureMessage = byId('asset-load-error');
  const retryButton = byId('asset-retry');
  const continueButton = byId('asset-continue');
  let failed = await warmImageCache(urls, loaded);

  const finish = () => {
    const title = byId('cover-art');
    title.src = asset('title-screen.png');
    // The invite form should never wait on Chrome's image decoder after all bytes are cached.
    title.decode().catch(() => false);
    portraitCache.preload([...Object.values(portrait), ...Object.values(seriousPortraits), '蛋仔.png']);
    decodeImageUrl(asset(scenes.wake.image));
    decodeImageUrl(asset(scenes.wake.backstageImage));
    byId('invite-code').disabled = false;
    byId('invite-submit').disabled = false;
    byId('title').inert = false;
    loader.hidden = true;
  };

  if (!failed.size) {
    await finish();
    return;
  }

  const showFailure = () => {
    failureMessage.textContent = t('{count} 张图片加载失败。网络恢复后可重试，也可以先进入游戏。', { count: failed.size });
    actions.hidden = false;
  };
  showFailure();
  retryButton.onclick = async () => {
    retryButton.disabled = true;
    continueButton.disabled = true;
    actions.hidden = true;
    const retryUrls = [...failed];
    failed = await warmImageCache(retryUrls, loaded, urls.length);
    retryButton.disabled = false;
    continueButton.disabled = false;
    if (failed.size) showFailure();
    else await finish();
  };
  continueButton.onclick = finish;
}

function preloadSceneImage(name) {
  if (!name || name === image || preloadedSceneImages.has(name)) return;
  const warmed = new Image();
  warmed.decoding = 'async';
  warmed.fetchPriority = 'low';
  warmed.src = asset(name);
  const entry = { warmed, ready: warmed.decode().catch(() => false) };
  preloadedSceneImages.set(name, entry);
  while (preloadedSceneImages.size > 4) {
    preloadedSceneImages.delete(preloadedSceneImages.keys().next().value);
  }
}

function preloadLikelyNextImages(progress, location) {
  const names = [];
  const dialogue = progress.dialogue;
  if (dialogue) {
    const rows = dialogues[dialogue.id] ?? [];
    const nextArtwork = rows[dialogue.line + 1]?.[2]?.image;
    if (nextArtwork) names.push(nextArtwork);
    if (dialogue.line === rows.length - 1) {
      const [nextScene] = storyTransitions[dialogue.id] ?? [];
      if (nextScene && scenes[nextScene]?.image) names.push(scenes[nextScene].image);
    }
  } else {
    for (const nextScene of (nearbyScenes[location] ?? []).slice(0, 2)) {
      if (scenes[nextScene]?.image) names.push(scenes[nextScene].image);
    }
  }
  for (const name of new Set(names)) preloadSceneImage(name);
}

function notify(message) {
  byId('notice').textContent = t(message);
}

function updateSessionId(id) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('session_id', id);
  else url.searchParams.delete('session_id');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  sessionId = id;
}

function readSession(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function persistSession() {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: sessionId, game: saved }));
}

function initializeSession() {
  const requestedId = new URL(location.href).searchParams.get('session_id');
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const stored = readSession(raw);
    if (requestedId && stored?.id === requestedId) {
      saved = parseSave(JSON.stringify(stored.game));
      if (stored.game === null || saved) {
        sessionId = requestedId;
        return;
      }
      notify('无法恢复旧进度，请开始新游戏。');
    }

    const legacy = raw === null && !window.opener ? sessionStorage.getItem(SAVE_KEY) : null;
    if (legacy) {
      saved = parseSave(legacy);
      if (!saved) notify('无法恢复旧进度，请开始新游戏。');
    }

    updateSessionId(crypto.randomUUID());
    persistSession();
    if (legacy !== null) sessionStorage.removeItem(SAVE_KEY);
  } catch {
    if (!sessionId) updateSessionId(crypto.randomUUID());
    notify('无法保存本次进度，刷新可能丢失。');
  }
}

function button(label, handler) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = t(label);
  element.addEventListener('click', handler);
  return element;
}

function hotspotButton({ id, label, rect, concealed }) {
  const target = button(label, () => send(id));
  target.className = 'hotspot';
  if (concealed) target.classList.add('concealed-hotspot');
  target.dataset.hotspot = id;
  const [left, top, width, height] = rect.map(value => `${value}%`);
  Object.assign(target.style, { left, top, width, height });
  return target;
}

function save() {
  saved = game;
  if (!sessionId) updateSessionId(crypto.randomUUID());
  try {
    persistSession();
  } catch {
    notify('无法保存本次进度，刷新可能丢失。');
  }
}

// Only foreground play counts. Flush partial seconds before transitions and suspension.
let rescueTick;
function syncRescueClock() {
  const now = performance.now();
  if (timingRescue(game?.progress) && rescueTick !== undefined) {
    const elapsed = now - rescueTick;
    if (elapsed < 5000) game.progress.searchMs = Math.min(240000, game.progress.searchMs + elapsed);
  }
  rescueTick = timingRescue(game?.progress) && !document.hidden && document.hasFocus() ? now : undefined;
}
function persistClock() {
  if (!timingRescue(game?.progress)) return;
  syncRescueClock();
  save();
}
setInterval(persistClock, 1000);
for (const event of ['focus','blur','pagehide','pageshow']) window.addEventListener(event, persistClock);
document.addEventListener('visibilitychange', persistClock);

function send(type, extra = {}) {
  syncRescueClock();
  if (!accessGranted || !game) return;
  const previous = game;
  const result = dispatch(game, { type, ...extra });
  notify(result.effect?.notice ?? '');
  game = result.game;
  if (game !== previous) {
    analytics.update(game, { type, ...extra });
    save();
    const entry = previous.progress.dialogue?.id;
    render(['advance', 'forward'].includes(type) && !game.progress.dialogue &&
      ['band-room-entry', 'girls-room-entry'].includes(entry));
  }
  if (result.effect?.panel) openPanel(result.effect.panel);
  return game !== previous;
}

function setImage(name) {
  if (image === name) return;
  image = name;
  lensEnabled = false;
  byId('lens-toggle').setAttribute('aria-pressed', 'false');
  stage.classList.remove('magnifying');
  byId('lens-hint').hidden = true;
  lensTarget = null;
  byId('scene').fetchPriority = 'high';
  byId('scene').src = asset(name);
  lens.style.backgroundImage = `url("${asset(name)}")`;
  lens.hidden = true;
}

function setPortrait(speaker, dialogueId) {
  const current = byId('portrait');
  const serious = !['opening-backstage','opening-memory','party-soda','party-soda-fridge','party-soda-taken','awake-load','awake-talkMiko','awake-talkAdam'].includes(dialogueId);
  const file = speaker && ((serious && seriousPortraits[speaker]) || portraitFor(speaker, dialogueId, game?.progress));
  if (!file) {
    portraitTarget = null;
    current.hidden = true;
    return;
  }
  const entry = portraitCache.get(file);
  portraitTarget = entry;
  const show = () => {
    // Ignore a decode finishing after the player has advanced to another line.
    if (portraitTarget !== entry || !entry.loaded) return;
    const previous = byId('portrait');
    entry.image.id = 'portrait';
    entry.image.alt = t(speaker);
    entry.image.hidden = false;
    if (previous !== entry.image) {
      previous.hidden = true;
      previous.replaceWith(entry.image);
    }
  };
  if (entry.loaded) {
    show();
  } else {
    current.hidden = true;
    entry.image.fetchPriority = 'high';
    entry.ready.then(show);
  }
}

function render(resumeRoom = false) {
  byId('invite-form').hidden = accessGranted;
  byId('cover-actions').hidden = !accessGranted;
  byId('new').disabled = !accessGranted;
  byId('continue').disabled = !accessGranted;
  if (!accessGranted) {
    byId('title').hidden = false;
    byId('game-header').hidden = true;
    byId('tools').hidden = true;
    byId('game').hidden = true;
    return;
  }
  byId('continue').hidden = !saved;
  byId('title').hidden = Boolean(game);
  byId('game-header').hidden = !game;
  byId('tools').hidden = !game;
  byId('game').hidden = !game;
  if (!game) {
    setPortrait(null);
    return;
  }

  syncRescueClock();
  const progress = game.progress;
  const location = progress.visiting ?? progress.scene;
  const searchingJammer = progress.searchingJammer === true;
  const dialogue = progress.dialogue;
  const backstageMemory = dialogue?.id === 'opening-backstage';
  const partyMemory = location === 'party' && dialogue?.id !== 'opening-memory';
  const sodaCloseup = partyMemory && (progress.sodaChoicePending || dialogue?.id === 'party-soda' && dialogue.line === 2);
  const timeline = byId('timeline');
  const chapter = backstageMemory ? '昨晚 · 演出后台'
    : partyMemory ? '昨晚 · 庆功宴'
    : location === 'gear' ? '昨晚 · 搬运器材'
    : dialogue?.id === 'opening-memory' ? '昨晚 · 楼上'
    : location === 'wake' && !searchingJammer ? '凌晨 · 楼上' : null;
  timeline.hidden = !chapter;
  timeline.textContent = chapter ? t(chapter) : '';
  const hospitalMemory = dialogue?.id === 'miko-memory';
  const jammerCloseup = location === 'fireplace' && !progress.visiting && !dialogue && progress.jammer === 'found';
  // Before discovery the stair preview is still looking down from the landing.
  const stairPreview = progress.scene === 'landing' && location === 'arthur';
  const scene = stairPreview ? scenes.landing : jammerCloseup ? scenes.fireplace.closeup : scenes[location];
  byId('back').disabled = !game.past.length || timingRescue(progress);
  byId('forward').disabled = !dialogue && !game.future.length;
  const currentLine = dialogue ? localizedLine(progress) : null;
  const artwork = currentLine?.[2];
  const sceneImage = progress.liliAwake && ['yard','danzai-statement'].includes(location) ? 'backyard-rear-door-awake.png' : dialogue?.id === 'opening-memory' ? scenes.wake.image : sodaCloseup ? 'party-soda-closeup.png' : searchingJammer && location === 'tony' ? scenes.tony.emptyImage : scene.image;
  const cut = dialogue && classicArt(dialogue.id, dialogue.line, artwork?.image, progress.liliAwake);
  const frame = cut || (progress.tonyAwake && location === 'tony' && !searchingJammer ? 'tony-bedroom-empty.png' : sceneImage);
  setImage(frame);
  stage.classList.toggle('illustrated', Boolean(dialogue && !canShowActor(frame)));
  preloadLikelyNextImages(progress, location);
  byId('scene').alt = t(artwork?.alt ?? (dialogue?.id === 'opening-memory' ? scenes.wake.label : sodaCloseup ? '洛克与小莉之间的沙发坐垫上，小莉手边放着一罐灰色汽水' : backstageMemory ? '演出结束后的后台' : hospitalMemory ? '昨晚楼梯口的回忆' : dialogue?.id === 'hand' ? clues.hand.label : scene.label));
  const description = byId('scene-description');
  description.textContent = t(scene.description ?? '');
  description.hidden = !scene.description;
  const [speaker, line] = currentLine ?? [];
  const actor = canShowActor(frame) ? speaker : null;
  stage.classList.toggle('speaking', Boolean(actor));
  stage.classList.toggle('memory', location === 'tony-memory' || Boolean(artwork?.memory) || partyMemory || backstageMemory || dialogue?.id === 'opening-memory' || hospitalMemory || dialogue?.id === 'final-reconstruction');
  stage.classList.toggle('backstage-memory', backstageMemory);
  stage.classList.toggle('party-memory', partyMemory);
  byId('dialogue').hidden = !dialogue;
  setPortrait(actor, dialogue?.id);
  stage.classList.toggle('finished', progress.finished);
  byId('ending').hidden = !progress.finished;
  if (dialogue) {
    byId('speaker').textContent = t(speaker);
    byId('line').textContent = t(line);
  }

  const exploring = !dialogue && !progress.finished && !progress.profilesPending && !progress.sodaChoicePending;
  const inspecting = exploring && !progress.visiting;
  const inTonyChapter = progress.scene === 'tony' && !searchingJammer;
  const beforeWakingTony = inTonyChapter && !progress.tonyAwake;
  lensTargets = [];
  lensTarget = null;
  const hotspots = byId('hotspots');
  const focused = document.activeElement?.dataset.hotspot;
  hotspots.replaceChildren();
  if (exploring) {
    for (const item of scene.hotspots) {
      if (progress.liliAwake && item.id === 'drink') continue;
      if (item.id === 'awake-trail' && progress.clues.includes(item.id)) continue;
      if (searchingJammer && !['jammer', 'disable-jammer', 'bedroom-shoe', 'miko-purse'].includes(item.id)) continue;
      const earlyDrink = location === 'yard' && item.id === 'drink' && (!progress.tonyAwake || inTonyChapter);
      const revisitArthur = inTonyChapter && location === 'arthur' &&
        (item.id === 'body' || item.id === 'hand' || item.id === 'arthur-phone');
      if (!inspecting && !earlyDrink && !revisitArthur) continue;
      if (item.id === 'arthur-phone' && !progress.examined) continue;
      if (beforeWakingTony && item.id === 'milk') continue;
      if (progress.tonyAwake && item.id === 'wake-tony') continue;
      if (item.id === 'cornfield' && !canEnterCornfield(progress)) continue;
      if (item.id === 'jammer' && progress.jammer) continue;
      lensTargets.push(item);
      if (requiresMagnifier(item.id)) continue;
      const target = hotspotButton(item);
      if (lensEnabled) target.tabIndex = -1;
      if (item.id === 'disable-jammer') {
        target.setAttribute('role', 'switch');
        target.setAttribute('aria-checked', 'true');
      }
      if (item.id === 'danzai-testimony') {
        target.classList.add('visible-hotspot');
      }
      hotspots.append(target);
      if (focused === item.id) target.focus();
    }
  }
  byId('lens-toggle').disabled = !exploring || !lensTargets.length;
  if (byId('lens-toggle').disabled) {
    lensEnabled = false;
    lens.hidden = true;
    byId('lens-hint').hidden = true;
  }
  byId('lens-toggle').setAttribute('aria-pressed', String(lensEnabled));
  byId('lens-toggle').title = t('开启放大镜寻找细节。方向键移动，回车检查。');
  stage.classList.toggle('magnifying', lensEnabled);
  stage.tabIndex = lensEnabled ? 0 : -1;
  if (lensEnabled) { stage.setAttribute('role', 'application'); stage.setAttribute('aria-label', t('放大镜搜索画面')); }
  else { stage.removeAttribute('role'); stage.removeAttribute('aria-label'); }
  if (lensEnabled) updateLens(lensPoint);
  // Every map destination reuses the same action as its text button.
  const routes = [];
  const travel = (destination, label, perform) => {
    routes.push({ destination, perform });
    return button(label, perform);
  };
  const actions = byId('actions');
  actions.replaceChildren();
  if (progress.sodaChoicePending) {
    actions.setAttribute('aria-label', t('选择饮料'));
    actions.setAttribute('role', 'group');
    for (const choice of sodaChoices) actions.append(button(choice.label, () => send('choose-soda', { id: choice.id })));
    actions.querySelector('button')?.focus();
  } else { actions.removeAttribute('aria-label'); actions.removeAttribute('role'); }
  if (inspecting && progress.liliAwake) {
    if (location === 'gear') {
      actions.append(button('和蛋仔聊返场', () => send('talk', { id: 'adam' })),
        button('帮小柔收线', () => send('talk', { id: 'miko' })));
    }
    if (location === 'awakeDoor') actions.append(button('查看调音箱', () => send('awake-casePocket')));
    if (location === 'edge') {
      if (progress.clues.includes('awake-trail')) actions.append(button('回屋求救', () => send('search-jammer')));
      else actions.append(button('查看屋后的血迹', () => send('awake-trail')));
    }
    if (location === 'findings') {
      const labels = { 'awake-tracks': '复听两路录音', 'awake-lab': '复查死因与药检', 'awake-seam': '复查枕套' };
      for (const group of awakeReviews(progress)) {
        const control = button(labels[group] ?? '核对车边录像', () => send('review-group', { group }));
        control.disabled = progress.clues.includes(group);
        actions.append(control);
      }
    }
  }
  if (inspecting && !searchingJammer) {
    if (['tony', 'hospital', 'review'].includes(progress.scene) && progress.clues.includes('milk') && !progress.clues.includes('tony-pillow')) {
      actions.append(button('回看托尼的睡前回忆', () => send('recall-pillow')));
    }
    if (progress.scene === 'hospital') {
      if (!progress.clues.includes('willy-phone')) {
        actions.append(button('查看警方调查结果', () => send('hospital')));
      }
      if (!progress.hospitalFollowupDone) {
        actions.append(button('陪小柔坐一会儿', () => send('hospital-followup')));
      } else if (!progress.clues.includes('miko-text')) {
        actions.append(button('查看小柔发给威利的短信', () => send('miko-text')));
      }
    }
    if (progress.scene === 'hospital' && progress.clues.includes('miko-testimony')) {
      actions.append(button('离开医院，继续调查', () => send('continue-investigation')));
    }
    if (progress.scene === 'review') {
      for (const [group, { label }] of Object.entries(reviewGroups)) {
        const completed = progress.reviewedGroups?.includes(group);
        const control = button(completed ? t('{label}（已完成）', { label }) : label, () => send('review-group', { group }));
        control.disabled = completed;
        actions.append(control);
      }
    }
    if (progress.scene === 'arthur') actions.append(travel('tony', '去隔间', () => send('tony')));
    if (canSearchBedrooms(progress)) {
      actions.append(
        travel('bedroom-hall', '去其他房间看看', () => send('search-rooms')),
        travel('tony-car', '去托尼车那里看看', () => send('tony-car')),
      );
    }
    if (progress.scene === 'tony-tire-tracks') {
      actions.append(button('回到车尾', () => send('tony-car')));
    }
    if (progress.scene === 'tony-car' || progress.scene === 'tony-tire-tracks') {
      actions.append(travel('yard', '回后院', () => send('return-yard')));
    }
    if (progress.scene === 'bedroom-hall') {
      for (const room of bedrooms) {
        const checked = progress.searchedBedrooms?.includes(room) ? '（已检查）' : '';
        actions.append(travel(room, t('去{place}{checked}', { place: scenes[room].label, checked }), () => send('enter-bedroom', { scene: room })));
      }
      actions.append(travel('yard', '回后院', () => send('return-yard')));
    }
    if (progress.scene === 'yard' && canEnterCornfield(progress)) {
      actions.append(travel('cornfield', progress.liliAwake ? '屋后的空地' : '去小柔那里看看', () => send('cornfield')));
    }
    // if (progress.scene === 'band-bedroom') {
    //   actions.append(button('查看门口地面', () => send('bedroom-shoe')));
    // }
    if (bedrooms.includes(progress.scene)) {
      actions.append(button('检查房间', () => send('search-bedroom')));
      actions.append(travel('bedroom-hall', '回走廊', () => send('return-bedroom-hall')));
    }
    if (progress.scene === 'cornfield') actions.append(button('返回屋内', () => send('search-jammer')));
    if (progress.scene === 'fireplace') {
      if (progress.policeCalled) actions.append(t('手机已恢复信号。 '));
      actions.append(button('去后门', () => send('danzai-statement')));
    }
    if (progress.scene === 'police') actions.append(button('询问警方亚瑟状况', () => send('inspect-clip')));
    if (progress.scene === 'clip-detail') actions.append(button('问托尼', () => send('ask-tony-photo')));
    if (progress.scene === 'group-photo' && progress.clues.includes('tie-clip')) {
      actions.append(button('翻看去年夏天的合照', () => send('open-old-photo')));
    }
    if (progress.scene === 'old-photo') actions.append(button('查看去年夏天的合照', () => send('record-old-photo')));
    if (['group-photo', 'old-photo'].includes(progress.scene) && progress.clues.includes('tie-clip')) {
      actions.append(button(progress.liliAwake ? '听取警方通报' : '查看警方调查结果，随后去医院', () => send('hospital')));
    }
    if (progress.scene === 'willy-crash' && progress.clues.includes('willy-phone')) {
      actions.append(button('去医院看小柔', () => send('hospital')));
    }
  }
  if (exploring && searchingJammer) {
    if (progress.policeCalled) {
      actions.append(t('手机已恢复信号。 '));
      if (location === 'yard') actions.append(button('去后门等待救援', () => send('danzai-statement')));
    }
    for (const destination of visitDestinations(progress)) {
      actions.append(travel(destination, destination === 'yard' ? '去后院' : t('去{place}', { place: scenes[destination].label }), () => send('visit', { scene: destination })));
    }
  }
  if (exploring && !searchingJammer && (progress.visiting || inTonyChapter)) {
    const labels = { landing: '回楼上', arthur: '回去检查亚瑟尸体' };
    for (const destination of visitDestinations(progress)) {
      if (inspecting && inTonyChapter && destination === 'yard') {
        const label = progress.clues.includes('milk') ? '去后门' : '去后院';
        actions.append(travel('yard', label, () => send('backdoor')));
        continue;
      }
      const label = inTonyChapter ? labels[destination] : undefined;
      actions.append(travel(destination, label ?? t('去{place}', { place: scenes[destination].label }), () => send('visit', { scene: destination })));
    }
    if (inspecting && beforeWakingTony) actions.append(button('叫醒托尼', () => send('wake-tony')));
  }
  if (routes.length || (exploring && location === 'landing')) {
    const showHouse = () => openHouse(location, routes, t, {
      enter: scene => send('room-entry', { scene }),
      inspect: type => send(type),
      progress,
    });
    actions.append(button('住宅地图', showHouse));
    // Walking into a bedroom opens the conversation first, then puts Locke
    // inside that room to inspect it without another trip through the menus.
    if (resumeRoom) showHouse();
  }
  if (progress.profilesPending) {
    openPanel(progress.profilesPending === true ? 'profiles' : progress.profilesPending);
  }
}

function appendText(container, message) {
  const paragraph = document.createElement('p');
  paragraph.textContent = t(message);
  container.append(paragraph);
}

function showClue(container, id) {
  const clue = clues[id];
  const illustration = clue.image || (evidenceArt[id] && evidenceArt[id] + '.jpg');
  if (illustration) {
    const img = document.createElement('img');
    img.src = asset(illustration);
    img.alt = t(clue.label);
    if (id === 'arthur-phone') img.className = 'phone-clue';
    if (clue.crop) {
      const { x, y, width, height, sourceWidth } = clue.crop;
      const closeup = document.createElement('div');
      closeup.className = 'clue-closeup';
      closeup.style.aspectRatio = `${width} / ${height}`;
      img.style.width = `${sourceWidth / width * 100}%`;
      img.style.left = `${-x / width * 100}%`;
      img.style.top = `${-y / height * 100}%`;
      closeup.append(img);
      container.append(closeup);
    } else {
      container.append(img);
    }
  }
  appendText(container, clue.detail);
}

function openPanel(kind) {
  lens.hidden = true;
  const body = byId('panel-body');
  const title = byId('panel-title');
  const fromPurse = panel.open && body.querySelector('.purse-contents');
  body.replaceChildren();
  panel.classList.toggle('cast-panel', kind === 'profiles' || kind === 'solve');
  panel.classList.toggle('solve-panel', kind === 'solve');
  panel.classList.toggle('storyline-panel', kind === 'storyline');
  if (kind === 'storyline') {
    title.textContent = t('剧情路线');
    renderStoryline(body, game, index => {
      panel.close();
      send('rewind', { index });
    });
  } else if (kind === 'solve') {
    title.textContent = t('解谜');
    const instruction = document.createElement('p');
    instruction.textContent = t('请选择嫌疑人');
    const warning = document.createElement('p');
    warning.className = 'solve-warning';
    warning.setAttribute('role', 'alert');
    warning.hidden = true;
    const grid = document.createElement('div');
    grid.className = 'suspect-grid';
    for (const [name] of profiles) {
      const card = button(name, () => {
        if (canSolve(game.progress, name)) {
          panel.close();
          send('solve', { suspect: name });
          return;
        }
        grid.hidden = true;
        analytics.emit('choice', { choice: `solve-rejected:${name}` });
        instruction.hidden = true;
        warning.textContent = t('解密失败');
        warning.hidden = false;
      });
      card.className = 'suspect-card';
      const image = document.createElement('img');
      image.src = portraitAsset(portrait[name]);
      image.alt = '';
      const label = document.createElement('span');
      label.textContent = t(name);
      card.replaceChildren(image, label);
      grid.append(card);
    }
    const retry = button('重新选择', () => { grid.hidden = false; instruction.hidden = false; warning.hidden = true; });
    body.append(instruction, warning, grid, retry);
  } else if (kind === 'profiles') {
    title.textContent = t('人物档案');
    const grid = document.createElement('div');
    grid.className = 'cast-grid';
    for (const [name, role, detail, age] of profiles) {
      const card = document.createElement('article');
      const image = document.createElement('img');
      image.src = portraitAsset(portrait[name]);
      image.alt = '';
      const heading = document.createElement('h3');
      heading.textContent = t(name);
      card.append(image, heading);
      appendText(card, age == null ? role : t('{age} 岁 · {role}', { age, role }));
      appendText(card, detail);
      grid.append(card);
    }
    body.append(grid);
    if (game.progress.profilesPending) body.append(button('继续调查', () => panel.close()));
  } else if (Object.hasOwn(characterProfileNames, kind)) {
    const name = characterProfileNames[kind];
    title.textContent = t('人物档案 · {name}', { name });
    const profile = document.createElement('div');
    profile.className = 'character-profile';
    const image = document.createElement('img');
    image.src = portraitAsset(portrait[name]);
    image.alt = t('{name}的立绘', { name });
    const details = document.createElement('div');
    const [, role, description, age] = profiles.find(([member]) => member === name);
    appendText(details, age == null ? role : t('{age} 岁 · {role}', { age, role }));
    appendText(details, description);
    if (kind === 'arthur-profile') {
      const heading = document.createElement('h3');
      heading.textContent = t('与乐队成员的关系');
      const list = document.createElement('ul');
      for (const relationship of arthurRelationships) {
        const item = document.createElement('li');
        item.textContent = t(relationship);
        list.append(item);
      }
      details.append(heading, list);
    }
    profile.append(image, details);
    body.append(profile, button('继续调查', () => panel.close()));
  } else if (kind === 'phone') {
    title.textContent = t('手机');
    body.append(button('打开手电筒', () => {
      panel.close();
      send('flashlight');
    }));
  } else if (kind === 'miko-purse' || kind === 'miko-purse-open') {
    title.textContent = t('小柔的挎包');
    const opened = kind === 'miko-purse-open';
    const image = document.createElement('img');
    image.src = asset(opened ? purseImages.open : purseImages.closed);
    image.alt = t(opened ? '打开的挎包，里面有药盒、诊断书和处方、泛黄的检查记录和一个未拆封的盒子' : '木椅上合着的酒红色挎包');
    if (opened) {
      const contents = document.createElement('div');
      contents.className = 'purse-contents';
      contents.append(image, ...purseHotspots.map(hotspotButton));
      body.append(contents);
      panel.querySelector('form button').focus();
    } else {
      const choices = document.createElement('nav');
      choices.className = 'purse-actions';
      choices.setAttribute('aria-label', t('挎包操作'));
      choices.append(
        button('打开挎包', () => openPanel('miko-purse-open')),
        button('保持原样', () => panel.close()),
      );
      body.append(image, choices);
    }
  } else if (kind === 'clues') {
    title.textContent = t('线索册');
    if (!game.progress.clues.length) appendText(body, '尚未发现线索。');
    for (const id of game.progress.clues) {
      body.append(button(clues[id].label, () => openPanel(id)));
    }
  } else if (kind === 'history') {
    title.textContent = t('游玩记录');
    const list = document.createElement('ol');
    const labels = localizedHistory(game.history);
    game.history.forEach((row, index) => {
      const item = document.createElement('li');
      item.textContent = labels[index];
      if (row.checkpoint && !timingRescue(game.progress)) item.append(' ', button('从此处继续', () => {
        panel.close();
        send('rewind', { index });
      }));
      list.append(item);
    });
    body.append(list);
  } else {
    title.textContent = t(clues[kind].label);
    showClue(body, kind);
    if (fromPurse) {
      const back = button('返回挎包', () => openPanel('miko-purse-open'));
      body.append(back);
      back.focus();
    }
  }
  if (!panel.open) panel.showModal();
}

panel.addEventListener('close', () => {
  if (game?.progress.profilesPending && !panel.open) send('dismiss-profiles');
});

byId('language').onchange = event => {
  setLanguage(event.target.value);
  applyPageLanguage(document);
  notify('');
  render();
};

byId('invite-form').onsubmit = event => {
  event.preventDefault();
  const input = byId('invite-code');
  if (input.value.trim() !== INVITE_CODE) {
    byId('invite-error').hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    input.select();
    return;
  }
  accessGranted = true;
  try { sessionStorage.setItem(INVITE_KEY, 'granted'); } catch {}
  input.value = '';
  input.removeAttribute('aria-invalid');
  byId('invite-error').hidden = true;
  render();
  byId('new').focus();
};
byId('new').onclick = () => {
  if (!accessGranted) return;
  if (saved && !confirm(t('开始新游戏会覆盖本次进度和记录。继续吗？'))) return;
  notify('');
  game = newGame();
  save();
  analytics.begin(game, sessionId, true);
  render();
};
byId('continue').onclick = () => {
  if (!accessGranted || !saved) return;
  game = saved;
  analytics.begin(game, sessionId);
  render();
};
byId('exit').onclick = () => {
  if (!confirm(t('退出会清除本次进度及记录。继续吗？'))) return;
  analytics.stop();
  notify('');
  updateSessionId(null);
  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SAVE_KEY);
  } catch {
    notify('浏览器未允许清除会话存档。');
  }
  saved = game = null;
  lensEnabled = false;
  byId('lens-toggle').setAttribute('aria-pressed', 'false');
  render();
  byId('new').focus();
};
byId('back').onclick = () => send('back');
byId('forward').onclick = () => send('forward');
byId('dialogue').onclick = () => send('forward');
document.addEventListener('keydown', event => {
  const isControl = event.target instanceof Element && event.target.closest('button, input, select, textarea, a');
  if (event.key !== 'Enter' || panel.open || !game?.progress.dialogue) return;
  if (isControl && event.target !== byId('dialogue')) return;
  event.preventDefault();
  if (!event.repeat) send('forward');
});
document.querySelectorAll('[data-panel]').forEach(control => {
  control.onclick = () => openPanel(control.dataset.panel);
});

byId('lens-toggle').onclick = () => {
  lensEnabled = !lensEnabled;
  lens.hidden = true;
  byId('lens-hint').hidden = !lensEnabled;
  render();
  if (lensEnabled) stage.focus({ preventScroll: true });
};
function updateLens(point) {
  if (!lensEnabled || byId('lens-toggle').disabled || panel.open) return;
  lensPoint = point.map(value => Math.max(0, Math.min(100, value)));
  const bounds = stage.getBoundingClientRect();
  const x = bounds.width * lensPoint[0] / 100;
  const y = bounds.height * lensPoint[1] / 100;
  lens.hidden = false;
  const radius = lens.offsetWidth / 2;
  const zoom = 2.4;
  lens.style.left = x + 'px';
  lens.style.top = y + 'px';
  lens.style.backgroundSize = `${bounds.width * zoom}px ${bounds.height * zoom}px`;
  lens.style.backgroundPosition = `${radius - x * zoom}px ${radius - y * zoom}px`;
  lensTarget = lensTargets.find(item => pointInHotspot(lensPoint, item.rect)) ?? null;
  lens.classList.toggle('found', Boolean(lensTarget));
  const hint = byId('lens-hint');
  const text = t(lensTarget ? '发现细节，点击或按回车检查。' : '移动放大镜寻找细节；方向键移动，回车检查。');
  if (hint.textContent !== text) hint.textContent = text;
  hint.hidden = false;
}
function placeLens(event) {
  if (!lensEnabled || panel.open) return;
  const bounds = stage.getBoundingClientRect();
  updateLens([(event.clientX - bounds.left) / bounds.width * 100,
    (event.clientY - bounds.top) / bounds.height * 100]);
}
function inspectLens() {
  if (!lensEnabled || lens.hidden || !lensTarget || panel.open) return;
  send(lensTarget.id, { inspection: { tool: 'magnifier', scene: game.progress.visiting ?? game.progress.scene,
    point: [...lensPoint] } });
}
stage.addEventListener('pointerdown', placeLens);
stage.addEventListener('pointermove', placeLens);
stage.addEventListener('pointerleave', () => {
  lens.hidden = true;
  lensTarget = null;
  byId('lens-hint').hidden = true;
});
stage.addEventListener('click', event => {
  if (!lensEnabled) return;
  placeLens(event);
  inspectLens();
});
stage.addEventListener('keydown', event => {
  if (!lensEnabled || panel.open || event.target !== stage) return;
  const movement = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[event.key];
  if (movement) {
    event.preventDefault();
    updateLens([lensPoint[0] + movement[0], lensPoint[1] + movement[1]]);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) inspectLens();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    lensEnabled = false;
    lens.hidden = true;
    byId('lens-hint').hidden = true;
    render();
    byId('lens-toggle').focus();
  }
});
initializeSession();
render();
loadGameImages();
