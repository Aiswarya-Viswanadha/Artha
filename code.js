/* ===== storage.js ===== */
/* Storage layer + shared helpers. Data is table-shaped so a backend can replace Store later. */
const $ = s => document.querySelector(s), R = {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9), ld = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), today = () => ld(new Date());
const sum = (a, k = 'amount') => a.reduce((s, x) => s + (+x[k] || 0), 0);
const fmt = n => { const s = Store.db?.settings.cur || '₹', v = Math.abs(+n || 0); return (n < 0 ? '-' : '') + s + v.toLocaleString(s == '₹' ? 'en-IN' : 'en-US', { maximumFractionDigits: 0 }) };
const addM = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x.toISOString().slice(0, 10) };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) };
const months = n => Array.from({ length: n }, (_, i) => addM(today().slice(0, 8) + '01', i - n + 1).slice(0, 7));
/* ===== Shared UI components ===== */
const svgI = d => `<svg class="oi" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const CHEV = () => svgI('M9 5l7 7-7 7'), CARET = () => svgI('M6 9l6 6 6-6');
const backBtn = (a, l = 'Back') => `<button type="button" class="back" ${a} aria-label="${l}">${svgI('M19 12H5M11 6l-6 6 6 6')}</button>`;
const pageBar = (a, l, t) => `<div class="pagebar">${backBtn(a, l)}<h2>${t}</h2></div>`;
/* Themed dropdown. opts: [[value,label]]. Fires a bubbling "ddchange" event on the .dd element */
const dropdown = (id, opts, val, label) => `<div class="dd" data-dd="${id}"><button type="button" class="dd-btn" aria-haspopup="menu" aria-expanded="false" aria-label="${label}: ${(opts.find(o => o[0] == val) || opts[0])[1]}"><span>${(opts.find(o => o[0] == val) || opts[0])[1]}</span>${CARET()}</button><div class="dd-menu" role="menu" aria-label="${label}" hidden>${opts.map(([v, l]) => `<button type="button" role="menuitemradio" aria-checked="${v == val}" data-ddv="${v}">${l}</button>`).join('')}</div></div>`;
const ddClose = keep => document.querySelectorAll('.dd').forEach(d => { if (d == keep) return; d.querySelector('.dd-menu').hidden = true; d.querySelector('.dd-btn').setAttribute('aria-expanded', 'false') });
document.addEventListener('click', e => {
    const d = e.target.closest('.dd'); ddClose(d); if (!d) return; const btn = d.querySelector('.dd-btn'), menu = d.querySelector('.dd-menu');
    if (e.target.closest('.dd-btn')) { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', !menu.hidden); if (!menu.hidden) menu.querySelector('[aria-checked=true]')?.focus(); return }
    const o = e.target.closest('[data-ddv]'); if (!o) return;
    menu.querySelectorAll('[data-ddv]').forEach(x => x.setAttribute('aria-checked', x == o)); btn.querySelector('span').textContent = o.textContent; btn.setAttribute('aria-label', menu.getAttribute('aria-label') + ': ' + o.textContent);
    ddClose(); btn.focus(); d.dispatchEvent(new CustomEvent('ddchange', { bubbles: true, detail: { id: d.dataset.dd, value: o.dataset.ddv } }))
});
document.addEventListener('keydown', e => {
    const d = e.target.closest?.('.dd'); if (!d) return; const menu = d.querySelector('.dd-menu'); if (menu.hidden) return;
    if (e.key == 'Escape') { e.preventDefault(); ddClose(); d.querySelector('.dd-btn').focus() }
    else if (e.key == 'ArrowDown' || e.key == 'ArrowUp') { e.preventDefault(); const a = [...menu.children]; a[(a.indexOf(document.activeElement) + (e.key == 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus() }
    else if (e.key == 'Tab') ddClose()
});
const COL = ['#245A43', '#D9EF9E', '#4F836B', '#B2CF78', '#7BA791', '#EAF6C8', '#173B2C', '#8FB36A'];
const GI = { 'Emergency fund': '🛡️', 'Higher education': '🎓', 'Buying a house': '🏠', 'Buying a vehicle': '🚗', Retirement: '🌅', Vacation: '🧳', 'Starting a business': '💼', Concerts: '🎵', Shopping: '🛍️', Birthdays: '🎂', Anniversaries: '💐', 'Family outings': '👨‍👩‍👧', 'Adventure activities': '🧗', Picnic: '🧺', 'Weekend party': '🎉', Other: '✨' };
/* Themed hero card used at the top of every tab */
const hero = (l, b, s, x, y) => `<div class="card hero"><span class="hl">${l}</span><div class="hb">${b}</div><p>${s}</p><div class="hbtn">${x}${y}</div></div>`;
const hb = (a, l, k) => `<button class="btn ${k}" ${a}>${l}</button>`;
const pct = (a, b) => b > 0 ? Math.min(Math.round(a / b * 100), 100) : 0;
const pg = (p, c = '') => `<div class="pg ${c}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`;
const bars = a => a.length ? `<div class="bars">${a.map(x => `<div class="br"><span>${esc(x.l)}</span><div class="tr"><i style="width:${x.v / Math.max(...a.map(y => y.v), 1) * 100}%;background:${x.c || 'var(--primary-soft)'}"></i></div><em>${fmt(x.v)}</em></div>`).join('')}</div>` : '<p class="empty">No data yet.</p>';
const CI = { Food: '🍽️', Transportation: '🚗', Shopping: '🛍️', Rent: '🏠', Bills: '🧾', Entertainment: '🎬', Healthcare: '💊', Travel: '✈️', Education: '🎓', Other: '📦', Salary: '💼', Business: '🏢', Freelancing: '💻', Investments: '📈', 'Other income': '💰' };
const av = c => `<span class="av" aria-hidden="true">${CI[c] || '💳'}</span>`;
const donut = (a, ctr = '') => { const t = sum(a, 'v'); if (!t) return '<p class="empty">No data yet.</p>'; let o = 0; const r = 40, C = 2 * Math.PI * r; return `<div class="dn"><svg viewBox="0 0 100 100" role="img" aria-label="Breakdown chart"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--tint)" stroke-width="16"/>${a.map((x, i) => { const l = x.v / t * C, s = `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${COL[i % 8]}" stroke-width="16" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-o}" transform="rotate(-90 50 50)"/>`; o += l; return s }).join('')}</svg>${ctr ? `<div class="dc"><small>Total</small><b>${esc(ctr)}</b></div>` : ''}</div><div class="lg">${a.map((x, i) => `<div><i style="background:${COL[i % 8]}"></i><span>${esc(x.l)}</span><em>${fmt(x.v)}</em><b>${Math.round(x.v / t * 100)}%</b></div>`).join('')}</div>` };
const Store = {
    db: null,
    init() { try { this.db = JSON.parse(localStorage.getItem('lifepath.v1')) } catch (e) { } if (!this.db) this.db = demoData(); const D = this.db; D.plans = D.plans || {}; D.land = D.land || []; this.save() },
    save() { try { localStorage.setItem('lifepath.v1', JSON.stringify(this.db)) } catch (e) { toast('Could not save – storage unavailable') } },
    reset() { localStorage.removeItem('lifepath.v1'); location.reload() }
};
/* DEMO DATA – every record carries demo:1 so the UI can label it */
function demoData() {
    const t = (type, cat, amount, date, note = '') => ({ id: uid(), type, cat, amount, date, note, method: 'UPI', demo: 1 }), tx = [];
    months(3).forEach((m, i) => tx.push(t('income', 'Salary', 85000, m + '-01', 'Monthly salary'), t('income', 'Freelancing', 12000 + i * 3000, m + '-12'), t('expense', 'Rent', 22000, m + '-03'), t('expense', 'Food', 9000 + i * 800, m + '-10'), t('expense', 'Shopping', 6000 + i * 1500, m + '-15'), t('expense', 'Entertainment', 4000, m + '-18'), t('expense', 'Bills', 5500, m + '-20')));
    const ts = addM(today(), 2);
    return {
        settings: { name: 'Demo User', cur: '₹' }, tx, budgets: { Food: 10000, Shopping: 6000, Entertainment: 5000, Bills: 6000 }, read: [],
        schemes: [{ id: uid(), demo: 1, name: 'Digital Gold SIP', provider: 'Demo Jeweller', type: 'Digital gold', amount: 5000, months: 12, freq: 'Monthly', start: addM(today(), -3), expected: 'Illustrative only – check scheme terms', value: 0, paid: [1, 2, 3].map(i => ({ date: addM(today(), -i), amount: 5000 })) }],
        watch: ['TCS', 'INFY'], holdings: [{ id: uid(), demo: 1, sym: 'TCS', qty: 5, avg: 3800, cur: 4000 }],
        trips: [{ id: uid(), demo: 1, dest: 'Goa', start: ts, end: addD(ts, 4), people: 2, type: 'Leisure', budget: { Transportation: 8000, Accommodation: 15000, Food: 6000, Activities: 4000, Shopping: 2000, Miscellaneous: 1000 }, notes: 'Beach break', items: [], exps: [], done: false }],
        goals: [{ id: uid(), demo: 1, title: 'Emergency fund', cat: 'Emergency fund', target: 300000, saved: 120000, date: addM(today(), 14), freq: 'Monthly' }],
        exp: [{ id: uid(), demo: 1, name: 'Friends get-together', kind: 'Weekend party', target: 8000, saved: 3000, date: addM(today(), 3), notes: '', done: false }],
        miles: [{ id: uid(), demo: 1, year: +today().slice(0, 4) + 1, title: 'Emergency fund completed', done: false }]
    }
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.h); toast.h = setTimeout(() => t.className = '', 2600) }
function openMsg(t, h, ok, okLabel = 'Confirm', okClass = 'danger') {
    const d = $('#dlg'); d.innerHTML = `<div class="f"><h3>${esc(t)}</h3>${h}<div class="row"><button class="btn ghost" data-x>${ok ? 'Cancel' : 'Close'}</button>${ok ? `<button class="btn ${okClass}" data-ok>${okLabel}</button>` : ''}</div></div>`;
    d.onclick = e => { if (e.target.closest('[data-x]') || e.target == d) d.close(); if (e.target.closest('[data-ok]')) { d.close(); ok() } }; d.showModal()
}
const confirmDel = (m, cb) => openMsg('Delete this?', `<p>${esc(m)} This can't be undone.</p>`, cb);
/* Generic validated form dialog. fields: [{n,l,t,o,r}] r=required */
function openForm(title, fs, v, cb) {
    const d = $('#dlg');
    d.innerHTML = `<form class="f" novalidate><h3>${esc(title)}</h3>${fs.map(f => `<label>${f.l}${f.o ? `<select name="${f.n}">${f.o.map(o => `<option${o == v[f.n] ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input name="${f.n}" type="${f.t || 'text'}" value="${esc(v[f.n])}"${f.t == 'number' ? ' min="0" step="any"' : ''}>`}</label>`).join('')}<p class="err" role="alert"></p><div class="row"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn">Save</button></div></form>`;
    const fm = d.querySelector('form'); d.onclick = e => { if (e.target.closest('[data-x]') || e.target == d) d.close() };
    fm.onsubmit = e => {
        e.preventDefault(); const o = Object.fromEntries(new FormData(fm)), er = fm.querySelector('.err');
        for (const f of fs) {
            const s = (o[f.n] || '').trim(); o[f.n] = s; if (f.r && !s) return er.textContent = f.l + ' is required.';
            if (f.t == 'number') { if (s && !(+s >= 0)) return er.textContent = f.l + ' must be a valid number.'; if (f.r && !(+s > 0)) return er.textContent = f.l + ' must be greater than 0.'; o[f.n] = +s || 0 }
        }
        d.close(); cb(o)
    }; d.showModal()
}

/* ===== navigation.js ===== */
/* View switching without page reloads. Each module registers R[viewId]. */
let cur = 'home';
function show(id) {
    cur = id; document.body.dataset.view = id; document.querySelectorAll('main>section').forEach(s => s.hidden = s.id != 'v-' + id);
    document.querySelectorAll('[data-go]').forEach(b => b.dataset.go == id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); R[id](); scrollTo(0, 0)
}
const refresh = () => { R[cur](); R.bell && R.bell() };
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) show(b.dataset.go) });

/* ===== notifications.js ===== */
/* Notifications are derived from data; read-state is stored in db.read */
function buildNotes() {
    const d = Store.db, n = [], t = today(), m = t.slice(0, 7);
    d.schemes.forEach(s => {
        const st = s.freq == 'Quarterly' ? 3 : 1, c = Math.ceil(s.months / st); if (s.paid.length >= c) { n.push({ id: 'ach' + s.id, i: '🏆', m: `Congratulations! "${s.name}" is complete. You stayed consistent.` }); return }
        const nx = addM(s.start, s.paid.length * st); if (nx < t) n.push({ id: 'miss' + s.id + nx, i: '⏰', m: `A contribution to "${s.name}" was due ${nx}. Record it when you can – no stress!` }); else if (nx <= addD(t, 7)) n.push({ id: 'up' + s.id + nx, i: '📅', m: `Contribution for "${s.name}" is due ${nx}.` })
    });
    Object.entries(d.budgets).forEach(([c, l]) => { const sp = sum(d.tx.filter(x => x.type == 'expense' && x.cat == c && x.date.startsWith(m))); if (l && sp >= l * .8) n.push({ id: 'bud' + c + m + (sp > l), i: '💡', m: sp > l ? `${c} is over budget by ${fmt(sp - l)} this month. A small adjustment could balance it out.` : `${c} has used ${pct(sp, l)}% of its budget.` }) });
    d.trips.filter(v => v.start >= t && v.start <= addD(t, 30)).forEach(v => n.push({ id: 'trip' + v.id, i: '🌴', m: `${v.dest} starts ${v.start}. Almost time to enjoy!` }));
    d.goals.filter(g => g.saved >= g.target * .5).forEach(g => n.push({ id: 'goal' + g.id + (g.saved >= g.target), i: '🎯', m: g.saved >= g.target ? `Goal achieved: ${g.title}! 🎉` : `"${g.title}" is over halfway – ${pct(g.saved, g.target)}% done.` }));
    const mt = d.tx.filter(x => x.date.startsWith(m)); n.push({ id: 'sum' + m, i: '📊', m: `${m} summary: income ${fmt(sum(mt.filter(x => x.type == 'income')))}, spent ${fmt(sum(mt.filter(x => x.type == 'expense')))}.` }); return n
}
R.bell = () => { const u = buildNotes().filter(x => !Store.db.read.includes(x.id)).length, b = $('#bell'); b.hidden = !u; b.textContent = u };
R.notes = () => { const ns = buildNotes(), r = Store.db.read; $('#v-notes').innerHTML = `<div class="row sb"><h2>Notifications</h2><button class="btn ghost sm" data-a="all">Mark all read</button></div><div class="card">${ns.map(x => `<div class="nt ${r.includes(x.id) ? '' : 'unread'}"><span class="ni">${x.i}</span><p>${esc(x.m)}</p>${r.includes(x.id) ? '<span class="mute">Read</span>' : `<button class="btn ghost sm" data-a="read" data-id="${x.id}">Mark read</button>`}</div>`).join('') || '<p class="empty">You\'re all caught up!</p>'}</div>` };
$('#v-notes').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const r = Store.db.read; if (b.dataset.a == 'all') buildNotes().forEach(x => r.includes(x.id) || r.push(x.id)); else r.push(b.dataset.id); Store.save(); refresh() };

/* ===== dashboard.js ===== */
/* Home: greeting, balance card, day calendar, quick actions, recent transactions, plan & goals */
let selD = today(), calY = +today().slice(0, 4), calM = +today().slice(5, 7), hideBal = false;
const NEEDS = ['Rent', 'Bills', 'Food', 'Transportation', 'Healthcare', 'Education'];
const dn = (s, o) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).toLocaleDateString('en-IN', o);
const rel = s => s == today() ? 'Today' : s == addD(today(), -1) ? 'Yesterday' : dn(s, { day: 'numeric', month: 'short', year: 'numeric' });
/* Date + day + year, custom calendar, and income / expenses / balance for the selected day */

const txMeta = x => [x.type == 'income' ? 'Income' : 'Expense', x.method].filter(Boolean).map(esc).join(' • ');
const txRow = x => `<div class="li txr" data-tx="${x.id}" role="button" tabindex="0"><div class="media"><span class="gt ${x.type == 'income' ? 'in' : ''}">${CI[x.cat] || '💳'}</span><div><b>${esc(x.cat)}</b>${x.files && x.files.length ? ' 📎' : ''}<div class="mute">${txMeta(x)}</div>${x.note ? `<div class="note">${esc(x.note)}</div>` : ''}</div></div><b class="${x.type == 'income' ? 'pos' : 'neg'}">${x.type == 'income' ? '+' : '-'}${fmt(x.amount)}</b></div>`;
const recentHTML = () => { let g = '', o = '';[...Store.db.tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).forEach(x => { if (x.date != g) { if (g) o += '</div>'; g = x.date; o += `<div class="dh">${rel(g)}</div><div class="card tg">` } o += txRow(x) }); return o ? o + '</div>' : '<p class="empty">No transactions yet.</p>' };
let trk = 'w';
const statsHTML = () => {
    const d = Store.db, tx = d.tx, m = today().slice(0, 7), lm = months(2)[0], ex = k => tx.filter(t => t.type == 'expense' && t.date.startsWith(k)), me = sum(ex(m)), lme = sum(ex(lm)), df = lme ? (me - lme) / lme * 100 : 0, cats = {}; ex(m).forEach(t => cats[t.cat] = (cats[t.cat] || 0) + +t.amount);
    const w = trk == 'w', n = w ? 7 : 6, b = w ? 1 : 5, E = Array.from({ length: n }, (_, i) => addD(today(), -(n - 1 - i) * b)), v = E.map(e => sum(tx.filter(x => x.type == 'expense' && x.date <= e && x.date > addD(e, -b)))), mx = Math.max(...v, 1), X = i => 34 + i * 250 / (n - 1), Y = y => 112 - y / mx * 72, pk = v.indexOf(Math.max(...v)), K = q => q >= 1000 ? (q / 1000).toFixed(q % 1000 ? 1 : 0) + 'K' : Math.round(q), P = v.map((y, i) => X(i) + ',' + Y(y)).join(' '), tx0 = Math.min(Math.max(X(pk) - 28, 30), 240);
    return `<div class="stack"><div class="card sc"><span class="gt">💰</span><div class="grow"><small>Total expenses · this month</small><b>${fmt(me)}</b></div>${lme ? `<span class="chg ${df <= 0 ? '' : 'up2'}">${df <= 0 ? '▼' : '▲'} ${Math.abs(df).toFixed(1)}%<small>vs last month</small></span>` : '<small class="mute">No data for<br>last month</small>'}</div>
<div class="card"><h3>Expenses by category</h3>${donut(Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v })), fmt(me))}</div>
<div class="card"><div class="row sb"><h3>Daily trend</h3><div class="chips sm"><button data-trk="w" class="${w ? 'on' : ''}">Week</button><button data-trk="m" class="${w ? '' : 'on'}">Month</button></div></div>${v.some(Boolean) ? `<svg class="tr7" viewBox="0 0 300 140" role="img" aria-label="Spending trend">${[0, .5, 1].map(f => `<line x1="30" x2="296" y1="${Y(mx * f)}" y2="${Y(mx * f)}"/><text x="26" y="${Y(mx * f) + 3}" text-anchor="end">${K(mx * f)}</text>`).join('')}<polygon points="34,112 ${P} ${X(n - 1)},112"/><polyline points="${P}"/>${v.map((y, i) => `<circle cx="${X(i)}" cy="${Y(y)}" r="${i == pk && y ? 5 : 3.5}"/>`).join('')}${v[pk] ? `<g class="tp"><rect x="${tx0}" y="${Y(v[pk]) - 30}" width="56" height="20" rx="10"/><text x="${tx0 + 28}" y="${Y(v[pk]) - 16}" text-anchor="middle">${fmt(v[pk])}</text></g>` : ''}${E.map((k, i) => `<text x="${X(i)}" y="132" text-anchor="middle">${dn(k, w ? { weekday: 'short' } : { day: 'numeric', month: 'short' })}</text>`).join('')}</svg>` : `<p class="empty">No spending in the last ${w ? '7 days' : '30 days'}.</p>`}</div></div>`
};
/* Day strip: 7 days visible, scrolls sideways across 6 weeks either side of the anchor date */
let calAnchor = today();
const gap = (a, b) => Math.round((new Date(a) - new Date(b)) / 864e5);
const centerCal = smooth => {
    const s = $('.wd'), b = s?.querySelector('.sel'); if (!b) return;
    s.scrollTo({ left: b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' })
};
const dayHTML = () => {
    if (Math.abs(gap(selD, calAnchor)) > 35) calAnchor = selD;
    const tx = Store.db.tx, L = tx.filter(x => x.date == selD), i = sum(L.filter(x => x.type == 'income')), e = sum(L.filter(x => x.type == 'expense')), t = today(), has = new Set(tx.map(x => x.date));
    return `<div class="wk"><div class="row sb"><div><small>${selD == t ? 'Today' : dn(selD, { weekday: 'long' })}</small><h3>${dn(selD, { day: 'numeric', month: 'long', year: 'numeric' })}</h3></div><div class="row"><button class="wb" data-wk="-7" aria-label="Previous week">‹</button><button class="wb" data-wk="7" aria-label="Next week">›</button><button class="wb" data-dp aria-label="Pick a date">📅</button></div></div><div class="wd">${Array.from({ length: 85 }, (_, k) => { const ds = addD(calAnchor, k - 42); return `<button data-d="${ds}" class="${ds == selD ? 'sel' : ''} ${ds == t ? 't' : ''} ${has.has(ds) ? 'h' : ''}" aria-pressed="${ds == selD}" aria-label="${dn(ds, { day: 'numeric', month: 'long' })}"><small>${dn(ds, { weekday: 'short' })}</small><b>${dn(ds, { day: '2-digit' })}</b></button>` }).join('')}</div></div>
 <div class="tri"><div><small>Income</small><b class="pos">+${fmt(i)}</b></div><div><small>Expenses</small><b class="neg">-${fmt(e)}</b></div><div><small>Balance</small><b>${fmt(i - e)}</b></div></div>
 <div class="sh"><h3>${selD == t ? 'Today' : rel(selD)}</h3><span class="mute">${L.length} ${L.length == 1 ? 'entry' : 'entries'}</span></div>${L.length ? `<div class="card tg">${L.map(txRow).join('')}</div>` : '<div class="card empty">No income or expenses on this day.</div>'}`
};
function openTx(id) {
    const x = Store.db.tx.find(t => t.id == id); if (!x) return; const d = $('#add'), n = x.type == 'income'; d.dataset.xid = id;
    d.innerHTML = `<div class="dtl"><div class="row sb">${backBtn('data-dx="close"')}<span class="tag2">${n ? 'Income' : 'Expense'}</span></div><div class="dh1"><span class="gt big">${CI[x.cat] || '💳'}</span><h2>${esc(x.cat)}</h2><b class="amt2 ${n ? 'pos' : 'neg'}">${n ? '+' : '-'}${fmt(x.amount)}</b></div><div class="kv"><div><small>Date</small><b>${rel(x.date)}</b></div><div><small>Payment</small><b>${esc(x.method || '–')}</b></div><div><small>Note</small><b>${esc(x.note || '–')}</b></div><div><small>Type</small><b>${n ? 'Income' : 'Expense'}</b></div></div>${(x.files || []).length ? `<h3 class="mt">Attachments</h3><div class="af">${x.files.map(f => `<a class="th" href="${f.d}" download="${esc(f.n)}">${f.t.startsWith('image') ? `<img src="${f.d}" alt="">` : '<span>📄</span>'}<small>${esc(f.n)}</small></a>`).join('')}</div>` : ''}<div class="dact"><button class="btn" data-dx="edit">Edit</button><button class="btn del2" data-dx="del">Delete</button></div></div>`; if (!d.open) d.showModal()
}
let dpY, dpM;
function pickDate(cur, cb) {
    const d = $('#dp'); dpY = +cur.slice(0, 4); dpM = +cur.slice(5, 7);
    const draw = () => {
        const f = new Date(dpY, dpM - 1, 1).getDay(), dim = new Date(dpY, dpM, 0).getDate(), pre = dpY + '-' + String(dpM).padStart(2, '0') + '-', t = today(); let c = '<span></span>'.repeat(f); for (let n = 1; n <= dim; n++) { const ds = pre + String(n).padStart(2, '0'); c += `<button data-v="${ds}" class="${ds == cur ? 'sel' : ''} ${ds == t ? 't' : ''}">${n}</button>` }
        d.innerHTML = `<div class="dpi"><div class="row sb"><button class="wb" data-m="-1" aria-label="Previous month">‹</button><b>${dn(pre + '01', { month: 'long', year: 'numeric' })}</b><button class="wb" data-m="1" aria-label="Next month">›</button></div><div class="cal">${'SMTWTFS'.split('').map(x => `<b>${x}</b>`).join('')}${c}</div><div class="row"><button class="btn ghost sm" data-x>Cancel</button><button class="btn sm" data-v="${t}">Today</button></div></div>`
    };
    draw(); d.onclick = e => { if (e.target == d || e.target.closest('[data-x]')) return d.close(); const m = e.target.closest('[data-m]'); if (m) { dpM += +m.dataset.m; if (dpM < 1) { dpM = 12; dpY-- } if (dpM > 12) { dpM = 1; dpY++ } return draw() } const v = e.target.closest('[data-v]'); if (v) { d.close(); cb(v.dataset.v) } }; d.showModal()
}
document.addEventListener('click', e => {
    const r = e.target.closest('[data-tx]'); if (r) return openTx(r.dataset.tx);
    const k = e.target.closest('[data-trk]'); if (k) { trk = k.dataset.trk; return refresh() }
    const w = e.target.closest('[data-wk]'); if (w) { selD = addD(selD, +w.dataset.wk); calY = +selD.slice(0, 4); calM = +selD.slice(5, 7); return refreshDay() }
    const p = e.target.closest('[data-dp]'); if (p) { const a = !!p.closest('#add'); pickDate(a ? AD : selD, v => { if (a) { AD = v; $('#ad').textContent = dlab(v) } else { selD = v; calY = +v.slice(0, 4); calM = +v.slice(5, 7); refreshDay() } }) }
    const x = e.target.closest('[data-dx]'); if (x) { const d = $('#add'), t = Store.db.tx.find(q => q.id == d.dataset.xid); d.close(); if (x.dataset.dx == 'edit') txForm(t.type, t); if (x.dataset.dx == 'del') confirmDel('Delete this transaction?', () => { Store.db.tx = Store.db.tx.filter(q => q != t); Store.save(); toast('Deleted'); refresh() }) }
});
document.addEventListener('keydown', e => { if (e.key == 'Enter' && e.target.matches('[data-tx]')) openTx(e.target.dataset.tx) });
/* keep = true: stay at the same scroll position (tapping a day), otherwise centre the selected date */
const refreshDay = keep => { const e = $('#daybox'); if (!e) return; const at = $('.wd')?.scrollLeft, anchor = calAnchor; e.innerHTML = dayHTML(); if (keep && anchor == calAnchor) $('.wd').scrollLeft = at; else centerCal() };
/* mouse wheel moves the strip on desktop, where there is no visible scrollbar */
document.addEventListener('wheel', e => { const s = e.target.closest?.('.wd'); if (s && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); s.scrollLeft += e.deltaY } }, { passive: false });
R.home = () => {
    const d = Store.db, tx = d.tx, m = today().slice(0, 7), lm = months(2)[0], ex = k => tx.filter(t => t.type == 'expense' && t.date.startsWith(k)),
    mi = sum(tx.filter(t => t.type == 'income' && t.date.startsWith(m))), me = sum(ex(m)), lme = sum(ex(lm)), nd = sum(ex(m).filter(t => NEEDS.includes(t.cat))), wt = me - nd,
    bal = sum(tx.filter(t => t.type == 'income')) - sum(tx.filter(t => t.type == 'expense')), net = mi - me, cats = {}; ex(m).forEach(t => cats[t.cat] = (cats[t.cat] || 0) + +t.amount);
    const hasDemo = [tx, d.schemes, d.trips, d.goals].some(a => a.some(x => x.demo)), t = today(), inv = investedTotal(), h = new Date().getHours(), hid = v => hideBal ? '••••••' : v;
    const df = lme ? Math.round((lme - me) / lme * 100) : 0, tip = !lme ? 'Add a few more weeks of entries to see how this month compares.' : df >= 0 ? `You spent ${df}% less than last month. Nice – small choices add up.` : `You've spent ${-df}% more than last month. Worth a glance, no pressure – enjoying life is part of the plan.`;
    const gl = [...d.goals.map(g => ({ t: g.title, c: g.cat, s: g.saved, g: g.target })), ...d.exp.map(g => ({ t: g.name, c: g.kind, s: g.saved, g: g.target, p: 1 }))].filter(x => x.s < x.g).slice(0, 3);
    const next = d.schemes.filter(s => s.paid.length < count(s)).map(s => ({ n: s.name, d: addM(s.start, s.paid.length * step(s)), a: s.amount }));
    $('#v-home').innerHTML = `${hasDemo ? '<div class="demo">ℹ️ Showing <b>demo data</b> so you can explore. Clear it any time in Profile.</div>' : ''}
 <div class="greet"><small>Good ${h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'},</small><h2>${esc(d.settings.name)}</h2></div>
 <div class="bal"><div><span class="hl">Total Balance</span><div class="hb">${hid(fmt(bal))} <button class="eye" data-eye aria-label="${hideBal ? 'Show' : 'Hide'} balance">${hideBal ? '🙈' : '👁️'}</button></div><div class="up"><i>${net >= 0 ? '▲' : '▼'}</i>${hid((net >= 0 ? '+' : '-') + fmt(Math.abs(net)))} (${mi ? Math.abs(net / mi * 100).toFixed(1) : 0}%) this month</div></div></div>
 <div id="daybox">${dayHTML()}</div>
 <div class="sh"><h3>Recent activity</h3><button class="lnk" data-go="manage">See all</button></div>${recentHTML()}
 <div class="sh"><h3>Spending stats</h3><span class="mute">${m}</span></div>${statsHTML()}
 <div class="sh"><h3>Your spending plan</h3></div>
 <div class="card"><div class="row sb"><span><b class="figure">${fmt(me)}</b> <span class="mute">of ${fmt(mi)} income spent</span></span><b class="pc">${pct(me, mi)}%</b></div><div class="split" role="img" aria-label="Needs and wants split"><i style="width:${pct(nd, mi)}%"></i><i class="w" style="width:${pct(wt, mi)}%"></i></div><div class="dots"><span><i style="background:var(--primary)"></i>Needs ${fmt(nd)}</span><span><i style="background:var(--accent-strong)"></i>Wants ${fmt(wt)}</span></div></div>
 <div class="tipc"><span>💡</span><div><b>Small choices, bigger savings</b><p class="mute">${tip}</p></div></div>
 <div class="sh"><h3>Growing your future</h3><button class="lnk" data-go="plan">View all</button></div>
 <div class="grid">${gl.map(x => `<div class="card"><div class="media"><span class="gt ${x.p ? 'in' : ''}">${GI[x.c] || '🎯'}</span><div class="grow"><b>${esc(x.t)}</b><div class="mute">${fmt(x.s)} / ${fmt(x.g)}</div></div><b class="pc">${pct(x.s, x.g)}%</b></div><div class="meter">${pg(pct(x.s, x.g))}</div></div>`).join('') || '<div class="card empty">No goals yet – start one in Plan.</div>'}</div>
 <div class="grid mt"><div class="card"><h3>Investments</h3><b class="figure">${fmt(inv)}</b><p class="mute">Recorded value ${fmt(portfolioValue())}</p>${donut([{ l: 'Gold', v: sum(d.schemes.flatMap(s => s.paid)) }, { l: 'Stocks', v: d.holdings.reduce((a, h) => a + h.qty * h.avg, 0) }, { l: 'Land', v: sum(d.land, 'cost') }])}</div>
 <div class="card"><h3>Upcoming</h3>${next.map(x => `<div class="li"><span>🪙 ${esc(x.n)}</span><span class="mute">${x.d} · ${fmt(x.a)}</span></div>`).join('')}${d.trips.filter(v => v.end >= t).map(v => `<div class="li"><span>🌴 ${esc(v.dest)}</span><span class="mute">${v.start}</span></div>`).join('') || (next.length ? '' : '<p class="empty">Nothing upcoming.</p>')}</div></div>`;
    centerCal()
};
$('#v-home').onclick = e => {
    const b = e.target.closest('[data-d]'); if (b) { selD = b.dataset.d; refreshDay(true); return centerCal(true) }
    const c = e.target.closest('[data-cal]'); if (c) { const v = c.dataset.cal; if (v == 'today') { selD = today(); calY = +selD.slice(0, 4); calM = +selD.slice(5, 7) } else { calM += +v; if (calM < 1) { calM = 12; calY-- } if (calM > 12) { calM = 1; calY++ } } return refreshDay() }
    if (e.target.closest('[data-eye]')) { hideBal = !hideBal; R.home() }
};

/* ===== transactions.js ===== */
/* Manage: income, expenses, budgets, analytics */
const INC = ['Salary', 'Business', 'Freelancing', 'Investments', 'Other income'], EXP = ['Food', 'Transportation', 'Shopping', 'Rent', 'Bills', 'Entertainment', 'Healthcare', 'Travel', 'Education', 'Other'];
let mf = { q: '', t: 'all' };
const METHODS = ['UPI', 'Card', 'Cash', 'Bank transfer'];
const txFields = type => [{ n: 'cat', l: 'Category', o: type == 'income' ? INC : EXP }, { n: 'amount', l: 'Amount', t: 'number', r: 1 }, { n: 'method', l: 'Payment method', o: METHODS }, { n: 'date', l: 'Date', t: 'date', r: 1 }, { n: 'note', l: 'Notes' }];
/* Monthly budget: one total, then one compact row per category (most urgent first) */
const budgetHTML = (budgets, sp) => {
    const rows = Object.entries(budgets).map(([c, l]) => { const s = sp[c] || 0, st = s > l ? 'over' : s >= l * .8 ? 'near' : 'ok'; return { c, l: +l, s, st, r: l ? s / l : s ? 9 : 0 } }).sort((a, b) => b.r - a.r);
    const head = `<div class="row sb"><h3>Budget this month</h3><button class="btn ghost sm" data-a="bud">Set budget</button></div>`;
    if (!rows.length) return `<div class="card">${head}<p class="empty">No budgets yet – set one to track spending.</p></div>`;
    const B = sum(rows, 'l'), S = sum(rows, 's'), left = B - S, other = sum(Object.values(sp).map(amount => ({ amount }))) - S, NM = { over: 'Over', near: 'Near limit', ok: 'On track' };
    return `<div class="card">${head}
<div class="bsum ${left < 0 ? 'over' : ''}"><div><small>${left < 0 ? 'Over total budget by' : 'Left to spend'}</small><b>${fmt(Math.abs(left))}</b></div><p>${fmt(S)} spent<br>of ${fmt(B)}</p></div>${pg(pct(S, B), left < 0 ? 'over' : S >= B * .8 ? 'near' : 'ok')}
<div class="bkey">${['over', 'near', 'ok'].map(k => { const n = rows.filter(x => x.st == k).length; return n ? `<span class="badge ${k}">${n} ${NM[k].toLowerCase()}</span>` : '' }).join('')}</div>
<div class="blist">${rows.map(x => `<button class="brow" data-a="bud" data-cat="${esc(x.c)}" title="Edit ${esc(x.c)} budget">${av(x.c)}<span class="bmain"><span class="bline"><b>${esc(x.c)}</b><b class="st ${x.st}">${x.s > x.l ? fmt(x.s - x.l) + ' over' : fmt(x.l - x.s) + ' left'}</b></span>${pg(pct(x.s, x.l), x.st)}<span class="bline mute"><span>${fmt(x.s)} of ${fmt(x.l)}</span><span>${NM[x.st]}</span></span></span></button>`).join('')}</div>
${other > 0 ? `<p class="mute foot">Plus ${fmt(other)} spent in categories without a budget.</p>` : ''}</div>`
};
/* History: compact search + type dropdown. Only the list re-renders while typing */
const histList = () => {
    let last; const q = mf.q.toLowerCase(), list = Store.db.tx.filter(t => (mf.t == 'all' || t.type == mf.t) && [t.cat, t.note, t.method].join(' ').toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date));
    return list.map(x => (x.date != last ? (last = x.date, `<div class="dh">${rel(x.date)}</div>`) : '') + txRow(x)).join('') || '<p class="empty">No transactions found. Add one with the + button!</p>'
};
function txForm(type, rec) { openForm((rec ? 'Edit ' : 'Add ') + type, txFields(type), rec || { date: today() }, o => { if (rec) Object.assign(rec, o, { demo: 0 }); else Store.db.tx.push({ id: uid(), type, ...o }); Store.save(); toast('Saved ✓'); refresh() }) }
/* Manage: choose day / month / year -> enter income -> suggested split (editable) + budgets + history */
let mper = ''; const PL = { day: ['Day', '☀️', 'today'], month: ['Month', '🗓️', 'this month'], year: ['Year', '🌱', 'this year'] };
const pKey = p => { const t = today(); return p == 'day' ? t : p == 'month' ? t.slice(0, 7) : t.slice(0, 4) };
const BUCK = [['n', 'Needs', 'Essentials you can\'t skip', [['Rent', 45], ['Food', 25], ['Bills', 15], ['Transportation', 10], ['Healthcare', 5]]], ['w', 'Wants', 'Things that make life fun', [['Shopping', 40], ['Entertainment', 35], ['Travel', 25]]], ['s', 'Savings', 'Your future self says thanks', [['Emergency fund', 40], ['Investments', 40], ['Goals', 20]]]];
const BI = { 'Emergency fund': '🛡️', Goals: '🎯' };
R.manage = () => {
    const d = Store.db, m = today().slice(0, 7), sp = {}, mx = d.tx.filter(t => t.type == 'expense' && t.date.startsWith(m)); mx.forEach(t => sp[t.cat] = (sp[t.cat] || 0) + +t.amount);
    const tot = sum(mx); let top = '';
    if (!mper) top = `<div class="greet"><small>Manage</small><h2>Plan your money</h2></div><div class="card"><h3>Is this plan for a day, a month or a year?</h3><p class="mute">Pick one, tell us your income, and we'll show how to split it.</p><div class="opts o3">${Object.entries(PL).map(([k, v]) => `<button class="opt" data-p="${k}"><span class="oic">${v[1]}</span><b>${v[0]}</b></button>`).join('')}</div></div>`;
    else {
        const pk = pKey(mper), pl = d.plans[mper + ':' + pk], L = PL[mper], tabs = `<div class="tabs">${Object.entries(PL).map(([k, v]) => `<button class="${k == mper ? 'on' : ''}" data-p="${k}">${v[0]}</button>`).join('')}</div>`;
        if (!pl) { const act = sum(d.tx.filter(x => x.type == 'income' && x.date.startsWith(pk))); top = `${tabs}<div class="card"><h3>How much income do you have ${L[2]}?</h3>${act ? `<p class="mute">Recorded so far: ${fmt(act)}</p>` : ''}<label>Income<input id="mi" type="number" min="0" inputmode="decimal" placeholder="Enter amount" value="${act || ''}"></label><button class="btn" data-a="mkplan">Show how to manage it</button></div>` }
        else {
            const px = d.tx.filter(x => x.type == 'expense' && x.date.startsWith(pk)), spent = sum(px), nd = sum(px.filter(x => NEEDS.includes(x.cat))), amt = { n: pl.income * pl.n / 100, w: pl.income * pl.w / 100, s: pl.income * pl.s / 100 }, act = { n: nd, w: spent - nd, s: Math.max(pl.income - spent, 0) };
            top = `${tabs}${hero('Income ' + L[2], fmt(pl.income), 'Spent ' + fmt(spent) + ' · left ' + fmt(pl.income - spent), hb('data-a="editplan"', '✏️ Edit plan', 'lime'), hb('data-p=""', 'Change period', 'glass'))}
   <div class="grid g3 mt">${BUCK.map(([k, n, s, items]) => `<div class="card"><div class="row sb"><h3>${n}</h3><b class="pc">${pl[k]}%</b></div><b class="figure">${fmt(amt[k])}</b><p class="mute">${s}</p>${pg(pct(act[k], amt[k]), k != 's' && act[k] > amt[k] ? 'bad' : '')}<p class="mute">${k == 's' ? 'Left after spending' : 'Spent so far'}: ${fmt(act[k])}</p>${items.map(([c, w]) => `<div class="li"><span>${CI[c] || BI[c] || '📈'} ${c}</span><b>${fmt(amt[k] * w / 100)}</b></div>`).join('')}</div>`).join('')}</div>`
        }
    }
    const tp = Object.entries(sp).sort((a, b) => b[1] - a[1])[0], sg = tp && tot && tp[1] / tot > .4 ? `${tp[0]} is ${Math.round(tp[1] / tot * 100)}% of this month's spending. If that's what matters to you, great – otherwise a small cap could free up room for savings.` : 'Your spending looks nicely spread out this month.';
    $('#v-manage').innerHTML = `${top}
 <div class="stack mt">${budgetHTML(d.budgets, sp)}${statsHTML()}<div class="tip">💡 ${sg}</div>
 <div class="card"><h3>History</h3><div class="toolbar"><input id="q" class="search" type="search" placeholder="Search transactions" aria-label="Search transactions" value="${esc(mf.q)}">${dropdown('hist', [['all', 'All'], ['income', 'Income'], ['expense', 'Expense']], mf.t, 'Show')}</div><div id="hl">${histList()}</div></div></div>`;
    $('#q').oninput = e => { mf.q = e.target.value; $('#hl').innerHTML = histList() }
};
$('#v-manage').addEventListener('ddchange', e => { mf.t = e.detail.value; $('#hl').innerHTML = histList() });
$('#v-manage').onclick = e => {
    const p = e.target.closest('[data-p]'); if (p) { mper = p.dataset.p; return R.manage() }
    const b = e.target.closest('[data-a]'); if (!b) return; const d = Store.db, x = d.tx.find(t => t.id == b.dataset.id), a = b.dataset.a, key = mper + ':' + pKey(mper);
    if (a == 'mkplan') { const v = +$('#mi').value; if (!(v > 0)) return toast('Please enter your income'); d.plans[key] = { income: v, n: 50, w: 30, s: 20 }; Store.save(); R.manage() }
    if (a == 'editplan') { const pl = d.plans[key]; openForm('Edit plan', [{ n: 'income', l: 'Income', t: 'number', r: 1 }, { n: 'n', l: 'Needs %', t: 'number', r: 1 }, { n: 'w', l: 'Wants %', t: 'number', r: 1 }], pl, o => { if (o.n + o.w > 100) return toast('Needs + Wants cannot be more than 100%'); Object.assign(pl, o, { s: 100 - o.n - o.w }); Store.save(); toast('Plan updated ✓'); refresh() }) }
    if (a == 'edit') txForm(x.type, x);
    if (a == 'del') confirmDel('Delete this transaction?', () => { d.tx = d.tx.filter(t => t != x); Store.save(); toast('Deleted'); refresh() });
    if (a == 'bud') openForm('Set category budget', [{ n: 'cat', l: 'Category', o: EXP }, { n: 'amount', l: 'Monthly limit', t: 'number', r: 1 }], b.dataset.cat ? { cat: b.dataset.cat, amount: d.budgets[b.dataset.cat] } : {}, o => { d.budgets[o.cat] = o.amount; Store.save(); toast('Budget saved'); refresh() })
};


/* ===== investments.js ===== */
/* Grow: tabs + gold schemes + portfolio. Stocks/FD live in their own files. */
let gt = '', gsel = null;
const portfolioValue = () => Store.db.holdings.reduce((a, h) => a + h.qty * h.cur, 0) + sum(Store.db.schemes.map(s => ({ v: s.value || sum(s.paid) })), 'v') + sum(Store.db.land, 'value');
const investedTotal = () => sum(Store.db.schemes.flatMap(s => s.paid)) + Store.db.holdings.reduce((a, h) => a + h.qty * h.avg, 0) + sum(Store.db.land, 'cost');
const step = s => s.freq == 'Quarterly' ? 3 : 1, count = s => Math.ceil(s.months / step(s));
/* Invest: ask what to invest in (Scheme / Shares / Land / FD), then open that tool */
const IO = [['gold', '🪙', 'Scheme', 'Gold & savings schemes'], ['stocks', '📈', 'Shares', 'Stocks, watchlist & holdings'], ['land', '🏞️', 'Land', 'Plots & property you own'], ['fd', '🏦', 'FD', 'Fixed deposit calculator']];
const optRow = (attr, i, n, s) => `<button class="opt" ${attr}><span class="oic">${i}</span><span class="otx"><b>${n}</b><small>${s}</small></span>${CHEV()}</button>`;
R.grow = () => {
    if (!gt) { $('#v-grow').innerHTML = `<div class="greet"><h2>Invest</h2></div><div class="card sumrow"><div><small>Total invested</small><b>${fmt(investedTotal())}</b></div><div><small>Recorded value</small><b>${fmt(portfolioValue())}</b></div></div><p class="mute mt">Choose where you want to invest. Values are the ones you enter.</p><div class="opts list">${IO.map(([k, i, n, s]) => optRow(`data-t="${k}"`, i, n, s)).join('')}</div>`; return }
    const inScheme = gt == 'gold' && Store.db.schemes.some(s => s.id == gsel), title = inScheme ? 'Scheme details' : (IO.find(x => x[0] == gt) || [0, 0, 'Invest'])[2];
    $('#v-grow').innerHTML = `${pageBar(inScheme ? 'data-a="slist"' : 'data-t=""', inScheme ? 'Back to schemes' : 'Back to Invest', title)}<div id="gb"></div>`; R[gt]($('#gb'))
};
/* Land tracker */
const LF = [{ n: 'name', l: 'Plot / property name', r: 1 }, { n: 'loc', l: 'Location' }, { n: 'area', l: 'Area (sq ft)', t: 'number' }, { n: 'cost', l: 'Purchase price', t: 'number', r: 1 }, { n: 'date', l: 'Purchase date', t: 'date', r: 1 }, { n: 'value', l: 'Current value (your estimate)', t: 'number' }];
R.land = el => {
    const L = Store.db.land, c = sum(L, 'cost'), cv = L.reduce((a, x) => a + (+x.value || +x.cost), 0);
    el.innerHTML = `<div class="row sb"><h3>🏞️ Land investments</h3><button class="btn" data-a="lnew">+ Add land</button></div><p class="mute">Record plots you own. Values are your own estimates, not verified.</p>
 <div class="grid g3 mt"><div class="card stat"><span class="mute">Invested</span><b>${fmt(c)}</b></div><div class="card stat"><span class="mute">Estimated value</span><b>${fmt(cv)}</b></div><div class="card stat"><span class="mute">Gain</span><b class="${cv >= c ? 'pos' : 'neg'}">${fmt(cv - c)}</b></div></div>
 ${L.map(x => `<div class="card mt-s"><div class="row sb"><div><b>${esc(x.name)}</b><div class="mute">${esc(x.loc)}${x.area ? ' · ' + x.area + ' sq ft' : ''} · bought ${x.date}</div></div><b>${fmt(x.value || x.cost)}</b></div><p class="mute">Paid ${fmt(x.cost)}</p><div class="row"><button class="btn ghost sm" data-a="ledit" data-id="${x.id}">Edit</button><button class="btn ghost sm" data-a="ldel" data-id="${x.id}">Delete</button></div></div>`).join('') || '<div class="card empty">No land recorded yet. Tap “Add land” to start.</div>'}`
};
$('#v-grow').addEventListener('click', e => {
    if (gt != 'land') return; const b = e.target.closest('[data-a]'); if (!b) return; const d = Store.db, x = d.land.find(l => l.id == b.dataset.id), a = b.dataset.a, done = () => { Store.save(); R.land($('#gb')) };
    if (a == 'lnew') openForm('Add land', LF, { date: today() }, o => { d.land.push({ id: uid(), ...o }); done() });
    if (a == 'ledit') openForm('Edit land', LF, x, o => { Object.assign(x, o); done() });
    if (a == 'ldel') confirmDel('Delete this land record?', () => { d.land = d.land.filter(l => l != x); done() })
});
const nice = s => dn(s, { day: 'numeric', month: 'short', year: 'numeric' });
const schemeInfo = x => {
    const n = x.paid.length, c = count(x), done = n >= c, due = done ? null : addM(x.start, n * step(x)), t = today();
    const status = done ? ['Completed', 'ok'] : due < t ? ['Overdue', 'over'] : due == t ? ['Due today', 'near'] : ['Active', 'ok'];
    return { n, c, done, due, status, left: Math.max(c - n, 0), paid: sum(x.paid) }
};
const facts = a => `<dl class="facts">${a.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function schemeDetail(x) {
    const i = schemeInfo(x), diff = x.value ? x.value - i.paid : 0;
    return `<div class="stack">
<div class="card"><div class="media"><span class="gt">🪙</span><div class="grow"><h3>${esc(x.name)}</h3><div class="mute">${esc(x.provider)} • ${esc(x.type)}</div></div><span class="badge ${i.status[1]}">${i.status[0]}</span></div></div>
<div class="card due"><small>${i.done ? 'All contributions recorded' : 'Next contribution'}</small><b class="figure">${fmt(i.done ? i.paid : x.amount)}</b><p>${i.done ? i.n + ' contributions in total' : `Due ${nice(i.due)} • Payment ${i.n + 1} of ${i.c}`}</p></div>
<div class="card"><h3>Investment amount</h3>${facts([[x.freq + ' contribution', fmt(x.amount)], ['Invested so far', fmt(i.paid)], ['Still to invest', fmt(i.left * x.amount)], ['Planned total', fmt(i.c * x.amount)]])}</div>
<div class="card"><h3>Returns</h3>${facts([['Recorded value', x.value ? fmt(x.value) : 'Not entered'], ...(x.value ? [['Difference from invested', `<span class="${diff >= 0 ? 'pos' : 'neg'}">${diff >= 0 ? '+' : '-'}${fmt(Math.abs(diff))}</span>`]] : [])])}<p class="label">Expected benefits</p><p>${esc(x.expected || 'As per scheme terms')}</p><p class="mute foot">Returns are not guaranteed. Check the provider's terms.</p></div>
<div class="card"><div class="row sb"><h3>Duration</h3><b class="pc">${i.n} of ${i.c} paid</b></div>${pg(pct(i.n, i.c))}${facts([['Length', x.months + ' months'], ['Frequency', esc(x.freq)], ['Start date', nice(x.start)], ['End date', nice(addM(x.start, x.months))]])}</div>
${i.n ? `<div class="card"><h3>Contribution history</h3>${[...x.paid].sort((a, b) => b.date.localeCompare(a.date)).map(p => `<div class="li"><span>${nice(p.date)}</span><b>${fmt(p.amount)}</b></div>`).join('')}</div>` : ''}
<div class="pair"><button class="btn ghost" data-a="edit" data-id="${x.id}">Edit scheme</button><button class="btn del2" data-a="del" data-id="${x.id}">Delete</button></div>
<div class="actionbar"><button class="btn block" data-a="${i.done ? 'ach' : 'pay'}" data-id="${x.id}">${i.done ? '🏆 View achievement' : `Record ${fmt(x.amount)} contribution`}</button>${i.done ? '' : '<small>This only records your entry. No money is moved.</small>'}</div></div>`
}
R.gold = el => {
    const s = Store.db.schemes, x = s.find(q => q.id == gsel); if (x) { el.innerHTML = schemeDetail(x); return }
    el.innerHTML = `<div class="row sb"><p class="mute">Select a scheme to see its details.</p><button class="btn sm" data-a="new">+ New scheme</button></div><div class="opts list">${s.map(q => { const i = schemeInfo(q); return optRow(`data-a="sopen" data-id="${q.id}"`, '🪙', esc(q.name), `${fmt(q.amount)} ${q.freq.toLowerCase()} • ${i.n} of ${i.c} paid<br>${i.done ? 'Completed' : (i.status[0] == 'Overdue' ? 'Overdue since ' : 'Next due ') + nice(i.due)}`) }).join('') || '<div class="card empty">No schemes yet. Start one to build your gold habit. ✨</div>'}</div>`
};
const gf = [{ n: 'name', l: 'Scheme name', r: 1 }, { n: 'provider', l: 'Provider / jeweller', r: 1 }, { n: 'type', l: 'Investment type', o: ['Digital gold', 'Gold savings scheme', 'Gold accumulation plan', 'Jewellery purchase scheme', 'Other'] }, { n: 'amount', l: 'Contribution amount', t: 'number', r: 1 }, { n: 'freq', l: 'Frequency', o: ['Monthly', 'Quarterly'] }, { n: 'months', l: 'Duration (months)', t: 'number', r: 1 }, { n: 'start', l: 'Starting date', t: 'date', r: 1 }, { n: 'expected', l: 'Expected returns / benefits (as per terms)' }, { n: 'value', l: 'Final recorded value (optional)', t: 'number' }];
function portTab(el) {
    const d = Store.db, g = sum(d.schemes.flatMap(s => s.paid)), inv = d.holdings.reduce((a, h) => a + h.qty * h.avg, 0), cv = portfolioValue(), all = g + inv;
    el.innerHTML = `<div class="grid g3"><div class="card stat"><span class="mute">Invested</span><b>${fmt(all)}</b></div><div class="card stat"><span class="mute">Recorded value</span><b>${fmt(cv)}</b></div><div class="card stat"><span class="mute">Returns</span><b class="${cv >= all ? 'pos' : 'neg'}">${fmt(cv - all)}</b></div></div><p class="mute">Values are <b>user-entered</b>, not externally verified.</p><div class="grid"><div class="card"><h3>Allocation</h3>${donut([{ l: 'Gold', v: g }, { l: 'Stocks', v: inv }])}</div><div class="card"><h3>History</h3>${d.schemes.flatMap(s => s.paid.map(p => ({ ...p, n: s.name }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(p => `<div class="li"><span>${esc(p.n)} <span class="mute">${p.date}</span></span><b>${fmt(p.amount)}</b></div>`).join('') || '<p class="empty">No history yet.</p>'}</div></div>`
}
R.port = portTab;
$('#v-grow').onclick = e => {
    const t = e.target.closest('[data-t]'); if (t) { gt = t.dataset.t; gsel = null; R.grow(); return scrollTo(0, 0) } const b = e.target.closest('[data-a]'); if (!b) return; if (b.closest('#gb') && gt != 'gold' && gt != 'port') return;
    const d = Store.db, x = d.schemes.find(s => s.id == b.dataset.id), a = b.dataset.a;
    if (a == 'sopen' || a == 'slist') { gsel = a == 'sopen' ? x.id : null; R.grow(); return scrollTo(0, 0) }
    if (a == 'new' || a == 'edit') openForm(x ? 'Edit scheme' : 'New gold scheme', gf, x || { start: today() }, o => { if (o.months < 1) return toast('Duration must be at least 1 month'); if (x) Object.assign(x, o, { demo: 0 }); else { gsel = uid(); d.schemes.push({ id: gsel, ...o, paid: [] }) } Store.save(); refresh() });
    if (a == 'del') confirmDel('Delete this scheme?', () => { d.schemes = d.schemes.filter(s => s != x); gsel = null; Store.save(); refresh() });
    if (a == 'pay') openMsg('Record contribution?', `<p><b>${fmt(x.amount)}</b> to ${esc(x.name)}, dated today.</p><p class="mute">This only records your entry. No money is moved.</p>`, () => { x.paid.push({ date: today(), amount: x.amount }); Store.save(); const fin = x.paid.length >= count(x); refresh(); openMsg(fin ? '🎉 Scheme complete!' : 'Contribution recorded!', `<p>${fin ? 'You completed every contribution. Wonderful consistency!' : 'Every small step brings you closer to your financial goals.'}</p>`) }, 'Record', '');
    if (a == 'ach') openMsg('🏆 Achievement unlocked', `<p>Total contributed: <b>${fmt(sum(x.paid))}</b></p><p>Final recorded value: <b>${x.value ? fmt(x.value) : 'not entered – use Edit'}</b></p><p>Duration: ${x.months} months</p><p>Completed: ${x.paid[x.paid.length - 1].date}</p><p>Benefits: ${esc(x.expected || 'per scheme terms')}</p>`)
};

/* ===== stocks.js ===== */
/* Stocks – DEMO DATA ONLY. Replace fetchQuotes() with a real market-data API call. */
const DEMO_STOCKS = [['RELIANCE', 'Reliance Industries', 2900, 0.8], ['TCS', 'Tata Consultancy', 4000, -0.4], ['INFY', 'Infosys', 1650, 1.2], ['HDFCBANK', 'HDFC Bank', 1700, -1.1], ['ICICIBANK', 'ICICI Bank', 1250, 0.5], ['ITC', 'ITC Ltd', 460, -0.2], ['SBIN', 'State Bank of India', 820, 2.1], ['WIPRO', 'Wipro', 540, -1.8]].map(([s, n, p, c]) => ({ s, n, p, c }));
const DEMO_INDEX = [{ n: 'NIFTY 50', p: 24500, c: 0.4 }, { n: 'SENSEX', p: 80500, c: 0.3 }];
async function fetchQuotes() { return new Promise(r => setTimeout(() => r({ source: 'demo', stocks: DEMO_STOCKS, index: DEMO_INDEX }), 300)) }
let sq = '', sel = null;
R.stocks = async el => {
    el.innerHTML = '<p class="empty">Loading market data…</p>'; let q; try { q = await fetchQuotes() } catch (e) { el.innerHTML = '<div class="alert">Could not load market data. Please try again.</div>'; return }
    const d = Store.db, L = (x) => `<div class="li"><div><b>${x.s}</b> <span class="mute">${esc(x.n)}</span></div><div class="row"><span>${fmt(x.p)} <b class="${x.c >= 0 ? 'pos' : 'neg'}">${x.c >= 0 ? '+' : ''}${x.c}%</b></span><button class="btn ghost sm" data-a="view" data-id="${x.s}">Details</button><button class="btn ghost sm" data-a="wl" data-id="${x.s}" aria-label="Toggle watchlist">${d.watch.includes(x.s) ? '★' : '☆'}</button></div></div>`;
    const srt = [...q.stocks].sort((a, b) => b.c - a.c), s = sel && q.stocks.find(x => x.s == sel), f = q.stocks.filter(x => (x.s + x.n).toLowerCase().includes(sq.toLowerCase()));
    el.innerHTML = `<div class="demo">📌 <b>Demo data</b> – not live or delayed market prices. Connect a market-data API in <code>fetchQuotes()</code>.</div><div class="grid">${q.index.map(i => `<div class="card stat"><span class="mute">${i.n}</span><b>${i.p.toLocaleString('en-IN')}</b><span class="${i.c >= 0 ? 'pos' : 'neg'}">${i.c >= 0 ? '▲' : '▼'} ${i.c}%</span></div>`).join('')}</div>
 ${s ? `<div class="card mt"><h3>${s.s} – ${esc(s.n)}</h3><svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Demo price chart"><polyline points="${Array.from({ length: 20 }, (_, i) => `${i * 5.2},${20 - Math.sin(i * .7 + s.p) * 8 - i * s.c * .1}`).join(' ')}"/></svg><p class="mute">Illustrative chart (demo).</p><button class="btn" data-a="hold" data-id="${s.s}">Record my holding</button></div>` : ''}
 <div class="grid mt"><div class="card"><h3>Top gainers</h3>${srt.slice(0, 3).map(L).join('')}</div><div class="card"><h3>Top losers</h3>${srt.slice(-3).reverse().map(L).join('')}</div></div>
 <div class="card mt"><h3>Search</h3><input id="sq" aria-label="Search stocks" placeholder="Search symbol or name" value="${esc(sq)}">${sq ? f.map(L).join('') || '<p class="empty">No matches.</p>' : ''}</div>
 <div class="grid mt"><div class="card"><h3>Watchlist</h3>${q.stocks.filter(x => d.watch.includes(x.s)).map(L).join('') || '<p class="empty">Star a stock to watch it.</p>'}</div>
 <div class="card"><h3>My holdings <span class="tag2">user-entered</span></h3>${d.holdings.map(h => `<div class="li"><div><b>${h.sym}</b> ×${h.qty}<div class="mute">avg ${fmt(h.avg)} · now ${fmt(h.cur)}</div></div><div class="row"><b class="${h.cur >= h.avg ? 'pos' : 'neg'}">${fmt((h.cur - h.avg) * h.qty)}</b><button class="btn ghost sm" data-a="hdel" data-id="${h.id}" aria-label="Remove">🗑️</button></div></div>`).join('') || '<p class="empty">No holdings recorded.</p>'}</div></div>`;
    const sqi = $('#sq'); if (!sqi) return; sqi.oninput = e => { sq = e.target.value; const p = e.target.selectionStart; R.stocks(el).then(() => { const n = $('#sq'); n.focus(); n.setSelectionRange(p, p) }) }; el._q = q
};
$('#v-grow').addEventListener('click', e => {
    if (gt != 'stocks') return; const b = e.target.closest('[data-a]'); if (!b) return; const d = Store.db, a = b.dataset.a, id = b.dataset.id;
    if (a == 'view') { sel = id; R.stocks($('#gb')) }
    if (a == 'wl') { d.watch = d.watch.includes(id) ? d.watch.filter(w => w != id) : [...d.watch, id]; Store.save(); R.stocks($('#gb')) }
    if (a == 'hold') { const s = DEMO_STOCKS.find(x => x.s == id); openForm('Record holding – ' + id, [{ n: 'qty', l: 'Quantity', t: 'number', r: 1 }, { n: 'avg', l: 'Average buy price', t: 'number', r: 1 }, { n: 'cur', l: 'Current price (your entry)', t: 'number', r: 1 }], { cur: s.p }, o => { d.holdings.push({ id: uid(), sym: id, ...o }); Store.save(); toast('Holding recorded'); R.stocks($('#gb')) }) }
    if (a == 'hdel') confirmDel('Remove this holding?', () => { d.holdings = d.holdings.filter(h => h.id != id); Store.save(); R.stocks($('#gb')) })
});

/* ===== fd-calculator.js ===== */
/* FD calculator. Bank rates are ILLUSTRATIVE, not current offers. */
const FD_AS_OF = 'illustrative sample – verify with the bank', BANKS = { 'Bank A (sample)': 7.0, 'Bank B (sample)': 6.75, 'Bank C (sample)': 7.25, 'Custom': 7.0 };
function fdCalc(P, r, yrs, n, payout) { const i = r / 100; if (payout == 'Cumulative') { const A = P * Math.pow(1 + i / n, n * yrs); return { A, I: A - P } } const per = payout == 'Monthly payout' ? 12 : 4, pI = P * i / per; return { A: P, I: pI * per * yrs, pI, per } }
R.fd = el => {
    el.innerHTML = `<div class="grid"><div class="card"><h3>FD calculator</h3><label>Amount<input id="fp" type="number" min="1" value="100000"></label><label>Bank<select id="fb">${Object.keys(BANKS).map(b => `<option>${b}</option>`).join('')}</select></label><label>Interest rate (% p.a.)<input id="fr" type="number" min="0.1" step="0.05" value="7"></label><label>Duration (years)<input id="fy" type="number" min="0.1" step="0.25" value="3"></label><label>Compounding<select id="fc"><option value="4">Quarterly</option><option value="12">Monthly</option><option value="2">Half-yearly</option><option value="1">Yearly</option></select></label><label>Payout<select id="fo"><option>Cumulative</option><option>Monthly payout</option><option>Quarterly payout</option></select></label></div>
 <div class="card" id="fres"></div></div><div class="card mt"><h3>Bank comparison <span class="tag2">${FD_AS_OF}</span></h3><div id="fcmp"></div></div>`;
    const run = () => {
        const P = +$('#fp').value, r = +$('#fr').value, y = +$('#fy').value, n = +$('#fc').value, o = $('#fo').value;
        if (!(P > 0 && r > 0 && y > 0)) { $('#fres').innerHTML = '<div class="alert">Enter an amount, rate and duration greater than 0.</div>'; return }
        const c = fdCalc(P, r, y, n, o); $('#fres').innerHTML = `<h3>Estimate</h3><div class="li"><span>Principal</span><b>${fmt(P)}</b></div><div class="li"><span>Estimated interest</span><b class="pos">${fmt(c.I)}</b></div><div class="li"><span>Maturity amount</span><b>${fmt(c.A + (c.pI ? c.I : 0))}</b></div><div class="li"><span>Duration</span><span>${y} yr</span></div>${c.pI ? `<div class="li"><span>${o}</span><b>${fmt(c.pI)}</b></div>` : ''}${bars([{ l: 'Principal', v: P, c: 'var(--primary)' }, { l: 'Interest', v: c.I, c: 'var(--accent-strong)' }])}<p class="mute">Estimates only; actual returns depend on the bank's terms and tax.</p>`;
        $('#fcmp').innerHTML = bars(Object.entries(BANKS).filter(b => b[0] != 'Custom').map(([b, rt]) => ({ l: b.split(' (')[0], v: fdCalc(P, rt, y, n, 'Cumulative').A }))) + `<p class="mute">Rates: ${Object.values(BANKS).slice(0, 3).join('%, ')}% (sample)</p>`
    };
    el.querySelectorAll('input,select').forEach(i => i.oninput = () => { if (i.id == 'fb') $('#fr').value = BANKS[i.value]; run() }); run()
};

/* ===== vacation.js ===== */
/* Enjoy: vacation planner (list + detail with budget, itinerary, expenses, completion) */
const VC = ['Transportation', 'Accommodation', 'Food', 'Activities', 'Shopping', 'Miscellaneous']; let vid = null;
const tripPlanned = v => sum(Object.entries(v.budget).map(([, a]) => ({ a })), 'a');
R.vac = el => {
    const d = Store.db, v = d.trips.find(x => x.id == vid);
    if (!v) { el.innerHTML = `<div class="row sb"><h3>🌴 Vacations</h3><button class="btn" data-a="new">+ Plan a trip</button></div>${d.trips.map(x => `<div class="card mt-s"><div class="row sb"><div><b>${esc(x.dest)}</b><div class="mute">${x.start} → ${x.end} · ${x.people} traveller(s)${x.done ? ' · completed' : ''}</div></div><button class="btn ghost" data-a="open" data-id="${x.id}">Open</button></div></div>`).join('') || '<div class="card empty">No trips yet – where would you love to go?</div>'}`; return }
    const pl = tripPlanned(v), ac = sum(v.exps), ended = v.done || v.end < today();
    const days = [...new Set(v.items.map(i => i.day))].sort();
    el.innerHTML = `<button class="btn ghost" data-a="back">← All trips</button><div class="card mt-s"><div class="row sb"><h3>${esc(v.dest)} · ${v.type}</h3><div class="row"><button class="btn ghost sm" data-a="edit">Edit</button><button class="btn ghost sm" data-a="del">Delete</button></div></div><p class="mute">${v.start} → ${v.end} · ${v.people} traveller(s) ${esc(v.notes)}</p>
 <div class="grid g3"><div class="stat"><span class="mute">Planned</span><b>${fmt(pl)}</b></div><div class="stat"><span class="mute">Actual</span><b>${fmt(ac)}</b></div><div class="stat"><span class="mute">Remaining</span><b class="${pl - ac < 0 ? 'neg' : 'pos'}">${fmt(pl - ac)}</b></div></div></div>
 <div class="card mt"><div class="row sb"><h3>Budget: planned vs actual</h3><button class="btn ghost sm" data-a="bud">Set budgets</button></div>${VC.map(c => { const a = sum(v.exps.filter(e => e.cat == c)), p = v.budget[c] || 0; return `<div class="meter"><div class="row sb"><span>${c}</span><span class="mute">${fmt(a)} / ${fmt(p)}</span></div>${pg(pct(a, p), a > p ? 'bad' : '')}</div>` }).join('')}<button class="btn" data-a="exp">+ Record expense</button>${v.exps.map(e => `<div class="li"><span>${esc(e.cat)} <span class="mute">${e.date} ${esc(e.note)}</span></span><span>${fmt(e.amount)} <button class="btn ghost sm" data-a="xdel" data-id="${e.id}" aria-label="Delete expense">🗑️</button></span></div>`).join('')}</div>
 <div class="card mt"><div class="row sb"><h3>Itinerary</h3><button class="btn" data-a="act">+ Activity</button></div>${days.map(k => `<h3 class="mute">${k}</h3>` + v.items.filter(i => i.day == k).sort((a, b) => a.time.localeCompare(b.time)).map(i => `<div class="li"><div><b>${esc(i.time)} ${esc(i.title)}</b><div class="mute">${esc(i.place)} ${esc(i.note)}</div></div><div class="row"><button class="btn ghost sm" data-a="aedit" data-id="${i.id}" aria-label="Edit">✏️</button><button class="btn ghost sm" data-a="adel" data-id="${i.id}" aria-label="Delete">🗑️</button></div></div>`).join('')).join('') || '<p class="empty">No activities yet.</p>'}</div>
 ${ended ? `<div class="card hero mt"><h2>🎉 Trip complete: ${esc(v.dest)}</h2><p>${v.start} → ${v.end} · Planned ${fmt(pl)} · Spent ${fmt(ac)} · ${pl - ac >= 0 ? 'Left over' : 'Over by'} ${fmt(Math.abs(pl - ac))} · ${v.items.length} activities planned</p><p>Memories: ${esc(v.mem || 'None yet')}</p><button class="btn" data-a="mem">Add memory note</button></div>` : `<button class="btn ghost mt" data-a="finish">Mark trip as completed</button>`}`
};
const tripF = [{ n: 'dest', l: 'Destination', r: 1 }, { n: 'start', l: 'Start date', t: 'date', r: 1 }, { n: 'end', l: 'End date', t: 'date', r: 1 }, { n: 'people', l: 'Travellers', t: 'number', r: 1 }, { n: 'type', l: 'Trip type', o: ['Leisure', 'Adventure', 'Family', 'Romantic', 'Business', 'Other'] }, { n: 'notes', l: 'Notes' }];
document.addEventListener('click', e => {
    const el = $('#vac'); if (!el || !el.contains(e.target)) return; const b = e.target.closest('[data-a]'); if (!b) return; const d = Store.db, v = d.trips.find(x => x.id == vid), a = b.dataset.a, id = b.dataset.id, done = () => { Store.save(); refresh() };
    if (a == 'new') openForm('Plan a trip', tripF, { start: today(), end: today(), people: 1 }, o => { if (o.end < o.start) return toast('End date must be after start'); d.trips.push({ id: uid(), ...o, budget: {}, items: [], exps: [], done: false }); done() });
    if (a == 'open') { vid = id; refresh() } if (a == 'back') { vid = null; refresh() }
    if (a == 'edit') openForm('Edit trip', tripF, v, o => { Object.assign(v, o, { demo: 0 }); done() });
    if (a == 'del') confirmDel('Delete this trip?', () => { d.trips = d.trips.filter(t => t != v); vid = null; done() });
    if (a == 'bud') openForm('Category budgets', VC.map(c => ({ n: c, l: c, t: 'number' })), v.budget, o => { v.budget = o; done() });
    if (a == 'exp') openForm('Record expense', [{ n: 'cat', l: 'Category', o: VC }, { n: 'amount', l: 'Amount', t: 'number', r: 1 }, { n: 'date', l: 'Date', t: 'date', r: 1 }, { n: 'note', l: 'Note' }], { date: today() }, o => { v.exps.push({ id: uid(), ...o }); done() });
    if (a == 'xdel') { v.exps = v.exps.filter(x => x.id != id); done() }
    const af = [{ n: 'day', l: 'Date', t: 'date', r: 1 }, { n: 'time', l: 'Time', t: 'time' }, { n: 'title', l: 'Activity', r: 1 }, { n: 'place', l: 'Destination / place' }, { n: 'note', l: 'Notes' }];
    if (a == 'act') openForm('Add activity', af, { day: v.start }, o => { v.items.push({ id: uid(), ...o }); done() });
    if (a == 'aedit') { const i = v.items.find(x => x.id == id); openForm('Edit activity', af, i, o => { Object.assign(i, o); done() }) }
    if (a == 'adel') confirmDel('Delete this activity?', () => { v.items = v.items.filter(x => x.id != id); done() });
    if (a == 'finish') { v.done = true; done() } if (a == 'mem') openForm('Memory note', [{ n: 'mem', l: 'Favourite moments' }], v, o => { v.mem = o.mem; done() })
});

/* ===== goals.js ===== */
/* Plan (goals + life timeline), Enjoy (wrapper + experience goals), Profile */
const GC = ['Emergency fund', 'Higher education', 'Buying a house', 'Buying a vehicle', 'Retirement', 'Vacation', 'Starting a business', 'Personal milestone'], XK = ['Picnic', 'Weekend party', 'Other'];
const periods = (date, f) => { const m = Math.max((new Date(date) - new Date()) / 2629800000, 0); return Math.max(Math.ceil(f == 'Weekly' ? m * 4.35 : f == 'Yearly' ? m / 12 : m), 1) };
const card = (g, t, k) => { const nm = g.title || g.name, p = pct(g.saved, g.target), rem = Math.max(g.target - g.saved, 0); return `<div class="card mt-s"><div class="media"><span class="gt ${k == 'exp' ? 'p' : ''}">${GI[g.cat || g.kind] || '🎯'}</span><div class="grow"><b>${esc(nm)}</b>${p >= 100 || g.done ? ' ✅' : ''}<div class="mute">${esc(g.cat || g.kind)}</div></div><b class="pc">${p}%</b></div><div class="meter">${pg(p)}</div><p class="mute">${fmt(g.saved)} of ${fmt(g.target)} (${p}%) · remaining ${fmt(rem)} · by ${g.date}${g.freq && rem ? ` · ~${fmt(rem / periods(g.date, g.freq))} ${g.freq.toLowerCase()}` : ''}</p>${g.notes ? `<p class="mute">${esc(g.notes)}</p>` : ''}<div class="row"><button class="btn" data-k="${k}" data-a="add" data-id="${g.id}">+ Add savings</button>${k == 'exp' ? `<button class="btn ghost" data-k="exp" data-a="done" data-id="${g.id}">${g.done ? 'Reopen' : 'Mark complete'}</button>` : ''}<button class="btn ghost" data-k="${k}" data-a="edit" data-id="${g.id}">Edit</button><button class="btn ghost" data-k="${k}" data-a="del" data-id="${g.id}">Delete</button></div></div>` };
const gF = [{ n: 'title', l: 'Goal title', r: 1 }, { n: 'cat', l: 'Category', o: GC }, { n: 'target', l: 'Target amount', t: 'number', r: 1 }, { n: 'saved', l: 'Current saved', t: 'number' }, { n: 'date', l: 'Target date', t: 'date', r: 1 }, { n: 'freq', l: 'Contribution frequency', o: ['Monthly', 'Weekly', 'Yearly'] }], xF = [{ n: 'name', l: 'Goal name', r: 1 }, { n: 'kind', l: 'Type', o: XK }, { n: 'target', l: 'Target amount', t: 'number', r: 1 }, { n: 'saved', l: 'Current savings', t: 'number' }, { n: 'date', l: 'Target date', t: 'date', r: 1 }, { n: 'notes', l: 'Notes' }];
R.plan = () => {
    const d = Store.db; $('#v-plan').innerHTML = `${hero('Goals progress', pct(sum(d.goals, 'saved'), sum(d.goals, 'target')) + '%', fmt(sum(d.goals, 'saved')) + ' saved of ' + fmt(sum(d.goals, 'target')), hb('data-k="goals" data-a="new"', '＋ New goal', 'lime'), hb('data-k="miles" data-a="new"', '＋ Milestone', 'glass'))}${d.goals.map(g => card(g, 0, 'goals')).join('') || '<div class="card empty">No goals yet. Even a small one is a great start. 🌱</div>'}
 <div class="card mt"><div class="row sb"><h3>Life timeline</h3><button class="btn ghost" data-k="miles" data-a="new">+ Milestone</button></div>${[...d.miles].sort((a, b) => a.year - b.year).map(m => `<div class="li"><div>${m.done ? '✅' : '⭕'} <b>${m.year}</b> – ${esc(m.title)}</div><div class="row"><button class="btn ghost sm" data-k="miles" data-a="done" data-id="${m.id}" aria-label="Toggle done">${m.done ? 'Undo' : 'Done'}</button><button class="btn ghost sm" data-k="miles" data-a="edit" data-id="${m.id}" aria-label="Edit">✏️</button><button class="btn ghost sm" data-k="miles" data-a="del" data-id="${m.id}" aria-label="Delete">🗑️</button></div></div>`).join('') || '<p class="empty">Add the milestones you are working toward.</p>'}</div>`
};
/* Fun: ask what to do (Picnic / Weekend party / Trips / Something else) */
let fk = '';
const FO = [['picnic', '🧺', 'Picnic', 'Plan & save for a day out'], ['party', '🎉', 'Weekend party', 'Get-togethers & celebrations'], ['trips', '🌴', 'Trips', 'Plan a vacation with a budget'], ['other', '✨', 'Something else', 'Concerts, outings & more']], fkind = { picnic: 'Picnic', party: 'Weekend party', other: 'Other' };
R.enjoy = () => {
    const d = Store.db; let h;
    if (!fk) {
        const v = d.trips.filter(x => x.end >= today()).sort((a, b) => a.start.localeCompare(b.start))[0];
        h = `<div class="greet"><small>Fun</small><h2>What do you want to do?</h2></div>${hero('Next adventure', v ? esc(v.dest) : 'Your next story', v ? Math.max(Math.ceil((new Date(v.start) - new Date()) / 864e5), 0) + ' days to go – enjoy it guilt-free.' : 'Money is also meant to create memories.', '', '')}<div class="opts list mt">${FO.map(([k, i, n, s]) => optRow(`data-f="${k}"`, i, n, s)).join('')}</div>`
    }
    else {
        const o = FO.find(x => x[0] == fk), L = d.exp.filter(g => fk == 'other' ? !['Picnic', 'Weekend party'].includes(g.kind) : g.kind == fkind[fk]);
        h = pageBar('data-f=""', 'Back to Fun', o[2]) + (fk == 'trips' ? '<div id="vac"></div>' : `<div class="row sb"><p class="mute">Save towards your plans.</p><button class="btn" data-k="exp" data-a="new">+ Plan ${o[2].toLowerCase()}</button></div>${L.map(g => card(g, 0, 'exp')).join('') || '<div class="card empty">Nothing planned yet – tap “Plan” to start saving for it.</div>'}`)
    }
    $('#v-enjoy').innerHTML = h; if (fk == 'trips') R.vac($('#vac'))
};
document.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; fk = b.dataset.f; vid = null; R.enjoy() });
/* shared CRUD for goals / exp / miles */
const CFG = { goals: { f: gF, def: () => ({ date: addM(today(), 12), saved: 0 }) }, exp: { f: xF, def: () => ({ date: addM(today(), 3), saved: 0, kind: fkind[fk] || 'Other' }) }, miles: { f: [{ n: 'year', l: 'Year', t: 'number', r: 1 }, { n: 'title', l: 'Milestone', r: 1 }], def: () => ({ year: new Date().getFullYear() + 1 }) } };
document.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b || !b.dataset.a) return; const k = b.dataset.k, a = b.dataset.a, d = Store.db, c = CFG[k], x = d[k].find(i => i.id == b.dataset.id), done = () => { Store.save(); refresh() };
    if (a == 'new') openForm('New', c.f, c.def(), o => { d[k].push({ id: uid(), done: false, ...o }); done() });
    if (a == 'edit') openForm('Edit', c.f, x, o => { Object.assign(x, o, { demo: 0 }); done() });
    if (a == 'del') confirmDel('Delete this item?', () => { d[k] = d[k].filter(i => i != x); done() });
    if (a == 'done') { x.done = !x.done; done() }
    if (a == 'add') openForm('Add savings', [{ n: 'amt', l: 'Amount', t: 'number', r: 1 }], {}, o => { x.saved = +x.saved + o.amt; done(); openMsg(x.saved >= x.target ? '🎉 Goal reached!' : 'Nicely done!', `<p>${x.saved >= x.target ? 'You did it! Time to celebrate.' : 'Progress recorded – every step counts.'}</p>`) })
});
/* Theme: light unless the user switches to dark. Saved with the other settings */
function applyTheme() {
    const dark = Store.db.settings.theme == 'dark', b = $('#mode');
    document.documentElement.dataset.mode = dark ? 'dark' : 'light';
    $('meta[name=color-scheme]').content = dark ? 'dark' : 'only light';
    $('meta[name=theme-color]').content = dark ? '#0E1813' : '#245A43';
    b.innerHTML = svgI(dark ? 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5' : 'M20 14.5A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500z');
    b.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    document.querySelectorAll('[data-theme-set]').forEach(x => { const on = x.dataset.themeSet == (dark ? 'dark' : 'light'); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) })
}
const setTheme = t => { Store.db.settings.theme = t; Store.save(); applyTheme() };
document.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-set],[data-theme-toggle]'); if (b) setTheme(b.dataset.themeSet || (Store.db.settings.theme == 'dark' ? 'light' : 'dark'))
});
/* Profile & settings */
R.profile = () => {
    const s = Store.db.settings; $('#v-profile').innerHTML = `${hero('Your profile', esc(s.name), 'Settings and data live on this device.', hb('data-go="notes"', 'Notifications', 'lime'), hb('data-go="home"', 'Back home', 'glass'))}<div class="card mt"><label>Name<input id="pn" value="${esc(s.name)}"></label><label>Currency<select id="pc">${['₹', '$', '€', '£'].map(c => `<option${c == s.cur ? ' selected' : ''}>${c}</option>`).join('')}</select></label><button class="btn" id="ps">Save</button></div>
 <div class="card mt row sb"><h3>Theme</h3><div class="chips"><button data-theme-set="light">Light</button><button data-theme-set="dark">Dark</button></div></div>
 <div class="card mt"><h3>Your data</h3><p class="mute">Data is stored only in this browser. Security/privacy options need a backend and are not included in this prototype.</p><div class="row"><button class="btn ghost" id="pe">Export JSON</button><button class="btn ghost" id="pd">Clear demo data</button><button class="btn danger" id="pr">Reset everything</button></div></div>`;
    applyTheme();
    $('#ps').onclick = () => { const n = $('#pn').value.trim(); if (!n) return toast('Please enter a name'); s.name = n; s.cur = $('#pc').value; Store.save(); toast('Saved ✓'); R.profile() };
    $('#pe').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Store.db, null, 2)], { type: 'application/json' })); a.download = 'artha-data.json'; a.click() };
    $('#pd').onclick = () => confirmDel('Remove all demo records?', () => { const d = Store.db;['tx', 'schemes', 'holdings', 'trips', 'goals', 'exp', 'miles'].forEach(k => d[k] = d[k].filter(x => !x.demo)); Store.save(); toast('Demo data cleared'); show('home') });
    $('#pr').onclick = () => confirmDel('Erase ALL data and restore demo data?', () => Store.reset())
};

/* ===== app.js ===== */
/* Entry point + add button */
document.addEventListener('click', e => { if (e.target.closest('[data-add]')) openAdd('expense') });
const _bell = R.bell; R.bell = () => { _bell(); $('#av').textContent = (Store.db.settings.name || 'U')[0].toUpperCase() };
/* ===== add.js ===== */
/* Full-page sheet: category -> amount (calculator keypad, camera, files) */
let AT = 'expense', AC = null, AV = '', AD = '', AN = '', AF = [], AM = 'UPI';
const dlab = s => dn(s, { day: 'numeric', month: 'short' }), OPS = '+-×÷', lastN = () => AV.split(/[+\-×÷]/).pop();
const calc = s => { const t = (s.match(/\d*\.?\d+|[+\-×÷]/g) || []).slice(); while (t.length && isNaN(t[t.length - 1])) t.pop(); const o = [t[0]]; for (let i = 1; i < t.length; i += 2) { const op = t[i], n = +t[i + 1]; if (op == '×') o[o.length - 1] *= n; else if (op == '÷') o[o.length - 1] = n ? o[o.length - 1] / n : 0; else o.push(op, n) } let r = +o[0] || 0; for (let i = 1; i < o.length; i += 2)r += o[i] == '+' ? +o[i + 1] : -o[i + 1]; return Math.round(r * 100) / 100 };
const shrink = f => new Promise(r => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, 1000 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); r(c.toDataURL('image/jpeg', .7)) }; i.onerror = () => r(null); i.src = u });
const rd = f => new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.onerror = () => r(null); x.readAsDataURL(f) });
const afHTML = () => AF.map((f, i) => `<div class="th">${f.t.startsWith('image') ? `<img src="${f.d}" alt="">` : '<span>📄</span>'}<small>${esc(f.n)}</small><button data-rf="${i}" aria-label="Remove ${esc(f.n)}">✕</button></div>`).join('');
const dispAmt = () => AV.replace(/([+\-×÷])/g, ' $1 ') || '0';
function openAdd(t) { AT = t || 'expense'; AM = AT == 'income' ? 'Bank transfer' : 'UPI'; AC = null; AV = ''; AD = today(); AN = ''; AF = []; addView(); const d = $('#add'); if (!d.open) d.showModal() }
function addView() {
    const d = $('#add'), cur = Store.db.settings.cur, top = (a, l) => `<div class="apbar">${backBtn(`data-ax="${a}"`, l)}<div class="seg">${['expense', 'income'].map(k => `<button class="${AT == k ? 'on' : ''}" data-at="${k}">${k == 'expense' ? 'Expense' : 'Income'}</button>`).join('')}</div></div>`;
    if (!AC) { d.innerHTML = `<div class="ap">${top('close', 'Close')}<p class="mute center">Choose a category</p><div class="icons">${(AT == 'income' ? INC : EXP).map(c => `<button data-ac="${esc(c)}"><span>${CI[c] || '💳'}</span>${esc(c)}</button>`).join('')}</div></div>`; return }
    const bal = sum(Store.db.tx.filter(x => x.type == 'income')) - sum(Store.db.tx.filter(x => x.type == 'expense'));
    d.innerHTML = `<div class="ap">${top('back', 'Back to categories')}<div class="row ctx"><button class="chip" data-ax="back">${CI[AC] || ''} ${esc(AC)} ▾</button><button class="chip" data-dp>📅 <span id="ad">${dlab(AD)}</span></button>${dropdown('method', METHODS.map(m => [m, m]), AM, 'Payment method')}</div>
 <div class="amt"><span class="mute">${esc(cur)}</span> <span id="aa">${dispAmt()}</span></div><p class="avl">Available <b>${fmt(bal)}</b></p><p id="ap" class="mute"></p>
 <div class="composer"><input id="an" placeholder="Add a note (optional)" value="${esc(AN)}" aria-label="Note" maxlength="60"><button type="button" data-fp="ffile" aria-label="Add file">📎</button><button type="button" data-fp="fcam" aria-label="Open camera">📷</button></div><div id="af" class="af">${afHTML()}</div>
 <input id="fcam" type="file" accept="image/*" capture="environment" hidden><input id="ffile" type="file" accept="image/*,application/pdf" multiple hidden>
 <div class="ops">${[...OPS].map(o => `<button data-k2="${o}" aria-label="${o}">${o}</button>`).join('')}</div>
 <div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'bk'].map(k => `<button data-k2="${k}" ${k == 'bk' ? 'aria-label="Delete last digit"' : ''}>${k == 'bk' ? '⌫' : k}</button>`).join('')}</div><button class="btn sv" data-sv>Save ${AT == 'income' ? 'income' : 'expense'}</button></div>`; upd()
}
function upd() { const a = $('#aa'); if (!a) return; a.textContent = dispAmt(); const p = $('#ap'); p.textContent = /[+\-×÷]/.test(AV) ? '= ' + Store.db.settings.cur + calc(AV).toLocaleString('en-IN') : '' }
function key(k) {
    if (k == 'bk') AV = AV.slice(0, -1);
    else if (OPS.includes(k)) { if (!AV) return; if (OPS.includes(AV.slice(-1))) AV = AV.slice(0, -1); AV += k }
    else if (k == '.') { const l = lastN(); if (l.includes('.')) return; AV += l ? '.' : '0.' }
    else { const l = lastN(); if (l.length >= 9 || (l.includes('.') && l.split('.')[1].length >= 2)) return; if (l == '0') AV = AV.slice(0, -1); AV += k } upd()
}
function saveAdd() { const v = calc(AV); if (!(v > 0)) return toast('Enter an amount first'); Store.db.tx.push({ id: uid(), type: AT, cat: AC, amount: v, date: AD, note: AN.trim(), method: AM, files: AF }); Store.save(); selD = AD; calY = +AD.slice(0, 4); calM = +AD.slice(5, 7); $('#add').close(); toast('Saved ✓'); refresh() }
$('#add').addEventListener('click', e => {
    const t = e.target, d = $('#add'); if (t === d) return d.close();
    const x = t.closest('[data-ax]'); if (x) { if (x.dataset.ax == 'close') d.close(); else { AC = null; addView() } return }
    const a = t.closest('[data-at]'); if (a) { AT = a.dataset.at; AM = AT == 'income' ? 'Bank transfer' : 'UPI'; AC = null; return addView() }
    const c = t.closest('[data-ac]'); if (c) { AC = c.dataset.ac; return addView() }
    const f = t.closest('[data-fp]'); if (f) return $('#' + f.dataset.fp).click();
    const r = t.closest('[data-rf]'); if (r) { AF.splice(+r.dataset.rf, 1); return $('#af').innerHTML = afHTML() }
    const k = t.closest('[data-k2]'); if (k) return key(k.dataset.k2);
    if (t.closest('[data-sv]')) saveAdd()
});
$('#add').addEventListener('ddchange', e => { AM = e.detail.value });
$('#add').addEventListener('input', e => { if (e.target.id == 'an') AN = e.target.value });
$('#add').addEventListener('change', async e => { if (!e.target.matches('#fcam,#ffile')) return; for (const f of e.target.files) { if (AF.length >= 5) { toast('Up to 5 attachments'); break } const im = f.type.startsWith('image/'); if (!im && f.size > 1.5e6) { toast(f.name + ' is too large (max 1.5 MB)'); continue } const d = im ? await shrink(f) : await rd(f); if (d) AF.push({ n: f.name || 'Photo', t: im ? 'image/jpeg' : f.type, d }) } e.target.value = ''; const af = $('#af'); if (af) af.innerHTML = afHTML() });
document.addEventListener('keydown', e => { const d = $('#add'); if (!d.open || !AC || e.target.matches('input') || e.target.closest('.dd') || e.ctrlKey || e.metaKey) return; const k = e.key == '*' ? '×' : e.key == '/' ? '÷' : e.key; if (/^[0-9.+\-×÷]$/.test(k)) { e.preventDefault(); key(k) } else if (k == 'Backspace') key('bk'); else if (k == 'Enter' && e.target.tagName != 'BUTTON') saveAdd() });

/* Welcome page */
try { if (sessionStorage.getItem('artha.in')) $('#welcome').hidden = true } catch (e) { }
$('#welcome').onclick = e => { if (e.target.closest('[data-start]')) { $('#welcome').hidden = true; try { sessionStorage.setItem('artha.in', '1') } catch (x) { } } };
Store.init(); applyTheme(); show('home'); R.bell();

/* ===== ui.js: interaction layer (no data logic) ===== */
(() => {
    const m = $('main'), _s = show, _h = R.home; let cu = 0;
    /* page transition: re-trigger entrance animation on every tab change */
    show = id => { cu = id == 'home'; m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); _s(id) };
    /* balance counts up when Home opens */
    R.home = () => {
        _h(); const e = document.querySelector('.bal .hb'); if (!cu || !e || hideBal) return; cu = 0; const n = e.firstChild, to = +(n.textContent.replace(/[^\d.-]/g, '')) || 0, t0 = performance.now();
        if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
        (function f(t) { const k = Math.min((t - t0) / 800, 1); n.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))) + ' '; if (k < 1) requestAnimationFrame(f) })(t0)
    };
    /* light haptic feedback on key taps where supported */
    document.addEventListener('click', e => { if (navigator.vibrate && e.target.closest('.kp button,#nav .add,.icons button')) navigator.vibrate(8) });
    /* tap outside closes the quick-add sheet on desktop too; Esc already works natively */
    m.classList.add('in')
})();

/* ===== icons.js: every emoji becomes an outline icon ===== */
(() => {
    const P = { "food": "M5 3v8a2 2 0 0 0 2 2v8M9 3v6M19 3c-2 1-3 4-3 7h3v11", "car": "M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v3H4zM7.5 19v1.5M16.5 19v1.5", "bag": "M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2", "home": "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6", "receipt": "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", "film": "M4 5h16v14H4zM8 5v14M16 5v14M4 10h4M4 14h4M16 10h4M16 14h4", "pill": "M8 14l6-6a3.5 3.5 0 0 1 5 5l-6 6a3.5 3.5 0 0 1-5-5zM11 11l4 4", "plane": "M3 12l18-8-5 17-4-7zM12 14l9-10", "cap": "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5", "box": "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10", "briefcase": "M3 8h18v12H3zM9 8V5h6v3M3 13h18", "building": "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3", "laptop": "M5 5h14v10H5zM2 19h20", "trend": "M3 17l6-6 4 4 8-8M15 7h6v6", "coins": "M12 3c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM5 6v6c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3 3 7 3s7-1.3 7-3v-6", "card": "M3 6h18v12H3zM3 10h18M7 15h4", "shield": "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", "sun": "M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M4.5 9.5L7 12M19.5 9.5L17 12", "suitcase": "M5 8h14v12H5zM9 8V5h6v3M9 12v4M15 12v4", "music": "M9 18V6l11-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z", "gift": "M4 11h16v9H4zM3 8h18v3H3zM12 8v12M12 8c-1-4-6-4-5-1M12 8c1-4 6-4 5-1", "flower": "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 9V4M12 15v5M9 12H4M20 12h-5", "users": "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M17 15c2.5 0 4 1.7 4 4", "mountain": "M2 20l7-12 4 7 3-4 6 9z", "basket": "M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6", "sparkle": "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4", "target": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "bell": "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", "eye": "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "eyeoff": "M3 3l18 18M10 6a9 9 0 0 1 12 6c-1 2-2.5 3.5-4 4.5M6 8C4 9.5 2.8 11 2 12c1.5 3 5 7 10 7 1.5 0 2.8-.4 4-1", "edit": "M4 20l4-1 11-11-3-3L5 16z", "trash": "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3", "check": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6", "circle": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "trophy": "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8", "calendar": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", "chart": "M4 20V10M10 20V4M16 20v-7M22 20H2", "clock": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2", "bulb": "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z", "minus": "M5 12h14", "plus": "M12 5v14M5 12h14", "info": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01", "camera": "M4 8h4l2-3h4l2 3h4v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z", "clip": "M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7", "file": "M6 3h8l4 4v14H6zM14 3v4h4", "leaf": "M5 19c0-9 5-14 15-15 0 10-5 15-14 15zM5 19c2-4 5-7 9-9" }, M = { "🍽": "food", "🚗": "car", "🛍": "bag", "🏠": "home", "🧾": "receipt", "🎬": "film", "💊": "pill", "✈": "plane", "🎓": "cap", "📦": "box", "💼": "briefcase", "🏢": "building", "💻": "laptop", "📈": "trend", "💰": "coins", "💳": "card", "🛡": "shield", "🌅": "sun", "🧳": "suitcase", "🎵": "music", "🎂": "gift", "💐": "flower", "👨‍👩‍👧": "users", "🧗": "mountain", "🧺": "basket", "🎉": "sparkle", "✨": "sparkle", "🎯": "target", "🔔": "bell", "👁": "eye", "🙈": "eyeoff", "✏": "edit", "🗑": "trash", "✅": "check", "⭕": "circle", "🏆": "trophy", "📅": "calendar", "📊": "chart", "⏰": "clock", "💡": "bulb", "➖": "minus", "➕": "plus", "🪙": "coins", "🏞": "mountain", "🏦": "building", "🌴": "sun", "🌱": "leaf", "ℹ": "info", "☀": "sun", "🗓": "calendar", "📌": "info", "📷": "camera", "📎": "clip", "📄": "file" }, RE = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu, T = /\p{Extended_Pictographic}/u, rg = document.createRange();
    const fix = n => {
        const t = n.nodeValue, p = n.parentNode; if (!p || !T.test(t) || /^(OPTION|SCRIPT|STYLE|TITLE|TEXTAREA)$/.test(p.nodeName)) return;
        n.replaceWith(rg.createContextualFragment(esc(t).replace(RE, m => { const k = M[m.replace(/\uFE0F/g, '')]; return k ? `<svg class="oi" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>` : '' })))
    };
    const scan = r => { if (r.nodeType == 3) return fix(r); if (r.nodeType != 1) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(fix) };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true }); scan(document.body)
})();
