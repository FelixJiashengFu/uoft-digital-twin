// One power model for the map, the time cursor and the daily comparison.
function buildingLoadKW(m, occupancy, outdoorC) {
  const hvac = 1 + 0.018 * Math.max(0, 16 - outdoorC) + 0.025 * Math.max(0, outdoorC - 22);
  return m.gfa * m.eui / 1000 * (0.42 + 0.58 * occupancy) * hvac;
}

let comparisonPair = [];
function initComparison(mi, otherMi) {
  const valid = (i) => Number.isInteger(i) && !!meta[i]?.cp;
  const defaults = [lmIndex['Robarts Library'], lmIndex['University College'], ...campusIdx];
  const first = valid(mi) ? mi : defaults.find(valid);
  const second = valid(otherMi) && otherMi !== first ? otherMi : defaults.find((i) => valid(i) && i !== first);
  comparisonPair = [first, second];
}
function getComparisonPair() { return comparisonPair.slice(); }

// Sample elapsed half hours between two Toronto midnights. A day with a clock
// change has 46 or 50 intervals. UTC identifies both occurrences of 01:00.
function comparisonDay(p, pair) {
  const start = torToUTC(p.y, p.mo, p.d, 0, 0);
  const end = torToUTC(p.y, p.mo, p.d + 1, 0, 0);
  const date = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  const ticks = [];
  for (let t = start; t < end; t += 1800000) {
    const local = tor(t);
    const hour = local.h + local.mi / 60;
    ticks.push({ t, hour, temp: outdoorT(p, hour), label: hm(hour * 60), zone: local.tz });
  }
  const series = pair.map((index) => {
    const m = meta[index];
    const rows = ticks.map(({ hour, temp }) => {
      const occ = occAt(m, p, hour);
      const kw = buildingLoadKW(m, occ, temp);
      return { occ, people: Math.round(m.cap * occ), kw, kwh: kw / 2 };
    });
    const peak = (key) => rows.reduce((best, row, i) => row[key] > rows[best][key] ? i : best, 0);
    return { m, rows, kwh: rows.reduce((sum, row) => sum + row.kwh, 0), peakPeople: peak('people'), peakKW: peak('kw') };
  });
  return { start, end, date, ticks, series };
}

function comparisonCSV(day) {
  // All fields are quoted. Neutralise spreadsheet formulas even after leading
  // whitespace, and keep map-supplied names from breaking a row.
  const cell = (value) => {
    let s = String(value).replace(/[\t\r\n]/g, ' ');
    if (typeof value === 'string' && /^\s*[=+@\-＝＋＠－]/u.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const records = [[
    'source', 'osm_snapshot_utc', 'series', 'osm_id', 'building', 'category', 'height_m', 'footprint_m2',
    'est_floor_area_m2', 'toronto_date', 'toronto_time', 'zone', 'interval_start_utc', 'interval_minutes',
    'est_people', 'est_occupancy_pct', 'est_load_kW', 'est_interval_kWh', 'est_day_kWh',
  ]];
  day.ticks.forEach((tick, i) => day.series.forEach(({ m, rows, kwh }, j) => {
    const r = rows[i];
    records.push([
      'UofT Digital Twin simulation / schedule + climate normals / interval start', D.osmBase, 'AB'[j],
      m.id, m.n || m.a || m.id, m.c, m.h || '', m.ar, m.gfa, day.date, tick.label, tick.zone,
      new Date(tick.t).toISOString(), 30, r.people, (r.occ * 100).toFixed(2), r.kw.toFixed(6),
      r.kwh.toFixed(6), kwh.toFixed(3),
    ]);
  }));
  return '\uFEFF' + records.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

function downloadComparison(day) {
  const href = URL.createObjectURL(new Blob([comparisonCSV(day)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = href;
  a.download = `uoft-simulation-${day.date}-${day.series.map((s) => s.m.id).join('-')}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}

const comparisonLabel = (en, zh) => lang === 'zh' ? zh : en;
const comparisonNumber = (n) => n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 1 });
const comparisonName = (m) => dispName(m) || m.a || `${btypeName(m.b)} · ${m.id}`;

function comparisonSelectors() {
  const names = new Map();
  for (const i of campusIdx) {
    const name = comparisonName(meta[i]);
    names.set(name, (names.get(name) || 0) + 1);
  }
  const collation = new Intl.Collator(lang, { numeric: true });
  const options = campusIdx.slice().sort((a, b) =>
    Number(!!meta[b].n) - Number(!!meta[a].n) ||
    collation.compare(comparisonName(meta[a]), comparisonName(meta[b]))
  ).map((i) => {
    const name = comparisonName(meta[i]);
    return `<option value="${i}">${esc(names.get(name) > 1 ? name + ' · ' + meta[i].id : name)}</option>`;
  }).join('');
  return ['A', 'B'].map((tag) => `
    <div class="cp-choice">
      <label class="cp-${tag}" for="compare${tag}">${tag}</label>
      <select id="compare${tag}" aria-label="${comparisonLabel('Building', '建筑')} ${tag}">${options}</select>
      <button type="button" class="icon-btn" data-fly="${tag}">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M10 0v6m0 8v6M0 10h6m8 0h6"/><circle cx="10" cy="10" r="1" fill="currentColor"/></svg>
      </button>
    </div>`).join('');
}

function comparisonChart(day, field, title) {
  const { ticks, series } = day;
  const top = niceMax(Math.max(1, ...series.flatMap((s) => s.rows.map((r) => r[field]))));
  const x = (i) => (34 + 250 * i / ticks.length).toFixed(2);
  const y = (v) => (73 - 62 * v / top).toFixed(2);
  const axis = (v) => v >= 1000 ? (v / 1000) + 'k' : v;
  const clock = [0, 6, 12, 18, 24].map((h) => {
    const i = h === 24 ? ticks.length : ticks.findIndex((tick) => tick.hour === h);
    return `<text x="${x(i)}" y="90" text-anchor="middle">${pad(h)}:00</text>`;
  });
  const paths = series.map(({ rows }, j) => {
    // The final half-hour holds its estimated load through the day boundary.
    const line = rows.map((r, i) => `${i ? 'L' : 'M'}${x(i)},${y(r[field])}`).join('') + 'H284';
    return `<path d="${line}" class="cp-${'AB'[j]}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" ${j ? 'stroke-dasharray="5 3"' : ''}/>`;
  });
  return `<div class="cp-chart">
    <div class="section-h">${title}<span class="rule"></span><span class="cp-A" data-current="${field}0"></span><span class="cp-B" data-current="${field}1"></span></div>
    <div class="cp-plot">
    <svg viewBox="0 0 302 95" role="img" aria-label="${esc(title + ' · ' + series.map((s) => comparisonName(s.m)).join(' / '))}">
      ${[0, top / 2, top].map((v) => `<path d="M34 ${y(v)}H284" stroke="var(--line)"/><text x="29" y="${y(v)}" dy="3" text-anchor="end">${axis(v)}</text>`).join('')}
      ${clock.join('')}${paths.join('')}
      <g class="cp-now">
        <path d="M0 6V74" stroke="var(--ink-2)" stroke-dasharray="2 2"/>
        <path d="M-3 3H3L0 8Z" fill="var(--ink-2)"/>
      </g>
    </svg>
    <input type="range" min="0" max="${ticks.length - 1}" step="1"
      aria-label="${esc(title)} · ${comparisonLabel('Set Toronto time', '设置多伦多时间')}"
      style="width:${250 / 302 * 100 * (1 - 1 / ticks.length)}%">
    </div>
  </div>`;
}

function comparisonSummary(day) {
  const { ticks, series } = day;
  const row = (title, format) => `<tr><th scope="row">${title}</th>${series.map((s) => `<td>${format(s)}</td>`).join('')}</tr>`;
  const peak = (index, v) => {
    const tick = ticks[index];
    return `${v}<small>${tick.label}${ticks.length === 50 ? ' ' + esc(tick.zone) : ''}</small>`;
  };
  return `<table aria-label="${comparisonLabel('Daily estimates and building geometry', '全天估算与建筑参数')}">
    <thead><tr><th scope="col">${comparisonLabel('Daily estimates', '全天估算')}</th><th scope="col" class="cp-A">A</th><th scope="col" class="cp-B">B</th></tr></thead>
    <tbody>
      ${row(comparisonLabel('Energy · kWh', '用电量 · kWh'), (s) => comparisonNumber(s.kwh))}
      ${row(comparisonLabel('Intensity · kWh/m²', '单位面积 · kWh/m²'), (s) => s.m.gfa ? (s.kwh / s.m.gfa).toFixed(3) : '—')}
      ${row(comparisonLabel('Peak people', '人数峰值'), (s) => peak(s.peakPeople, fmtInt(s.rows[s.peakPeople].people)))}
      ${row(comparisonLabel('Peak load · kW', '负荷峰值 · kW'), (s) => peak(s.peakKW, comparisonNumber(s.rows[s.peakKW].kw)))}
    </tbody>
    <tbody>
      ${row(tr('fHeight') + ' · m', ({ m }) => m.h || '—')}
      ${row(tr('fFoot') + ' · m²', ({ m }) => fmtInt(m.ar))}
      ${row(comparisonLabel('Est. area · m²', '估算建筑面积 · m²'), ({ m }) => fmtInt(m.gfa))}
    </tbody>
  </table>`;
}

// Preserve native select menus, scroll position and keyboard focus during playback.
// Only the time cursor and current values need updates within a model day.
function renderComparison() {
  if (!comparisonPair.length) initComparison();
  let root = panelBody.querySelector('#comparison');
  if (!root || root.lang !== lang) {
    panelBody.innerHTML = `<section id="comparison" lang="${lang}">
      <div class="panel-head">
        <div class="grow"><h2 class="ttl-zh">${comparisonLabel('Compare buildings', '建筑对比')}</h2>
          <div class="cp-date"><span class="pill sim">${tr('sim')}</span><span id="compareTime"></span></div></div>
        <button type="button" id="compareClose" class="icon-btn" aria-label="${comparisonLabel('Close comparison', '关闭对比')}">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>
        </button>
      </div>
      <div class="cp-selectors">${comparisonSelectors()}</div>
      <div id="compareStats"></div>
      <button class="btn" id="compareCsv" type="button">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 1v9M4 6l4 4 4-4M2 11v3h12v-3"/></svg>
        ${comparisonLabel('Export day as CSV', '导出全天 CSV')}
      </button>
      <p class="note">${comparisonLabel('Simulated from schedules and climate normals. Each half hour uses its starting load. Height may be inferred from floor count.', '人数与用电由作息和气候平均值模拟。每半小时按起始负荷估算用电量。部分高度按层数推算。')}</p>
    </section>`;
    root = $('#comparison');
    $('#compareClose').addEventListener('click', closeComparison);
    $('#compareCsv').addEventListener('click', () => downloadComparison(root.day));
    $('#compareStats').addEventListener('input', (event) => {
      if (!event.target.matches('input[type=range]')) return;
      setLive(false);
      setPlaying(false);
      setTime(root.day.ticks[event.target.valueAsNumber].t, true);
    });
    ['A', 'B'].forEach((tag, j) => {
      $('#compare' + tag).addEventListener('change', (e) => {
        comparisonPair[j] = +e.target.value;
        renderComparison();
      });
      root.querySelector(`[data-fly="${tag}"]`).addEventListener('click', () => focusMeta(comparisonPair[j]));
    });
  }
  const p = sim.total.p;
  const key = [p.y, p.mo, p.d, ...comparisonPair].join('-');
  if (root.dataset.dayKey !== key) {
    root.dataset.dayKey = key;
    root.day = comparisonDay(p, comparisonPair);
    ['A', 'B'].forEach((tag, j) => {
      const selectEl = $('#compare' + tag);
      selectEl.value = comparisonPair[j];
      for (const opt of selectEl.options) opt.disabled = +opt.value === comparisonPair[1 - j];
      selectEl.title = selectEl.selectedOptions[0].text;
      const fly = root.querySelector(`[data-fly="${tag}"]`);
      fly.title = tr('fly') + ' · ' + selectEl.title;
      fly.setAttribute('aria-label', fly.title);
    });
    $('#compareStats').innerHTML =
      `<div class="cp-hint">${comparisonLabel('Drag either chart to set the time · 30 min steps', '拖动任一曲线图调整时间 · 每格 30 分钟')}</div>` +
      comparisonChart(root.day, 'people', tr('pplIn')) +
      comparisonChart(root.day, 'kw', comparisonLabel('Load · kW', '用电负荷 · kW')) +
      comparisonSummary(root.day);
  }
  $('#compareTime').textContent = `${fmtDateShort(p)} · ${hm(p.h * 60 + p.mi)} ${p.tz}`;
  const { start, end, ticks } = root.day;
  const fraction = clamp((state.t - start) / (end - start), 0, 1);
  const x = 34 + 250 * fraction;
  const tickIndex = Math.min(Math.round(fraction * ticks.length), ticks.length - 1);
  for (const input of root.querySelectorAll('.cp-plot input')) {
    input.value = tickIndex;
    input.setAttribute('aria-valuetext', ticks[tickIndex].label + ' ' + ticks[tickIndex].zone);
  }
  for (const cursor of root.querySelectorAll('.cp-now')) cursor.setAttribute('transform', `translate(${x},0)`);
  comparisonPair.forEach((mi, j) => {
    root.querySelector(`[data-current="people${j}"]`).textContent = 'AB'[j] + ' ' + fmtInt(sim.ppl[mi]);
    root.querySelector(`[data-current="kw${j}"]`).textContent = 'AB'[j] + ' ' + comparisonNumber(sim.kw[mi]);
  });
}
