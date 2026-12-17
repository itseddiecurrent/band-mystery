import { scenes, roomObservations, roomInteractions } from './content.mjs?v=magnifier-clues-1';
import { spots, roomAt } from './house.mjs';

// Story locations and the physical spots where Locke resumes walking.
export const roomSpots = {
  wake: 'lounge',
  landing: 'house',
  arthur: 'base',
  tony: 'inn',
  yard: 'pier',
  'tony-car': 'lot',
  'tony-tire-tracks': 'lot',
  'bedroom-hall': 'house',
  'band-bedroom': 'room',
  'miko-lili-bedroom': 'girls',
  cornfield: 'field',
  fireplace: 'well',
};

const directions = {
  ArrowUp: [0, -1, '向前走'],
  ArrowLeft: [-1, 0, '向左走'],
  ArrowDown: [0, 1, '向后走'],
  ArrowRight: [1, 0, '向右走'],
};
const keys = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' };
let map, dialog, pins, level, toggle, pad, canvas, help, actions;
function element(parent, name, label = '') {
  const el = document.createElement(name);
  el.textContent = label;
  parent.append(el);
  return el;
}

function setup(t) {
  dialog = element(document.body, 'dialog');
  dialog.id = 'house-map';
  canvas = element(dialog, 'canvas');
  // The first destination can disappear when walking mode filters distant rooms.
  // Give the keyboard a stable target even before the player clicks the map.
  canvas.tabIndex = 0;
  canvas.autofocus = true;
  canvas.setAttribute('aria-label', t('住宅地图'));
  pins = element(dialog, 'div');
  pins.className = 'rooms';
  const bar = element(dialog, 'header');
  level = element(bar, 'strong');
  toggle = element(bar, 'button');
  const close = element(bar, 'button', '×');
  close.setAttribute('aria-label', t('关闭'));
  close.onclick = () => dialog.close();
  help = element(dialog, 'p');
  help.setAttribute('role', 'status');
  actions = element(dialog, 'div');
  actions.className = 'room-actions';
  pad = element(dialog, 'div');
  pad.className = 'directions';
  const stop = () => map?.motion?.stop();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  dialog.onclose = stop;
  window.addEventListener('blur', stop);
  for (const [key, [x, z, label]] of Object.entries(directions)) {
    const control = element(
      pad,
      'button',
      { ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→' }[key],
    );
    control.setAttribute('aria-label', t(label));
    control.onpointerdown = (e) => {
      control.setPointerCapture(e.pointerId);
      map.motion.press(e.pointerId, directions[key]);
    };
    control.onpointerup =
      control.onpointercancel =
      control.onlostpointercapture =
        (e) => map.motion.release(e.pointerId);
    control.onclick = (e) => {
      if (!e.detail) map.step(x, z);
    };
  }
  dialog.onkeydown = (e) => {
    const direction = directions[keys[e.key.toLowerCase()] || e.key];
    if (!direction || !map?.walking || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) map.motion.press(e.code || e.key.toLowerCase(), direction);
  };
  dialog.onkeyup = (e) => map?.motion?.release(e.code || e.key.toLowerCase());
  toggle.onclick = () => {
    stop();
    map.toggle();
    toggle.textContent = t(map.walking ? '俯瞰' : '步行');
    pad.hidden = help.hidden = actions.hidden = !map.walking;
    map.draw();
  };
}

export async function openHouse(location, routes, t, { enter, progress, inspect } = {}) {
  if (!dialog) setup(t);
  dialog.setAttribute('aria-label', t('住宅地图'));
  function showInstructions() {
    actions.replaceChildren();
    help.textContent = t('用方向键或 WASD 移动，走进房间即可调查。');
    help.classList.remove('observation');
  }
  showInstructions();
  function offerActions(room) {
    showInstructions();
    const options = roomInteractions[room];
    if (!options) return;
    const [label, description, other] = options;
    const say = text => {
      help.classList.add('observation');
      help.textContent = t(text);
    };
    const add = (name, perform) => {
      const control = element(actions, 'button', t(name));
      control.onclick = () => {
        map.motion.stop();
        canvas.focus({ preventScroll: true });
        perform();
      };
    };
    add(label, () => say(description));
    const awake = room === 'tony' && progress?.tonyAwake;
    if (!awake && !progress?.searchedBedrooms?.includes(room) && !(room === 'arthur' && progress?.scene !== 'landing'))
      add(other, () => say(roomObservations[room]));
    // Use the same evidence actions as the illustrated scene. Never inspect a
    // room on another floor, during a preview, or through a locked story gate.
    if (!inspect || room !== progress?.scene || progress.visiting) return;
    const id = {
      'band-bedroom': 'bedroom-shoe', 'miko-lili-bedroom': 'miko-purse',
      'tony-car': 'tony-tire-tracks',
      tony: !progress.searchingJammer && (progress.tonyAwake ? 'milk' : 'wake-tony'),
      arthur: !progress.searchingJammer && (progress.examined ? 'arthur-phone' : 'body'),
    }[room];
    const hotspot = scenes[room].hotspots.find(item => item.id === id);
    if (hotspot) add(hotspot.label, () => {
      dialog.close();
      inspect(id);
    });
  }
  function trigger(room, fallback) {
    if (!dialog.open) return;
    if (!room) return showInstructions();
    if (!fallback && room === 'landing') return offerActions(room);
    if (enter?.(room)) {
      map?.motion?.stop();
      dialog.close();
    } else if (fallback) {
      dialog.close();
      fallback();
    } else {
      offerActions(room);
    }
  }
  pins.replaceChildren();
  for (const { destination, perform } of routes) {
    const pin = element(pins, 'button', t(scenes[destination].label));
    pin.dataset.id = roomSpots[destination];
    pin.onclick = () => trigger(destination, perform);
  }
  level.textContent = t(scenes[location].label);
  pins.classList.add('atlas');
  toggle.hidden = pad.hidden = help.hidden = true;
  dialog.showModal();
  canvas.focus({ preventScroll: true });
  // The same destinations remain usable if the renderer is unavailable.
  if (!map) {
    const renderer = await import('./tide-map.mjs').catch(() => null);
    if (!dialog.open || !renderer) return;
    map = renderer.buildMap(canvas, pins);
  }
  if (!map.step) return;
  const [x, z, upper = false] = spots[roomSpots[location]];
  map.reset({ x, z, upper }, room => trigger(room));
  actions.hidden = false;
  offerActions(roomAt(map.position));
  pins.classList.remove('atlas');
  toggle.hidden = pad.hidden = help.hidden = false;
  toggle.textContent = t('俯瞰');
  const levels = {
    level1: '一楼',
    level2: '二楼',
    stairLevel: '楼梯',
    yardLevel: '后院',
    frontLevel: '停车处',
  };
  map.focus(null, true, (id) => {
    const name = t(levels[id]);
    if (level.textContent !== name) level.textContent = name;
  });
}
