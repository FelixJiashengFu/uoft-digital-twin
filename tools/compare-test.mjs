// Model tests without Chrome or network access.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('src/index.html');
// Use the same metadata enrichment, Toronto clock and model as the viewer.
const model = html.slice(html.indexOf('const clamp ='), html.indexOf('function daySeries('));
const api = runInNewContext(`const [LAT, LON] = D.origin;
  ${model}
  ${read('src/compare.js')}
  ({ initComparison, getComparisonPair, comparisonDay, comparisonCSV, tor, torToUTC, sunDay, runSim, sim, meta, campusIdx })`,
  { D: JSON.parse(read('data/campus.json')) });
const { initComparison, getComparisonPair, comparisonDay, comparisonCSV, tor, torToUTC, sunDay, runSim, sim, meta, campusIdx } = api;
initComparison(-1, -1);
const pair = getComparisonPair();
assert.ok(pair.every((i) => meta[i].cp));
assert.notEqual(pair[0], pair[1]);
initComparison(pair[0], pair[0]);
assert.notEqual(...getComparisonPair());
initComparison(pair[1], pair[0]);
assert.deepEqual([...getComparisonPair()], [pair[1], pair[0]]);

for (const [month, date, count] of [[3, 8, 46], [7, 15, 48], [11, 1, 50], [12, 31, 48]]) {
  const p = tor(torToUTC(2026, month, date, 12, 0));
  const day = comparisonDay(p, pair);
  const { ticks, series } = day;
  assert.equal(ticks.length, count);
  if (month === 3) assert.ok(!ticks.some((tick) => tick.hour === 2));
  if (month === 11) assert.equal(ticks.filter((tick) => tick.hour === 1).length, 2);
  assert.equal(new Set(ticks.map((tick) => tick.t)).size, count);
  assert.equal(comparisonCSV(day).trim().split('\r\n').length, 1 + count * 2);
  for (const [i, tick] of ticks.entries()) {
    runSim(tick.t);
    series.forEach(({ m, rows }) => {
      assert.equal(rows[i].people, sim.ppl[m.i]);
      assert.equal(Math.fround(rows[i].kw), sim.kw[m.i]);
      assert.equal(rows[i].kwh, rows[i].kw / 2);
    });
  }
  for (const { rows, peakPeople, peakKW, kwh } of series) {
    assert.equal(rows[peakPeople].people, Math.max(...rows.map((r) => r.people)));
    assert.equal(rows[peakKW].kw, Math.max(...rows.map((r) => r.kw)));
    assert.equal(kwh, rows.reduce((sum, r) => sum + r.kw / 2, 0));
  }
}

// Clock changes happen before sunrise. Daylight events must be reported in
// civil (wall-clock) minutes, including the one-hour offset from yesterday.
for (const [month, date, shift] of [[3, 8, 60], [11, 1, -60]]) {
  const events = (d) => sunDay(tor(torToUTC(2026,month,d,12,0)));
  const today = events(date), yesterday = events(date-1);
  for (const key of ['rise', 'noon', 'set']) assert(Math.abs(today[key] - yesterday[key] - shift) <= 4);
}

const p = tor(torToUTC(2026, 1, 10, 12, 0));
const day = comparisonDay(p, campusIdx);
assert.ok(day.series.every((s) => Number.isFinite(s.kwh) && s.kwh >= 0));
const unsafe = comparisonDay(p, pair);
unsafe.series[0].m.n = ' \t=SUM("1",2)\n';
const csv = comparisonCSV(unsafe);
assert.ok(csv.includes('"\'  =SUM(""1"",2) "'));
assert.ok(csv.includes('est_load_kW') && csv.includes('est_interval_kWh') && csv.includes('simulation'));
console.log('PASS: building comparison, Toronto clock changes, peak load, energy totals and CSV');
