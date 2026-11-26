/* MEDIA LINK — talents, portfolio, jobs (+ATS), marketplace, matching panel */
'use strict';

/* ---------- Matching UI ---------- */
function breakdown(m) {
  const up = m.parts.filter(p => p.dir === 'up'), down = m.parts.filter(p => p.dir === 'down');
  const crit = k => T(CRITERIA.find(c => c.key === k));
  return `<div class="bd">${m.parts.filter(p => p.w > 0).map(p => `<div class="bdr ${p.dir}"><span class="bl">${esc(crit(p.key))} <small class="muted">(${L('وزن', 'weight')} ${p.w})</small></span><span class="bbar"><i style="width:${Math.round(p.s * 100)}%"></i></span><span class="bp">+${p.pts.toFixed(1)}</span><small class="bn">${p.notes.map(esc).join(' · ')}</small></div>`).join('')}</div>
  <div class="why">${up.length ? `<span class="okt">▲ ${L('رفع النسبة: ', 'Raised: ')}${up.map(p => esc(crit(p.key))).join('، ')}</span>` : ''}${down.length ? `<span class="badt">▼ ${L('خفّض النسبة: ', 'Lowered: ')}${down.map(p => esc(crit(p.key))).join('، ')}</span>` : ''}${m.completeness < 60 ? `<span class="muted">${L('تنبيه: الملف مكتمل بنسبة ', 'Note: profile only ')}${m.completeness}%${L(' — قد تتغير النسبة بعد إكماله', ' complete — score may change once completed')}</span>` : ''}</div>`;
}
function isHidden(m) { const r = ratingOf(m.userId); return m.score >= 60 && r.n === 0 && yearsOf(m.userId) < 2; }
function matchPanel(kind, id) {
  const rec = kind === 'job' ? Store.get('jobs', id) : Store.get('clientRequests', id);
  const W = rec.weights || (kind === 'job' ? W_JOB : W_PROJECT);
  const res = runMatching(kind, rec, { store: false }).slice(0, 8);
  const applied = kind === 'job' ? Store.where('applications', a => a.jobId === id).map(a => a.userId) : Store.where('proposals', p => p.projectId === id).map(p => p.userId);
  return `<div class="card pad mp" id="mp"><div class="sh"><h2>${L('المطابقة الذكية', 'Smart matching')}</h2><span class="chip">${L('محرك قابل للتفسير', 'Explainable engine')}</span></div>
  <details class="need"><summary>${L('الخطوة 1 — تحليل الاحتياج', 'Step 1 — Need analysis')}</summary><dl class="kv">${analyzeNeed(kind, rec).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>
  <details class="need" open><summary>${L('أوزان معايير المطابقة (قابلة للتعديل)', 'Match criteria weights (adjustable)')}</summary>
    <form class="weights" oninput="weightsLive(this,'${kind}','${id}')">${CRITERIA.map(c => `<label><span>${esc(T(c))}</span><input type="range" min="0" max="50" step="5" name="${c.key}" value="${W[c.key] || 0}"><output>${W[c.key] || 0}</output></label>`).join('')}
    <div class="row gap"><button type="button" class="btn sm" onclick="saveWeights(this.form,'${kind}','${id}')">${L('حفظ الأوزان وإعادة الحساب', 'Save weights & recompute')}</button><button type="button" class="btn sm ghost" onclick="resetWeights('${kind}','${id}')">${L('الأوزان الافتراضية', 'Defaults')}</button></div></form></details>
  <p class="muted sm">${L('الخطوة 2 و3 — حُللت ', 'Steps 2–3 — analysed ')}${eligibleTalents().length}${L(' ملفاً قبِل أصحابها المشاركة في المطابقة. النسبة = مجموع (درجة المعيار × وزنه) ÷ مجموع الأوزان.', ' profiles whose owners opted into matching. Score = Σ(criterion score × weight) ÷ Σ weights.')}</p>
  <div class="mlist">${res.map((m, i) => { const u = Store.get('users', m.userId); const p = profileOf(m.userId); return `<details class="mrow" ${i === 0 ? 'open' : ''}><summary>${ring(m.score, 54)}<div class="grow"><b>${esc(u.name)}</b> ${isHidden(m) ? `<span class="chip hid">${L('موهبة واعدة غير معروفة', 'Hidden gem')}</span>` : ''}${applied.includes(m.userId) ? `<span class="chip ok">${kind === 'job' ? L('تقدّم', 'Applied') : L('قدّم عرضاً', 'Offered')}</span>` : ''}<div class="muted sm">${esc(p.headline)} · ${esc(lab(CITIES, p.city))}</div></div></summary>
    ${breakdown(m)}<div class="row gap"><a class="btn sm ghost" href="#talent-${m.userId}">${L('الملف ومعرض الأعمال', 'Profile & portfolio')}</a>${applied.includes(m.userId) ? '' : `<button class="btn sm" onclick="inviteTalent('${kind}','${id}','${m.userId}')">${kind === 'job' ? L('دعوة للتقديم', 'Invite to apply') : L('دعوة لتقديم عرض', 'Invite to offer')}</button>`}<button class="btn sm ghost" onclick="openChat('${m.userId}')">${L('مراسلة', 'Message')}</button></div></details>`; }).join('') || empty(L('لا توجد ملفات متاحة للمطابقة بعد.', 'No profiles available for matching yet.'))}</div>
  <p class="note">${L('النسبة أداة مساعدة لترتيب المرشحين وتفسير أسباب الترتيب، وليست حكماً نهائياً. تُحفظ كل عملية مطابقة في سجل AI_Matches مع الأوزان المستخدمة.', 'The score helps rank and explain — it is not a final judgement. Every run is logged to AI_Matches with the weights used.')}</p></div>`;
}
function weightsLive(f) { f.querySelectorAll('label').forEach(l => { const i = l.querySelector('input'); l.querySelector('output').textContent = i.value; }); }
function saveWeights(f, kind, id) {
  const W = {}; CRITERIA.forEach(c => { W[c.key] = +f[c.key].value; });
  if (!Object.values(W).some(v => v > 0)) { toast(L('يجب أن يكون وزن معيار واحد على الأقل أكبر من صفر', 'At least one weight must be above zero'), 'bad'); return; }
  const t = kind === 'job' ? 'jobs' : 'clientRequests'; Store.update(t, id, { weights: W }); runMatching(kind, Store.get(t, id)); audit('weights', t, id);
  document.getElementById('mp').outerHTML = matchPanel(kind, id); toast(L('أعيد حساب المطابقة بالأوزان الجديدة', 'Recomputed with new weights'));
}
function resetWeights(kind, id) { const t = kind === 'job' ? 'jobs' : 'clientRequests'; Store.update(t, id, { weights: null }); runMatching(kind, Store.get(t, id)); document.getElementById('mp').outerHTML = matchPanel(kind, id); }
function inviteTalent(kind, id, userId) {
  const rec = kind === 'job' ? Store.get('jobs', id) : Store.get('clientRequests', id);
  notify(userId, 'invite', (kind === 'job' ? L('دعوة للتقديم على وظيفة: ', 'Invited to apply: ') : L('دعوة لتقديم عرض على مشروع: ', 'Invited to send an offer: ')) + rec.title, (kind === 'job' ? 'job-' : 'project-') + id);
  Store.insert('messages', { from: Auth.uid, to: userId, text: L('نعتقد أن ملفك مناسب لـ «', 'We think your profile fits “') + rec.title + L('». يسعدنا اطلاعك على التفاصيل والتقديم.', '”. We’d be glad if you took a look and applied.'), read: false });
  audit('invite', kind, id); toast(L('أُرسلت الدعوة وإشعار للموهبة', 'Invitation and notification sent'));
}

/* ---------- Talents ---------- */
VIEWS.talents = () => {
  const f = S.f.t = S.f.t || {};
  let list = eligibleTalents().map(u => u.id).filter(id => { const p = profileOf(id); if (p.visibility === 'registered' && !Auth.user()) return false;
    return (!f.sp || p.specialty === f.sp || p.secondary.includes(f.sp)) && (!f.city || p.city === f.city) && (!f.wt || p.workTypes.includes(f.wt)) && (!f.skill || p.skills.some(s => s.id === f.skill)) && (!f.av || p.availability !== 'busy') && (!f.st || p.student || yearsOf(id) < 1) && (!f.q || matchQ(f.q, Store.get('users', id).name, p.headline, p.bio)); });
  const sorters = { complete: (a, b) => completeness(b).pct - completeness(a).pct, rating: (a, b) => ratingOf(b).avg - ratingOf(a).avg, exp: (a, b) => yearsOf(b) - yearsOf(a) };
  list.sort(sorters[f.sort || 'complete']);
  return `<section class="band"><div class="in"><div class="sh"><h1>${L('المواهب الإعلامية', 'Media talent')}</h1><span class="muted">${list.length} ${L('ملفاً', 'profiles')}</span></div>
  <form class="filters" oninput="setF('t',this)" onsubmit="event.preventDefault()"><input name="q" type="search" value="${esc(f.q || '')}" placeholder="${L('اسم أو كلمة', 'Name or keyword')}"><select name="sp">${opts(SPECIALTIES, f.sp, L('كل التخصصات', 'All specialties'))}</select><select name="city">${opts(CITIES, f.city, L('كل المدن', 'All cities'))}</select><select name="skill">${opts(SKILLS, f.skill, L('أي مهارة', 'Any skill'))}</select><select name="wt">${opts(WORK_TYPES, f.wt, L('أي نوع عمل', 'Any work type'))}</select><select name="sort">${[['complete', L('الأكثر اكتمالاً', 'Most complete')], ['rating', L('الأعلى تقييماً', 'Top rated')], ['exp', L('الأكثر خبرة', 'Most experienced')]].map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="ck"><input type="checkbox" name="av" value="1" ${f.av ? 'checked' : ''}><span>${L('متاح الآن', 'Available now')}</span></label><label class="ck"><input type="checkbox" name="st" value="1" ${f.st ? 'checked' : ''}><span>${L('طلاب وخريجون جدد', 'Students & new grads')}</span></label></form>
  <div class="grid g4">${list.map(talentCard).join('') || empty(L('لا توجد نتائج بهذه المرشحات', 'No results for these filters'))}</div>
  <p class="note">${L('تظهر فقط الملفات التي اختار أصحابها الظهور. بعض الملفات تظهر للمسجلين فقط.', 'Only profiles whose owners chose to be visible are listed. Some are visible to signed-in users only.')}</p></div></section>`;
};
function setF(k, form) { const o = {}; new FormData(form).forEach((v, n) => { o[n] = v; }); S.f[k] = o; const pos = document.activeElement && document.activeElement.name; route(); if (pos) { const el = document.querySelector(`.filters [name="${pos}"]`); if (el) { el.focus(); if (el.setSelectionRange && el.type === 'search') el.setSelectionRange(el.value.length, el.value.length); } } }

VIEWS.talent = id => {
  const u = Store.get('users', id); const p = profileOf(id); const me = Auth.user();
  if (!u || !p) return `<section class="band">${empty(L('الملف غير موجود', 'Profile not found'))}</section>`;
  const own = me && me.id === id; const admin = me && me.role === 'admin';
  if (p.visibility === 'private' && !own && !admin) return `<section class="band">${empty(L('اختار صاحب هذا الملف إخفاءه.', 'The owner has hidden this profile.'))}</section>`;
  if (p.visibility === 'registered' && !me) return needLogin(null, L('هذا الملف متاح للمسجلين فقط', 'This profile is visible to signed-in users only'));
  const exps = Store.where('experiences', e => e.userId === id).sort((a, b) => b.start.localeCompare(a.start));
  const edus = Store.where('educations', e => e.userId === id);
  const certs = Store.where('enrollments', e => e.userId === id && e.certificateId).map(e => ({ e, c: Store.get('courses', e.courseId) }));
  const works = worksOf(id); const done = Store.where('contracts', k => k.providerId === id && k.status === 'completed');
  const revs = Store.where('reviews', r => r.targetId === id && !r.hidden); const r = ratingOf(id); const cp = completeness(id);
  const following = me && Store.one('follows', f => f.followerId === me.id && f.followeeId === id);
  return `<section class="phead"><div class="in"><div class="row gap wrap">${avatar(id, 96)}<div class="grow"><h1>${esc(u.name)} ${demoTag(u)}</h1><p class="lead2">${esc(p.headline || lab(SPECIALTIES, p.specialty))}</p>
    <div class="meta lg"><span>${esc(lab(SPECIALTIES, p.specialty))}</span><span>${esc(lab(CITIES, p.city))}</span><span>${yearsOf(id)} ${L('سنة خبرة موثقة', 'yrs documented')}</span>${r.n ? `<span>${stars(r.avg)} ${r.avg.toFixed(1)} (${r.n})</span>` : ''}${p.student ? `<span class="chip">${L('طالب/ة', 'Student')}</span>` : ''}</div><div class="vbs">${badges(id)}</div></div>
    <div class="acts">${own ? `<a class="btn" href="#profile-edit">${L('تعديل ملفي', 'Edit profile')}</a><a class="btn ghost" href="#cv">${L('السيرة الذكية', 'Smart CV')}</a>` : `<button class="btn" onclick="openChat('${id}')">${L('مراسلة', 'Message')}</button><button class="btn ghost" onclick="toggleFollow('${id}')">${following ? L('إلغاء المتابعة', 'Unfollow') : L('متابعة', 'Follow')}</button><button class="lnk" onclick="reportItem('profile','${id}')">${L('إبلاغ', 'Report')}</button>`}</div></div></div></section>
  <section class="band"><div class="in cols">
  <div class="main">
    <div class="card pad"><h2>${L('نبذة', 'About')}</h2><p>${esc(p.bio) || `<span class="muted">${L('لم تُضف نبذة بعد', 'No bio yet')}</span>`}</p></div>
    <div class="card pad"><div class="sh"><h2>${L('معرض الأعمال', 'Portfolio')} <span class="muted">(${works.length})</span></h2>${own ? `<a class="btn sm" href="#new-work">${L('أضف عملاً', 'Add work')}</a>` : ''}</div><div class="grid g3">${works.map(workCard).join('') || empty(L('لا أعمال منشورة بعد', 'No published works yet'))}</div></div>
    <div class="card pad"><h2>${L('الخبرات', 'Experience')}</h2>${exps.map(e => `<div class="tl"><b>${esc(e.title)}</b> — ${esc(e.org)}<div class="muted sm">${fmtDate(e.start)} – ${e.end ? fmtDate(e.end) : L('حتى الآن', 'present')}</div>${e.desc ? `<p>${esc(e.desc)}</p>` : ''}</div>`).join('') || `<p class="muted">${L('لا خبرات وظيفية بعد — تعرض الموهبة قدراتها عبر الأعمال والمهارات.', 'No job experience yet — skills and works show the talent’s ability.')}</p>`}
      <h3>${L('المؤهلات الأكاديمية', 'Education')}</h3>${edus.map(e => `<div class="tl"><b>${esc(e.degree)}</b><div class="muted sm">${esc(e.school)} · ${esc(e.year)}</div></div>`).join('') || `<p class="muted">—</p>`}
      <h3>${L('الشهادات والدورات', 'Certificates & courses')}</h3>${certs.map(({ e, c }) => `<div class="tl"><b>${esc(c ? c.title : '')}</b> <span class="vb">✓ ${L('شهادة إتمام', 'Certificate')}</span><div class="muted sm">${esc(e.certificateId)} · ${fmtDate(e.completedAt)}</div></div>`).join('') || `<p class="muted">—</p>`}</div>
    <div class="card pad"><h2>${L('المشاريع المنفذة عبر المنصة', 'Projects delivered on the platform')}</h2>${done.map(k => { const pr = Store.get('clientRequests', k.projectId); return `<div class="tl"><a href="#project-${k.projectId}"><b>${esc(pr ? pr.title : '')}</b></a><div class="muted sm">${esc(displayName(k.clientId))} · ${fmtDate(k.completedAt)}</div></div>`; }).join('') || `<p class="muted">${L('لا مشاريع مكتملة بعد', 'None yet')}</p>`}</div>
    <div class="card pad"><h2>${L('التقييمات', 'Reviews')}</h2>${revs.map(rv => `<div class="rev">${stars(rv.rating)} <b>${esc(displayName(rv.authorId))}</b><p>${esc(rv.text)}</p><span class="muted sm">${fmtDate(rv.createdAt)}</span></div>`).join('') || `<p class="muted">${L('تظهر التقييمات بعد إتمام مشاريع عبر المنصة فقط.', 'Reviews appear only after projects completed on the platform.')}</p>`}</div>
  </div>
  <aside class="side">
    <div class="card pad"><h3>${L('المهارات', 'Skills')}</h3>${p.skills.map(s => `<div class="skl"><span>${esc(skillLabel(s.id))}</span><span class="lv l${s.level}">${esc(T(SKILL_LEVELS[s.level]))}</span></div>`).join('') || '—'}</div>
    <div class="card pad"><h3>${L('تفضيلات العمل', 'Work preferences')}</h3><div class="chips">${p.workTypes.map(w => chip(lab(WORK_TYPES, w))).join('') || '—'}</div>
      ${p.relocate ? `<p class="sm">${L('مستعد للانتقال لمدينة أخرى', 'Willing to relocate')}</p>` : ''}
      <dl class="kv">${p.expectedSalary ? `<dt>${L('الراتب المتوقع', 'Expected salary')}</dt><dd class="nw">${fmtMoney(p.expectedSalary)}</dd>` : ''}${p.projectRate ? `<dt>${L('أجر المشروع يبدأ من', 'Project rate from')}</dt><dd class="nw">${fmtMoney(p.projectRate)}</dd>` : ''}</dl></div>
    <div class="card pad"><h3>${L('اللغات', 'Languages')}</h3>${p.languages.map(l => `<div class="skl"><span>${esc(l.name)}</span><span class="muted">${esc(lab(LANG_LEVELS, l.level))}</span></div>`).join('')}</div>
    <div class="card pad"><h3>${L('التواصل المهني', 'Professional contact')}</h3>${canContact(id) ? `<p class="sm">${esc(u.email)}${p.phone ? '<br>' + esc(p.phone) : ''}</p>${p.links.filter(l => /^https:\/\//.test(l.url)).map(l => `<a class="lnk" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' · ')}` : `<p class="muted sm">${p.contactVisibility === 'hidden' ? L('أخفى صاحب الملف بيانات الاتصال — استخدم المراسلة الداخلية.', 'Contact details hidden — use internal messaging.') : L('سجّل الدخول لعرض بيانات الاتصال.', 'Sign in to view contact details.')}</p>`}</div>
    ${own ? `<div class="card pad"><h3>${L('اكتمال الملف', 'Profile completeness')}</h3>${meter(cp.pct)}<ul class="sm">${cp.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
  </aside></div></section>`;
};
const meter = (pct, label) => `<div class="meter" role="img" aria-label="${pct}%"><i style="width:${pct}%"></i></div><div class="row between sm"><span>${label || ''}</span><b>${pct}%</b></div>`;
function toggleFollow(id) { const me = Auth.user(); if (!me) { go('login'); return; } const f = Store.one('follows', x => x.followerId === me.id && x.followeeId === id); if (f) Store.remove('follows', f.id); else { Store.insert('follows', { followerId: me.id, followeeId: id }); notify(Store.get('organizations', id) ? Store.get('organizations', id).ownerId : id, 'follow', me.name + L(' بدأ متابعتك', ' started following you')); } route(); }
function reportItem(kind, id) {
  if (!Auth.user()) { go('login'); return; }
  modal(`<h3>${L('إبلاغ عن محتوى', 'Report content')}</h3><form onsubmit="event.preventDefault();Store.insert('reports',{targetKind:'${kind}',targetId:'${id}',reporterId:Auth.uid,reason:this.r.value+' — '+this.d.value,status:'open'});Store.where('users',u=>u.role==='admin').forEach(a=>notify(a.id,'report',L('بلاغ جديد بانتظار المراجعة','New report awaiting review'),'admin'));audit('report','${kind}','${id}');closeModal();toast(L('شكراً، ستراجع الإدارة البلاغ','Thanks — the admin team will review it'))">
  <label>${L('السبب', 'Reason')}<select name="r">${[L('انتهاك ملكية فكرية', 'IP infringement'), L('محتوى مسيء أو مخالف', 'Offensive content'), L('انتحال شخصية أو عمل', 'Impersonation'), L('معلومات مضللة', 'Misleading info'), L('إزعاج أو إعلانات', 'Spam')].map(x => `<option>${x}</option>`).join('')}</select></label><label>${L('تفاصيل (اختياري)', 'Details (optional)')}<textarea name="d" rows="3"></textarea></label><button class="btn">${L('إرسال البلاغ', 'Submit report')}</button></form>`);
}

/* ---------- Portfolio ---------- */
VIEWS.portfolio = () => {
  const f = S.f.w = S.f.w || {};
  let list = Store.where('mediaProjects', w => w.status === 'published').filter(w => { const p = profileOf(w.userId); return !p || p.visibility !== 'private'; })
    .filter(w => (!f.cat || (CTYPES.find(c => c.id === w.type) || {}).cat === f.cat) && (!f.type || w.type === f.type) && (!f.field || w.field === f.field) && (!f.skill || (w.skills || []).includes(f.skill)) && (!f.q || matchQ(f.q, w.title, w.desc)) && (!f.qual || workQuality(w) === f.qual));
  list.sort((a, b) => f.sort === 'likes' ? (b.likes || 0) - (a.likes || 0) : b.createdAt.localeCompare(a.createdAt));
  const tab = (v, t) => `<button class="tab ${(f.cat || '') === v ? 'on' : ''}" onclick="S.f.w=Object.assign(S.f.w||{},{cat:'${v}',type:''});route()">${t}</button>`;
  return `<section class="band"><div class="in"><div class="sh"><h1>${L('معرض الأعمال الإعلامية', 'Media portfolio')}</h1><a class="btn" href="#new-work">${L('اعرض عملك', 'Add your work')}</a></div>
  <div class="tabs scroll">${tab('', L('الكل', 'All'))}${tab('read', L('مقروء', 'Written'))}${tab('visual', L('مرئي', 'Visual'))}${tab('audio', L('مسموع', 'Audio'))}</div>
  <form class="filters" oninput="setF('w',this)" onsubmit="event.preventDefault()"><input type="hidden" name="cat" value="${esc(f.cat || '')}"><input name="q" type="search" value="${esc(f.q || '')}" placeholder="${L('ابحث في الأعمال', 'Search works')}"><select name="type">${f.cat ? `<option value="">${L('كل الأنواع', 'All types')}</option>` + CONTENT[f.cat].types.map(([id, ar, en]) => `<option value="${id}" ${f.type === id ? 'selected' : ''}>${esc(L(ar, en))}</option>`).join('') : ctypeOpts(f.type, L('كل الأنواع', 'All types'))}</select><select name="field">${opts(FIELDS, f.field, L('كل المجالات', 'All fields'))}</select><select name="skill">${opts(SKILLS, f.skill, L('أي مهارة', 'Any skill'))}</select><select name="qual"><option value="">${L('أي مستوى توثيق', 'Any documentation level')}</option>${Object.entries(QUALITY).map(([k, v]) => `<option value="${k}" ${f.qual === k ? 'selected' : ''}>${esc(T(v))}</option>`).join('')}</select><select name="sort"><option value="new">${L('الأحدث', 'Newest')}</option><option value="likes" ${f.sort === 'likes' ? 'selected' : ''}>${L('الأكثر إعجاباً', 'Most liked')}</option></select></form>
  <div class="grid g4">${list.map(workCard).join('') || empty(L('لا أعمال بهذه المرشحات', 'No works for these filters'))}</div>
  <p class="note">${L('«مستوى التوثيق» يقيس اكتمال بيانات العمل وتوثيق ملكيته، لا القيمة الفنية للعمل.', '“Documentation level” measures how fully a work is documented and whether ownership is verified — not artistic merit.')}</p></div></section>`;
};
VIEWS.work = id => {
  const w = Store.get('mediaProjects', id); const me = Auth.user();
  if (!w || (w.status === 'hidden' && !(me && (me.id === w.userId || me.role === 'admin')))) return `<section class="band">${empty(L('العمل غير متاح', 'Work not available'))}</section>`;
  const ct = CTYPES.find(c => c.id === w.type) || {}; const own = me && me.id === w.userId; const q = workQuality(w);
  const liked = me && (w.likedBy || []).includes(me.id);
  const vreq = Store.one('verifications', v => v.kind === 'ownership' && v.evidence === id && v.status === 'pending');
  return `<section class="band"><div class="in cols"><div class="main"><div class="thumb big c-${ct.cat}">${workGlyph(ct.cat)}<span>${esc(ctypeLabel(w.type))}</span></div>
    <div class="card pad"><h1>${esc(w.title)} ${demoTag(w)}</h1><p>${esc(w.desc)}</p>
    <dl class="kv"><dt>${L('نوع المحتوى', 'Content type')}</dt><dd>${esc(T(CONTENT[ct.cat] || {}))} — ${esc(ctypeLabel(w.type))}</dd><dt>${L('المجال الإعلامي', 'Field')}</dt><dd>${esc(lab(FIELDS, w.field))}</dd>
    <dt>${L('دور صاحب العمل', 'Owner’s role')}</dt><dd><b>${esc(w.role)}</b></dd><dt>${L('تاريخ الإنتاج', 'Production date')}</dt><dd>${esc(w.date || '—')}</dd><dt>${L('الأدوات والتقنيات', 'Tools')}</dt><dd>${esc(w.tools || '—')}</dd>
    <dt>${L('الجهة المستفيدة', 'Beneficiary')}</dt><dd>${esc(w.beneficiary || '—')}</dd><dt>${L('العرض', 'View')}</dt><dd>${w.url && /^https:\/\//.test(w.url) ? `<a class="lnk" href="${esc(w.url)}" target="_blank" rel="noopener">${L('فتح رابط العرض', 'Open link')}</a>` : ''}${w.fileName ? ` · ${L('ملف مرفوع: ', 'Uploaded file: ')}${esc(w.fileName)}` : ''}${!w.url && !w.fileName ? '—' : ''}</dd>
    <dt>${L('المهارات المرتبطة', 'Skills')}</dt><dd><div class="chips">${(w.skills || []).map(s => chip(skillLabel(s))).join('')}</div></dd></dl>
    <div class="row gap wrap"><span class="q-${q}">${esc(T(QUALITY[q]))}</span>${w.ownership === 'verified' ? `<span class="vb">✓ ${L('ملكية موثقة', 'Ownership verified')}</span>` : `<span class="muted sm">${L('الملكية: مصرّح بها من صاحب العمل (غير موثقة)', 'Ownership: declared by poster (not verified)')}</span>`}</div></div></div>
  <aside class="side"><div class="card pad"><a class="row gap" href="#talent-${w.userId}">${avatar(w.userId, 48)}<div><b>${esc(displayName(w.userId))}</b><div class="muted sm">${esc((profileOf(w.userId) || {}).headline || '')}</div></div></a></div>
    <div class="card pad"><button class="btn wide ${liked ? '' : 'ghost'}" onclick="likeWork('${id}')">♥ ${w.likes || 0}</button>
    ${own ? `<a class="btn wide ghost" href="#new-work" onclick="S.editWork='${id}'">${L('تعديل', 'Edit')}</a><button class="btn wide ghost" onclick="Store.update('mediaProjects','${id}',{status:'${w.status === 'hidden' ? 'published' : 'hidden'}'});route()">${w.status === 'hidden' ? L('إظهار', 'Show') : L('إخفاء', 'Hide')}</button>${w.ownership !== 'verified' ? (vreq ? `<p class="muted sm">${L('طلب توثيق الملكية قيد المراجعة', 'Ownership verification pending')}</p>` : `<button class="btn wide ghost" onclick="requestVerify('ownership','${id}')">${L('طلب توثيق الملكية', 'Request ownership verification')}</button>`) : ''}<button class="lnk bad" onclick="confirmBox(L('حذف هذا العمل نهائياً؟','Delete this work permanently?'),()=>{Store.remove('mediaProjects','${id}');go('talent-${w.userId}')})">${L('حذف', 'Delete')}</button>` : `<button class="lnk" onclick="reportItem('work','${id}')">${L('إبلاغ عن انتهاك', 'Report misuse')}</button>`}
    <p class="note">${L('حقوق العمل محفوظة لصاحبه، والعرض هنا لا يمنح أي ترخيص استخدام.', 'All rights reserved by the owner; display here grants no usage licence.')}</p></div></aside></div></section>`;
};
function likeWork(id) { const me = Auth.user(); if (!me) { go('login'); return; } const w = Store.get('mediaProjects', id); const by = w.likedBy || []; const i = by.indexOf(me.id); if (i >= 0) { by.splice(i, 1); w.likes = Math.max(0, (w.likes || 1) - 1); } else { by.push(me.id); w.likes = (w.likes || 0) + 1; } Store.update('mediaProjects', id, { likedBy: by, likes: w.likes }); route(); }
function requestVerify(kind, evidence) {
  const me = Auth.user(); Store.insert('verifications', { userId: me.id, kind, status: 'pending', evidence: evidence || '', note: '' });
  Store.where('users', u => u.role === 'admin').forEach(a => notify(a.id, 'verify', L('طلب توثيق جديد: ', 'New verification request: ') + L(...VKIND[kind]), 'admin'));
  audit('verify_request', 'verifications', kind); toast(L('أُرسل طلب التوثيق للإدارة', 'Verification request sent')); route();
}

/* ---------- Jobs ---------- */
VIEWS.jobs = () => {
  const f = S.f.j = S.f.j || {}; const me = Auth.user();
  let list = Store.where('jobs', j => j.status === 'open').filter(j => (!f.kind || j.jobKind === f.kind) && (!f.city || j.city === f.city) && (!f.sp || j.specialty === f.sp) && (!f.q || matchQ(f.q, j.title, j.desc)) && (!f.rm || j.remote) && (!f.grad || j.minYears === 0));
  if (f.sort === 'match' && me && me.role === 'talent') list.sort((a, b) => scoreTalent(needOf('job', b), me.id, b.weights || W_JOB).score - scoreTalent(needOf('job', a), me.id, a.weights || W_JOB).score);
  else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<section class="band"><div class="in"><div class="sh"><h1>${L('الفرص الوظيفية الإعلامية', 'Media jobs')}</h1>${me && me.role === 'org' ? `<a class="btn" href="#new-job">${L('انشر وظيفة', 'Post a job')}</a>` : ''}</div>
  <form class="filters" oninput="setF('j',this)" onsubmit="event.preventDefault()"><input name="q" type="search" value="${esc(f.q || '')}" placeholder="${L('المسمى الوظيفي', 'Job title')}"><select name="kind">${opts(JOB_KINDS, f.kind, L('كل الأنواع', 'All types'))}</select><select name="sp">${opts(SPECIALTIES, f.sp, L('كل التخصصات', 'All specialties'))}</select><select name="city">${opts(CITIES, f.city, L('كل المدن', 'All cities'))}</select>${me && me.role === 'talent' ? `<select name="sort"><option value="new">${L('الأحدث', 'Newest')}</option><option value="match" ${f.sort === 'match' ? 'selected' : ''}>${L('الأنسب لي', 'Best match for me')}</option></select>` : ''}<label class="ck"><input type="checkbox" name="rm" value="1" ${f.rm ? 'checked' : ''}><span>${L('عن بعد', 'Remote')}</span></label><label class="ck"><input type="checkbox" name="grad" value="1" ${f.grad ? 'checked' : ''}><span>${L('لا تشترط خبرة', 'No experience needed')}</span></label></form>
  <div class="grid g3">${list.map(jobCard).join('') || empty(L('لا وظائف بهذه المرشحات', 'No jobs for these filters'))}</div></div></section>`;
};
VIEWS.job = id => {
  const j = Store.get('jobs', id); if (!j) return `<section class="band">${empty(L('الوظيفة غير موجودة', 'Job not found'))}</section>`;
  const me = Auth.user(); const o = Store.get('organizations', j.orgId); const own = me && (me.id === j.ownerId || me.role === 'admin');
  const myApp = me && Store.one('applications', a => a.jobId === id && a.userId === me.id);
  let mine = '';
  if (me && me.role === 'talent') { const m = scoreTalent(needOf('job', j), me.id, j.weights || W_JOB); mine = `<div class="card pad"><div class="row gap">${ring(m.score, 70)}<div><h3>${L('مدى تطابقك مع الوظيفة', 'Your match for this job')}</h3><p class="muted sm">${L('محسوبة من ملفك وأعمالك وفق معايير الوظيفة', 'Computed from your profile and works against this job’s criteria')}</p></div></div><details><summary>${L('لماذا هذه النسبة؟', 'Why this score?')}</summary>${breakdown(m)}</details>${m.missing.length ? `<p class="sm">${L('لرفع نسبتك: ', 'To raise it: ')}<a href="#dashboard">${L('اطلع على الدورات المقترحة', 'see suggested courses')}</a></p>` : ''}</div>`; }
  return `<section class="band"><div class="in cols"><div class="main"><div class="card pad"><div class="row gap">${avatar(j.ownerId, 56)}<div class="grow"><h1>${esc(j.title)} ${demoTag(j)}</h1><a href="#org-${j.orgId}" class="muted">${esc(o ? o.name : '')}</a> ${orgBadge(o)}</div><span class="chip ${j.status === 'open' ? 'ok' : ''}">${j.status === 'open' ? L('مفتوحة', 'Open') : L('مغلقة', 'Closed')}</span></div>
    <dl class="kv"><dt>${L('نوع الفرصة', 'Opportunity')}</dt><dd>${esc(lab(JOB_KINDS, j.jobKind))} · ${esc(lab(WORK_TYPES, j.workType))}</dd><dt>${L('موقع العمل', 'Location')}</dt><dd>${j.remote ? L('عن بعد', 'Remote') + ' · ' : ''}${esc(lab(CITIES, j.city))}</dd><dt>${L('سنوات الخبرة', 'Experience')}</dt><dd>${j.minYears ? j.minYears + '+' : L('لا يشترط', 'Not required')}</dd>
    <dt>${L('الراتب', 'Salary')}</dt><dd class="nw">${j.salaryDisclosed ? fmtMoney(j.salaryMin) + ' – ' + fmtMoney(j.salaryMax) : L('لم تُفصح عنه الجهة', 'Not disclosed')}</dd><dt>${L('آخر موعد للتقديم', 'Deadline')}</dt><dd>${fmtDate(j.deadline)}</dd><dt>${L('المؤهلات', 'Qualifications')}</dt><dd>${esc(j.qualifications)}</dd><dt>${L('الملفات المطلوبة', 'Required files')}</dt><dd>${(j.requiredFiles || []).map(x => ({ cv: L('السيرة الذاتية', 'CV'), portfolio: L('معرض الأعمال', 'Portfolio'), cover: L('خطاب تقديم', 'Cover letter') }[x])).join('، ')}</dd></dl>
    <h3>${L('الوصف', 'Description')}</h3><p>${esc(j.desc)}</p><h3>${L('المهارات المطلوبة', 'Required skills')}</h3><div class="chips">${j.skills.map(s => chip(skillLabel(s))).join('')}</div></div>
    ${own ? atsPanel(j) + matchPanel('job', id) : ''}</div>
  <aside class="side">${mine}<div class="card pad">${!me ? `<a class="btn wide" href="#login">${L('سجّل الدخول للتقديم', 'Sign in to apply')}</a>` : me.role === 'talent' ? (myApp ? `<p><b>${L('حالة طلبك: ', 'Your application: ')}</b><span class="st">${esc(lab(APP_STAGES, myApp.stage))}</span></p><p class="muted sm">${L('تاريخ التقديم ', 'Applied ')}${fmtDate(myApp.createdAt)}</p>` : j.status === 'open' ? `<button class="btn wide" onclick="applyJob('${id}')">${L('قدّم الآن', 'Apply now')}</button>` : '') : own ? `<button class="btn wide ghost" onclick="Store.update('jobs','${id}',{status:'${j.status === 'open' ? 'closed' : 'open'}'});route()">${j.status === 'open' ? L('إغلاق الوظيفة', 'Close job') : L('إعادة فتح', 'Reopen')}</button><a class="btn wide ghost" href="#new-job" onclick="S.editJob='${id}'">${L('تعديل', 'Edit')}</a>` : ''}
    <button class="lnk" onclick="reportItem('job','${id}')">${L('إبلاغ', 'Report')}</button></div></aside></div></section>`;
};
function applyJob(id) {
  const j = Store.get('jobs', id); const me = Auth.user(); const cp = completeness(me.id);
  modal(`<h3>${L('التقديم على: ', 'Apply: ')}${esc(j.title)}</h3>${cp.pct < 60 ? `<p class="warnbox">${L('ملفك مكتمل بنسبة ', 'Your profile is ')}${cp.pct}%${L('. الإكمال يرفع فرص ظهورك للجهة.', ' complete. Completing it improves your visibility.')}</p>` : ''}
  <form onsubmit="submitApp(event,'${id}')"><label>${L('خطاب التقديم', 'Cover letter')}<textarea name="cover" rows="5" required minlength="30" placeholder="${L('لماذا أنت مناسب لهذه الفرصة؟', 'Why are you a fit?')}"></textarea></label>
  <label>${L('السيرة الذاتية', 'CV')}<select name="cvmode"><option value="smart">${L('السيرة الذكية المولّدة من ملفي', 'Smart CV generated from my profile')}</option><option value="file">${L('رفع ملف', 'Upload a file')}</option></select></label><input type="file" name="cvfile" accept=".pdf,.doc,.docx">
  <label class="ck"><input type="checkbox" name="share" value="1" checked required><span>${L('أوافق على مشاركة ملفي المهني ومعرض أعمالي مع هذه الجهة لغرض التوظيف فقط', 'I consent to share my profile and portfolio with this organization for this application only')}</span></label>
  <button class="btn">${L('إرسال الطلب', 'Submit application')}</button></form>`);
}
function submitApp(e, id) {
  e.preventDefault(); const f = e.target; const me = Auth.user(); const j = Store.get('jobs', id);
  const fileName = f.cvfile.files[0] ? f.cvfile.files[0].name : '';
  const m = scoreTalent(needOf('job', j), me.id, j.weights || W_JOB);
  Store.insert('applications', { jobId: id, userId: me.id, stage: 'submitted', cover: f.cover.value, cvMode: f.cvmode.value, cvFile: fileName, matchAtApply: m.score, notes: '' });
  notify(j.ownerId, 'new_app', L('طلب توظيف جديد على: ', 'New application: ') + j.title + ' — ' + me.name + ' (' + m.score + '%)', 'job-' + id);
  audit('apply', 'jobs', id); closeModal(); toast(L('تم إرسال طلبك', 'Application sent')); route();
}
function atsPanel(j) {
  const apps = Store.where('applications', a => a.jobId === j.id).map(a => ({ a, m: scoreTalent(needOf('job', j), a.userId, j.weights || W_JOB) })).sort((x, y) => y.m.score - x.m.score);
  const f = S.f.ats || '';
  const shown = apps.filter(x => !f || x.a.stage === f);
  return `<div class="card pad"><div class="sh"><h2>${L('إدارة طلبات التوظيف', 'Applications')} <span class="muted">(${apps.length})</span></h2><button class="btn sm ghost" onclick="compareApps('${j.id}')">${L('مقارنة المحدد', 'Compare selected')}</button></div>
  <div class="tabs scroll"><button class="tab ${!f ? 'on' : ''}" onclick="S.f.ats='';route()">${L('الكل', 'All')}</button>${APP_STAGES.map(s => `<button class="tab ${f === s.id ? 'on' : ''}" onclick="S.f.ats='${s.id}';route()">${esc(T(s))} (${apps.filter(x => x.a.stage === s.id).length})</button>`).join('')}</div>
  <table class="stack"><thead><tr><th></th><th>${L('المتقدم', 'Applicant')}</th><th>${L('المطابقة', 'Match')}</th><th>${L('الخبرة', 'Exp.')}</th><th>${L('المرحلة', 'Stage')}</th><th></th></tr></thead><tbody>
  ${shown.map(({ a, m }) => { const u = Store.get('users', a.userId); return `<tr><td><input type="checkbox" class="cmp" value="${a.id}" aria-label="${L('اختيار للمقارنة', 'Select to compare')}"></td><td><a href="#talent-${u.id}"><b>${esc(u.name)}</b></a><div class="muted sm">${fmtDate(a.createdAt)}${a.cvFile ? ' · ' + esc(a.cvFile) : ''}</div></td><td>${ring(m.score, 44)}</td><td class="nw">${yearsOf(u.id)} ${L('سنة', 'yrs')}</td><td><select onchange="setStage('${a.id}',this.value)" aria-label="${L('المرحلة', 'Stage')}">${opts(APP_STAGES, a.stage)}</select></td><td><button class="btn sm ghost" onclick="viewApp('${a.id}')">${L('التفاصيل', 'Details')}</button></td></tr>`; }).join('') || `<tr><td colspan="6">${empty(L('لا طلبات في هذه المرحلة', 'No applications at this stage'))}</td></tr>`}</tbody></table></div>`;
}
function setStage(appId, stage) {
  const a = Store.update('applications', appId, { stage }); const j = Store.get('jobs', a.jobId);
  const msg = { shortlisted: L('تمت إضافتك إلى القائمة المختصرة: ', 'You were shortlisted: '), interview: L('دعوة لمقابلة: ', 'Interview invitation: '), offer: L('لديك عرض وظيفي: ', 'You have an offer: '), hired: L('تهانينا! تم قبولك في: ', 'Congratulations! Hired: '), rejected: L('تحديث على طلبك: ', 'Update on your application: ') }[stage];
  if (msg) notify(a.userId, 'app_update', msg + j.title, 'job-' + j.id);
  if (stage === 'interview') Store.insert('messages', { from: Auth.uid, to: a.userId, text: L('ندعوك لمقابلة بخصوص «', 'We’d like to invite you to an interview for “') + j.title + L('». يرجى اقتراح موعدين مناسبين.', '”. Please suggest two suitable times.'), read: false });
  audit('stage:' + stage, 'applications', appId); toast(L('تم تحديث المرحلة وإشعار المتقدم', 'Stage updated, applicant notified')); route();
}
function viewApp(appId) {
  const a = Store.get('applications', appId); const j = Store.get('jobs', a.jobId); const m = scoreTalent(needOf('job', j), a.userId, j.weights || W_JOB);
  modal(`<div class="row gap">${ring(m.score, 64)}<div><h3>${esc(displayName(a.userId))}</h3><a class="lnk" href="#talent-${a.userId}" onclick="closeModal()">${L('الملف الكامل ومعرض الأعمال', 'Full profile & portfolio')}</a></div></div><h4>${L('خطاب التقديم', 'Cover letter')}</h4><p>${esc(a.cover)}</p>${breakdown(m)}
  <label>${L('ملاحظات داخلية (لا يراها المتقدم)', 'Internal notes (private)')}<textarea id="anotes" rows="3">${esc(a.notes || '')}</textarea></label><div class="row gap"><button class="btn sm" onclick="Store.update('applications','${appId}',{notes:document.getElementById('anotes').value});toast(L('حُفظت','Saved'))">${L('حفظ الملاحظات', 'Save notes')}</button><button class="btn sm ghost" onclick="closeModal();openChat('${a.userId}')">${L('مراسلة', 'Message')}</button></div>`, true);
}
function compareApps(jobId) {
  const ids = [...document.querySelectorAll('.cmp:checked')].map(c => c.value);
  if (ids.length < 2) { toast(L('اختر متقدمين اثنين على الأقل', 'Select at least two applicants'), 'bad'); return; }
  const j = Store.get('jobs', jobId);
  const rows = ids.slice(0, 4).map(id => { const a = Store.get('applications', id); const m = scoreTalent(needOf('job', j), a.userId, j.weights || W_JOB); const p = profileOf(a.userId); return { a, m, p, r: ratingOf(a.userId) }; });
  const line = (t, fn) => `<tr><th>${t}</th>${rows.map(x => `<td>${fn(x)}</td>`).join('')}</tr>`;
  modal(`<h3>${L('مقارنة المتقدمين', 'Compare applicants')}</h3><div class="scroll"><table class="cmpt"><thead><tr><th></th>${rows.map(x => `<th>${esc(displayName(x.a.userId))}</th>`).join('')}</tr></thead><tbody>
  ${line(L('نسبة المطابقة', 'Match'), x => `<b>${x.m.score}%</b>`)}${CRITERIA.filter(c => (j.weights || W_JOB)[c.key] > 0).map(c => line(esc(T(c)), x => Math.round(x.m.parts.find(p => p.key === c.key).s * 100) + '%')).join('')}
  ${line(L('مهارات متوفرة', 'Has skills'), x => x.m.matched.map(skillLabel).map(esc).join('، ') || '—')}${line(L('مهارات ناقصة', 'Missing'), x => x.m.missing.map(skillLabel).map(esc).join('، ') || '—')}
  ${line(L('سنوات الخبرة', 'Experience'), x => yearsOf(x.a.userId))}${line(L('الأعمال المنشورة', 'Works'), x => worksOf(x.a.userId).length)}${line(L('التقييم', 'Rating'), x => x.r.n ? x.r.avg.toFixed(1) + ' (' + x.r.n + ')' : '—')}
  ${line(L('اكتمال الملف', 'Completeness'), x => completeness(x.a.userId).pct + '%')}${line(L('الراتب المتوقع', 'Expected salary'), x => fmtMoney(x.p.expectedSalary))}${line(L('المدينة', 'City'), x => esc(lab(CITIES, x.p.city)))}${line(L('المرحلة', 'Stage'), x => esc(lab(APP_STAGES, x.a.stage)))}</tbody></table></div>`, true);
}

/* ---------- Marketplace ---------- */
VIEWS.projects = () => {
  const f = S.f.p = S.f.p || {}; const me = Auth.user();
  let list = Store.where('clientRequests', p => (f.st ? p.status === f.st : !['closed'].includes(p.status))).filter(p => (!f.ct || p.contentType === f.ct) && (!f.city || p.city === f.city) && (!f.q || matchQ(f.q, p.title, p.desc)) && (!f.bmax || +p.budgetMin <= +f.bmax));
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<section class="band"><div class="in"><div class="sh"><h1>${L('سوق المشاريع الإعلامية', 'Media project marketplace')}</h1>${me && me.role !== 'talent' && me.role !== 'trainer' ? `<a class="btn" href="#new-project">${L('انشر مشروعاً', 'Post a project')}</a>` : !me ? `<a class="btn" href="#new-project">${L('اطلب خدمة إعلامية', 'Request a service')}</a>` : ''}</div>
  <div class="examples">${[L('إنتاج فيلم وثائقي', 'Documentary'), L('تصوير فعالية', 'Event shoot'), L('إنتاج بودكاست', 'Podcast'), L('حملة إعلامية', 'Media campaign'), L('هوية بصرية', 'Visual identity'), L('إعلان تجاري', 'Commercial'), L('تغطية مؤتمر', 'Conference coverage'), L('مونتاج', 'Editing'), L('تعليق صوتي', 'Voice-over')].map(x => chip(x)).join('')}</div>
  <form class="filters" oninput="setF('p',this)" onsubmit="event.preventDefault()"><input name="q" type="search" value="${esc(f.q || '')}" placeholder="${L('ابحث في المشاريع', 'Search projects')}"><select name="ct">${ctypeOpts(f.ct, L('كل أنواع المحتوى', 'All content types'))}</select><select name="city">${opts(CITIES, f.city, L('كل المدن', 'All cities'))}</select><select name="st">${opts(PROJECT_STATUS, f.st, L('كل الحالات النشطة', 'All active'))}</select><input name="bmax" type="number" min="0" step="500" value="${esc(f.bmax || '')}" placeholder="${L('ميزانية حتى…', 'Budget up to…')}"></form>
  <div class="grid g3">${list.map(projectCard).join('') || empty(L('لا مشاريع بهذه المرشحات', 'No projects for these filters'))}</div></div></section>`;
};
function statusTrack(st) { const i = PROJECT_STATUS.findIndex(s => s.id === st); return `<ol class="track">${PROJECT_STATUS.map((s, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}">${esc(T(s))}</li>`).join('')}</ol>`; }
VIEWS.project = id => {
  const p = Store.get('clientRequests', id); if (!p) return `<section class="band">${empty(L('المشروع غير موجود', 'Project not found'))}</section>`;
  const me = Auth.user(); const own = me && (me.id === p.ownerId || me.role === 'admin');
  const props = Store.where('proposals', x => x.projectId === id); const k = Store.one('contracts', c => c.projectId === id);
  const isProv = me && k && k.providerId === me.id; const myProp = me && props.find(x => x.userId === me.id);
  const open = ['new', 'receiving', 'reviewing'].includes(p.status);
  let side = '';
  if (!me) side = `<a class="btn wide" href="#login">${L('سجّل الدخول لتقديم عرض', 'Sign in to send an offer')}</a>`;
  else if (me.role === 'talent' && !own) {
    const m = scoreTalent(needOf('project', p), me.id, p.weights || W_PROJECT);
    side = `<div class="row gap">${ring(m.score, 64)}<div><b>${L('تطابقك مع المشروع', 'Your match')}</b><details><summary class="sm">${L('التفسير', 'Explain')}</summary>${breakdown(m)}</details></div></div>` + (myProp ? `<p><b>${L('عرضك: ', 'Your offer: ')}</b>${fmtMoney(myProp.price)} · ${myProp.days} ${L('يوماً', 'days')} — ${myProp.status === 'accepted' ? L('مقبول', 'Accepted') : myProp.status === 'declined' ? L('غير مختار', 'Not selected') : L('قيد المراجعة', 'Under review')}</p>` : open ? `<button class="btn wide" onclick="proposalForm('${id}')">${L('قدّم عرض سعر', 'Send an offer')}</button>` : '');
  }
  let flow = '';
  if (k && (own || isProv)) {
    const b = [];
    if (p.status === 'selected' && (own || isProv)) b.push(`<button class="btn" onclick="setPStatus('${id}','in_progress')">${L('بدء التنفيذ', 'Start work')}</button>`);
    if (p.status === 'in_progress' && isProv) b.push(`<button class="btn" onclick="setPStatus('${id}','awaiting_review')">${L('تسليم العمل للمراجعة', 'Deliver for review')}</button>`);
    if (p.status === 'awaiting_review' && own) b.push(`<button class="btn" onclick="setPStatus('${id}','completed')">${L('قبول التسليم وإتمام المشروع', 'Accept delivery & complete')}</button><button class="btn ghost" onclick="setPStatus('${id}','in_progress')">${L('طلب تعديلات', 'Request revisions')}</button>`);
    if (p.status === 'completed' && own && !Store.one('reviews', r => r.contractId === k.id && r.authorId === me.id)) b.push(`<button class="btn" onclick="reviewForm('${k.id}')">${L('قيّم مقدم الخدمة', 'Review the provider')}</button>`);
    if (p.status === 'completed' && own) b.push(`<button class="btn ghost" onclick="setPStatus('${id}','closed')">${L('إغلاق المشروع', 'Close project')}</button>`);
    flow = `<div class="card pad"><h2>${L('العقد والتنفيذ', 'Contract & delivery')}</h2><dl class="kv"><dt>${L('مقدم الخدمة', 'Provider')}</dt><dd><a href="#talent-${k.providerId}">${esc(displayName(k.providerId))}</a></dd><dt>${L('قيمة العقد', 'Amount')}</dt><dd class="nw">${fmtMoney(k.amount)}</dd><dt>${L('عمولة المنصة (10%)', 'Platform fee (10%)')}</dt><dd class="nw">${fmtMoney(k.commission)}</dd><dt>${L('حالة العقد', 'Status')}</dt><dd>${k.status === 'completed' ? L('مكتمل', 'Completed') : L('ساري', 'Active')}</dd></dl><div class="row gap wrap">${b.join('')}<button class="btn ghost" onclick="openChat('${own ? k.providerId : p.ownerId}')">${L('مراسلة', 'Message')}</button></div><p class="note">${L('المدفوعات في هذه النسخة محاكاة؛ يُحتجز المبلغ عند الربط ببوابة دفع ويُفرج عنه عند قبول التسليم.', 'Payments are simulated in this build; with a gateway, funds are held and released on accepted delivery.')}</p></div>`;
  }
  return `<section class="band"><div class="in cols"><div class="main"><div class="card pad"><span class="st st-${p.status}">${esc(lab(PROJECT_STATUS, p.status))}</span><h1>${esc(p.title)} ${demoTag(p)}</h1><p class="muted">${L('بواسطة ', 'by ')}${esc(displayName(p.ownerId))} · ${fmtDate(p.createdAt)}</p>${statusTrack(p.status)}
    <p>${esc(p.desc)}</p><dl class="kv"><dt>${L('نوع المحتوى', 'Content type')}</dt><dd>${esc(ctypeLabel(p.contentType))}</dd><dt>${L('المجال', 'Field')}</dt><dd>${esc(lab(FIELDS, p.field))}</dd><dt>${L('الميزانية', 'Budget')}</dt><dd class="nw">${fmtMoney(p.budgetMin)} – ${fmtMoney(p.budgetMax)}</dd><dt>${L('مدة التنفيذ', 'Duration')}</dt><dd>${p.durationDays} ${L('يوماً', 'days')}</dd><dt>${L('تاريخ التسليم', 'Delivery date')}</dt><dd>${fmtDate(p.deliveryDate)}</dd><dt>${L('موقع التنفيذ', 'Location')}</dt><dd>${p.remote ? L('عن بعد / ', 'Remote / ') : ''}${esc(lab(CITIES, p.city))}</dd><dt>${L('المخرجات المتوقعة', 'Deliverables')}</dt><dd>${esc(p.outputs)}</dd></dl>
    <h3>${L('المهارات المطلوبة', 'Required skills')}</h3><div class="chips">${p.skills.map(s => chip(skillLabel(s))).join('')}</div></div>
    ${flow}${own ? proposalsPanel(p, props) + (open ? matchPanel('project', id) : '') : ''}</div>
  <aside class="side"><div class="card pad">${side}${own && open ? `<button class="btn wide ghost" onclick="setPStatus('${id}','closed')">${L('إلغاء وإغلاق المشروع', 'Cancel & close')}</button>` : ''}<p class="muted sm">${props.length} ${L('عروض مقدمة', 'offers received')}</p><button class="lnk" onclick="reportItem('project','${id}')">${L('إبلاغ', 'Report')}</button></div></aside></div></section>`;
};
function proposalForm(id) {
  const me = Auth.user(); const works = worksOf(me.id);
  modal(`<h3>${L('تقديم عرض', 'Send an offer')}</h3><form onsubmit="submitProposal(event,'${id}')"><div class="g2f"><label>${L('السعر (ر.س)', 'Price (SAR)')}<input name="price" type="number" min="1" required></label><label>${L('مدة التنفيذ (أيام)', 'Duration (days)')}<input name="days" type="number" min="1" required></label></div>
  <label>${L('المقترح الفني', 'Technical proposal')}<textarea name="text" rows="5" minlength="30" required placeholder="${L('المنهجية، الفريق، مراحل التسليم…', 'Approach, team, delivery stages…')}"></textarea></label>
  <fieldset><legend>${L('إرفاق نماذج من أعمالك', 'Attach sample works')}</legend>${works.map(w => `<label class="ck"><input type="checkbox" name="works" value="${w.id}"><span>${esc(w.title)}</span></label>`).join('') || `<p class="muted sm">${L('لا أعمال في معرضك بعد', 'No works yet')}</p>`}</fieldset><button class="btn">${L('إرسال العرض', 'Send offer')}</button></form>`);
}
function submitProposal(e, id) {
  e.preventDefault(); const d = formObj(e.target); const p = Store.get('clientRequests', id);
  Store.insert('proposals', { projectId: id, userId: Auth.uid, price: +d.price, days: +d.days, text: d.text, works: d.works || [], status: 'pending' });
  if (p.status === 'new') Store.update('clientRequests', id, { status: 'receiving' });
  notify(p.ownerId, 'new_offer', L('عرض جديد على مشروعك: ', 'New offer on your project: ') + p.title, 'project-' + id);
  audit('proposal', 'clientRequests', id); closeModal(); toast(L('أُرسل عرضك', 'Offer sent')); route();
}
function proposalsPanel(p, props) {
  const rows = props.map(x => ({ x, m: scoreTalent(needOf('project', p), x.userId, p.weights || W_PROJECT), r: ratingOf(x.userId) })).sort((a, b) => b.m.score - a.m.score);
  const canPick = ['receiving', 'reviewing', 'new'].includes(p.status);
  return `<div class="card pad"><div class="sh"><h2>${L('العروض المستلمة ومقارنتها', 'Offers & comparison')} <span class="muted">(${props.length})</span></h2>${p.status === 'receiving' ? `<button class="btn sm ghost" onclick="setPStatus('${p.id}','reviewing')">${L('إيقاف الاستقبال وبدء المراجعة', 'Stop intake & review')}</button>` : ''}</div>
  ${rows.length ? `<div class="scroll"><table class="cmpt"><thead><tr><th>${L('مقدم الخدمة', 'Provider')}</th><th>${L('السعر', 'Price')}</th><th>${L('المدة', 'Days')}</th><th>${L('المطابقة', 'Match')}</th><th>${L('التقييم', 'Rating')}</th><th>${L('الأعمال المرفقة', 'Samples')}</th><th></th></tr></thead><tbody>${rows.map(({ x, m, r }) => `<tr><td><a href="#talent-${x.userId}"><b>${esc(displayName(x.userId))}</b></a><details><summary class="sm">${L('المقترح الفني', 'Proposal')}</summary><p class="sm">${esc(x.text)}</p></details></td><td class="nw num ${+x.price > +p.budgetMax ? 'badt' : ''}">${fmtMoney(x.price)}</td><td class="num">${x.days}</td><td>${ring(m.score, 44)}</td><td>${r.n ? r.avg.toFixed(1) : '—'}</td><td>${(x.works || []).map(w => { const ww = Store.get('mediaProjects', w); return ww ? `<a class="lnk sm" href="#work-${w}">${esc(ww.title)}</a>` : ''; }).join('<br>') || '—'}</td><td>${x.status === 'accepted' ? `<span class="chip ok">${L('مختار', 'Selected')}</span>` : canPick ? `<button class="btn sm" onclick="pickProposal('${x.id}')">${L('اختيار', 'Select')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty(L('لم تصل عروض بعد — راجع المرشحين المقترحين أدناه وادعهم.', 'No offers yet — invite suggested talent below.'))}</div>`;
}
function pickProposal(propId) {
  const x = Store.get('proposals', propId); const p = Store.get('clientRequests', x.projectId);
  confirmBox(L('اختيار ', 'Select ') + displayName(x.userId) + L(' بقيمة ', ' at ') + fmtMoney(x.price) + L('؟ سيُنشأ عقد وتُبلَّغ بقية العروض.', '? A contract is created and other offers are notified.'), () => {
    Store.data.proposals.filter(y => y.projectId === p.id).forEach(y => { y.status = y.id === propId ? 'accepted' : 'declined'; if (y.id !== propId) notify(y.userId, 'offer_update', L('لم يقع الاختيار على عرضك في: ', 'Your offer was not selected: ') + p.title, 'project-' + p.id); });
    Store.insert('contracts', { projectId: p.id, proposalId: propId, clientId: p.ownerId, providerId: x.userId, amount: x.price, commission: Math.round(x.price * COMMISSION.project), status: 'active' });
    Store.update('clientRequests', p.id, { status: 'selected', providerId: x.userId });
    notify(x.userId, 'offer_accepted', L('تم قبول عرضك! المشروع: ', 'Your offer was accepted! Project: ') + p.title, 'project-' + p.id);
    Store.update('aiMatches', (Store.one('aiMatches', m => m.targetId === p.id && m.userId === x.userId) || {}).id, { outcome: 'selected' });
    audit('select_provider', 'clientRequests', p.id); toast(L('تم اختيار مقدم الخدمة وإنشاء العقد', 'Provider selected, contract created')); route();
  });
}
function setPStatus(id, st) {
  const p = Store.update('clientRequests', id, { status: st }); const k = Store.one('contracts', c => c.projectId === id);
  if (k) {
    const other = Auth.uid === k.providerId ? p.ownerId : k.providerId;
    notify(other, 'project_status', L('تحديث حالة المشروع «', 'Project “') + p.title + L('»: ', '”: ') + lab(PROJECT_STATUS, st), 'project-' + id);
    if (st === 'completed') { Store.update('contracts', k.id, { status: 'completed', completedAt: nowISO() }); Store.insert('payments', { kind: 'project', payerId: p.ownerId, amount: k.amount, platformFee: k.commission, status: 'paid', simulated: true, contractId: k.id }); }
  }
  if (st === 'closed') Store.data.proposals.filter(y => y.projectId === id && y.status === 'pending').forEach(y => { y.status = 'declined'; });
  Store.save(); audit('status:' + st, 'clientRequests', id); toast(L('تم تحديث الحالة', 'Status updated')); route();
}
function reviewForm(contractId) {
  modal(`<h3>${L('تقييم مقدم الخدمة', 'Review the provider')}</h3><form onsubmit="event.preventDefault();submitReview('${contractId}',this)"><div class="rate">${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="r" id="r${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="r${n}" title="${n}">★</label>`).join('')}</div><label>${L('تعليقك', 'Your comment')}<textarea name="t" rows="4" required minlength="10"></textarea></label><button class="btn">${L('نشر التقييم', 'Publish review')}</button></form>`);
}
function submitReview(contractId, f) {
  const k = Store.get('contracts', contractId);
  Store.insert('reviews', { targetId: k.providerId, authorId: Auth.uid, contractId, rating: +f.r.value, text: f.t.value });
  notify(k.providerId, 'review', L('حصلت على تقييم جديد ', 'You received a new review ') + '★'.repeat(+f.r.value), 'talent-' + k.providerId);
  audit('review', 'contracts', contractId); closeModal(); toast(L('شكراً لتقييمك', 'Thanks for your review')); route();
}
