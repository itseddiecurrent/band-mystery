import { canShowActor, tideArt, seriousPortraits } from './illustrations.mjs';
import { audition, waveform } from './tide-audio.mjs';
import { profiles, clues, portraitFor } from './content.mjs';
import { t, localizedLine, applyPageLanguage, setLanguage, getLanguage } from './i18n.mjs?v=party-2';
import * as game from './tide-engine.mjs';
import { buildMap } from './tide-map.mjs';

const key = 'band-mystery.echo.1';
const artURL = (file) =>
  './assets/' + (file === 'arthur-phone-lock-screen.png' ? file : file.replace(/\.(jpg|png)$/, '') + '.jpg');
const node = (parent, tag, cls = '', text = '') => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  parent.append(el);
  return el;
};
const label = (id) => t(game.name(id));
const btn = (parent, text, click, cls = '') => {
  const el = node(parent, 'button', cls, text);
  el.onclick = click;
  return el;
};
const portrait = (root, speaker, id, serious = false) => {
  const file = (serious && seriousPortraits[speaker]) || portraitFor(speaker, id);
  if (file) {
    const actor = node(root, 'img', 'actor');
    actor.alt = t(speaker);
    actor.src = './assets/portraits/' + file.replace('.png', '.webp');
  }
};
function read(row, s) {
  if (row.id) {
    const [speaker, text, meta] = localizedLine({ dialogue: row, clues: s.clues });
    return [t(speaker), text, meta?.image, speaker];
  }
  if (row.entry) return [label(row.entry), t(game.detail(row.entry)), clues[row.entry]?.image];
  const parts = row.key.split(':');
  const speaker = parts.length > 1 ? game.speakers[parts[0]] : null;
  return [t(speaker), label(parts.at(-1)), null, speaker];
}

export function installTide(granted) {
  const main = document.querySelector('main');
  const root = node(document.body, 'section', 'tide');
  root.hidden = true;
  const canvas = node(root, 'canvas');
  // Keep the current scene mounted while changing lines and decoding the next scene.
  let background = node(root, 'img', 'backdrop');
  background.hidden = true;
  let requested = '';
  function setScene(file) {
    if (!file) {
      requested = '';
      background.hidden = true;
      return;
    }
    const url = artURL(file);
    background.hidden = false;
    if (requested === url) return;
    requested = url;
    if (background.getAttribute('src') === url) return;
    const image = new Image();
    image.className = 'backdrop';
    image.alt = '';
    image.src = url;
    image
      .decode()
      .then(() => {
        if (requested !== url) return;
        background.replaceWith(image);
        background = image;
      })
      .catch(() => {
        if (requested === url) requested = '';
      });
  }
  const pins = node(root, 'div', 'pins');
  const view = node(root, 'div', 'view');
  const bar = node(root, 'div', 'bar');
  const overlay = node(root, 'div', 'sheet');
  const resume = document.getElementById('echo-resume');
  let map,
    book,
    modal = null,
    selection = [],
    who = [],
    message = '',
    failed = false;
  const current = () => book.nodes[book.at].state;
  const archive = () =>
    book.nodes.filter((n) => n.state.phase === 'end' && n.completed).map((n) => n.state.label);
  const playing = () => book.line < current().script.length;
  const seenKey = (row) =>
    JSON.stringify(row) + (row.id === 'sunset' ? current().clues.includes('old-photo') : '');
  try {
    const restored = JSON.parse(localStorage.getItem(key));
    const state = restored?.nodes?.[restored.at]?.state;
    if (
      Array.isArray(state?.script) &&
      Number.isInteger(restored.line) &&
      restored.line >= 0 &&
      restored.line <= state.script.length &&
      restored.seen
    )
      book = game.migrateLockeDeath(restored);
  } catch {}
  resume.hidden = !book?.nodes?.length;
  window.addEventListener('pagehide', () => {
    if (!root.hidden) save();
  });
  function save() {
    if (map?.position) book.position = map.position;
    try {
      localStorage.setItem(key, JSON.stringify(book));
    } catch {
      failed = true;
    }
    resume.hidden = false;
  }
  function exit() {
    save();
    root.hidden = true;
    main.hidden = false;
    applyPageLanguage(document);
    resume.focus();
  }
  function show(id = null) {
    modal = id;
    selection = [];
    who = [];
    message = '';
    render();
  }
  function jump(at, line = 0) {
    book.site = null;
    book.at = at;
    book.line = line;
    save();
    show();
  }
  function push(state) {
    const found = book.nodes.findIndex(
      (n) =>
        n.parent === book.at &&
        n.state.label === state.label &&
        n.state.phase === state.phase &&
        n.state.clues.join() === state.clues.join(),
    );
    if (found >= 0) return jump(found);
    book.nodes.push({ parent: book.at, state });
    jump(book.nodes.length - 1);
  }
  function open(reset) {
    if (!granted()) return;
    if (reset && book && !confirm(label('confirm'))) return;
    if (reset || !book) book = { nodes: [{ parent: -1, state: game.start() }], at: 0, line: 0, seen: {} };
    root.hidden = false;
    main.hidden = true;
    map ??= buildMap(canvas, pins);
    map.reset?.(book.position);
    track = book.track || 'one';
    offset = book.offset || 0;
    save();
    show();
  }
  document.getElementById('echo-new').onclick = () => open(true);
  resume.onclick = () => open(false);
  function advance(skip = false) {
    const s = current();
    if (!playing()) return;
    while (playing()) {
      const k = seenKey(s.script[book.line]);
      if (skip && !book.seen[k]) break;
      book.seen[k] = true;
      book.line++;
      if (!skip) break;
    }
    if (!playing()) book.nodes[book.at].completed = true;
    save();
    render();
  }
  let track = 'one',
    offset = 0;
  function mixer(s) {
    map.focus('well');
    const deck = node(view, 'div', 'speech mixer');
    node(deck, 'b', '', label('tuning'));
    const tabs = node(deck, 'div', 'choices');
    for (const id of Object.keys(game.tapes))
      btn(
        tabs,
        label(id),
        () => {
          track = id;
          book.track = id;
          save();
          render();
        },
        track === id ? 'active' : '',
      );
    function draw(value, color) {
      const c = node(deck, 'canvas', 'wave');
      c.width = 780;
      c.height = 100;
      waveform(c, value, color);
      return c;
    }
    draw(game.delay[track], '#e9ac6c');
    const lower = draw(offset, '#99d2cd');
    const slider = node(deck, 'input');
    slider.type = 'range';
    slider.max = 56;
    slider.value = offset;
    slider.setAttribute('aria-label', label('offset'));
    const display = node(deck, 'span');
    const update = () => {
      offset = Number(slider.value);
      waveform(lower, offset, '#99d2cd');
      display.textContent = label('offset') + '  +' + offset;
    };
    slider.oninput = () => {
      update();
      book.offset = offset;
      save();
    };
    update();
    const nav = node(deck, 'div', 'choices');
    btn(nav, label('play'), () => audition(offset, game.delay[track]));
    btn(nav, label('mix'), () => {
      const scene = game.tune(s, track, offset);
      if (scene) push(scene);
      else display.textContent = label('out');
    });
    const all = game.chorus(s, archive());
    if (all) btn(nav, label('chorus'), () => push(all));
    btn(nav, label('fade'), () => push(game.decide(s, 'fade')));
  }
  function header(s) {
    bar.replaceChildren();
    node(bar, 'strong', '', label(s.phase) + '   /   ' + game.clock(s));
    for (const id of s.victim === 'L' ? ['chart'] : ['notes', 'people', 'log', 'chart'])
      btn(bar, label(id), () => show(id), modal === id ? 'active' : '');
    const lang = btn(bar, getLanguage() === 'zh' ? 'EN' : 'ZH', () => {
      setLanguage(getLanguage() === 'zh' ? 'en' : 'zh');
      applyPageLanguage(document);
      render();
    });
    lang.setAttribute('aria-label', label('switch'));
    btn(bar, '×', exit).setAttribute('aria-label', label('exit'));
    if (failed) node(bar, 'span', '', label('lost'));
  }
  const speechSize = new ResizeObserver(([{ target }]) => {
    if (target.isConnected) root.style.setProperty('--speech-top', target.offsetTop + 'px');
  });
  function dialogue(s) {
    const row = s.script[book.line] || s.script.at(-1);
    const [speaker, text, art, person] = read(row, s);
    const image = tideArt(s, row, game.sceneArt(s), art);
    setScene(image);
    if (!image) map.focus(s.place);
    if (person && canShowActor(image)) {
      const serious = row.id !== 'opening-backstage' && (row.id === 'opening' || s.phase !== 'intro');
      portrait(view, person, row.id || 'opening-backstage', serious);
    }
    const panel = node(view, 'div', 'speech');
    if (!canShowActor(image)) {
      panel.classList.add('cutaway');
      speechSize.observe(panel);
    }
    const card = btn(panel, '', () => advance(), 'card');
    node(card, 'b', '', speaker || label(s.phase));
    node(card, 'span', '', text);
    if (playing()) {
      const nav = node(panel, 'div', 'nav');
      btn(nav, label('previous'), () => jump(book.at, book.line - 1)).disabled = !book.line;

      btn(nav, label('next'), () => advance());
    } else {
      card.disabled = true;
      const opts = node(panel, 'div', 'choices');
      for (const id of s.options) btn(opts, label(id), () => push(game.decide(s, id)));
    }
  }
  function inspect(s, id) {
    const [image, ...spots] = game.sites(s)[id];
    speechSize.disconnect();
    view.replaceChildren();
    pins.replaceChildren();
    map.focus(id);
    const frame = node(view, 'div', 'frame');
    const photo = node(frame, 'img');
    photo.alt = label(game.siteLabel(id));
    photo.onload = () => {
      frame.style.setProperty('--ratio', photo.naturalWidth / photo.naturalHeight);
    };
    photo.src = artURL(image);
    for (const [entry, x, y, width, height] of spots) {
      const done = s.clues.includes(entry);
      const hotspot = btn(frame, '', () => (done ? show(entry) : push(game.collect(s, entry, id))), 'spot');
      hotspot.setAttribute('aria-label', label(entry));
      Object.assign(hotspot.style, { left: x + '%', top: y + '%', width: width + '%', height: height + '%' });
    }
    const dock = node(view, 'div', 'dock');
    btn(dock, '‹  ' + label('map'), () => {
      book.site = null;
      save();
      show();
    });
    node(dock, 'span', '', photo.alt + '   /   ' + label('inspect'));
    const zoom = btn(dock, '＋', () => {
      panX = panY = 0;
      const expanded = frame.classList.toggle('zoomed');
      zoom.textContent = expanded ? '−' : '＋';
      frame.style.setProperty('--pan-x', '0px');
      frame.style.setProperty('--pan-y', '0px');
    });
    zoom.setAttribute('aria-label', t('放大镜'));
    let drag,
      panX = 0,
      panY = 0;
    frame.onpointerdown = (e) => {
      if (frame.classList.contains('zoomed')) drag = [e.clientX, e.clientY, panX, panY];
    };
    frame.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag[0],
        dy = e.clientY - drag[1];
      if (Math.hypot(dx, dy) < 6) return;
      frame.setPointerCapture(e.pointerId);
      const clamp = (v, b) => Math.max(-b, Math.min(v, b));
      panX = clamp(drag[2] + dx, frame.clientWidth * 0.65);
      panY = clamp(drag[3] + dy, frame.clientHeight * 0.65);
      frame.style.setProperty('--pan-x', panX + 'px');
      frame.style.setProperty('--pan-y', panY + 'px');
    };
    frame.onpointerup = frame.onpointercancel = frame.onpointerleave = () => (drag = null);
  }
  function atlas(s) {
    const before = s.phase === 'intro';
    const locations = before ? { ...game.visits, ...game.rooms } : game.sites(s);
    for (const id of Object.keys(locations)) {
      const timed = before && Object.hasOwn(game.visits, id);
      const used = timed && game.visits[id].slice(2).some((k) => game.has(s, k));
      const el = btn(pins, label(timed ? id : game.siteLabel(id)), () => {
        if (timed) push(game.visit(s, id));
        else {
          book.site = id;
          save();
          render();
        }
      });
      el.dataset.id = id;
      el.disabled = used;
    }
    const status = node(view, 'div', 'floor-tag');
    map.focus(null, before, (level) => (status.textContent = label(level)));
    const dock = node(view, 'div', 'dock');
    if (map.toggle)
      btn(dock, label(map.walking ? 'wide' : 'walk'), () => {
        map.toggle();
        render();
      });
    if (map.walking) {
      const pad = node(view, 'div', 'pad');
      for (const [direction, symbol, dx, dz] of [
        ['north', '↑', 0, -1],
        ['west', '←', -1, 0],
        ['south', '↓', 0, 1],
        ['east', '→', 1, 0],
      ]) {
        const button = btn(pad, symbol, (e) => {
          if (!e.detail) map.step(dx, dz);
        });
        button.setAttribute('aria-label', label(direction));
        let repeat;
        button.onpointerdown = (e) => {
          button.setPointerCapture(e.pointerId);
          map.step(dx, dz);
          repeat = setInterval(() => {
            if (!button.isConnected || root.hidden || modal) clearInterval(repeat);
            else map.step(dx, dz);
          }, 65);
        };
        button.onlostpointercapture = () => clearInterval(repeat);
      }
      if (!matchMedia('(pointer:coarse)').matches) node(dock, 'span', '', label('move'));
    } else node(dock, 'span', '', label(matchMedia('(pointer:coarse)').matches ? 'touch' : 'drag'));
    if (!before) btn(dock, label(s.route === 'safe' ? 'life' : 'case'), () => show('case'));
  }
  function chart(panel) {
    const tools = node(panel, 'div', 'branches');
    const scroller = node(panel, 'div', 'graph');
    const nearest = Array.from({ length: book.nodes.length }, (_, i) => i).filter(
      (i) => book.nodes[i].state.mixer || book.nodes[i].state.options.length,
    );
    const saved = new Set();
    for (const i of nearest) {
      const state = book.nodes[i].state;
      const key = state.mixer ? 'tuning' : state.label;
      if (saved.has(key)) continue;
      saved.add(key);
      btn(tools, label(key), () => jump(i, state.script.length));
    }
    scroller.onwheel = (e) => {
      if (
        !e.shiftKey &&
        Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
        scroller.scrollHeight <= scroller.clientHeight
      ) {
        e.preventDefault();
        scroller.scrollLeft += e.deltaY;
      }
    };
    let grabbing;
    scroller.onpointerdown = (e) => {
      if (e.pointerType === 'mouse' && !e.target.closest('button')) {
        grabbing = [e.clientX + scroller.scrollLeft, e.clientY + scroller.scrollTop];
        scroller.setPointerCapture(e.pointerId);
      }
    };
    scroller.onpointermove = (e) => {
      if (!grabbing) return;
      scroller.scrollLeft = grabbing[0] - e.clientX;
      scroller.scrollTop = grabbing[1] - e.clientY;
    };
    scroller.onlostpointercapture = () => (grabbing = null);
    const tree = node(scroller, 'div', 'tree');
    const children = book.nodes.map(() => []);
    book.nodes.forEach(({ parent }, i) => children[parent]?.push(i));
    const path = new Set();
    for (let i = book.at; i >= 0; i = book.nodes[i].parent) path.add(i);
    let active;
    function branch(i, parent) {
      const s = book.nodes[i].state;
      const box = node(parent, 'div', 'branch' + (path.has(i) ? ' lit' : ''));
      const el = btn(box, '', () => jump(i), 'knot' + (book.at === i ? ' active' : ''));
      node(el, 'small', '', game.clock(s) + (book.at === i ? '   ◈' : ''));
      node(el, 'span', '', label(s.phase === 'end' && !book.nodes[i].completed ? 'end' : s.label));
      if (book.at === i) active = el;
      const next = node(box, 'div', 'limbs');
      for (const child of children[i]) branch(child, next);
      for (const option of s.options)
        if (
          !children[i].some(
            (j) => book.nodes[j].state.label === option || book.nodes[j].state.flags.at(-1) === option,
          )
        )
          node(next, 'div', 'unknown', '◇  ' + label('unseen'));
    }
    branch(0, tree);
    requestAnimationFrame(() => active.scrollIntoView({ block: 'center', inline: 'center' }));
  }
  function journal(panel, s, filing) {
    const safe = s.route === 'safe';
    const recordings = game.fragments(archive());
    if (recordings.length && !filing) {
      const details = node(panel, 'details');
      node(details, 'summary', '', label('shards') + '   ' + recordings.length + ' / 8');
      for (const id of recordings) node(details, 'p', '', label('shard' + id));
      if (!s.clues.length) return;
    }
    const row = node(panel, 'div', 'choices');
    if (filing && !safe) {
      node(row, 'b', '', label(s.bay ? 'whoElse' : 'who'));
      for (const id of game.suspects)
        btn(
          row,
          label(id),
          () => {
            if (who.includes(id)) who = who.filter((k) => k !== id);
            else if (!s.bay) who = [id];
            else if (who.length < 2) who.push(id);
            render();
          },
          who.includes(id) ? 'active' : '',
        );
    }
    if (!filing || !safe)
      node(panel, 'p', '', label(message || (filing ? 'proof' : s.clues.length ? 'choose' : 'empty')));
    const controls = node(panel, 'div', 'choices');
    controls.classList.add('comparison');
    const ok = btn(controls, label(filing ? (safe ? 'life' : 'send') : 'link'), () => {
      if (filing) return push(game.finish(s, who, selection, archive()));
      const next = game.compare(s, selection);
      if (next) push(next);
      else {
        message = 'nothing';
        selection = [];
        render();
      }
    });
    const update = () =>
      (ok.disabled = !(filing && safe) && (selection.length !== 2 || (filing && !who.length)));
    update();
    if (filing && safe) return;
    for (const id of s.clues) {
      const item = node(panel, 'div', 'entry');
      const toggle = btn(item, selection.includes(id) ? '◆' : '◇', () => {
        message = '';
        if (selection.includes(id)) selection = selection.filter((v) => v !== id);
        else if (selection.length < 2) selection.push(id);
        toggle.textContent = selection.includes(id) ? '◆' : '◇';
        update();
      });
      toggle.setAttribute('aria-label', label(id));
      const copy = node(item, 'div');
      node(copy, 'b', '', label(id));
      node(copy, 'p', '', t(game.detail(id)));
    }
  }
  function sheet(s) {
    overlay.replaceChildren();
    overlay.hidden = !modal;
    if (!modal) return;
    const top = node(overlay, 'div', 'top');
    node(top, 'h2', '', label(modal));
    btn(top, label('return') + '  ×', () => show());
    const panel = node(overlay, 'div', 'paper');
    if (modal === 'chart') chart(panel);
    else if (modal === 'notes' || modal === 'case') journal(panel, s, modal === 'case');
    else if (modal === 'people')
      for (const [person, job, bio] of profiles) {
        const row = node(panel, 'div', 'entry');
        portrait(row, person);
        const info = node(row, 'div');
        node(info, 'b', '', t(person) + '   /   ' + t(job));
        node(info, 'p', '', t(bio));
      }
    else if (modal === 'log') {
      for (let i = book.at; i >= 0; i = book.nodes[i].parent) {
        const state = book.nodes[i].state;
        for (const line of state.script.slice(0, i === book.at ? book.line + 1 : undefined).reverse()) {
          const [speaker, text] = read(line, state);
          node(panel, 'b', '', speaker);
          node(panel, 'p', '', text);
        }
      }
    } else node(panel, 'p', '', t(game.detail(modal)));
  }
  function render() {
    const s = current();
    speechSize.disconnect();
    view.replaceChildren();
    pins.replaceChildren();
    header(s);
    if (!playing() && !s.options.length && s.phase !== 'end') setScene(null);
    if (playing() || s.options.length) dialogue(s);
    else if (s.mixer) mixer(s);
    else if (s.phase === 'end') {
      setScene(game.sceneArt(s));
      const end = node(view, 'div', 'finale');
      node(end, 'small', '', label(s.victim === 'L' ? 'gameOver' : 'end'));
      node(end, 'h1', '', label(s.label));
      btn(end, label('chart'), () => show('chart'));
      btn(end, label('repeat'), () => jump(0, book.nodes[0].state.script.length));
    } else if (book.site) inspect(s, book.site);
    else atlas(s);
    view.inert = pins.inert = Boolean(modal);
    sheet(s);
  }
  const held = new Map();
  let frame = 0,
    lastTick = 0;
  const exploring = () => !root.hidden && !modal && map?.walking && pins.children.length;
  function walk(now) {
    frame = 0;
    if (!exploring() || !held.size) {
      held.clear();
      return;
    }
    let dx = 0,
      dz = 0;
    for (const [x, z] of held.values()) {
      dx += x;
      dz += z;
    }
    const length = Math.hypot(dx, dz);
    if (length) map.step(dx / length, dz / length, Math.min(70, now - lastTick) * 0.0046);
    lastTick = now;
    frame = requestAnimationFrame(walk);
  }
  document.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (!modal && map.walking && pins.children.length) {
      const directions = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0],
      };
      const direction = directions[e.key] || directions[e.key.toLowerCase()];
      if (Array.isArray(direction)) {
        e.preventDefault();
        if (!e.repeat) {
          map.step(...direction);
          held.set(e.key.toLowerCase(), direction);
          if (!frame) {
            lastTick = performance.now();
            frame = requestAnimationFrame(walk);
          }
        }
        return;
      }
    }
    if (e.repeat) return;
    if (!modal && playing() && e.key === 'Control') advance(true);
    if (e.key === 'Escape') {
      if (!modal) {
        book.site = null;
        save();
      }
      show();
    }
    if (
      !modal &&
      playing() &&
      [' ', 'ArrowRight', 'Enter'].includes(e.key) &&
      e.target.tagName !== 'BUTTON'
    ) {
      e.preventDefault();
      advance();
    }
  });
}
