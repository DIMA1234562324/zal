'use strict';
// Дневник зала: упражнения, уровни настроек тренажёров, подходы по датам, прогресс.
// Все данные — в localStorage этого устройства (ключ KEY). Копия — через меню «⋯».

const KEY = 'gymlog-v1';
const GROUPS = ['Ноги', 'Спина', 'Грудь', 'Плечи', 'Руки', 'Пресс', 'Кардио', 'Другое'];
const PRESETS = ['Сиденье', 'Спинка', 'Валик', 'Рукояти', 'Платформа', 'Высота блока', 'Угол наклона'];
const SAMPLES = [
  ['Жим ногами', 'Ноги', ['Сиденье', 'Спинка']],
  ['Разгибание ног сидя', 'Ноги', ['Сиденье', 'Спинка', 'Валик']],
  ['Сгибание ног лёжа', 'Ноги', ['Валик']],
  ['Тяга верхнего блока', 'Спина', ['Валик бёдер', 'Сиденье']],
  ['Жим от груди в тренажёре', 'Грудь', ['Сиденье', 'Рукояти']],
  ['Жим штанги лёжа', 'Грудь', []],
];

// Медиа оформления «Берсерк». Свои файлы — из папки media (присланы владельцем), остальное подгружается с сайтов-источников.
const MEDIA = {
  sword: 'https://v1.pinimg.com/videos/iht/720p/ef/0d/a4/ef0da4dd9a3d5cfaabb07309f663a976.mp4', // меч в траве, снят набок
  swordPoster: 'media/arsenal-src.jpg',
  exBg: 'https://i.pinimg.com/736x/90/9f/aa/909faa20f964c0e2ffa79baa484ba847.jpg',
  put: 'media/put.jpg',
  intro: 'media/intro-fury.webp', introLast: 'media/intro-fury-last.jpg',
};

let db = load();
const st = { view: 'list', exId: null, filter: 'Все', date: today(), metric: 'w', form: null, draft: null, stack: [], replacing: false };
const $app = document.getElementById('app');

/* ---------- данные ---------- */
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.exercises) && Array.isArray(d.sets)) return d; } catch (e) {}
  return { exercises: [], sets: [] };
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const exById = id => db.exercises.find(e => e.id === id);
function setsOf(id) { return db.sets.filter(s => s.exId === id).sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts); }
function topSet(sets) { return sets.reduce((t, s) => (!t || s.weight > t.weight || (s.weight === t.weight && s.reps > t.reps)) ? s : t, null); }
function byDay(id) {
  const m = new Map();
  setsOf(id).forEach(s => { if (!m.has(s.date)) m.set(s.date, []); m.get(s.date).push(s); });
  return [...m].map(([date, sets]) => ({ date, sets, top: topSet(sets), maxReps: Math.max(...sets.map(s => s.reps)), vol: sets.reduce((a, s) => a + s.weight * s.reps, 0) }));
}

/* ---------- форматирование ---------- */
function today() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
const fmt = n => String(+(+n).toFixed(2)).replace('.', ',');
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const dShort = iso => iso.slice(8, 10) + '.' + iso.slice(5, 7);
const dLong = iso => new Date(iso + 'T12:00').toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wTxt = w => w ? fmt(w) + ' кг' : 'без веса';
const setsLine = e => e.settings.length ? e.settings.map(s => esc(s.name) + ' ' + s.level).join(' · ') : 'свободный вес';

/* ---------- графики ---------- */
function chart(pts, unit) {
  const W = 340, H = 180, pl = 16, pr = 18, pt = 26, pb = 24, n = pts.length;
  let mn = Math.min(...pts.map(p => p.v)), mx = Math.max(...pts.map(p => p.v));
  if (mn === mx) { mn -= 1; mx += 1; }
  const pad = (mx - mn) * 0.15; mn -= pad; mx += pad / 2;
  const X = i => n === 1 ? W / 2 : pl + i * (W - pl - pr) / (n - 1), Y = v => pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb);
  const every = Math.ceil(n / 7), show = i => (n - 1 - i) % every === 0;
  const line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="График, ${unit}"><defs><linearGradient id="gF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3241b" stop-opacity=".45"/><stop offset="1" stop-color="#b3241b" stop-opacity="0"/></linearGradient></defs>`;
  for (let k = 0; k < 3; k++) { const y = pt + k * (H - pt - pb) / 2; s += `<line x1="${pl}" x2="${W - pr + 8}" y1="${y}" y2="${y}" stroke="#2a221f" stroke-dasharray="2 4"/>`; }
  if (n > 1) s += `<polygon points="${X(0)},${H - pb} ${line} ${X(n - 1)},${H - pb}" fill="url(#gF)"/><polyline class="ln" points="${line}" fill="none" stroke="#e8452f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 6px rgba(232,69,47,.6))"/>`;
  pts.forEach((p, i) => {
    const x = X(i), y = Y(p.v);
    s += `<g class="pt" style="animation-delay:${(.3 + i * Math.min(.14, 1 / n)).toFixed(2)}s;transform-origin:${x}px ${y}px"><rect x="${x - 4}" y="${y - 4}" width="8" height="8" transform="rotate(45 ${x} ${y})" fill="#0a0807" stroke="#e8452f" stroke-width="2"/>`;
    if (show(i)) s += `<text x="${x}" y="${y - 11}" font-size="11" font-family="Oswald,sans-serif" font-weight="700" text-anchor="middle" fill="#ece2cf">${fmt(p.v)}</text>`;
    s += '</g>';
    if (show(i)) s += `<text x="${x}" y="${H - 6}" font-size="10" text-anchor="middle" fill="#7d7266">${p.label}</text>`;
  });
  return s + '</svg>';
}
function spark(vals) {
  if (vals.length < 2) return '<svg width="70" height="26"></svg>';
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const p = vals.map((v, i) => `${(2 + i * 66 / (vals.length - 1)).toFixed(1)},${(23 - (v - mn) / r * 20).toFixed(1)}`).join(' ');
  return `<svg width="70" height="26" viewBox="0 0 70 26"><polyline points="${p}" fill="none" stroke="#e8452f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/* ---------- шапки ---------- */
// data-keep: при перерисовке этот узел переносится из старой разметки, чтобы видео и анимация не начинались заново
const swordMedia = () => `<div class="hm hm-sword" data-keep="sword"><video src="${MEDIA.sword}" poster="${MEDIA.swordPoster}" autoplay muted loop playsinline preload="auto"></video></div>`;
const putMedia = () => `<div class="hm" data-keep="put"><div class="pscene"><img src="${MEDIA.put}" alt=""><div class="glow"></div></div></div>`;
const hero = (media, k, title, extra = '', tools = '', cls = '') => `<div class="hero ${cls}">${media}${tools ? `<div class="tools">${tools}</div>` : ''}<div class="ht"><div class="k">${k}</div><h1>${title}</h1>${extra}<div class="blade"></div></div></div>`;

// огни и звёзды поверх кадра «Путь» (координаты в процентах кадра 735×307, мимо силуэта Гатса и меча)
function lightUp(sc) {
  const fx = document.createElement('div'); fx.className = 'fx'; sc.appendChild(fx);
  const R = (a, b) => a + Math.random() * (b - a);
  const zones = [[0, 15, 58, 98, 9], [34, 41, 52, 60, 2], [83, 100, 55, 98, 9], [0, 100, 50, 56, 8]];
  const body = (x, y) => (x > 15 && x < 34 && y > 30) || (x > 24 && x < 84 && y > 56) || (x > 38 && x < 60 && y > 10);
  let h = '';
  zones.forEach(([x1, x2, y1, y2, n]) => { for (let i = 0, g = 0; i < n && g < 500; g++) {
    const x = R(x1, x2), y = R(y1, y2); if (body(x, y)) continue; i++;
    const z = R(10, 26);
    h += `<i class="lt" style="left:${x}%;top:${y}%;width:${z}px;height:${z}px;margin:-${z / 2}px 0 0 -${z / 2}px;--d:${R(1.6, 4).toFixed(2)}s;--l:-${R(0, 4).toFixed(2)}s"></i>`; } });
  for (let i = 0, g = 0; i < 26 && g < 500; g++) {
    const x = R(0, 100), y = R(2, 40); if (body(x, y) || (x > 14 && x < 38 && y > 3)) continue; i++;
    h += `<i class="st" style="left:${x}%;top:${y}%;--d:${R(1.5, 3.5).toFixed(2)}s;--l:-${R(0, 3).toFixed(2)}s"></i>`; }
  fx.innerHTML = h;
}

/* ---------- экраны ---------- */
const VIEWS = {
  list() {
    const t = today();
    const groups = ['Все', ...GROUPS.filter(g => db.exercises.some(e => e.group === g))];
    if (!groups.includes(st.filter)) st.filter = 'Все';
    const exs = db.exercises.filter(e => st.filter === 'Все' || e.group === st.filter);
    const card = e => {
      const days = byDay(e.id), l = days[days.length - 1], top = l && l.top;
      return `<div class="card ex ${st.menuFor === e.id ? 'open' : ''}"><a class="cmain press" href="#/ex/${e.id}"><div><div class="nm">${esc(e.name)}${l && l.date === t ? '<i class="dot" title="Сегодня уже делал"></i>' : ''}</div><div class="st ${e.settings.length ? '' : 'm'}">${setsLine(e)}</div></div>
        <div class="lw">${top ? `<b class="mono">${top.weight ? fmt(top.weight) : '—'}</b><span>${top.weight ? 'кг ' : ''}× ${top.reps} · ${dShort(l.date)}</span>` : '<span>нет записей</span>'}</div></a>
        <button class="more" data-more="${e.id}" aria-label="Действия: ${esc(e.name)}" aria-expanded="${st.menuFor === e.id}">⋮</button>
        ${st.menuFor === e.id ? `<div class="menu" role="menu"><button role="menuitem" data-mact="edit" data-id="${e.id}">✎ Изменить</button><button role="menuitem" class="bad" data-mact="del" data-id="${e.id}">🗑 Удалить</button></div>` : ''}</div>`;
    };
    return hero(swordMedia(), dLong(t), 'Арсенал', '<div class="quote">Сила куётся каждый день</div>', '<button class="iconbtn press" data-act="menu" aria-label="Данные и копия">⋯</button>')
      + `<div class="pad">${db.exercises.length ? `<div class="chips">${groups.map(g => `<button class="press ${g === st.filter ? 'on' : ''}" data-filter="${g}">${g}</button>`).join('')}</div>${exs.map(card).join('')}`
        : `<div class="empty"><b>Пока пусто</b>Добавьте упражнение: название, группу мышц и уровни настроек тренажёра — сиденье, спинку, валик. Потом записывайте вес и повторы, а путь посчитается сам.<button class="ghost press" data-act="samples">Добавить типовые тренажёры →</button></div>`}
      <button class="add press" data-href="#/new">+ Новое упражнение</button></div>`;
  },

  ex() {
    const e = exById(st.exId), days = byDay(e.id);
    const prev = [...days].reverse().find(d => d.date < st.date);
    const cur = days.find(d => d.date === st.date);
    const ref = cur ? cur.sets[cur.sets.length - 1] : prev ? prev.top : null;
    if (!st.draft || st.draft.exId !== e.id) st.draft = { exId: e.id, w: ref ? ref.weight : 0, r: ref ? ref.reps : 10 };
    const isToday = st.date === today();
    return `<div class="exbg"><img src="${MEDIA.exBg}" alt=""></div><div class="pad"><div class="bar"><button class="back press" data-back="#/">‹ Арсенал</button><a class="iconbtn press" href="#/edit/${e.id}" aria-label="Изменить упражнение">✎</a></div>
      <div class="k">${esc(e.group)}</div><h1>${esc(e.name)}</h1><div class="blade"></div>
      ${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}
      <div class="sec"><h2>Настройки тренажёра</h2>${e.settings.length ? '<span>сохраняются сразу</span>' : ''}</div>
      ${e.settings.length ? `<div class="box">${e.settings.map((s, i) => `<div class="row"><span>${esc(s.name)}</span><div class="stepper"><button class="press" data-lvl="${i}" data-d="-1" aria-label="Меньше">−</button><b class="val mono" id="lv${i}">${s.level}</b><button class="press" data-lvl="${i}" data-d="1" aria-label="Больше">+</button></div></div>`).join('')}</div>`
        : `<div class="box muted">Свободный вес — настроек нет. Добавить уровни можно через <a href="#/edit/${e.id}">✎ изменить</a>.</div>`}
      ${prev ? `<div class="sec"><h2>Прошлый раз</h2><span>${dLong(prev.date)}</span></div><div class="prev">${prev.sets.map(s => `<span class="chip mono">${wTxt(s.weight)} × ${s.reps}</span>`).join('')}</div>` : ''}
      <div class="sec"><h2>Новый подход</h2><label class="date"><input type="date" id="date" value="${st.date}" max="${today()}" aria-label="Дата"></label></div>
      <div class="two">
        <div class="in"><span class="lbl">Вес, кг</span><div class="stepper"><button class="press" data-w="-2.5" aria-label="Минус 2,5">−</button><input id="w" inputmode="decimal" autocomplete="off" value="${fmt(st.draft.w)}"><button class="press" data-w="2.5" aria-label="Плюс 2,5">+</button></div></div>
        <div class="in"><span class="lbl">Повторы</span><div class="stepper"><button class="press" data-r="-1" aria-label="Минус 1">−</button><input id="r" inputmode="numeric" autocomplete="off" value="${st.draft.r}"><button class="press" data-r="1" aria-label="Плюс 1">+</button></div></div>
      </div>
      <button class="save press" data-act="addSet">Записать подход</button>
      ${cur ? `<div class="sec"><h2>${isToday ? 'Сегодня' : dLong(st.date)}</h2><span>${cur.sets.length} подх. · объём ${fmt(cur.vol)} кг</span></div>
        ${cur.sets.map((s, i) => `<div class="trow ${s.id === st.fresh ? 'new' : ''}"><span>Подход ${i + 1}</span><b class="mono">${wTxt(s.weight)} × ${s.reps}</b><button class="x" data-del="${s.id}" aria-label="Удалить подход">✕</button></div>`).join('')}` : ''}
      ${days.length ? `<a class="ghost press" href="#/ex/${e.id}/progress">Смотреть путь →</a>` : ''}
      <button class="danger" data-act="delExHere">Удалить упражнение</button></div>`;
  },

  exprog() {
    const e = exById(st.exId), days = byDay(e.id);
    const head = hero(putMedia(), esc(e.name), 'Путь', '', `<button class="iconbtn press" data-back="#/ex/${e.id}" aria-label="Назад">‹</button>`, 'short') + '<div class="pad">';
    if (!days.length) return head + `<div class="empty" style="margin-top:12px">Записей пока нет. Запишите первый подход — здесь появится график.</div></div>`;
    const first = days[0], last = days[days.length - 1];
    const rec = days.reduce((r, d) => (!r || d.top.weight > r.top.weight) ? d : r, null);
    const delta = last.top.weight - first.top.weight;
    const M = { w: ['Вес', d => d.top.weight, 'кг'], r: ['Повторы', d => d.maxReps, 'повт.'], v: ['Объём', d => d.vol, 'кг'] };
    const m = M[st.metric];
    return head + `<div class="stats"><div><b>${delta > 0 ? '+' : ''}${fmt(delta)}</b><span>кг с ${dShort(first.date)}</span></div><div><b>${fmt(rec.top.weight)}</b><span>предел · ${dShort(rec.date)}</span></div><div><b>${days.length}</b><span>тренировок</span></div></div>
      <div class="seg">${Object.entries(M).map(([k, v]) => `<button class="press ${k === st.metric ? 'on' : ''}" data-metric="${k}">${v[0]}</button>`).join('')}</div>
      <div class="chart">${chart(days.map(d => ({ label: dShort(d.date), v: m[1](d) })), m[2])}</div>
      <div class="sec"><h2>Летопись</h2><span>нажмите, чтобы изменить</span></div>
      ${[...days].reverse().map(d => `<div class="day" data-day="${d.date}"><div class="dh"><b>${dLong(d.date)}</b><span>объём ${fmt(d.vol)} кг</span></div><div class="prev">${d.sets.map(s => `<span class="chip mono ${s === rec.top ? 'acc' : ''}">${wTxt(s.weight)} × ${s.reps}</span>`).join('')}</div></div>`).join('')}</div>`;
  },

  progress() {
    const dates = new Set(db.sets.map(s => s.date));
    const weekAgo = new Date(Date.now() - 6 * 864e5); weekAgo.setMinutes(weekAgo.getMinutes() - weekAgo.getTimezoneOffset());
    const wk = new Set(db.sets.filter(s => s.date >= weekAgo.toISOString().slice(0, 10)).map(s => s.date)).size;
    const rows = db.exercises.map(e => ({ e, days: byDay(e.id) })).filter(x => x.days.length);
    return hero(putMedia(), 'за всё время', 'Путь', '', '', 'short') + `<div class="pad">
      <div class="stats"><div><b>${dates.size}</b><span>дней в зале</span></div><div><b>${wk}</b><span>за 7 дней</span></div><div><b>${db.sets.length}</b><span>подходов</span></div></div>
      ${rows.length ? `<div class="sec"><h2>Упражнения</h2><span>первый → последний вес</span></div>` + rows.map(({ e, days }) => {
        const a = days[0].top.weight, b = days[days.length - 1].top.weight, d = b - a;
        return `<a class="card ov press" href="#/ex/${e.id}/progress"><div><div class="nm">${esc(e.name)}</div><div class="st m">${fmt(a)} → ${fmt(b)} кг · ${days.length} трен.</div></div>${spark(days.map(x => x.top.weight))}<div class="d ${d > 0 ? '' : 'z'}">${d > 0 ? '+' + fmt(d) : d < 0 ? fmt(d) : '='}<small>кг</small></div></a>`;
      }).join('') : `<div class="empty">Здесь появится рост весов по каждому упражнению, как только вы запишете подходы.</div>`}</div>`;
  },

  form() {
    const f = st.form;
    return `<div class="pad form"><div class="bar"><button class="back press" data-back="${f.id ? '#/ex/' + f.id : '#/'}">‹ Отмена</button></div>
      <h1>${f.id ? 'Изменить' : 'Новое упражнение'}</h1>
      <label class="f-l" for="fName">Название</label>
      <input class="f-in" id="fName" value="${esc(f.name)}" placeholder="Например, жим ногами" autocomplete="off">
      <span class="f-l">Группа мышц</span>
      <div class="chips pick">${GROUPS.map(g => `<button class="press ${g === f.group ? 'on' : ''}" data-group="${g}">${g}</button>`).join('')}</div>
      <span class="f-l">Настройки тренажёра</span>
      ${f.settings.map((s, i) => `<div class="srow"><input data-sname="${i}" value="${esc(s.name)}" placeholder="Название настройки" aria-label="Название настройки"><div class="stepper"><button data-slvl="${i}" data-d="-1" aria-label="Меньше">−</button><b class="val mono">${s.level}</b><button data-slvl="${i}" data-d="1" aria-label="Больше">+</button></div><button class="x" data-srm="${i}" aria-label="Убрать">✕</button></div>`).join('')}
      <div class="presets">${PRESETS.filter(p => !f.settings.some(s => s.name === p)).map(p => `<button data-preset="${p}">+ ${p}</button>`).join('')}<button data-preset="">+ своя</button></div>
      <div class="hint">Уровни считаются с 1. Для штанги и гантелей настройки можно не добавлять.</div>
      <label class="f-l" for="fNote">Заметка (необязательно)</label>
      <textarea class="f-in" id="fNote" placeholder="Например: ноги на ширине плеч, спина прижата">${esc(f.note)}</textarea>
      <button class="save press" data-act="saveForm">Сохранить</button>
      ${f.id ? `<button class="danger" data-act="delEx">Удалить упражнение и его записи</button>` : ''}</div>`;
  },
};

/* ---------- навигация ---------- */
function route() {
  const h = location.hash;
  st.anim = 'fwd';
  if (st.replacing) { st.stack[st.stack.length - 1] = h; st.replacing = false; st.anim = 'back'; }
  else if (st.stack.length > 1 && st.stack[st.stack.length - 2] === h) { st.stack.pop(); st.anim = 'back'; }
  else st.stack.push(h);

  const p = h.replace(/^#\/?/, '').split('/');
  let v = 'list', id = null;
  if (p[0] === 'ex' && exById(p[1])) { id = p[1]; v = p[2] === 'progress' ? 'exprog' : 'ex'; }
  else if (p[0] === 'progress') v = 'progress';
  else if (p[0] === 'new') v = 'form';
  else if (p[0] === 'edit' && exById(p[1])) { v = 'form'; id = p[1]; }

  if (v === 'form') {
    const key = id || 'new';
    if (!st.form || st.form.key !== key) {
      const e = id && exById(id);
      st.form = { key, id, name: e ? e.name : '', group: e ? e.group : (GROUPS.includes(st.filter) ? st.filter : 'Ноги'), settings: e ? e.settings.map(s => ({ ...s })) : [], note: e ? e.note || '' : '' };
    }
  } else st.form = null;
  st.menuFor = null;
  if (v === 'ex' && st.exId !== id) { st.date = today(); st.draft = null; }
  st.view = v; st.exId = id; st.fresh = null;
  render(); window.scrollTo(0, 0);
  if (st.booted) { $app.classList.remove('in-fwd', 'in-back'); void $app.offsetWidth; $app.classList.add(st.anim === 'back' ? 'in-back' : 'in-fwd'); }
  st.booted = true;
}
function goReplace(h) { st.replacing = true; location.replace(h); }
function back(parent) {
  if (st.stack.length > 1 && st.stack[st.stack.length - 2] === parent) history.back();
  else goReplace(parent);
}
function render() {
  const tab = ['progress', 'exprog'].includes(st.view) ? 'progress' : 'list';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  document.getElementById('nav').hidden = st.view === 'form';
  $app.classList.toggle('form-view', st.view === 'form');
  const keep = {}; $app.querySelectorAll('[data-keep]').forEach(n => keep[n.dataset.keep] = n);
  $app.innerHTML = VIEWS[st.view]();
  $app.querySelectorAll('[data-keep]').forEach(n => {
    const old = keep[n.dataset.keep];
    if (old) { n.replaceWith(old); const v = old.querySelector('video'); if (v && v.paused) v.play().catch(() => {}); }
    else { const sc = n.querySelector('.pscene'); if (sc) lightUp(sc); }
  });
}

// Удаляет упражнение вместе с его подходами (после подтверждения). Возвращает true, если удалено.
function deleteExercise(id) {
  const e = exById(id);
  if (!e) return false;
  const n = db.sets.filter(s => s.exId === id).length;
  const word = (n % 10 === 1 && n % 100 !== 11) ? 'записанный подход' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'записанных подхода' : 'записанных подходов';
  if (!confirm(`Удалить «${e.name}»${n ? ` и ${n} ${word}` : ''}? Это нельзя отменить.`)) return false;
  db.exercises = db.exercises.filter(x => x !== e); db.sets = db.sets.filter(s => s.exId !== id);
  save(); toast('Упражнение удалено');
  return true;
}

// Перерисовка с открытым меню: если внизу экрана не помещается — открываем вверх.
function renderMenu() {
  render();
  const m = $app.querySelector('.menu');
  if (m && m.getBoundingClientRect().bottom > innerHeight - 90) m.classList.add('up');
}

// «Новый предел»: тряска, кровавая вспышка, ярость Гатса
let recT;
function record() {
  const rec = document.getElementById('record'), v = document.getElementById('recVid');
  rec.classList.remove('on'); void rec.offsetWidth; rec.classList.add('on');
  shake();
  try { v.currentTime = 0; } catch (e) {}
  v.play().catch(() => {});
  if (canBuzz()) navigator.vibrate([30, 40, 60]);
  clearTimeout(recT); recT = setTimeout(() => { rec.classList.remove('on'); v.pause(); }, 3050);
}
function shake() { $app.classList.remove('shake'); void $app.offsetWidth; $app.classList.add('shake'); setTimeout(() => $app.classList.remove('shake'), 500); }

let toastT;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800); }

/* ---------- действия ---------- */
const ACT = {
  menu() { document.getElementById('sheet').hidden = false; },
  closeSheet() { document.getElementById('sheet').hidden = true; },
  samples() {
    SAMPLES.forEach(([name, group, s]) => db.exercises.push({ id: uid(), name, group, settings: s.map(n => ({ name: n, level: 1 })), note: '' }));
    save(); render(); toast('Добавлено — поправьте уровни под себя');
  },
  addSet() {
    const w = Math.max(0, num(document.getElementById('w').value)), r = Math.round(num(document.getElementById('r').value));
    if (r <= 0) { toast('Укажите повторы'); return; }
    const e = exById(st.exId), prevMax = Math.max(0, ...setsOf(e.id).map(s => s.weight));
    const id = uid();
    db.sets.push({ id, exId: e.id, date: st.date, weight: w, reps: r, ts: Date.now() });
    save(); st.draft = { exId: e.id, w, r }; st.fresh = id; render();
    if (w > prevMax && prevMax > 0) record(); else toast('Подход записан');
  },
  saveForm() {
    const f = st.form, name = f.name.trim();
    if (!name) { toast('Введите название'); document.getElementById('fName').focus(); return; }
    const settings = f.settings.map(s => ({ name: s.name.trim(), level: s.level })).filter(s => s.name);
    let id = f.id;
    if (id) Object.assign(exById(id), { name, group: f.group, settings, note: f.note.trim() });
    else { id = uid(); db.exercises.push({ id, name, group: f.group, settings, note: f.note.trim() }); }
    save(); st.form = null; toast('Сохранено');
    goReplace('#/ex/' + id);
  },
  delEx() { if (deleteExercise(st.form.id)) { st.form = null; st.stack = []; goReplace('#/'); } },
  delExHere() { if (deleteExercise(st.exId)) { st.stack = []; goReplace('#/'); } },
  export() {
    const blob = new Blob([JSON.stringify({ app: 'gymlog', version: 1, saved: new Date().toISOString(), ...db }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `zal-kopiya-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Копия сохранена');
  },
  import() { document.getElementById('importFile').click(); },
};

document.getElementById('importFile').addEventListener('change', async ev => {
  const file = ev.target.files[0]; ev.target.value = '';
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!Array.isArray(d.exercises) || !Array.isArray(d.sets)) throw 0;
    if (!confirm(`В копии ${d.exercises.length} упражнений и ${d.sets.length} подходов. Заменить текущие данные?`)) return;
    db = { exercises: d.exercises, sets: d.sets }; save();
    ACT.closeSheet(); st.stack = []; goReplace('#/'); render(); toast('Данные загружены');
  } catch (e) { toast('Не получилось прочитать файл'); }
});

document.addEventListener('click', ev => {
  const t = ev.target, c = sel => t.closest(sel);
  let el;
  // меню «⋮» у упражнения
  if ((el = c('[data-more]'))) { st.menuFor = st.menuFor === el.dataset.more ? null : el.dataset.more; return renderMenu(); }
  if ((el = c('[data-mact]'))) {
    const id = el.dataset.id; st.menuFor = null;
    if (el.dataset.mact === 'edit') { location.hash = '#/edit/' + id; return; }
    deleteExercise(id); return render();
  }
  if (st.menuFor) { ev.preventDefault(); st.menuFor = null; return render(); } // касание мимо меню просто закрывает его
  if (t.id === 'sheet') return ACT.closeSheet();
  if ((el = c('[data-act]'))) return ACT[el.dataset.act]();
  if ((el = c('[data-href]'))) { location.hash = el.dataset.href; return; }
  if ((el = c('[data-back]'))) return back(el.dataset.back);
  if ((el = c('[data-filter]'))) { st.filter = el.dataset.filter; return render(); }
  if ((el = c('[data-metric]'))) { st.metric = el.dataset.metric; return render(); }
  if ((el = c('[data-day]'))) { st.date = el.dataset.day; st.draft = null; location.hash = '#/ex/' + st.exId; return; }
  if ((el = c('[data-lvl]'))) {
    const s = exById(st.exId).settings[+el.dataset.lvl];
    s.level = Math.min(99, Math.max(1, s.level + +el.dataset.d)); save();
    const lv = document.getElementById('lv' + el.dataset.lvl); lv.textContent = s.level; tick(lv); return;
  }
  if ((el = c('[data-w]')) || (el = c('[data-r]'))) {
    const isW = 'w' in el.dataset, inp = document.getElementById(isW ? 'w' : 'r');
    const v = Math.max(isW ? 0 : 1, num(inp.value) + num(isW ? el.dataset.w : el.dataset.r));
    inp.value = isW ? fmt(v) : Math.round(v); st.draft[isW ? 'w' : 'r'] = v; tick(inp); return;
  }
  if ((el = c('[data-del]'))) {
    if (!confirm('Удалить этот подход?')) return;
    db.sets = db.sets.filter(s => s.id !== el.dataset.del); save(); st.draft = null; return render();
  }
  if ((el = c('[data-group]'))) { st.form.group = el.dataset.group; return render(); }
  if ((el = c('[data-preset]'))) {
    st.form.settings.push({ name: el.dataset.preset, level: 1 }); render();
    if (!el.dataset.preset) { const ins = $app.querySelectorAll('[data-sname]'); ins[ins.length - 1].focus(); }
    return;
  }
  if ((el = c('[data-srm]'))) { st.form.settings.splice(+el.dataset.srm, 1); return render(); }
  if ((el = c('[data-slvl]'))) { const s = st.form.settings[+el.dataset.slvl]; s.level = Math.min(99, Math.max(1, s.level + +el.dataset.d)); return render(); }
});

document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'w' && st.draft) st.draft.w = num(t.value);
  else if (t.id === 'r' && st.draft) st.draft.r = num(t.value);
  else if (t.id === 'fName') st.form.name = t.value;
  else if (t.id === 'fNote') st.form.note = t.value;
  else if (t.dataset.sname != null) st.form.settings[+t.dataset.sname].name = t.value;
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'date' && ev.target.value) { st.date = ev.target.value > today() ? today() : ev.target.value; render(); }
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && (ev.target.id === 'w' || ev.target.id === 'r')) { ev.preventDefault(); ACT.addSet(); }
  if (ev.key === 'Escape') { ACT.closeSheet(); if (st.menuFor) { st.menuFor = null; render(); } }
});

// вибрация только после первого касания (иначе браузер ругается)
const canBuzz = () => navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive);
function tick(n) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }

// нажатие: красная клякса из точки касания + лёгкая вибрация
document.addEventListener('pointerdown', ev => {
  const b = ev.target.closest('.press'); if (!b) return;
  const r = b.getBoundingClientRect(), z = Math.max(r.width, r.height) * 2.2;
  const ink = document.createElement('span'); ink.className = 'ink';
  ink.style.cssText = `width:${z}px;height:${z}px;left:${ev.clientX - r.left}px;top:${ev.clientY - r.top}px`;
  b.appendChild(ink); ink.addEventListener('animationend', () => ink.remove());
  if (canBuzz()) navigator.vibrate(8);
}, { passive: true });

/* ---------- интро: «Unblinking Fury» ---------- */
// 3,27 с: взгляд → меч → белая вспышка удара (≈2,25 с). В момент вспышки экран прорезает росчерк, потом раскалывается.
async function intro() {
  const el = document.getElementById('intro');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.hidden = false; el.className = 'intro';
  const T = { flash: 2250, title: 2650, end: 3250, split: 4500, gone: 5450 }, timers = [];
  const src = `${MEDIA.intro}?t=${Date.now()}`, pre = new Image(); pre.src = src;
  try { await Promise.race([pre.decode(), new Promise((_, no) => setTimeout(no, 4000))]); } catch (e) { el.hidden = true; return; }
  const stage = `<div class="stage"><div class="blurwrap"><img class="bgimg" src="${src}" alt=""></div><div class="band"><img class="bgimg" src="${src}" alt=""></div><div class="ititle"><div class="n">Дневник зала</div><div class="s">Сила куётся каждый день</div></div></div>`;
  el.innerHTML = `<div class="half a">${stage}</div><div class="half b">${stage}</div><div class="slash"></div><div class="skip">нажмите, чтобы пропустить</div>`;
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const done = () => { el.hidden = true; el.innerHTML = ''; };
  at(T.flash, () => { el.classList.add('slashed'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); if (canBuzz()) navigator.vibrate(30); });
  at(T.title, () => el.classList.add('titled'));
  at(T.end, () => el.querySelectorAll('.bgimg').forEach(i => i.src = MEDIA.introLast));
  at(T.split, () => el.classList.add('split'));
  at(T.gone, done);
  el.onclick = () => { timers.forEach(clearTimeout); el.classList.add('slashed', 'titled', 'split'); setTimeout(done, 900); };
}

window.addEventListener('hashchange', route);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
route();
intro();
