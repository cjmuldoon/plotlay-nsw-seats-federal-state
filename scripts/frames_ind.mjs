// Frames for the NSW independents story (7 Dec, after review): the same layers as frames.mjs, every seat a pale grey and
// the seats an independent won lit in amber (a custom palette on party_group, as Style > Colours sets it), statewide
// and over Sydney, federal 2010 to 2025 and state 2015 to 2023, each independent named (pins.json, names-ind.json).
//   PL=<plotlay worktree> BASE=http://127.0.0.1:8391 node frames_ind.mjs <16x9|1x1>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PL = process.env.PL, BASE = process.env.BASE, B = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [fmt, only] = process.argv.slice(2);
const { chromium } = await import(pathToFileURL(path.join(PL, 'node_modules/playwright/index.mjs')).href);
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1208/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const NSW = [[-37.55, 140.95], [-28.15, 153.65]], SYD = [[-34.12, 150.62], [-33.56, 151.36]], SYDI = [[-34.10, 150.70], [-33.58, 151.34]];
const OUT = `${B}/v2`; fs.mkdirSync(OUT, { recursive: true });
const pins = fs.existsSync(`${OUT}/pins.json`) ? JSON.parse(fs.readFileSync(`${OUT}/pins.json`, 'utf8')) : {};
const legends = fs.existsSync(`${OUT}/legends.json`) ? JSON.parse(fs.readFileSync(`${OUT}/legends.json`, 'utf8')) : {};

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const app = fmt === 'app';
const [vw, vh] = app ? [1440, 900] : fmt === '1x1' ? [720, 720] : [1280, 720];
const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: app ? 1.334 : 1.5, serviceWorkers: 'block', locale: 'en-AU' });
await ctx.addInitScript(() => { try { localStorage.setItem('plotlay.hints', 'off'); localStorage.setItem('plotlay.v3d.quality', 'high'); localStorage.setItem('plotlay.v3d.quality.asked', '1'); localStorage.setItem('plotlay.onboarded', '1'); localStorage.setItem('plotlay.level', 'standard'); } catch { /* */ } });
const pg = await ctx.newPage();
pg.on('pageerror', (e) => console.log('page error:', e.message));
try {
    await pg.goto(`${BASE}/?nosw`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await pg.waitForFunction(() => window.mapOverlayApp?.newProjectFlow, null, { timeout: 120000 });
    await pg.evaluate(async () => { const a = window.mapOverlayApp; a.home?.hide?.(); await a.newProjectFlow('geo', { name: 'NSW seats, federal and state', location: { lat: -32.8, lng: 147.3, zoom: 6, label: 'New South Wales' } }); });
    await pause(1500);
    await pg.evaluate((b) => { const m = window.mapOverlayApp.ctx.map; m.options.zoomSnap = 0.05; m.fitBounds(b, { animate: false }); }, NSW);
    await pause(2000);
    // a results dataset at Every election, as the Add public data dialog adds it
    async function addEvery(id) {
        await pg.evaluate(() => import('/src/app/datalayers-ui.js').then((m) => m.addPublicLayer(window.mapOverlayApp)));
        await pg.waitForSelector('[data-pd-list] [data-pd-ds]', { timeout: 60000 });
        await pg.click(`[data-pd-ds="${id}"]`);
        await pg.waitForSelector('[data-pd-credit]');
        await pg.selectOption('[data-pd-level]', 'every');
        await pg.click('[data-pd-add=map]');
        await pg.waitForSelector('[data-bnd-level]', { timeout: 60000 });
        await pg.waitForFunction(() => !document.querySelector('[data-bnd-load]')?.disabled, null, { timeout: 120000 });
        await pg.click('[data-bnd-load]');
        await pg.waitForFunction((x) => (window.mapOverlayApp.store.p.dataLayers || []).some((d) => (d.datasets || []).some((ds) => ds.public?.id === x)), id, { timeout: 300000 });
        await pause(3000);
        return pg.evaluate((x) => window.mapOverlayApp.store.p.dataLayers.find((d) => (d.datasets || []).some((ds) => ds.public?.id === x)).id, id);
    }
    const fed = await addEvery('au-results-fed'), nsw = await addEvery('au-results-nsw');
    // NSW only: federal division codes 101 to 199 and NSW district codes 10001 up (keys are <boundary year>:<code>)
    const kept = await pg.evaluate(({ fed, nsw }) => {
        const a = window.mapOverlayApp; let n = 0, k = 0;
        a.store.change('annotations', (p) => {
            const ids = new Set([fed, nsw].map((id) => p.dataLayers.find((d) => d.id === id).layerId));
            p.annotations = p.annotations.filter((x) => { if (!ids.has(x.layerId) || x.kind !== 'data') return true; const code = String(x.data?.key || '').split(':').pop(); const ok = code.startsWith('1'); ok ? k++ : n++; return ok; });
        });
        const s = a.store.p.annotations.find((x) => x.kind === 'data');
        return { dropped: n, kept: k, sample: s ? { key: s.data.key, props: Object.keys(s.data.props || {}).slice(0, 12), name: s.data.props?.name } : null };
    }, { fed, nsw });
    console.log('layers', fed, nsw, JSON.stringify(kept));
    const style = (id, args) => pg.evaluate(async ({ id, args }) => {
        const a = window.mapOverlayApp, S = await import('/src/core/datastyle.js'), T = await import('/src/app/datatheme.js');
        const dl = a.store.p.dataLayers.find((d) => d.id === id), ds = dl.datasets.find((d) => d.public?.id);
        for (const d of dl.datasets) if (!T.liveTables().has(d.id)) await T.loadTable(d);
        const fix = (v) => (typeof v === 'string' ? v.replace('DS', ds.id) : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, fix(w)])) : v);
        let r = null;
        a.store.change('annotations', (q) => { r = S.setDataStyle(q, { ...(dl.style ? S.styleArgs(dl.style) : {}), layer: id, ...fix(args) }, Object.fromEntries(T.liveTables())); });
        T.setLiveDate(a, id, args.date ?? null);
        await new Promise((res) => setTimeout(res, 2500));
        return { legend: r.legend, changed: r.changed_hands || null, shade: r.shade || null };
    }, { id, args });
    const showOnly = (id) => pg.evaluate(({ id, ids }) => window.mapOverlayApp.store.change('layers', (q) => { for (const d of q.dataLayers) { const l = q.layers.find((x) => x.id === d.layerId); if (l) l.visible = d.id === id; } for (const l of q.layers) if (!q.dataLayers.some((d) => d.layerId === l.id) && !ids.includes(l.id)) l.visible = false; }), { id, ids: [] });
    const base = { by: 'data:DS:party_group', colours: 'party', shade: { by: 'data:DS:margin', mode: 'bands' }, labels: 'none', opacity: 0.95 };

    {
        // the map alone: the app's panels and Leaflet's controls hidden (the credits go on the end card)
        await pg.addStyleTag({ content: '#map{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important} .leaflet-control-container,.mo-toast,.toast{display:none!important}' });
        await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.mapOverlayApp.ctx.map.invalidateSize(); });
        await pause(1500);
        // a seat's label point: the middle of its largest part's outline (vertex mean), as a fraction of the frame
        const where = (id, year, names) => pg.evaluate(async ({ id, year, names }) => {
            const a = window.mapOverlayApp, D = await import('/src/core/datalayers.js'), m = a.ctx.map, p = a.store.p, dl = p.dataLayers.find((d) => d.id === id);
            const out = {}, sz = m.getSize();
            for (const nm of names) {
                const cands = D.shapesOf(p, dl).filter((x) => String(x.data.props?.name || '').toLowerCase() === nm.toLowerCase() && (x.data.props?.first_election ?? 0) <= year && year <= (x.data.props?.last_election ?? 9999));
                let best = null, area = -1;
                for (const x of cands) { const ring = (x.coords?.[0]?.[0]?.length ? x.coords[0] : x.coords) || []; const pts = Array.isArray(ring[0]?.[0]) ? ring[0] : ring; if (!pts.length) continue; let A = 0; for (let i = 0; i < pts.length; i++) { const [y1, x1] = pts[i], [y2, x2] = pts[(i + 1) % pts.length]; A += x1 * y2 - x2 * y1; } if (Math.abs(A) > area) { area = Math.abs(A); best = pts; } }
                if (!best) { out[nm] = null; continue; }
                const lat = best.reduce((s, q) => s + q[0], 0) / best.length, lng = best.reduce((s, q) => s + q[1], 0) / best.length, c = m.latLngToContainerPoint([lat, lng]);
                out[nm] = [c.x / sz.x, c.y / sz.y];
            }
            return out;
        }, { id, year, names });
        const still = async (name, id, date, bounds, names = [], extra = {}) => {
            if (only && !name.startsWith(only)) return;
            await showOnly(id);
            const r = await style(id, { ...base, date: String(date), changes: false, ...extra });
            await pg.evaluate((b) => { const m = window.mapOverlayApp.ctx.map; m.invalidateSize(); const L = window.L, bb = L.latLngBounds(b); m.setView(bb.getCenter(), m.getBoundsZoom(bb, false), { animate: false }); }, bounds);
            await pause(3500);
            fs.mkdirSync(`${OUT}/${name}`, { recursive: true });
            await pg.screenshot({ path: `${OUT}/${name}/${fmt}.png` });
            pins[name] = pins[name] || {}; pins[name][fmt] = await where(id, +date, names);
            legends[name] = { legend: r.legend.map((x) => ({ value: x.value, colour: x.colour, ramp: x.ramp, count: x.count })), changed: r.changed, shade: r.shade };
            console.log('still', name, fmt, JSON.stringify(r.changed ? { n: r.changed.count } : {}));
        };
        // the palette: every party_group value pale, Independent amber (slots are the values in sorted order, every date)
        const probe = ['#000001', '#000002', '#000003', '#000004', '#000005', '#000006', '#000007', '#000008', '#000009', '#00000a', '#00000b', '#00000c'];
        const lg = await style(fed, { colours: null, shade: null, by: 'data:DS:party_group', palette: 'custom', custom: { type: 'cat', colours: probe }, labels: 'none', opacity: 0.95, date: '2025' });
        const at = {}; for (const r of lg.legend) { const i = probe.indexOf(String(r.colour).toLowerCase()); if (i >= 0) at[r.value] = i; }
        console.log('slots', JSON.stringify(at), JSON.stringify(lg.legend).slice(0, 400));
        const PALE = '#e4e0d8', LIT = '#f0a020';
        const cols = (i0) => probe.map((_, i) => (i === i0 ? LIT : PALE));
        const lgn = await style(nsw, { colours: null, shade: null, by: 'data:DS:party_group', palette: 'custom', custom: { type: 'cat', colours: probe }, labels: 'none', opacity: 0.95, date: '2023' });
        const atn = {}; for (const r of lgn.legend) { const i = probe.indexOf(String(r.colour).toLowerCase()); if (i >= 0) atn[r.value] = i; }
        console.log('slots nsw', JSON.stringify(atn));
        const IF = { colours: null, shade: null, by: 'data:DS:party_group', palette: 'custom', custom: { type: 'cat', colours: cols(at.Independent) }, labels: 'none', opacity: 0.95 };
        const IN = { ...IF, custom: { type: 'cat', colours: cols(atn.Independent) } };
        const names = await pg.evaluate(async ({ fed, nsw }) => {
            // each election's independents by seat name, read off the layer's own linked results (party_group Independent)
            const a = window.mapOverlayApp, D = await import('/src/core/datalayers.js'), T = await import('/src/app/datatheme.js'), out = {};
            for (const id of [fed, nsw]) {
                const dl = a.store.p.dataLayers.find((d) => d.id === id), ds = dl.datasets.find((d) => d.public?.id), t = T.liveTables().get(ds.id);
                const ci = (n) => t.columns.findIndex((c) => c.name === n), yi = ci('year'), pi = ci('party_group'), ki = 0;
                const nm = new Map(D.shapesOf(a.store.p, dl).map((s) => [s.data.key, s.data.props?.name]));
                for (const r of t.rows) if (r[pi] === 'Independent') { const k = `${id === fed ? 'fed' : 'nsw'}${r[yi]}`; (out[k] = out[k] || []).push(nm.get(r[ki]) || r[ki]); }
            }
            return out;
        }, { fed, nsw });
        console.log('names', JSON.stringify(names));
        const SYDW = [[-34.08, 150.80], [-33.62, 151.32]];
        for (const y of [2010, 2013, 2016, 2019, 2022, 2025]) await still(`indfed${y}`, fed, y, NSW, names[`fed${y}`] || [], { ...IF });
        for (const y of [2019, 2022, 2025]) await still(`indfedsyd${y}`, fed, y, SYDW, names[`fed${y}`] || [], { ...IF });
        for (const y of [2015, 2019, 2023]) await still(`indnsw${y}`, nsw, y, NSW, names[`nsw${y}`] || [], { ...IN });
        await still('indnswsyd2023', nsw, 2023, SYDW, names.nsw2023 || [], { ...IN });
        fs.writeFileSync(`${OUT}/pins.json`, JSON.stringify(pins, null, 1));
        fs.writeFileSync(`${OUT}/names-ind.json`, JSON.stringify(names, null, 1));
    }
} finally { await browser.close(); }
