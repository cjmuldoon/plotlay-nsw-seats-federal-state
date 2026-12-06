// NSW independents, 1901 to 2025: the members sitting as independents in NSW's federal and state seats at the end of
// each year (each house as its latest general election left it; "Independent" as the results record the member's
// party, not "Independent Labor" and the like), stacked columns drawn by the connector's export_chart. The video reveals
// it year by year; the column edges go to charts/long_cols_<fmt>.json so the reveal lands on whole years.
//   PL=<plotlay checkout> node 04_chart_long.mjs
import fs from 'node:fs';
import path from 'node:path';
import { setup } from '../common/lib.mjs';
const PL = process.env.PL, B = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const L = await setup(PL);
const p = L.loadTemplate('nsw-seats-federal-state'), pid = p.id;
const csv = fs.readFileSync(path.join(B, 'data/nsw_independents_by_year.csv'), 'utf8');
await L.call(pid, 'add_table', { name: 'NSW independents by year', csv, source: 'AEC, NSW Electoral Commission, Parliamentary Handbook, Wikipedia (results archive)' });
const tb = L.get(pid).tables.at(-1);
fs.mkdirSync(path.join(B, 'charts'), { recursive: true });
for (const size of ['16:9', '1:1']) {
    const fmt = size === '16:9' ? '16x9' : '1x1';
    const ch = { id: 'ch_long', type: 'column', size, theme: 'film', source: `table:${tb.id}`, x: 'year', y: ['federal', 'state'], stack: 'stacked',
        catColours: { federal: '#1c4f9c', state: '#e0a030' }, seriesNames: { federal: 'Federal seats in NSW', state: 'NSW state seats' },
        values: false, yMin: 0, yMax: 15, yLabel: 'Independents', xLabel: '', title: '', subtitle: '', credit: '', legend: 'none', brand: false, fontScale: size === '1:1' ? 1.5 : 1.25 };
    L.get(pid).charts = (L.get(pid).charts || []).filter((c) => c.id !== ch.id).concat(ch);
    const r = await L.exportPng(pid, ch.id, 2); fs.writeFileSync(path.join(B, `charts/long_${fmt}.png`), r.bytes);
    const svg = (await L.exportSvg(pid, ch.id)).svg || (await L.exportSvg(pid, ch.id));
    fs.writeFileSync(path.join(B, `charts/long_${fmt}.svg`), typeof svg === 'string' ? svg : JSON.stringify(svg));
    console.log('long', fmt, r.bytes.length);
}
