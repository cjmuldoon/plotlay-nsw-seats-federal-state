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
// independents in NSW's federal and state seats at the end of each year, 1901 to 2025 (data/nsw_independents_by_year.csv,
// from the results archive: members recorded as "Independent", each house as its latest general election left it)
const CR = 'Results: AEC; NSW Electoral Commission (CC BY 4.0); Parliament of Australia, Parliamentary Handbook; Wikipedia (CC BY-SA 4.0)';
const csv = fs.readFileSync(path.join(B, 'data/nsw_independents_by_year.csv'), 'utf8');
await L.call(pid, 'add_table', { name: 'NSW independents by year', csv, source: CR });
const tb = L.get(pid).tables.at(-1);
const chart = async (a) => { await L.call(pid, 'make_chart', a); return L.get(pid).charts.at(-1); };
const ic = { source: 'NSW independents by year', type: 'column', x: 'year', y: ['federal', 'state'], stack: 'stacked', values: false, yMin: 0,
    title: '15 NSW independents: the most since 1904', subtitle: 'Members sitting as independents in NSW\u2019s federal and state seats at the end of each year', credit: CR };
const c16 = await chart({ ...ic, size: '16:9' }), c1 = await chart({ ...ic, size: '1:1', title: '15 independents: most since 1904' });
fs.mkdirSync(path.join(B, 'charts'), { recursive: true });
for (const [c, f] of [[c16, '16x9'], [c1, '1x1']]) { const r = await L.exportPng(pid, c.id); fs.writeFileSync(path.join(B, `charts/independents_${f}.png`), r.bytes); }
const q = L.get(pid); q.view = { center: [-33.85, 151.0], zoom: 9 };
console.log(q.charts.length, 'charts', JSON.stringify(q.seatTimeline || null));
console.log(L.saveTemplate(pid, 'nsw-seats-federal-state'));
