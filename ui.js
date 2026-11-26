/* MEDIA LINK — UI kit, layout, router, home, search, auth, pricing, terms */
'use strict';
const $ = s => document.querySelector(s);
const S = { q: '', qType: 'all', f: {} }; // view state (filters live here, not in the hash)
const go = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };

/* ---------- small components ---------- */
const COLORS = ['#6C3BE0', '#1FA3DB', '#0B1736', '#C2418B', '#0F8A6B', '#D9731F', '#4C5BD4'];
function avatar(id, size) {
  const n = displayName(id); const c = COLORS[[...String(id)].reduce((s, ch) => s + ch.charCodeAt(0), 0) % COLORS.length];
  const ini = n.replace(/^(د\.|أ\.)\s*/, '').split(/\s+/).slice(0, 2).map(w => w[0]).join('');
  return `<span class="av" style="--c:${c};--s:${size || 44}px" aria-hidden="true">${esc(ini)}</span>`;
}
const chip = (t, cls) => `<span class="chip ${cls || ''}">${esc(t)}</span>`;
const demoTag = r => (r && r.demo ? `<span class="demo" title="${esc(L('بيانات تجريبية يمكن حذفها من لوحة الإدارة', 'Demo data — removable from admin'))}">${L('تجريبي', 'Demo')}</span>` : '');
const VKIND = { identity: ['الهوية', 'Identity'], qualification: ['المؤهل', 'Qualification'], certificate: ['الشهادة المهنية', 'Certificate'], experience: ['الخبرة', 'Experience'], ownership: ['ملكية الأعمال', 'Work ownership'], organization: ['الجهة', 'Organization'] };
function badges(id) { return badgesOf(id).map(k => `<span class="vb" title="${esc(L('موثّق: ', 'Verified: ') + L(...VKIND[k]))}">✓ ${esc(L(...VKIND[k]))}</span>`).join(''); }
const orgBadge = o => (o && o.verified ? `<span class="vb">✓ ${L('جهة موثقة', 'Verified')}</span>` : '');
const stars = v => `<span class="stars" aria-label="${v.toFixed(1)}/5">${'★'.repeat(Math.round(v))}<i>${'★'.repeat(5 - Math.round(v))}</i></span>`;
function ring(score, size) { const c = score >= 85 ? 'var(--ok)' : score >= 65 ? 'var(--violet)' : score >= 45 ? 'var(--sky)' : 'var(--muted)'; return `<span class="ring" style="--p:${score};--rc:${c};--s:${size || 64}px"><b>${score}%</b></span>`; }
const empty = (t, cta) => `<div class="empty"><p>${t}</p>${cta || ''}</div>`;
const opts = (list, sel, ph) => (ph != null ? `<option value="">${esc(ph)}</option>` : '') + list.map(o => `<option value="${o.id}" ${o.id === sel ? 'selected' : ''}>${esc(T(o))}</option>`).join('');
const ctypeOpts = (sel, ph) => (ph != null ? `<option value="">${esc(ph)}</option>` : '') + Object.entries(CONTENT).map(([k, c]) => `<optgroup label="${esc(T(c))}">${c.types.map(([id, ar, en]) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(L(ar, en))}</option>`).join('')}</optgroup>`).join('');
function checks(name, list, selected, filter) {
  selected = selected || [];
  return `<div class="checks" data-name="${name}">${filter ? `<input class="cfilter" type="search" placeholder="${L('ابحث في القائمة…', 'Filter…')}" oninput="filterChecks(this)">` : ''}<div class="cbox">${list.map(o => `<label class="ck"><input type="checkbox" name="${name}" value="${o.id}" ${selected.includes(o.id) ? 'checked' : ''}><span>${esc(T(o))}</span></label>`).join('')}</div></div>`;
}
function filterChecks(inp) { const q = inp.value.trim(); inp.nextElementSibling.querySelectorAll('.ck').forEach(l => { l.style.display = !q || l.textContent.includes(q) || l.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none'; }); }
function formObj(form) { const fd = new FormData(form); const o = {}; for (const [k, v] of fd.entries()) { if (form.querySelectorAll(`[name="${k}"][type=checkbox]`).length > 1 || form.querySelector(`.checks[data-name="${k}"]`)) (o[k] = o[k] || []).push(v); else o[k] = v; } form.querySelectorAll('.checks').forEach(c => { if (!o[c.dataset.name]) o[c.dataset.name] = []; }); return o; }
function toast(msg, kind) { document.querySelectorAll('.toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100); }
function modal(html, wide) { closeModal(); const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="mbox ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="x" onclick="closeModal()" aria-label="${L('إغلاق', 'Close')}">×</button>${html}</div>`; m.addEventListener('click', e => { if (e.target === m) closeModal(); }); document.body.appendChild(m); const f = m.querySelector('input,textarea,select,button:not(.x)'); if (f) f.focus(); }
function closeModal() { document.querySelectorAll('.modal').forEach(m => m.remove()); }
function confirmBox(text, onYes) { window.__yes = onYes; modal(`<h3>${text}</h3><div class="row gap end"><button class="btn ghost" onclick="closeModal()">${L('إلغاء', 'Cancel')}</button><button class="btn" onclick="closeModal();window.__yes()">${L('تأكيد', 'Confirm')}</button></div>`); }
function needLogin(roles, msg) {
  const u = Auth.user();
  if (!u) return `<section class="band"><div class="gate"><h2>${msg || L('سجّل الدخول للمتابعة', 'Sign in to continue')}</h2><p>${L('أنشئ حساباً مجانياً أو استخدم أحد الحسابات التجريبية.', 'Create a free account or use a demo account.')}</p><div class="row gap"><a class="btn" href="#login">${L('تسجيل الدخول', 'Sign in')}</a><a class="btn ghost" href="#register">${L('إنشاء حساب', 'Create account')}</a></div></div></section>`;
  if (roles && !roles.includes(u.role)) return `<section class="band"><div class="gate"><h2>${L('هذه الصفحة مخصصة لـ: ', 'This page is for: ')}${roles.map(r => T(ROLES[r])).join('، ')}</h2><a class="btn ghost" href="#dashboard">${L('لوحتي', 'My dashboard')}</a></div></section>`;
  return null;
}
const canContact = (ownerId) => { const p = profileOf(ownerId); const u = Auth.user(); if (!p) return true; if (u && u.id === ownerId) return true; if (p.contactVisibility === 'public') return true; if (p.contactVisibility === 'registered') return !!u; return false; };

/* ---------- logo & hero art ---------- */
const LOGO = `<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><rect width="40" height="40" rx="11" fill="var(--navy)"/><circle cx="16" cy="20" r="8" fill="none" stroke="var(--violet-l)" stroke-width="3.2"/><circle cx="24" cy="20" r="8" fill="none" stroke="var(--sky)" stroke-width="3.2"/><path d="M18.5 16.5v7l5-3.5z" fill="#fff"/></svg>`;
function heroArt() {
  const icon = { cam: '<rect x="-12" y="-8" width="24" height="17" rx="4" fill="#fff"/><circle r="5" cy="0.5" fill="var(--navy)"/><rect x="-5" y="-11" width="10" height="4" rx="1.5" fill="#fff"/>',
    mic: '<rect x="-5" y="-13" width="10" height="17" rx="5" fill="#fff"/><path d="M-9 0a9 9 0 0 0 18 0M0 9v5M-5 14h10" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    pen: '<path d="M-10 10l3-9 13-13 6 6-13 13z" fill="#fff"/><path d="M-10 10l3-9 6 6z" fill="var(--sky)"/>',
    film: '<rect x="-12" y="-10" width="24" height="20" rx="3" fill="#fff"/><path d="M-12-4h24M-12 4h24M-6-10v20M6-10v20" stroke="var(--navy)" stroke-width="2"/>',
    head: '<path d="M-11 4v-3a11 11 0 0 1 22 0v3" stroke="#fff" stroke-width="3" fill="none"/><rect x="-13" y="2" width="7" height="10" rx="3" fill="#fff"/><rect x="6" y="2" width="7" height="10" rx="3" fill="#fff"/>',
    shape: '<rect x="-11" y="-11" width="13" height="13" rx="3" fill="#fff"/><circle cx="5" cy="5" r="7" fill="var(--sky)"/>' };
  const talents = [[90, 80, 'cam'], [60, 190, 'mic'], [110, 300, 'pen'], [70, 410, 'film'], [175, 470, 'head'], [190, 150, 'shape']];
  const opps = [[470, 110, L('وظيفة', 'Job')], [500, 250, L('مشروع', 'Project')], [470, 390, L('دورة', 'Course')]];
  const hub = [330, 255];
  let s = `<svg viewBox="0 0 600 520" class="heroart" role="img" aria-label="${L('شبكة تربط المواهب الإعلامية بالفرص', 'A network linking media talent to opportunities')}">`;
  s += '<defs><radialGradient id="hg" cx="50%" cy="45%" r="50%"><stop offset="0" stop-color="#7d55ef" stop-opacity=".55"/><stop offset="1" stop-color="#7d55ef" stop-opacity="0"/></radialGradient></defs>';
  s += `<circle cx="${hub[0]}" cy="${hub[1]}" r="190" fill="url(#hg)"/>`;
  [120, 175].forEach(r => { s += `<circle cx="${hub[0]}" cy="${hub[1]}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-dasharray="3 7"/>`; });
  const R = LANG === 'ar'; const mx = x => (R ? 600 - x : x);
  const cardL = x => (R ? 600 - (x - 40) - 128 : x - 40);
  talents.forEach(([x, y], i) => { s += `<path class="flow" style="animation-delay:${i * 0.4}s" d="M${mx(x)} ${y} Q ${mx((x + hub[0]) / 2)} ${y - 40} ${mx(hub[0])} ${hub[1]}" stroke="var(--sky)" stroke-opacity=".7" stroke-width="2" fill="none"/>`; });
  opps.forEach(([x, y], i) => { const end = R ? cardL(x) + 128 : cardL(x); s += `<path class="flow" style="animation-delay:${0.3 + i * 0.5}s" d="M${mx(hub[0])} ${hub[1]} Q ${(end + mx(hub[0])) / 2} ${y + 30} ${end} ${y}" stroke="#b79cff" stroke-width="2.4" fill="none"/>`; });
  talents.forEach(([x, y, ic]) => { s += `<g transform="translate(${mx(x)} ${y})"><circle r="31" fill="#000" opacity=".18" cy="4"/><circle r="30" fill="var(--violet)"/><circle r="30" fill="none" stroke="#fff" stroke-opacity=".35"/>${icon[ic]}</g>`; });
  s += `<g transform="translate(${mx(hub[0])} ${hub[1]})"><circle r="56" fill="#000" opacity=".2" cy="6"/><circle r="54" fill="#fff"/><circle r="22" cx="-11" fill="none" stroke="var(--violet)" stroke-width="7"/><circle r="22" cx="11" fill="none" stroke="var(--sky)" stroke-width="7"/></g>`;
  opps.forEach(([x, y, t], i) => { const sc = [96, 91, 84][i]; const w = 96 * sc / 100; s += `<g transform="translate(${cardL(x)} ${y - 30})"><rect width="128" height="60" rx="14" fill="#000" opacity=".2" y="4"/><rect width="128" height="60" rx="14" fill="#fff"/><text x="64" y="27" text-anchor="middle" direction="${R ? 'rtl' : 'ltr'}" font-size="15" font-weight="700" fill="#0B1736">${esc(t)}</text><rect x="16" y="38" width="96" height="7" rx="3.5" fill="#E6E9F2"/><rect x="${R ? 112 - w : 16}" y="38" width="${w}" height="7" rx="3.5" fill="var(--violet)"/><text x="${R ? 16 : 112}" y="20" font-size="11" font-weight="700" fill="#6C3BE0" text-anchor="${R ? 'start' : 'end'}" direction="ltr">${sc}%</text></g>`; });
  return s + '</svg>';
}

/* ---------- layout ---------- */
function header() {
  const u = Auth.user(); const n = unreadCount(); const m = unreadMsgs(); const h = location.hash.slice(1) || 'home';
  const nav = [['talents', L('المواهب', 'Talents')], ['portfolio', L('معرض الأعمال', 'Portfolio')], ['jobs', L('الوظائف', 'Jobs')], ['projects', L('سوق المشاريع', 'Marketplace')], ['academy', L('الأكاديمية', 'Academy')], ['community', L('المجتمع', 'Community')], ['directory', L('دليل الجهات', 'Directory')]];
  return `<div class="demobar">${L('نسخة تشغيلية أولى (MVP): البيانات المعروضة تجريبية ومحفوظة في متصفحك فقط، ويمكن حذفها من لوحة الإدارة.', 'MVP build: the data shown is demo data stored only in your browser, removable from the admin panel.')} <a href="#login">${L('الحسابات التجريبية', 'Demo accounts')}</a></div>
  <header class="top"><div class="in">
    <a class="brand" href="#home" aria-label="MEDIA LINK">${LOGO}<span><b>MEDIA LINK</b><small>ميديا لينك</small></span></a>
    <nav class="nav scroll" aria-label="${L('التنقل الرئيسي', 'Main')}">${nav.map(([k, t]) => `<a href="#${k}" class="${h === k || h.startsWith(k.replace(/s$/, '') + '-') ? 'on' : ''}">${t}</a>`).join('')}</nav>
    <div class="tools">
      <button class="ib" onclick="go('search')" aria-label="${L('بحث', 'Search')}"><svg viewBox="0 0 24 24" width="20" height="20"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
      <button class="ib lang" onclick="setLang('${LANG === 'ar' ? 'en' : 'ar'}')" aria-label="Language">${LANG === 'ar' ? 'EN' : 'ع'}</button>
      ${u ? `<a class="ib" href="#messages" aria-label="${L('الرسائل', 'Messages')}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 5h16v11H9l-5 4z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>${m ? `<i class="dot">${m}</i>` : ''}</a>
      <a class="ib" href="#notifications" aria-label="${L('الإشعارات', 'Notifications')}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>${n ? `<i class="dot">${n}</i>` : ''}</a>
      <button class="me" onclick="userMenu()">${avatar(u.id, 34)}<span class="hide-s">${esc(u.name.split(' ')[0])}</span></button>`
      : `<a class="btn sm" href="#login">${L('دخول', 'Sign in')}</a><a class="btn sm ghost hide-s" href="#register">${L('حساب جديد', 'Join')}</a>`}
    </div></div></header>`;
}
function userMenu() {
  const u = Auth.user(); if (!u) return;
  const items = [['dashboard', L('لوحتي', 'My dashboard')]];
  if (u.role === 'talent') items.push(['talent-' + u.id, L('صفحتي المهنية', 'My public page')], ['profile-edit', L('تعديل الملف المهني', 'Edit profile')], ['cv', L('السيرة الذاتية الذكية', 'Smart CV')]);
  if (u.role === 'org' || u.role === 'client') items.push(['org-edit', L('ملف الجهة', 'Organization profile')]);
  if (u.role === 'admin') items.push(['admin', L('لوحة الإدارة', 'Admin panel')]);
  items.push(['privacy', L('الخصوصية والتوثيق', 'Privacy & verification')], ['pricing', L('الباقات', 'Plans')]);
  modal(`<div class="row gap">${avatar(u.id, 52)}<div><b>${esc(u.name)}</b><div class="muted">${esc(T(ROLES[u.role]))} · ${esc(u.email)}</div></div></div><div class="menu">${items.map(([h, t]) => `<a href="#${h}" onclick="closeModal()">${t}</a>`).join('')}<button onclick="closeModal();Auth.logout();go('home')">${L('تسجيل الخروج', 'Sign out')}</button></div>`);
}
function footer() {
  return `<footer class="foot"><div class="in"><div><div class="brand">${LOGO}<span><b>MEDIA LINK</b><small>ميديا لينك</small></span></div><p>${L('نربط المواهب بالفرص، ونصنع مستقبل الإعلام.', 'Linking talent to opportunity, shaping the future of media.')}</p></div>
  <div class="fl"><a href="#talents">${L('المواهب', 'Talents')}</a><a href="#jobs">${L('الوظائف', 'Jobs')}</a><a href="#projects">${L('سوق المشاريع', 'Marketplace')}</a><a href="#academy">${L('الأكاديمية', 'Academy')}</a><a href="#pricing">${L('الباقات', 'Plans')}</a><a href="#terms">${L('الشروط والخصوصية', 'Terms & privacy')}</a></div></div></footer>`;
}
function setLang(l) { LANG = l; try { localStorage.setItem('ml_lang', l); } catch (e) {} applyLang(); route(); }
function applyLang() { document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr'; document.title = LANG === 'ar' ? 'ميديا لينك | MEDIA LINK' : 'MEDIA LINK | ميديا لينك'; }

/* ---------- router ---------- */
const DETAIL = ['talent', 'work', 'job', 'project', 'course', 'org', 'trainer'];
const VIEWS = {};
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  let fn, arg;
  const d = DETAIL.find(p => h.startsWith(p + '-') && p + '-edit' !== h);
  if (d) { fn = VIEWS[d]; arg = h.slice(d.length + 1); } else fn = VIEWS[h] || VIEWS.home;
  let body; try { body = fn(arg); } catch (e) { console.error(e); body = `<section class="band">${empty(L('حدث خطأ أثناء عرض الصفحة.', 'Something went wrong rendering this page.'), `<a class="btn" href="#home">${L('الرئيسية', 'Home')}</a>`)}</section>`; }
  $('#app').innerHTML = header() + `<main id="main">${body}</main>` + footer();
  closeModal(); window.scrollTo(0, 0);
  if (window.__after) { const f = window.__after; window.__after = null; f(); }
}

/* ---------- cards ---------- */
function talentCard(id) {
  const u = Store.get('users', id); const p = profileOf(id); if (!u || !p) return '';
  const r = ratingOf(id);
  return `<a class="card tcard" href="#talent-${id}">${demoTag(u)}<div class="row gap">${avatar(id, 52)}<div class="grow"><b>${esc(u.name)}</b><div class="muted sm">${esc(p.headline || lab(SPECIALTIES, p.specialty))}</div></div></div>
  <div class="meta"><span>${esc(lab(CITIES, p.city))}</span>${r.n ? `<span>${stars(r.avg)} ${r.avg.toFixed(1)}</span>` : `<span class="muted">${L('بلا تقييمات بعد', 'No reviews yet')}</span>`}${p.availability === 'busy' ? `<span class="warn">${L('مشغول', 'Busy')}</span>` : `<span class="ok">${L('متاح', 'Available')}</span>`}</div>
  <div class="chips">${p.skills.slice(0, 4).map(s => chip(skillLabel(s.id))).join('')}</div><div class="vbs">${badges(id)}</div></a>`;
}
function workCard(w) {
  const ct = CTYPES.find(c => c.id === w.type) || {}; const q = workQuality(w);
  return `<a class="card wcard" href="#work-${w.id}"><div class="thumb c-${ct.cat || 'visual'}">${workGlyph(ct.cat)}<span>${esc(ctypeLabel(w.type))}</span></div>${demoTag(w)}
  <b class="clamp2">${esc(w.title)}</b><div class="muted sm">${esc(displayName(w.userId))} · ${esc(w.role)}</div>
  <div class="meta"><span>${esc(lab(FIELDS, w.field))}</span><span class="q-${q}">${esc(T(QUALITY[q]))}</span>${w.ownership === 'verified' ? `<span class="vb">✓ ${L('ملكية موثقة', 'Ownership verified')}</span>` : ''}</div></a>`;
}
function workGlyph(cat) {
  if (cat === 'read') return '<svg viewBox="0 0 48 48" width="44"><rect x="10" y="6" width="28" height="36" rx="4" fill="#fff" opacity=".95"/><path d="M16 15h16M16 21h16M16 27h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  if (cat === 'audio') return '<svg viewBox="0 0 48 48" width="44"><path d="M8 24h4M14 16v16M20 10v28M26 18v12M32 13v22M38 21v6" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>';
  return '<svg viewBox="0 0 48 48" width="44"><rect x="6" y="11" width="36" height="26" rx="5" fill="#fff" opacity=".95"/><path d="M21 18v12l10-6z" fill="currentColor"/></svg>';
}
function jobCard(j) {
  const o = Store.get('organizations', j.orgId); const u = Auth.user(); let m = '';
  if (u && u.role === 'talent') { const r = scoreTalent(needOf('job', j), u.id, j.weights || W_JOB); m = `<span class="mscore" title="${L('نسبة تطابقك', 'Your match')}">${r.score}%</span>`; }
  return `<a class="card jcard" href="#job-${j.id}">${demoTag(j)}<div class="row gap">${avatar(j.ownerId, 44)}<div class="grow"><b>${esc(j.title)}</b><div class="muted sm">${esc(o ? o.name : '')} ${orgBadge(o)}</div></div>${m}</div>
  <div class="meta"><span>${esc(lab(JOB_KINDS, j.jobKind))}</span><span>${j.remote ? L('عن بعد', 'Remote') : esc(lab(CITIES, j.city))}</span><span>${j.minYears ? j.minYears + '+ ' + L('سنوات', 'yrs') : L('بدون خبرة', 'No experience')}</span>${j.salaryDisclosed ? `<span class="nw">${fmtMoney(j.salaryMin)} – ${fmtMoney(j.salaryMax)}</span>` : ''}</div>
  <div class="muted sm">${L('آخر موعد: ', 'Deadline: ')}${fmtDate(j.deadline)}</div></a>`;
}
function projectCard(p) {
  const u = Auth.user(); let m = '';
  if (u && u.role === 'talent' && p.ownerId !== u.id) { const r = scoreTalent(needOf('project', p), u.id, p.weights || W_PROJECT); m = `<span class="mscore">${r.score}%</span>`; }
  const n = Store.where('proposals', x => x.projectId === p.id).length;
  return `<a class="card pcard" href="#project-${p.id}">${demoTag(p)}<div class="row gap"><div class="grow"><span class="st st-${p.status}">${esc(lab(PROJECT_STATUS, p.status))}</span><b class="clamp2">${esc(p.title)}</b><div class="muted sm">${esc(displayName(p.ownerId))}</div></div>${m}</div>
  <div class="meta"><span>${esc(ctypeLabel(p.contentType))}</span><span class="nw">${fmtMoney(p.budgetMin)} – ${fmtMoney(p.budgetMax)}</span><span>${p.durationDays} ${L('يوماً', 'days')}</span><span>${n} ${L('عروض', 'offers')}</span></div></a>`;
}
function courseCard(c) {
  const r = ratingOf(c.id); const n = Store.where('enrollments', e => e.courseId === c.id).length;
  return `<a class="card ccard" href="#course-${c.id}">${demoTag(c)}<div class="cbanner"><span>${esc(lab(SPECIALTIES, c.specialty))}</span>${c.live ? `<i>${L('مباشر', 'Live')}</i>` : ''}</div><b class="clamp2">${esc(c.title)}</b><div class="muted sm">${esc(displayName(c.trainerId))}</div>
  <div class="meta"><span class="price">${c.price ? fmtMoney(c.price) : L('مجانية', 'Free')}</span><span>${c.lessons.length} ${L('دروس', 'lessons')}</span><span>${n} ${L('متدرب', 'learners')}</span>${r.n ? `<span>${stars(r.avg)}</span>` : ''}</div></a>`;
}
function orgCard(o) {
  const jobs = Store.where('jobs', j => j.orgId === o.id && j.status === 'open').length;
  return `<a class="card ocard" href="#org-${o.id}">${demoTag(o)}<div class="row gap">${avatar(o.ownerId, 48)}<div><b>${esc(o.name)}</b> ${orgBadge(o)}<div class="muted sm">${esc(lab(ORG_TYPES, o.type))} · ${esc(lab(CITIES, o.city))}</div></div></div><div class="meta"><span>${jobs} ${L('وظائف مفتوحة', 'open jobs')}</span></div></a>`;
}

/* ---------- Home ---------- */
VIEWS.home = () => {
  const projects = Store.where('clientRequests', p => ['new', 'receiving', 'reviewing'].includes(p.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const talents = Store.where('users', u => u.role === 'talent' && profileOf(u.id) && profileOf(u.id).visibility === 'public').sort((a, b) => completeness(b.id).pct - completeness(a.id).pct).slice(0, 4);
  const jobs = Store.where('jobs', j => j.status === 'open').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const courses = Store.where('courses', c => c.status === 'published').slice(0, 3);
  const orgs = Store.all('organizations').slice(0, 6);
  const stories = Store.where('contracts', k => k.status === 'completed').map(k => ({ k, r: Store.one('reviews', r => r.contractId === k.id) })).filter(x => x.r).slice(0, 2);
  const st = [[Store.where('users', u => u.role === 'talent').length, L('موهبة مسجلة', 'Talents')], [Store.all('organizations').length, L('جهة وعميل', 'Organizations')], [Store.where('jobs', j => j.status === 'open').length, L('وظيفة مفتوحة', 'Open jobs')], [Store.where('clientRequests', p => p.status !== 'closed').length, L('مشروعاً', 'Projects')]];
  return `<section class="hero"><div class="in">
    <div class="htext"><p class="kicker">${L('نربط المواهب بالفرص، ونصنع مستقبل الإعلام', 'Linking talent to opportunity')}</p>
      <h1>${L('موهبتك الإعلامية تستحق أن تُكتشف', 'Your media talent deserves to be discovered')}</h1>
      <p class="lead">${L('منصة تجمع المواهب الإعلامية بالفرص والمشاريع والعملاء، وتفتح آفاقاً جديدة لصناعة المحتوى والتطوير المهني.', 'A platform that brings media talent together with jobs, projects and clients — opening new horizons for content and career growth.')}</p>
      <form class="hsearch" onsubmit="event.preventDefault();S.q=this.q.value;S.qType=this.t.value;go('search')"><select name="t" aria-label="${L('نوع البحث', 'Search type')}">${[['all', L('الكل', 'All')], ['talents', L('المواهب', 'Talents')], ['jobs', L('الوظائف', 'Jobs')], ['projects', L('المشاريع', 'Projects')], ['works', L('الأعمال', 'Works')], ['courses', L('الدورات', 'Courses')], ['trainers', L('المدربون', 'Trainers')]].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select><input name="q" placeholder="${L('مثال: مصور درون في أبها، بودكاست، مونتير…', 'e.g. drone filmmaker in Abha, podcast, editor…')}" aria-label="${L('بحث', 'Search')}"><button class="btn">${L('ابحث', 'Search')}</button></form>
      <div class="ctas"><a class="btn" href="#jobs">${L('اكتشف الفرص', 'Discover opportunities')}</a><a class="btn light" href="#new-work">${L('اعرض أعمالك', 'Show your work')}</a><a class="btn light" href="#talents">${L('ابحث عن المواهب', 'Find talent')}</a><a class="btn light" href="#new-project">${L('اطلب خدمة إعلامية', 'Request a media service')}</a></div></div>
    <div class="hart">${heroArt()}</div></div>
    <div class="in stats">${st.map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}<small>${L('أرقام محسوبة من قاعدة البيانات الحالية (تشمل البيانات التجريبية)', 'Live counts from the current database (includes demo data)')}</small></div></section>
  <section class="band"><div class="in"><div class="sh"><h2>${L('أحدث المشاريع الإعلامية', 'Latest media projects')}</h2><a href="#projects">${L('كل المشاريع', 'All projects')}</a></div><div class="grid g3">${projects.map(projectCard).join('') || empty(L('لا توجد مشاريع مفتوحة', 'No open projects'))}</div></div></section>
  <section class="band alt"><div class="in"><div class="sh"><h2>${L('أبرز المواهب', 'Featured talent')}</h2><a href="#talents">${L('كل المواهب', 'All talent')}</a></div><div class="grid g4">${talents.map(u => talentCard(u.id)).join('')}</div><p class="note">${L('الترتيب حسب اكتمال الملف المهني، لا حسب الاشتراك.', 'Ordered by profile completeness, not by subscription.')}</p></div></section>
  <section class="band"><div class="in two"><div><div class="sh"><h2>${L('الوظائف المتاحة', 'Open jobs')}</h2><a href="#jobs">${L('كل الوظائف', 'All jobs')}</a></div><div class="stackc">${jobs.map(jobCard).join('')}</div></div>
    <div><div class="sh"><h2>${L('الدورات التدريبية', 'Courses')}</h2><a href="#academy">${L('الأكاديمية', 'Academy')}</a></div><div class="stackc">${courses.map(courseCard).join('')}</div></div></div></section>
  <section class="band how"><div class="in"><h2>${L('كيف تعمل المطابقة الذكية؟', 'How smart matching works')}</h2><div class="grid g3 steps">
    <div><b>${L('تحليل الاحتياج', 'Analyze the need')}</b><p>${L('يقرأ النظام نوع المشروع والمهارات والخبرة والموقع والميزانية والمدة.', 'Reads project type, skills, experience, location, budget and timing.')}</p></div>
    <div><b>${L('تحليل المواهب', 'Analyze talent')}</b><p>${L('يقارنها بالمهارات ومستواها والخبرة الموثقة والأعمال السابقة والتقييمات.', 'Compares skills and level, documented experience, past work and reviews.')}</p></div>
    <div><b>${L('مطابقة قابلة للتفسير', 'Explainable match')}</b><p>${L('نسبة من 0 إلى 100% مع تفصيل ما رفعها وما خفضها، وأوزان تعدّلها الجهة.', 'A 0–100% score with what raised or lowered it, and weights the poster can tune.')}</p></div></div></div></section>
  <section class="band alt"><div class="in"><div class="sh"><h2>${L('الجهات الإعلامية المسجلة', 'Registered organizations')}</h2><a href="#directory">${L('الدليل', 'Directory')}</a></div><div class="grid g3">${orgs.map(orgCard).join('')}</div></div></section>
  <section class="band"><div class="in"><div class="sh"><h2>${L('قصص النجاح', 'Success stories')}</h2></div>
    ${stories.length ? `<div class="grid g2">${stories.map(({ k, r }) => `<div class="card story">${demoTag(k)}<p>“${esc(r.text)}”</p><div class="row gap">${avatar(k.clientId, 36)}<div><b>${esc(displayName(k.clientId))}</b><div class="muted sm">${L('عن مشروع مع ', 'on a project with ')}${esc(displayName(k.providerId))} · ${stars(r.rating)}</div></div></div></div>`).join('')}</div><p class="note">${L('تُعرض القصص تلقائياً من المشاريع المكتملة وتقييمات عملائها الفعلية في المنصة.', 'Stories are drawn automatically from completed projects and their real client reviews on the platform.')}</p>` : empty(L('ستظهر هنا قصص النجاح من المشاريع المكتملة وتقييماتها.', 'Success stories from completed projects will appear here.'))}</div></section>
  <section class="join"><div class="in"><h2>${L('انضم إلى ميديا لينك اليوم', 'Join MEDIA LINK today')}</h2><p>${L('مجاناً للمواهب والجهات — ابدأ بملفك ومعرض أعمالك، ودع الفرص تصل إليك.', 'Free for talent and organizations — start with your profile and portfolio, and let opportunities find you.')}</p><div class="ctas"><a class="btn" href="#register">${L('إنشاء حساب', 'Create account')}</a><a class="btn light" href="#pricing">${L('الباقات', 'Plans')}</a></div></div></section>`;
};

/* ---------- Search ---------- */
function norm(s) { return String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
function matchQ(q, ...fields) { if (!q) return true; const n = norm(fields.join(' ')); return norm(q).split(/\s+/).filter(Boolean).every(w => n.includes(w)); }
function searchAll(q, type) {
  const cityHit = c => CITIES.filter(x => matchQ(q, x.ar, x.en)).map(x => x.id).includes(c);
  const sk = ids => ids.map(id => { const s = SKILLS.find(x => x.id === id); return s ? s.ar + ' ' + s.en : ''; }).join(' ');
  const out = {};
  if (type === 'all' || type === 'talents') out.talents = eligibleTalents().filter(u => { const p = profileOf(u.id); return p.visibility === 'public' || Auth.user(); }).filter(u => { const p = profileOf(u.id); const words = norm(q).split(/\s+/).filter(Boolean); const hay = norm([u.name, p.headline, p.bio, lab(SPECIALTIES, p.specialty), sk(p.skills.map(s => s.id)), (CITIES.find(c => c.id === p.city) || {}).ar, (CITIES.find(c => c.id === p.city) || {}).en].join(' ')); return !q || words.every(w => hay.includes(w)) || words.filter(w => hay.includes(w)).length >= Math.max(1, words.length - 1); }).map(u => u.id);
  if (type === 'all' || type === 'jobs') out.jobs = Store.where('jobs', j => j.status === 'open' && (matchQ(q, j.title, j.desc, sk(j.skills), displayName(j.ownerId)) || cityHit(j.city)));
  if (type === 'all' || type === 'projects') out.projects = Store.where('clientRequests', p => p.status !== 'closed' && (matchQ(q, p.title, p.desc, sk(p.skills), ctypeLabel(p.contentType)) || cityHit(p.city)));
  if (type === 'all' || type === 'works') out.works = Store.where('mediaProjects', w => w.status === 'published' && matchQ(q, w.title, w.desc, ctypeLabel(w.type), lab(FIELDS, w.field), sk(w.skills || [])));
  if (type === 'all' || type === 'courses') out.courses = Store.where('courses', c => c.status === 'published' && matchQ(q, c.title, c.desc, sk(c.skills)));
  if (type === 'all' || type === 'trainers') out.trainers = Store.where('users', u => u.role === 'trainer' && matchQ(q, u.name, (Store.one('instructors', i => i.userId === u.id) || {}).bio));
  return out;
}
VIEWS.search = () => {
  const r = searchAll(S.q, S.qType);
  const sec = (title, arr, fn, cls) => (arr && arr.length ? `<h3>${title} <span class="muted">(${arr.length})</span></h3><div class="grid ${cls || 'g3'}">${arr.map(fn).join('')}</div>` : '');
  const total = Object.values(r).reduce((s, a) => s + a.length, 0);
  return `<section class="band"><div class="in"><h1>${L('البحث الذكي', 'Smart search')}</h1>
  <form class="hsearch flat" onsubmit="event.preventDefault();S.q=this.q.value;S.qType=this.t.value;route()"><select name="t">${[['all', L('الكل', 'All')], ['talents', L('المواهب', 'Talents')], ['jobs', L('الوظائف', 'Jobs')], ['projects', L('المشاريع', 'Projects')], ['works', L('الأعمال', 'Works')], ['courses', L('الدورات', 'Courses')], ['trainers', L('المدربون', 'Trainers')]].map(([v, t]) => `<option value="${v}" ${S.qType === v ? 'selected' : ''}>${t}</option>`).join('')}</select><input name="q" value="${esc(S.q)}" placeholder="${L('اكتب مهارة أو تخصصاً أو مدينة…', 'Type a skill, specialty or city…')}"><button class="btn">${L('ابحث', 'Search')}</button></form>
  <p class="muted">${total} ${L('نتيجة', 'results')}${S.q ? ` ${L('لـ', 'for')} «${esc(S.q)}»` : ''} — ${L('يبحث في الأسماء والتخصصات والمهارات والمدن والأوصاف، ويتسامح مع اختلاف الهمزات والتاء المربوطة.', 'searches names, specialties, skills, cities and descriptions, tolerant of Arabic spelling variants.')}</p>
  ${sec(L('المواهب', 'Talents'), r.talents, talentCard, 'g4')}${sec(L('الوظائف', 'Jobs'), r.jobs, jobCard)}${sec(L('المشاريع', 'Projects'), r.projects, projectCard)}${sec(L('الأعمال الإعلامية', 'Media works'), r.works, workCard, 'g4')}${sec(L('الدورات', 'Courses'), r.courses, courseCard)}${sec(L('المدربون', 'Trainers'), r.trainers, u => `<a class="card" href="#academy">${avatar(u.id, 44)} <b>${esc(u.name)}</b><p class="muted sm">${esc((Store.one('instructors', i => i.userId === u.id) || {}).bio || '')}</p></a>`)}
  ${total ? '' : empty(L('لا نتائج. جرّب كلمة أعم أو نوع بحث آخر.', 'No results. Try a broader word or another type.'))}</div></section>`;
};

/* ---------- Auth views ---------- */
VIEWS.login = () => `<section class="band"><div class="in auth">
  <form class="card pad" onsubmit="doLogin(event)"><h1>${L('تسجيل الدخول', 'Sign in')}</h1>
    <label>${L('البريد الإلكتروني', 'Email')}<input name="email" type="email" required autocomplete="username"></label>
    <label>${L('كلمة المرور', 'Password')}<input name="pw" type="password" required autocomplete="current-password"></label>
    <p class="err" id="err"></p><button class="btn wide">${L('دخول', 'Sign in')}</button>
    <p class="muted sm">${L('ليس لديك حساب؟', 'No account?')} <a href="#register">${L('أنشئ حساباً', 'Create one')}</a></p></form>
  <div class="card pad"><h2>${L('حسابات تجريبية لكل فئة', 'Demo accounts for each role')}</h2><p class="muted">${L('كلمة المرور لجميع الحسابات: ', 'Password for all: ')}<code>${DEMO_PW}</code></p>
    <div class="demolist">${DEMO_ACCOUNTS.map(([r, e, ar, en]) => `<button class="demoacc" onclick="quickLogin('${e}')"><span class="chip">${esc(T(ROLES[r]))}</span><b>${esc(L(ar, en))}</b><small>${e}</small></button>`).join('')}</div>
    <p class="note">${L('حسابات أخرى: faisal@ · lama@ · abdullah@ · sultan@ · haya@ · mazen@ · madar@ · nakhla@ · sada@ · khaled@ · yasser@ (النطاق medialink.demo)', 'More: faisal@ · lama@ · abdullah@ · sultan@ · haya@ · mazen@ · madar@ · nakhla@ · sada@ · khaled@ · yasser@ (medialink.demo)')}</p></div></div></section>`;
async function doLogin(e) { e.preventDefault(); const f = e.target; const err = await Auth.login(f.email.value, f.pw.value); if (err) { $('#err').textContent = err; return; } toast(L('مرحباً بعودتك', 'Welcome back')); go('dashboard'); }
async function quickLogin(email) { const err = await Auth.login(email, DEMO_PW); if (err) { toast(err, 'bad'); return; } toast(L('دخلت بحساب تجريبي', 'Signed in with a demo account')); go('dashboard'); }
VIEWS.register = () => `<section class="band"><div class="in narrow"><form class="card pad" onsubmit="doRegister(event)" oninput="regToggle(this)"><h1>${L('إنشاء حساب', 'Create an account')}</h1>
  <fieldset class="roles"><legend>${L('نوع الحساب', 'Account type')}</legend>${['talent', 'org', 'client', 'trainer'].map((r, i) => `<label class="rolepick"><input type="radio" name="role" value="${r}" ${i === 0 ? 'checked' : ''}><span><b>${esc(T(ROLES[r]))}</b><small>${[L('أعرض أعمالي وأبحث عن فرص', 'Showcase work, find opportunities'), L('أنشر وظائف وأستقطب المواهب', 'Post jobs, hire talent'), L('أطلب خدمات ومشاريع إعلامية', 'Request media services'), L('أقدم دورات واستشارات', 'Offer courses & advice')][i]}</small></span></label>`).join('')}</fieldset>
  <label>${L('الاسم الكامل', 'Full name')}<input name="name" required minlength="3"></label>
  <div class="g2f"><label>${L('البريد الإلكتروني', 'Email')}<input name="email" type="email" required></label><label>${L('كلمة المرور (8 أحرف على الأقل)', 'Password (8+ chars)')}<input name="pw" type="password" minlength="8" required></label></div>
  <div class="g2f"><label class="r-talent">${L('التخصص الرئيسي', 'Main specialty')}<select name="specialty">${opts(SPECIALTIES, '', L('اختر', 'Choose'))}</select></label><label>${L('المدينة', 'City')}<select name="city">${opts(CITIES, '', L('اختر', 'Choose'))}</select></label></div>
  <label class="r-talent ck"><input type="checkbox" name="student" value="1"><span>${L('أنا طالب/ة إعلام حالياً', 'I am currently a media student')}</span></label>
  <div class="g2f r-org hidden"><label>${L('اسم الجهة', 'Organization name')}<input name="orgName"></label><label>${L('نوع الجهة', 'Organization type')}<select name="orgType">${opts(ORG_TYPES, 'private')}</select></label></div>
  <label class="ck"><input type="checkbox" name="consent" value="1" required><span>${L('أوافق على شروط الاستخدام وسياسة الخصوصية، وعلى معالجة بياناتي وفق نظام حماية البيانات الشخصية (PDPL) لغرض تشغيل الخدمة.', 'I accept the terms and privacy policy and consent to processing my data under the Saudi PDPL to operate the service.')} <a href="#terms" target="_blank">${L('اقرأ الشروط', 'Read terms')}</a></span></label>
  <p class="err" id="err"></p><button class="btn wide">${L('إنشاء الحساب', 'Create account')}</button></form></div></section>`;
function regToggle(f) { const r = f.role.value; f.querySelectorAll('.r-talent').forEach(e => e.classList.toggle('hidden', r !== 'talent')); f.querySelectorAll('.r-org').forEach(e => e.classList.toggle('hidden', !(r === 'org' || r === 'client'))); f.orgName.required = r === 'org'; }
async function doRegister(e) {
  e.preventDefault(); const f = e.target; const d = formObj(f);
  const [u, err] = await Auth.register({ role: d.role, name: d.name.trim(), email: d.email.trim(), pw: d.pw, specialty: d.specialty, city: d.city, student: d.student === '1', orgName: (d.orgName || '').trim(), orgType: d.orgType });
  if (err) { $('#err').textContent = err; return; }
  toast(L('تم إنشاء الحساب', 'Account created')); go(u.role === 'talent' ? 'profile-edit' : 'dashboard');
}

/* ---------- Pricing & terms ---------- */
VIEWS.pricing = () => {
  const u = Auth.user();
  return `<section class="band"><div class="in"><h1>${L('الباقات والاشتراكات', 'Plans & subscriptions')}</h1><p class="lead2">${L('الخطة المجانية تكفي لبناء ملف مهني كامل والتقديم على الفرص؛ الباقات المدفوعة تضيف أدوات للجهات والمحترفين.', 'The free plan covers a complete profile and applying to opportunities; paid plans add tools for organizations and pros.')}</p>
  <div class="grid g3 plans">${PLANS.map(p => `<div class="card plan ${p.id === 'org_pro' ? 'hl' : ''}"><b>${esc(T(p))}</b><div class="pprice">${p.price === null ? L('حسب الاتفاق', 'Custom') : p.price === 0 ? L('مجاناً', 'Free') : `${p.price} <small>${L('ر.س / شهرياً', 'SAR / month')}</small>`}</div><ul>${p.feat.map(f => `<li>${esc(L(f[0], f[1]))}</li>`).join('')}</ul>${u && u.plan === p.id ? `<span class="chip ok">${L('باقتك الحالية', 'Current plan')}</span>` : p.price ? `<button class="btn ${p.id === 'org_pro' ? '' : 'ghost'}" onclick="subscribe('${p.id}')">${L('اشترك', 'Subscribe')}</button>` : p.price === null ? `<a class="btn ghost" href="#messages" onclick="S.msgTo='ad1'">${L('تواصل معنا', 'Contact us')}</a>` : ''}</div>`).join('')}</div>
  <div class="card pad"><h3>${L('مصادر الإيرادات الأخرى', 'Other revenue streams')}</h3><p>${L('عمولة 10% على المشاريع المنفذة عبر السوق، و20% على الدورات المدفوعة، وإعلانات مهنية مدفوعة، وخدمات تقييم المواهب والاستشارات. ', '10% commission on marketplace projects, 20% on paid courses, paid professional ads, talent assessment and advisory services. ')}<span class="muted">${L('الأسعار والنسب مقترحة وقابلة للتعديل قبل الإطلاق.', 'Prices and rates are proposals, adjustable before launch.')}</span></p></div></div></section>`;
};
function subscribe(planId) {
  const u = Auth.user(); if (!u) { go('login'); return; }
  const p = PLANS.find(x => x.id === planId);
  modal(`<h3>${L('تأكيد الاشتراك: ', 'Confirm subscription: ')}${esc(T(p))}</h3><p>${p.price} ${L('ر.س شهرياً', 'SAR / month')}</p><p class="note">${L('وضع الدفع التجريبي: لا يُطلب أي بيانات بطاقة ولا تُخصم مبالغ. سيُربط لاحقاً ببوابة دفع معتمدة (مثل مدى / Apple Pay).', 'Demo payment mode: no card details, nothing is charged. A licensed gateway (e.g. mada / Apple Pay) connects later.')}</p><div class="row gap end"><button class="btn ghost" onclick="closeModal()">${L('إلغاء', 'Cancel')}</button><button class="btn" onclick="confirmSub('${planId}')">${L('تأكيد (تجريبي)', 'Confirm (demo)')}</button></div>`);
}
function confirmSub(planId) {
  const u = Auth.user(); const p = PLANS.find(x => x.id === planId);
  Store.data.subscriptions.filter(s => s.userId === u.id && s.status === 'active').forEach(s => { s.status = 'replaced'; });
  Store.insert('subscriptions', { userId: u.id, plan: planId, status: 'active', start: nowISO(), renew: daysFrom(30) });
  Store.insert('payments', { kind: 'subscription', payerId: u.id, amount: p.price, platformFee: p.price, status: 'paid', simulated: true });
  Store.update('users', u.id, { plan: planId }); audit('subscribe', 'subscriptions', planId);
  notify(u.id, 'billing', L('تم تفعيل باقة ', 'Plan activated: ') + T(p)); closeModal(); toast(L('تم تفعيل الباقة', 'Plan activated')); route();
}
VIEWS.terms = () => `<section class="band"><div class="in doc"><h1>${L('شروط الاستخدام وسياسة الخصوصية', 'Terms of use & privacy policy')}</h1>
  <p class="note">${L('مسودة تشغيلية للنسخة الأولى؛ تُراجع قانونياً قبل الإطلاق العام.', 'Working draft for the MVP; requires legal review before public launch.')}</p>
  <h2>${L('حماية البيانات الشخصية (PDPL)', 'Personal data protection (PDPL)')}</h2><ul>
  <li>${L('نجمع البيانات اللازمة لتشغيل الخدمة فقط، بموافقة صريحة عند التسجيل، ويمكن سحب الموافقة وحذف الحساب في أي وقت من «الخصوصية والتوثيق».', 'We collect only what the service needs, with explicit consent at sign-up; consent can be withdrawn and the account deleted at any time.')}</li>
  <li>${L('يتحكم المستخدم في ظهور ملفه (عام / للمسجلين / مخفي) وظهور بيانات الاتصال، وفي مشاركة ملفه في محرك المطابقة.', 'Users control profile visibility (public / registered / hidden), contact visibility, and inclusion in matching.')}</li>
  <li>${L('لا تُنشر السير الذاتية أو الملفات دون موافقة صاحبها، ولا تُباع البيانات لأي طرف.', 'CVs and files are never published without consent, and data is never sold.')}</li>
  <li>${L('يحق للمستخدم طلب نسخة من بياناته (إتاحة البيانات) وتصحيحها.', 'Users may export a copy of their data and correct it.')}</li></ul>
  <h2>${L('الملكية الفكرية للمحتوى الإعلامي', 'Intellectual property')}</h2><ul>
  <li>${L('تبقى حقوق الأعمال لأصحابها. نشر العمل في المعرض ترخيص عرض فقط داخل المنصة.', 'Works remain their owners’ property. Publishing grants a display licence within the platform only.')}</li>
  <li>${L('لا يُعد نشر العمل دليلاً على ملكيته؛ يلتزم الناشر بتحديد دوره الفعلي في كل مشروع، ويمكن طلب توثيق الملكية.', 'Publishing a work is not proof of ownership; the poster must state their actual role, and may request ownership verification.')}</li>
  <li>${L('يُمنع تنزيل الأعمال أو إعادة استخدامها دون إذن صاحبها، ويمكن الإبلاغ عن أي إساءة استخدام.', 'Downloading or reusing works without permission is prohibited; misuse can be reported.')}</li></ul>
  <h2>${L('الإشراف على المحتوى', 'Content moderation')}</h2><ul><li>${L('آلية إبلاغ على كل عمل ومنشور وملف، تُراجع من الإدارة خلال 48 ساعة.', 'Every work, post and profile can be reported; admin reviews within 48 hours.')}</li><li>${L('تُراجع الدورات التدريبية قبل نشرها، ويُراجع المحتوى المُبلَّغ عنه قبل إعادة إظهاره.', 'Courses are reviewed before publishing; reported content is reviewed before being restored.')}</li></ul>
  <h2>${L('المطابقة الذكية', 'Smart matching')}</h2><p>${L('نسب المطابقة أداة مساعدة تستند إلى معايير معلنة وأوزان قابلة للتعديل، ولا تمثل حكماً نهائياً على كفاءة أي شخص. القرار النهائي بشري دائماً.', 'Match scores are an aid based on stated criteria and adjustable weights, never a final judgement of anyone’s ability. The final decision is always human.')}</p></div></section>`;
