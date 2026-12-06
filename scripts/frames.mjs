// Frames for "NSW seats, federal and state" from the app itself (the seats-over-time feature, PR #1015): the federal
// and NSW every-election layers added as a person adds them (Add data, Public data, Every election), kept to NSW,
// coloured by party and shaded by margin in the AEC's bands, the seats that changed hands outlined; then stills of the
// map with the app's panels hidden, a 3D pass over Sydney raised by margin, and the app itself with both on one
// timeline, side by side. Seat label positions are written beside each still (pins.json) for the compositor.
//   PL=<plotlay worktree> BASE=http://127.0.0.1:8391 node frames.mjs <16x9|1x1|app> [only]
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
    await style(fed, { ...base, date: '2025' });
    await style(nsw, { ...base, date: '2023' });

    if (app) {
        // the app as a person sees it: both on one timeline of polling days, side by side, at the 2025 federal election
        await pg.evaluate(() => import('/src/app/datalayers-ui.js').then((m) => m.closeDataLayers?.())); await pause(800);
        await pg.click('[data-tab="layers"]').catch(() => null); await pause(800);
        await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.mapOverlayApp.ctx.map.invalidateSize(); }); await pause(800);
        await pg.evaluate(async ({ fed, nsw }) => { const U = await import('/src/app/seats-ui.js'); await U.startTimeline(window.mapOverlayApp, [fed, nsw], { date: '2025-05-03' }); }, { fed, nsw });
        await pause(2500);
        await pg.evaluate((b) => window.mapOverlayApp.ctx.map.fitBounds(b, { animate: false }), SYD);
        await pg.evaluate(async () => (await import('/src/app/datatheme.js')).showTimeline(window.mapOverlayApp, 'side'));
        await pause(8000);
        await pg.evaluate(() => document.querySelectorAll('.mo-toast').forEach((b) => b.remove()));
        fs.mkdirSync(`${B}/app`, { recursive: true });
        await pg.mouse.move(1, 1); await pause(800);
        await pg.screenshot({ path: `${B}/app/app-desktop-map.png` });
        // the phone: the same project at 390 px, both on the timeline, one layer at a time
        await pg.setViewportSize({ width: 390, height: 844 }); await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await pause(2500);
        await pg.evaluate(async () => (await import('/src/app/datatheme.js')).showTimeline(window.mapOverlayApp, 'both')).catch(() => null);
        await pg.evaluate((b) => { const m = window.mapOverlayApp.ctx.map; m.invalidateSize(); m.fitBounds(b, { animate: false }); }, SYD); await pause(5000);
        await pg.evaluate(() => document.querySelectorAll('.mo-toast').forEach((b) => b.remove()));
        await pg.screenshot({ path: `${B}/app/app-phone-map.png` });
        console.log('app shot');
    } else {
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
        await still('fed2010', fed, 2010, NSW, ['Lyne', 'New England']);
        for (const y of [2013, 2016, 2019, 2022, 2025]) await still(`fedsyd${y}`, fed, y, SYD, y === 2022 ? ['Fowler', 'Mackellar', 'North Sydney', 'Wentworth'] : y === 2025 ? ['Bradfield'] : y === 2019 ? ['Warringah'] : [], { changes: true });
        for (const y of [2015, 2019, 2023]) await still(`nsw${y}`, nsw, y, NSW, [], { changes: true });
        // side by side halves: the federal seats at 2025 and the state seats at 2023, each framed for half the picture
        // (16x9: a tall half, framed east so the Tasman Sea holds the Sydney inset; 1x1: a cell of a 2x2 grid)
        const [hw, hh] = fmt === '1x1' ? [640, 502] : [640, 720], HB = fmt === '1x1' ? NSW : [[-38.6, 140.9], [-28.1, 158.6]];
        await pg.setViewportSize({ width: hw, height: hh }); await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.mapOverlayApp.ctx.map.invalidateSize(); }); await pause(1500);
        await still('halffed2025', fed, 2025, HB);
        await still('halfnsw2023', nsw, 2023, HB);
        // Sydney insets for the halves: the same square, the same bounds, so both open at the same zoom (the city's
        // independents are specks at the scale of the state)
        await pg.setViewportSize({ width: 720, height: 720 }); await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.mapOverlayApp.ctx.map.invalidateSize(); }); await pause(1500);
        await still('insetfed2025', fed, 2025, SYDI);
        await still('insetnsw2023', nsw, 2023, SYDI);
        await pg.setViewportSize({ width: vw, height: vh }); await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); window.mapOverlayApp.ctx.map.invalidateSize(); }); await pause(1500);
        fs.writeFileSync(`${OUT}/pins.json`, JSON.stringify(pins, null, 1));
        fs.writeFileSync(`${OUT}/legends.json`, JSON.stringify(legends, null, 1));
        if (!only || only === '3d') {
            // 3D: Sydney's federal seats at 2025, raised by margin and shaded by it, a slow turn; Bradfield marked
            await showOnly(fed);
            await style(fed, { ...base, date: '2025', changes: false, height: { by: 'data:DS:margin', max: 2000 } });
            const key = await pg.evaluate(async (id) => { const a = window.mapOverlayApp, D = await import('/src/core/datalayers.js'), dl = a.store.p.dataLayers.find((d) => d.id === id); const x = D.shapesOf(a.store.p, dl).find((s) => s.data.props?.name === 'Bradfield' && (s.data.props?.last_election ?? 0) >= 2025); return x?.data.key || null; }, fed);
            await pg.evaluate(async () => { const a = window.mapOverlayApp; a.store.change('settings', (p) => { p.settings = p.settings || {}; p.settings.terrain3d = false; }); const V = await import('/src/app/view3d.js'); V.open3D(a); for (let i = 0; i < 300 && !a.view3d; i++) await new Promise((r) => setTimeout(r, 200)); await new Promise((r) => setTimeout(r, 3000)); for (let i = 0; i < 120 && /Updating/.test(document.querySelector('.v3d')?.innerText || ''); i++) await new Promise((r) => setTimeout(r, 500)); await new Promise((r) => setTimeout(r, 2500)); });
            const ok3 = await pg.evaluate(() => !!window.mapOverlayApp.view3d); if (!ok3) throw new Error('3D did not open');
            // (the map's own full-frame style is taken off: the 3D view sits over the page, not under the map)
            await pg.evaluate(() => { for (const st of document.querySelectorAll('style')) if (st.textContent.includes('#map{position:fixed')) st.remove(); });
            await pg.evaluate(() => window.mapOverlayApp.view3d.set('sunPanel', true)); await pause(500);
            await pg.evaluate(() => { const di = document.querySelector('.v3d input[aria-label="Date at the site"]'), ti = document.querySelector('.v3d input[aria-label="Time at the site"]'); if (di) { di.value = '2025-12-21'; di.dispatchEvent(new Event('change')); } if (ti) { ti.value = String(12 * 60 + 30); ti.dispatchEvent(new Event('input')); } });
            await pause(800);
            await pg.addStyleTag({ content: '.toast,.toasts,.mo-toast,.v3d-fly-hint,[data-hud-avoid],.v3d-bar,.v3d-toolbar,.v3d-close,.hud-ctl,.hud-host,.v3d-grow,.v3d-legend,.v3d-note,.v3d-credit,.mo-modal-head,.v3d-data-note,.v3d-sun,.v3d-sunpanel{display:none!important} .v3d{position:fixed!important;inset:0!important;z-index:2147483600!important}' });
            await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await pause(1500);
            const D3 = `${OUT}/3d/syd/${fmt}`; fs.rmSync(D3, { recursive: true, force: true }); fs.mkdirSync(D3, { recursive: true });
            const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), N = 9 * 30, marks = [];
            for (let f = 0; f < N; f++) {
                const k = ease(f / (N - 1)), c = { ll: [-33.82, 151.12 - 0.04 * k], dist: 40000 - 6000 * k, tilt: 0.78 + 0.02 * k, head: -20 + 60 * k };
                marks.push(await pg.evaluate(({ c, key }) => {
                    const api = window.mapOverlayApp.view3d, d = api._data(), m = d.frame.toM(c.ll), h = (c.head * Math.PI) / 180, off = c.dist * c.tilt;
                    const eye = [m[0] - off * Math.sin(h), m[1] - off * Math.cos(h), c.dist * Math.sqrt(1 - c.tilt * c.tilt) + 20];
                    api._camera.position.set(eye[0], eye[2], -eye[1]); api._controls.target.set(m[0], 0, -m[1]); api._controls.update();
                    if (api._renderer?.shadowMap) api._renderer.shadowMap.needsUpdate = true;
                    api._draw?.();
                    let at = null, o = null;
                    api._scene.traverse((q) => { if (!o && q.isMesh && q.userData?.kind === 'data' && q.userData.name === key && !q.userData.part) o = q; });
                    if (o) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, v = b.getCenter(o.position.clone()); v.y = b.max.y; v.project(api._camera); at = [(v.x + 1) / 2, (1 - v.y) / 2]; }
                    return new Promise((r) => { let n = 2; const step = () => (--n > 0 ? requestAnimationFrame(step) : r(at)); requestAnimationFrame(step); });
                }, { c, key }));
                if (f === 0) await pause(1500);
                await pg.screenshot({ path: path.join(D3, `${String(f).padStart(4, '0')}.png`) });
            }
            fs.writeFileSync(path.join(D3, 'mark.json'), JSON.stringify(marks));
            console.log('3d', fmt, N, 'frames, Bradfield key', key);
        }
    }
} finally { await browser.close(); }
