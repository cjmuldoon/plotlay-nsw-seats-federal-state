// The example project (templates/nsw-seats-federal-state), made through Plotlay's connector as an agent would make it:
// NSW's federal divisions and state districts at every election (use_boundaries, year every), the results joined
// (add_public_data, au-results-fed and au-results-nsw at the every level), each coloured by party and shaded by margin
// in the AEC's bands with the seats that changed hands picked out (style_data_layer), both on one timeline of polling
// days (seats_over_time), and a chart of the seats won by independents at each election.
//   node scripts/03_project.mjs <plotlay repo> <build dir>
import fs from 'node:fs';
import path from 'node:path';
import { setup } from '../common/lib.mjs';
const [PL, B] = process.argv.slice(2);
const L = await setup(PL);
const A = await L.core('agent.js');
const p = A.newProject({ name: 'NSW seats, federal and state, 2010 to 2025', lat: -33.85, lng: 151.0, basemap: 'quiet' });
p.id = 'p_nsw_seats_federal_state';
const pid = L.add(p);
const NSWV = [140.9, -37.6, 153.7, -28.1];
const FED = 'NSW federal divisions, every election', ST = 'NSW state districts, every election';
const say = (k, r) => console.log(k, JSON.stringify(r).slice(0, 400));
say('fed bnd', await L.call(pid, 'use_boundaries', { level: 'ced', country: 'AU', every_election: true, state: 'NSW', extent: { view: NSWV }, name: FED }));
say('fed data', await L.call(pid, 'add_public_data', { dataset: 'au-results-fed', level: 'every', layer: FED }));
say('st bnd', await L.call(pid, 'use_boundaries', { level: 'sed', country: 'AU', every_election: true, state: 'NSW', extent: { view: NSWV }, name: ST }));
say('st data', await L.call(pid, 'add_public_data', { dataset: 'au-results-nsw', level: 'every', layer: ST }));
// NSW only (division codes 101 to 199, district codes 10001 up; keys are <boundary year>:<code>)
{ const q = L.get(pid), ids = new Set(q.dataLayers.map((d) => d.layerId)); const before = q.annotations.length;
  q.annotations = q.annotations.filter((a) => !ids.has(a.layerId) || a.kind !== 'data' || String(a.data?.key || '').split(':').pop().startsWith('1'));
  console.log('kept to NSW', before, '->', q.annotations.length); }
for (const [layer, date] of [[FED, '2025'], [ST, '2023']]) {
    const dl = L.get(pid).dataLayers.find((d) => d.name === layer), ds = dl.datasets[0];
    say('style ' + layer, await L.call(pid, 'style_data_layer', { layer, by: `data:${ds.id}:party_group`, colours: 'party', shade_by: `data:${ds.id}:margin`, shade_mode: 'bands', changed_hands: true, date }));
}
say('timeline', await L.call(pid, 'seats_over_time', { action: 'timeline', layers: [FED, ST], date: '2025-05-03', show: 'side' }));
// the seats won by independents at each election, from the joined results as declared
const N = JSON.parse(fs.readFileSync(path.join(B, 'numbers.json'), 'utf8'));
const rows = [...N.fed.map((e) => ({ when: N.dates.fed[e.year], y: +e.year, label: `Federal ${e.year}`, fed: e.party.Independent || 0, st: '' })),
    ...N.nsw.map((e) => ({ when: N.dates.nsw[e.year], y: +e.year + (e.year === '2019' ? -0.1 : 0), label: `State ${e.year}`, fed: '', st: e.party.Independent || 0 }))].sort((a, b) => a.y - b.y);
const CR = 'Results: Australian Electoral Commission; NSW Electoral Commission (CC BY 4.0)';
await L.call(pid, 'add_table', { name: 'Seats won by independents', csv: ['election,Federal,State', ...rows.map((r) => `${r.label},${r.fed},${r.st}`)].join('\n'), source: CR });
const chart = async (a) => { await L.call(pid, 'make_chart', a); return L.get(pid).charts.at(-1); };
const ic = { source: 'Seats won by independents', type: 'bar', x: 'election', y: ['Federal', 'State'], title: 'Independents: 4 NSW seats, then 15', subtitle: 'NSW seats won by independents at each federal and state election, as declared', credit: CR };
const c16 = await chart({ ...ic, size: '16:9' }), c1 = await chart({ ...ic, size: '1:1', title: 'Independents: 4 seats, then 15' });
fs.mkdirSync(path.join(B, 'charts'), { recursive: true });
for (const [c, f] of [[c16, '16x9'], [c1, '1x1']]) { const r = await L.exportPng(pid, c.id); fs.writeFileSync(path.join(B, `charts/independents_${f}.png`), r.bytes); }
const q = L.get(pid); q.view = { center: [-33.85, 151.0], zoom: 9 };
console.log(q.charts.length, 'charts', JSON.stringify(q.seatTimeline || null));
console.log(L.saveTemplate(pid, 'nsw-seats-federal-state'));
