/* MEDIA LINK — academy, community, directory, messages, notifications, dashboards, forms, CV, privacy, admin */
'use strict';

/* ---------- Academy ---------- */
VIEWS.academy = () => {
  const f = S.f.c = S.f.c || {}; const me = Auth.user();
  const list = Store.where('courses', c => c.status === 'published').filter(c => (!f.sp || c.specialty === f.sp) && (!f.price || (f.price === 'free' ? !c.price : c.price > 0)) && (!f.q || matchQ(f.q, c.title, c.desc)) && (!f.skill || c.skills.includes(f.skill)));
  const trainers = Store.where('users', u => u.role === 'trainer');
  return `<section class="band"><div class="in"><div class="sh"><h1>${L('أكاديمية الإعلام', 'Media Academy')}</h1>${me && me.role === 'trainer' ? `<a class="btn" href="#new-course">${L('أنشئ دورة', 'Create a course')}</a>` : ''}</div>
  <p class="lead2">${L('دورات يقدمها إعلاميون وأكاديميون، بشهادات إتمام ومشاريع تطبيقية تُضاف مباشرة إلى معرض أعمالك.', 'Courses by media professionals and academics, with completion certificates and applied projects that feed your portfolio.')}</p>
  <form class="filters" oninput="setF('c',this)" onsubmit="event.preventDefault()"><input name="q" type="search" value="${esc(f.q || '')}" placeholder="${L('ابحث في الدورات', 'Search courses')}"><select name="sp">${opts(SPECIALTIES, f.sp, L('كل التخصصات', 'All specialties'))}</select><select name="skill">${opts(SKILLS, f.skill, L('أي مهارة', 'Any skill'))}</select><select name="price"><option value="">${L('مجانية ومدفوعة', 'Free & paid')}</option><option value="free" ${f.price === 'free' ? 'selected' : ''}>${L('مجانية', 'Free')}</option><option value="paid" ${f.price === 'paid' ? 'selected' : ''}>${L('مدفوعة', 'Paid')}</option></select></form>
  <div class="grid g3">${list.map(courseCard).join('') || empty(L('لا دورات بهذه المرشحات', 'No courses for these filters'))}</div>
  <h2 class="mt">${L('المدربون والخبراء', 'Trainers & experts')}</h2><div class="grid g3">${trainers.map(u => { const i = Store.one('instructors', x => x.userId === u.id) || {}; return `<a class="card" href="#trainer-${u.id}"><div class="row gap">${avatar(u.id, 48)}<div><b>${esc(u.name)}</b> ${i.verified ? `<span class="vb">✓ ${L('مدرب موثق', 'Verified')}</span>` : ''}<div class="muted sm">${Store.where('courses', c => c.trainerId === u.id && c.status === 'published').length} ${L('دورات', 'courses')}</div></div></div><p class="sm clamp2">${esc(i.bio || '')}</p></a>`; }).join('')}</div></div></section>`;
};
VIEWS.trainer = id => {
  const u = Store.get('users', id); if (!u || u.role !== 'trainer') return `<section class="band">${empty(L('المدرب غير موجود', 'Trainer not found'))}</section>`;
  const i = Store.one('instructors', x => x.userId === id) || {}; const cs = Store.where('courses', c => c.trainerId === id && c.status === 'published');
  const rs = Store.where('reviews', r => cs.some(c => c.id === r.targetId)); const avg = rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0;
  return `<section class="phead"><div class="in"><div class="row gap wrap">${avatar(id, 88)}<div class="grow"><h1>${esc(u.name)} ${demoTag(u)}</h1><p class="lead2">${esc(i.bio || '')}</p><div class="meta lg">${(i.expertise || []).map(e => `<span>${esc(lab(SPECIALTIES, e))}</span>`).join('')}${rs.length ? `<span>${stars(avg)} ${avg.toFixed(1)} (${rs.length})</span>` : ''}${i.verified ? `<span class="vb">✓ ${L('مدرب موثق', 'Verified trainer')}</span>` : ''}</div></div><div class="acts"><button class="btn" onclick="bookConsult('${id}')">${L('احجز جلسة استشارية', 'Book a consultation')}</button><button class="btn ghost" onclick="toggleFollow('${id}')">${L('متابعة', 'Follow')}</button></div></div></div></section>
  <section class="band"><div class="in"><h2>${L('دورات المدرب', 'Courses')}</h2><div class="grid g3">${cs.map(courseCard).join('') || empty(L('لا دورات منشورة', 'No published courses'))}</div></div></section>`;
};
function bookConsult(trainerId) {
  if (!Auth.user()) { go('login'); return; }
  modal(`<h3>${L('حجز جلسة استشارية مع ', 'Book a consultation with ')}${esc(displayName(trainerId))}</h3><form onsubmit="event.preventDefault();Store.insert('consultations',{trainerId:'${trainerId}',userId:Auth.uid,topic:this.t.value,date:this.d.value,status:'requested'});notify('${trainerId}','consult',L('طلب جلسة استشارية جديد','New consultation request'),'dashboard');audit('consult','users','${trainerId}');closeModal();toast(L('أُرسل الطلب للمدرب','Request sent to the trainer'))"><label>${L('موضوع الجلسة', 'Topic')}<input name="t" required></label><label>${L('الموعد المفضل', 'Preferred date')}<input name="d" type="datetime-local" required></label><button class="btn">${L('إرسال الطلب', 'Send request')}</button></form>`);
}
VIEWS.course = id => {
  const c = Store.get('courses', id); const me = Auth.user();
  if (!c || (c.status !== 'published' && !(me && (me.id === c.trainerId || me.role === 'admin')))) return `<section class="band">${empty(L('الدورة غير متاحة', 'Course not available'))}</section>`;
  const en = me && Store.one('enrollments', e => e.courseId === id && e.userId === me.id);
  const done = en ? en.done : []; const allDone = en && c.lessons.every(l => done.includes(l.id));
  const r = ratingOf(id); const revs = Store.where('reviews', x => x.targetId === id);
  const KIND = { video: L('فيديو', 'Video'), file: L('ملف ومراجع', 'Files'), project: L('مشروع تطبيقي', 'Applied project'), live: L('جلسة مباشرة', 'Live session'), quiz: L('اختبار', 'Quiz') };
  return `<section class="phead course"><div class="in"><span class="chip">${esc(lab(SPECIALTIES, c.specialty))}</span>${c.status !== 'published' ? `<span class="chip warn">${L('بانتظار مراجعة الإدارة', 'Pending admin review')}</span>` : ''}<h1>${esc(c.title)} ${demoTag(c)}</h1><p class="lead2">${esc(c.desc)}</p>
    <div class="meta lg"><a href="#trainer-${c.trainerId}">${esc(displayName(c.trainerId))}</a><span>${esc(c.level || '')}</span><span>${c.lessons.length} ${L('دروس', 'lessons')}</span>${r.n ? `<span>${stars(r.avg)} ${r.avg.toFixed(1)}</span>` : ''}${c.live ? `<span>${L('جلسة مباشرة: ', 'Live: ')}${fmtDate(c.liveDate)}</span>` : ''}</div><div class="chips">${c.skills.map(s => chip(skillLabel(s))).join('')}</div></div></section>
  <section class="band"><div class="in cols"><div class="main"><div class="card pad"><h2>${L('محتوى الدورة', 'Course content')}</h2>${en ? meter(Math.round(done.length / c.lessons.length * 100), L('تقدمك', 'Your progress')) : ''}
    <ol class="lessons">${c.lessons.map(l => `<li class="${done.includes(l.id) ? 'done' : ''}"><div class="grow"><b>${esc(l.title)}</b><div class="muted sm">${KIND[l.kind] || ''} · ${l.min} ${L('دقيقة', 'min')}</div></div>${en ? (done.includes(l.id) ? `<span class="ok">✓</span>` : `<button class="btn sm ghost" onclick="openLesson('${id}','${l.id}')">${L('ابدأ', 'Start')}</button>`) : `<span class="muted">🔒</span>`}</li>`).join('')}</ol>
    ${en && c.quiz && c.quiz.length ? `<div class="quiz"><h3>${L('الاختبار القصير', 'Short quiz')}</h3>${en.quizScore != null ? `<p>${L('نتيجتك: ', 'Your score: ')}<b>${en.quizScore}%</b> ${en.quizScore >= 70 ? '✓' : L('— يلزم 70% للاجتياز', '— 70% needed to pass')}</p>` : ''}${en.quizScore == null || en.quizScore < 70 ? `<form onsubmit="submitQuiz(event,'${id}')">${c.quiz.map((q, i) => `<fieldset><legend>${i + 1}. ${esc(q.q)}</legend>${q.o.map((o, k) => `<label class="ck"><input type="radio" name="q${i}" value="${k}" required><span>${esc(o)}</span></label>`).join('')}</fieldset>`).join('')}<button class="btn" ${allDone ? '' : 'disabled'}>${allDone ? L('تسليم الاختبار', 'Submit quiz') : L('أكمل الدروس أولاً', 'Finish lessons first')}</button></form>` : ''}</div>` : ''}
    ${en && en.certificateId ? `<div class="certmini"><b>${L('شهادة إتمام', 'Certificate of completion')}</b> · ${esc(en.certificateId)} <button class="btn sm" onclick="showCert('${en.id}')">${L('عرض الشهادة', 'View certificate')}</button></div>` : ''}</div>
    <div class="card pad"><h2>${L('تقييمات المتدربين', 'Learner reviews')}</h2>${revs.map(rv => `<div class="rev">${stars(rv.rating)} <b>${esc(displayName(rv.authorId))}</b><p>${esc(rv.text)}</p></div>`).join('') || `<p class="muted">${L('لا تقييمات بعد', 'No reviews yet')}</p>`}
    ${en && !revs.some(x => x.authorId === me.id) ? `<form class="mt" onsubmit="event.preventDefault();Store.insert('reviews',{targetId:'${id}',authorId:Auth.uid,rating:+this.r.value,text:this.t.value,kind:'course'});notify('${c.trainerId}','review',L('تقييم جديد على دورتك','New review on your course'),'course-${id}');route()"><div class="rate">${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="r" id="cr${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="cr${n}">★</label>`).join('')}</div><label>${L('قيّم الدورة والمدرب', 'Rate the course & trainer')}<textarea name="t" rows="2" required></textarea></label><button class="btn sm">${L('نشر', 'Post')}</button></form>` : ''}</div></div>
  <aside class="side"><div class="card pad"><div class="pprice">${c.price ? fmtMoney(c.price) : L('مجانية', 'Free')}</div>${!me ? `<a class="btn wide" href="#login">${L('سجّل للالتحاق', 'Sign in to enroll')}</a>` : en ? `<p class="ok">${L('أنت ملتحق بهذه الدورة', 'You are enrolled')}</p>` : me.id === c.trainerId ? `<a class="btn wide ghost" href="#dashboard">${L('إدارة الدورة', 'Manage')}</a>` : `<button class="btn wide" onclick="enroll('${id}')">${c.price ? L('التحق الآن', 'Enroll now') : L('التحق مجاناً', 'Enroll free')}</button>`}
    ${c.live ? `<p class="sm">${L('تتضمن جلسة مباشرة بتاريخ ', 'Includes a live session on ')}${fmtDate(c.liveDate)}</p>` : ''}<button class="btn wide ghost" onclick="bookConsult('${c.trainerId}')">${L('جلسة استشارية مع المدرب', 'Consult the trainer')}</button></div></aside></div></section>`;
};
function enroll(id) {
  const c = Store.get('courses', id);
  const doIt = () => { Store.insert('enrollments', { courseId: id, userId: Auth.uid, done: [], paid: c.price || 0 });
    if (c.price) Store.insert('payments', { kind: 'course', payerId: Auth.uid, amount: c.price, platformFee: Math.round(c.price * COMMISSION.course), status: 'paid', simulated: true, courseId: id });
    notify(c.trainerId, 'enroll', L('ملتحق جديد بدورتك: ', 'New learner in your course: ') + c.title, 'dashboard'); audit('enroll', 'courses', id); closeModal(); toast(L('تم الالتحاق بالدورة', 'Enrolled')); route(); };
  if (!c.price) { doIt(); return; }
  window.__enroll = doIt;
  modal(`<h3>${L('الالتحاق بدورة: ', 'Enroll: ')}${esc(c.title)}</h3><p class="pprice">${fmtMoney(c.price)}</p><p class="note">${L('وضع الدفع التجريبي: لا تُطلب بيانات بطاقة ولا تُخصم مبالغ.', 'Demo payment mode: no card details, nothing charged.')}</p><button class="btn" onclick="window.__enroll()">${L('تأكيد الدفع (تجريبي)', 'Confirm payment (demo)')}</button>`);
}
function openLesson(cid, lid) {
  const c = Store.get('courses', cid); const l = c.lessons.find(x => x.id === lid);
  const body = l.kind === 'project' ? `<p>${L('نفّذ عملاً تطبيقياً بالمهارات المكتسبة ثم أضفه إلى معرض أعمالك واذكر دورك فيه.', 'Produce an applied piece using what you learned, then add it to your portfolio with your role.')}</p><a class="btn ghost" href="#new-work" onclick="closeModal()">${L('أضف العمل إلى المعرض', 'Add to portfolio')}</a>` : `<div class="player">${workGlyph(l.kind === 'file' ? 'read' : 'visual')}<span>${L('يُرفع محتوى الدرس من لوحة المدرب (فيديو أو ملف) — هذه معاينة تجريبية.', 'Lesson media is uploaded from the trainer panel — this is a demo preview.')}</span></div>`;
  modal(`<h3>${esc(l.title)}</h3>${body}<div class="row end"><button class="btn" onclick="markLesson('${cid}','${lid}')">${L('أنهيت الدرس', 'Mark complete')}</button></div>`, true);
}
function markLesson(cid, lid) { const e = Store.one('enrollments', x => x.courseId === cid && x.userId === Auth.uid); if (!e.done.includes(lid)) e.done.push(lid); Store.save(); maybeCert(cid); closeModal(); route(); }
function submitQuiz(ev, cid) {
  ev.preventDefault(); const c = Store.get('courses', cid); const f = ev.target;
  const ok = c.quiz.filter((q, i) => +f['q' + i].value === q.a).length; const score = Math.round(ok / c.quiz.length * 100);
  const e = Store.one('enrollments', x => x.courseId === cid && x.userId === Auth.uid); e.quizScore = score; Store.save();
  toast(score >= 70 ? L('اجتزت الاختبار', 'Quiz passed') : L('لم تجتز — يمكنك المحاولة مجدداً', 'Not passed — try again'), score >= 70 ? '' : 'bad'); maybeCert(cid); route();
}
function maybeCert(cid) {
  const c = Store.get('courses', cid); const e = Store.one('enrollments', x => x.courseId === cid && x.userId === Auth.uid);
  if (e.certificateId) return; if (!c.lessons.every(l => e.done.includes(l.id))) return; if (c.quiz && c.quiz.length && !(e.quizScore >= 70)) return;
  e.certificateId = 'ML-CERT-' + new Date().getFullYear() + '-' + String(Store.where('enrollments', x => x.certificateId).length + 1).padStart(4, '0'); e.completedAt = nowISO(); Store.save();
  notify(Auth.uid, 'certificate', L('حصلت على شهادة إتمام: ', 'Certificate earned: ') + c.title, 'course-' + cid); audit('certificate', 'enrollments', e.id); toast(L('مبروك! صدرت شهادة الإتمام', 'Congratulations! Certificate issued'));
}
function showCert(eid) {
  const e = Store.get('enrollments', eid); const c = Store.get('courses', e.courseId);
  modal(`<div class="cert"><div class="brand">${LOGO}<span><b>MEDIA LINK</b><small>${L('أكاديمية الإعلام', 'Media Academy')}</small></span></div><p>${L('تشهد أكاديمية ميديا لينك بأن', 'MEDIA LINK Academy certifies that')}</p><h2>${esc(displayName(e.userId))}</h2><p>${L('أتم/ت بنجاح دورة', 'has successfully completed')}</p><h3>${esc(c.title)}</h3><p class="muted">${L('المدرب: ', 'Trainer: ')}${esc(displayName(c.trainerId))} · ${fmtDate(e.completedAt)}</p><code>${esc(e.certificateId)}</code><p class="note">${L('يمكن التحقق من الشهادة برقمها عبر الملف المهني لحاملها.', 'Verifiable by ID through the holder’s profile.')}</p></div>`, true);
}

/* ---------- Community ---------- */
const POST_KINDS = [{ id: 'achievement', ar: 'إنجاز مهني', en: 'Achievement' }, { id: 'project', ar: 'مشاركة مشروع', en: 'Project share' }, { id: 'collab', ar: 'طلب تعاون / تكوين فريق', en: 'Collaboration / team' }, { id: 'question', ar: 'سؤال', en: 'Question' }, { id: 'opportunity', ar: 'فرصة', en: 'Opportunity' }, { id: 'discussion', ar: 'نقاش', en: 'Discussion' }, { id: 'experience', ar: 'تبادل خبرة', en: 'Know-how' }];
VIEWS.community = () => {
  const me = Auth.user(); const f = S.f.cm = S.f.cm || {};
  const follows = me ? Store.where('follows', x => x.followerId === me.id).map(x => x.followeeId) : [];
  const orgOwner = id => { const o = Store.get('organizations', id); return o ? o.ownerId : id; };
  let posts = Store.where('posts', p => p.status === 'visible' && (!f.k || p.kind === f.k) && (!f.fo || follows.map(orgOwner).includes(p.authorId))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<section class="band"><div class="in narrow2"><h1>${L('مجتمع الإعلام', 'Media community')}</h1>
  ${me ? `<form class="card pad composer" onsubmit="newPost(event)"><div class="row gap">${avatar(me.id, 40)}<textarea name="text" rows="3" required minlength="5" placeholder="${L('شارك إنجازاً أو اطرح سؤالاً أو اطلب تعاوناً…', 'Share an achievement, ask, or find collaborators…')}"></textarea></div><div class="row gap between"><select name="kind">${opts(POST_KINDS, 'discussion')}</select><button class="btn">${L('نشر', 'Post')}</button></div></form>` : `<div class="card pad">${L('سجّل الدخول للمشاركة في المجتمع.', 'Sign in to take part.')} <a href="#login">${L('دخول', 'Sign in')}</a></div>`}
  <div class="tabs scroll"><button class="tab ${!f.k && !f.fo ? 'on' : ''}" onclick="S.f.cm={};route()">${L('الكل', 'All')}</button>${me ? `<button class="tab ${f.fo ? 'on' : ''}" onclick="S.f.cm={fo:1};route()">${L('من أتابعهم', 'Following')}</button>` : ''}${POST_KINDS.map(k => `<button class="tab ${f.k === k.id ? 'on' : ''}" onclick="S.f.cm={k:'${k.id}'};route()">${esc(T(k))}</button>`).join('')}</div>
  ${posts.map(postCard).join('') || empty(L('لا منشورات هنا بعد', 'No posts here yet'))}</div></section>`;
};
function postCard(p) {
  const me = Auth.user(); const liked = me && p.likes.includes(me.id); const team = p.team || [];
  return `<article class="card pad post">${demoTag(p)}<div class="row gap">${avatar(p.authorId, 44)}<div class="grow"><a href="${Store.get('users', p.authorId).role === 'talent' ? '#talent-' + p.authorId : Store.get('users', p.authorId).role === 'trainer' ? '#trainer-' + p.authorId : '#org-' + (orgOf(Store.get('users', p.authorId)) || {}).id}"><b>${esc(displayName(p.authorId))}</b></a><div class="muted sm">${esc(lab(POST_KINDS, p.kind))} · ${fmtDate(p.createdAt)}</div></div>${me && me.id !== p.authorId ? `<button class="btn sm ghost" onclick="toggleFollow('${p.authorId}')">${Store.one('follows', f => f.followerId === me.id && f.followeeId === p.authorId) ? L('تتابعه', 'Following') : L('متابعة', 'Follow')}</button>` : ''}</div>
  <p class="ptext">${esc(p.text)}</p>${p.kind === 'collab' ? `<div class="team">${L('أعضاء الفريق المنضمون: ', 'Team members joined: ')}${team.length ? team.map(id => esc(displayName(id))).join('، ') : '—'} ${me && me.id !== p.authorId && !team.includes(me.id) ? `<button class="btn sm" onclick="joinTeam('${p.id}')">${L('انضم للفريق', 'Join the team')}</button>` : ''}</div>` : ''}
  <div class="pacts"><button class="lnk ${liked ? 'on' : ''}" onclick="likePost('${p.id}')">♥ ${p.likes.length}</button><span class="muted sm">${p.comments.length} ${L('تعليقات', 'comments')}</span>${me && me.id !== p.authorId ? `<button class="lnk" onclick="openChat('${p.authorId}')">${L('مراسلة', 'Message')}</button><button class="lnk" onclick="reportItem('post','${p.id}')">${L('إبلاغ', 'Report')}</button>` : ''}${me && (me.id === p.authorId || me.role === 'admin') ? `<button class="lnk bad" onclick="Store.update('posts','${p.id}',{status:'deleted'});route()">${L('حذف', 'Delete')}</button>` : ''}</div>
  <div class="comments">${p.comments.map(c => `<div class="cm">${avatar(c.authorId, 28)}<div><b class="sm">${esc(displayName(c.authorId))}</b><p class="sm">${esc(c.text)}</p></div></div>`).join('')}${me ? `<form class="row gap" onsubmit="event.preventDefault();addComment('${p.id}',this.c.value)"><input name="c" required placeholder="${L('أضف تعليقاً…', 'Add a comment…')}"><button class="btn sm ghost">${L('رد', 'Reply')}</button></form>` : ''}</div></article>`;
}
function newPost(e) { e.preventDefault(); const f = e.target; Store.insert('posts', { authorId: Auth.uid, kind: f.kind.value, text: f.text.value.trim(), likes: [], comments: [], status: 'visible' }); Store.where('follows', x => x.followeeId === Auth.uid).forEach(x => notify(x.followerId, 'post', displayName(Auth.uid) + L(' نشر في المجتمع', ' posted in the community'), 'community')); audit('post', 'posts'); route(); }
function likePost(id) { const me = Auth.user(); if (!me) { go('login'); return; } const p = Store.get('posts', id); const i = p.likes.indexOf(me.id); if (i >= 0) p.likes.splice(i, 1); else p.likes.push(me.id); Store.save(); route(); }
function addComment(id, text) { const p = Store.get('posts', id); p.comments.push({ authorId: Auth.uid, text: text.trim(), at: nowISO() }); Store.save(); if (p.authorId !== Auth.uid) notify(p.authorId, 'comment', displayName(Auth.uid) + L(' علّق على منشورك', ' commented on your post'), 'community'); route(); }
function joinTeam(id) { const p = Store.get('posts', id); p.team = p.team || []; p.team.push(Auth.uid); Store.save(); notify(p.authorId, 'team', displayName(Auth.uid) + L(' انضم إلى فريقك', ' joined your team'), 'community'); Store.insert('messages', { from: Auth.uid, to: p.authorId, text: L('مرحباً، انضممت لفريق مشروعك المعلن في المجتمع، ويسعدني التعاون.', 'Hi, I joined the team you posted in the community — happy to collaborate.'), read: false }); toast(L('انضممت للفريق وأُبلغ صاحب المنشور', 'Joined — the author was notified')); route(); }

/* ---------- Directory ---------- */
VIEWS.directory = () => {
  const f = S.f.d = S.f.d || {};
  const list = Store.where('organizations', o => (!f.type || o.type === f.type) && (!f.city || o.city === f.city) && (!f.v || o.verified) && (!f.q || matchQ(f.q, o.name, o.about)));
  return `<section class="band"><div class="in"><h1>${L('دليل الجهات الإعلامية والعملاء', 'Directory of organizations & clients')}</h1>
  <form class="filters" oninput="setF('d',this)" onsubmit="event.preventDefault()"><input name="q" type="search" value="${esc(f.q || '')}" placeholder="${L('اسم الجهة', 'Name')}"><select name="type">${opts(ORG_TYPES, f.type, L('كل الأنواع', 'All types'))}</select><select name="city">${opts(CITIES, f.city, L('كل المدن', 'All cities'))}</select><label class="ck"><input type="checkbox" name="v" value="1" ${f.v ? 'checked' : ''}><span>${L('الموثقة فقط', 'Verified only')}</span></label></form>
  <div class="grid g3">${list.map(orgCard).join('') || empty(L('لا نتائج', 'No results'))}</div></div></section>`;
};
VIEWS.org = id => {
  const o = Store.get('organizations', id); if (!o) return `<section class="band">${empty(L('الجهة غير موجودة', 'Organization not found'))}</section>`;
  const me = Auth.user(); const own = me && me.orgId === id;
  const jobs = Store.where('jobs', j => j.orgId === id && j.status === 'open'); const projects = Store.where('clientRequests', p => p.ownerId === o.ownerId && p.status !== 'closed');
  const services = [...new Set(Store.where('clientRequests', p => p.ownerId === o.ownerId).map(p => p.contentType))];
  const r = ratingOf(o.ownerId);
  return `<section class="phead"><div class="in"><div class="row gap wrap">${avatar(o.ownerId, 88)}<div class="grow"><h1>${esc(o.name)} ${orgBadge(o)} ${demoTag(o)}</h1><p class="lead2">${esc(o.about || '')}</p><div class="meta lg"><span>${esc(lab(ORG_TYPES, o.type))}</span><span>${esc(lab(CITIES, o.city))}</span>${o.field ? `<span>${esc(lab(FIELDS, o.field))}</span>` : ''}${r.n ? `<span>${stars(r.avg)} ${L('كعميل', 'as a client')}</span>` : ''}</div>
    <p class="sm">${o.website && /^https:\/\//.test(o.website) ? `<a class="lnk" href="${esc(o.website)}" target="_blank" rel="noopener">${esc(o.website)}</a>` : ''}</p></div><div class="acts">${own ? `<a class="btn" href="#org-edit">${L('تعديل ملف الجهة', 'Edit profile')}</a>` : `<button class="btn" onclick="openChat('${o.ownerId}')">${L('تواصل', 'Contact')}</button><button class="btn ghost" onclick="toggleFollow('${id}')">${me && Store.one('follows', f => f.followerId === me.id && f.followeeId === id) ? L('تتابعها', 'Following') : L('متابعة', 'Follow')}</button>`}</div></div></div></section>
  <section class="band"><div class="in"><h2>${L('الوظائف المنشورة', 'Posted jobs')}</h2><div class="grid g3">${jobs.map(jobCard).join('') || empty(L('لا وظائف مفتوحة', 'No open jobs'))}</div>
  <h2 class="mt">${L('المشاريع المنشورة', 'Posted projects')}</h2><div class="grid g3">${projects.map(projectCard).join('') || empty(L('لا مشاريع حالية', 'No current projects'))}</div>
  <h2 class="mt">${L('الخدمات المطلوبة عادة', 'Services usually requested')}</h2><div class="chips">${services.map(s => chip(ctypeLabel(s))).join('') || '—'}</div></div></section>`;
};
VIEWS['org-edit'] = () => {
  const g = needLogin(['org', 'client']); if (g) return g; const me = Auth.user(); let o = orgOf(me);
  if (!o) { o = Store.insert('organizations', { name: me.name, type: 'private', city: '', about: '', website: '', ownerId: me.id, verified: false, isClient: me.role === 'client' }); Store.update('users', me.id, { orgId: o.id }); }
  const pend = Store.one('verifications', v => v.userId === me.id && v.kind === 'organization' && v.status === 'pending');
  return `<section class="band"><div class="in narrow"><form class="card pad" onsubmit="event.preventDefault();const d=formObj(this);if(d.website&&!/^https:\\/\\//.test(d.website)){toast(L('يجب أن يبدأ الرابط بـ https://','Link must start with https://'),'bad');return}Store.update('organizations','${o.id}',d);audit('update','organizations','${o.id}');toast(L('حُفظ ملف الجهة','Saved'));go('org-${o.id}')"><h1>${L('ملف الجهة', 'Organization profile')}</h1>
  <label>${L('اسم الجهة', 'Name')}<input name="name" value="${esc(o.name)}" required></label><div class="g2f"><label>${L('نوع الجهة', 'Type')}<select name="type">${opts(ORG_TYPES, o.type)}</select></label><label>${L('المدينة', 'City')}<select name="city">${opts(CITIES, o.city, L('اختر', 'Choose'))}</select></label></div>
  <div class="g2f"><label>${L('مجال العمل', 'Field')}<select name="field">${opts(FIELDS, o.field, L('اختر', 'Choose'))}</select></label><label>${L('الموقع الإلكتروني', 'Website')}<input name="website" type="url" value="${esc(o.website || '')}" placeholder="https://"></label></div>
  <label>${L('نبذة تعريفية', 'About')}<textarea name="about" rows="4">${esc(o.about || '')}</textarea></label><label>${L('وسائل التواصل', 'Contact channels')}<input name="contact" value="${esc(o.contact || '')}"></label><button class="btn">${L('حفظ', 'Save')}</button></form>
  <div class="card pad"><h2>${L('توثيق حساب الجهة', 'Organization verification')}</h2>${o.verified ? `<span class="vb">✓ ${L('جهة موثقة', 'Verified')}</span>` : pend ? `<p>${L('طلب التوثيق قيد المراجعة.', 'Verification under review.')}</p>` : `<p class="sm">${L('أرفق السجل التجاري أو خطاب الجهة الرسمي لتحصل على شارة التوثيق.', 'Attach a commercial registration or official letter to get the verified badge.')}</p><input type="file" id="orgdoc"><button class="btn ghost" onclick="requestVerify('organization',(document.getElementById('orgdoc').files[0]||{}).name||'')">${L('طلب التوثيق', 'Request verification')}</button>`}</div></div></section>`;
};

/* ---------- Messages & notifications ---------- */
function openChat(uid2) { if (!Auth.user()) { go('login'); return; } S.msgTo = uid2; go('messages'); }
VIEWS.messages = () => {
  const g = needLogin(); if (g) return g; const me = Auth.user();
  const mine = Store.where('messages', m => m.from === me.id || m.to === me.id);
  const peers = [...new Set(mine.map(m => (m.from === me.id ? m.to : m.from)))];
  if (S.msgTo && !peers.includes(S.msgTo)) peers.unshift(S.msgTo);
  const cur = S.msgTo || peers[0];
  const thread = mine.filter(m => m.from === cur || m.to === cur).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  thread.forEach(m => { if (m.to === me.id) m.read = true; }); Store.save();
  const last = p => mine.filter(m => m.from === p || m.to === p).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  window.__after = () => { const b = document.querySelector('.thread'); if (b) b.scrollTop = b.scrollHeight; };
  return `<section class="band"><div class="in"><h1>${L('الرسائل', 'Messages')}</h1><div class="chat card">
  <div class="peers">${peers.map(p => { const lm = last(p); const un = mine.filter(m => m.from === p && m.to === me.id && !m.read).length; return `<button class="peer ${p === cur ? 'on' : ''}" onclick="S.msgTo='${p}';route()">${avatar(p, 38)}<span class="grow"><b>${esc(displayName(p))}</b><small class="clamp1">${lm ? esc(lm.text) : L('محادثة جديدة', 'New conversation')}</small></span>${un ? `<i class="dot">${un}</i>` : ''}</button>`; }).join('') || `<p class="muted pad">${L('لا محادثات بعد', 'No conversations yet')}</p>`}</div>
  <div class="conv">${cur ? `<div class="chead">${avatar(cur, 34)} <b>${esc(displayName(cur))}</b></div><div class="thread">${thread.map(m => `<div class="msg ${m.from === me.id ? 'me' : ''}"><p>${esc(m.text)}</p><small>${fmtDate(m.createdAt)}</small></div>`).join('') || `<p class="muted pad">${L('ابدأ المحادثة', 'Start the conversation')}</p>`}</div>
  <form class="send" onsubmit="event.preventDefault();if(!this.t.value.trim())return;Store.insert('messages',{from:Auth.uid,to:'${cur}',text:this.t.value.trim(),read:false});notify('${cur}','new_message',L('رسالة جديدة من ','New message from ')+displayName(Auth.uid),'messages');S.msgTo='${cur}';route()"><input name="t" placeholder="${L('اكتب رسالتك…', 'Write a message…')}" autocomplete="off" aria-label="${L('رسالة', 'Message')}"><button class="btn">${L('إرسال', 'Send')}</button></form>` : empty(L('اختر محادثة', 'Choose a conversation'))}</div></div>
  <p class="note">${L('المراسلة الداخلية تحمي بيانات الاتصال؛ لا تُشارك أرقامك إلا عند الحاجة.', 'Internal messaging protects contact details; share numbers only when needed.')}</p></div></section>`;
};
VIEWS.notifications = () => {
  const g = needLogin(); if (g) return g; const me = Auth.user();
  const list = Store.where('notifications', n => n.userId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return `<section class="band"><div class="in narrow2"><div class="sh"><h1>${L('الإشعارات', 'Notifications')}</h1><button class="btn sm ghost" onclick="Store.data.notifications.forEach(n=>{if(n.userId===Auth.uid)n.read=true});Store.save();route()">${L('تعليم الكل كمقروء', 'Mark all read')}</button></div>
  <div class="card">${list.map(n => `<button class="notif ${n.read ? '' : 'new'}" onclick="Store.update('notifications','${n.id}',{read:true});go('${esc(n.link || 'dashboard')}')"><span class="ntype">${esc(NTYPE[n.type] ? L(...NTYPE[n.type]) : L('تنبيه', 'Alert'))}</span><span class="grow">${esc(n.text)}</span><small class="muted">${fmtDate(n.createdAt)}</small></button>`).join('') || empty(L('لا إشعارات', 'No notifications'))}</div>
  ${me.role === 'talent' ? `<p class="note">${L('تنبيهات الفرص المطابقة ', 'Match alerts are ')}${profileOf(me.id).alerts !== false ? L('مفعّلة', 'on') : L('متوقفة', 'off')} — <a href="#privacy">${L('تغيير', 'change')}</a></p>` : ''}</div></section>`;
};
const NTYPE = { match_job: ['وظيفة مناسبة', 'Job match'], match_project: ['مشروع مناسب', 'Project match'], new_offer: ['عرض جديد', 'New offer'], app_update: ['طلب توظيف', 'Application'], new_app: ['متقدم جديد', 'New applicant'], invite: ['دعوة', 'Invitation'], new_message: ['رسالة', 'Message'], new_course: ['دورة جديدة', 'New course'], deadline: ['موعد تسليم', 'Deadline'], project_status: ['حالة مشروع', 'Project status'], offer_accepted: ['قبول عرض', 'Offer accepted'], offer_update: ['عرض', 'Offer'], review: ['تقييم', 'Review'], certificate: ['شهادة', 'Certificate'], welcome: ['ترحيب', 'Welcome'], verify: ['توثيق', 'Verification'], report: ['بلاغ', 'Report'], admin: ['إدارة', 'Admin'], billing: ['اشتراك', 'Billing'], enroll: ['التحاق', 'Enrollment'], consult: ['استشارة', 'Consultation'], follow: ['متابعة', 'Follow'], post: ['مجتمع', 'Community'], comment: ['تعليق', 'Comment'], team: ['فريق', 'Team'], course_review: ['مراجعة دورة', 'Course review'] };

/* ---------- Dashboards ---------- */
VIEWS.dashboard = () => {
  const g = needLogin(); if (g) return g; const me = Auth.user();
  if (me.role === 'admin') return VIEWS.admin();
  const head = `<section class="phead slim"><div class="in"><div class="row gap">${avatar(me.id, 56)}<div><h1>${L('أهلاً، ', 'Hello, ')}${esc(me.name.split(' ')[0])}</h1><p class="muted">${esc(T(ROLES[me.role]))} · ${esc(T(PLANS.find(p => p.id === me.plan) || PLANS[0]))}</p></div></div></div></section>`;
  return head + ({ talent: dashTalent, org: dashOrg, client: dashOrg, trainer: dashTrainer }[me.role])(me);
};
function dashTalent(me) {
  const cp = completeness(me.id); const recs = recommendationsFor(me.id).slice(0, 6); const gaps = skillGaps(me.id);
  const apps = Store.where('applications', a => a.userId === me.id); const props = Store.where('proposals', x => x.userId === me.id);
  const ks = Store.where('contracts', k => k.providerId === me.id && k.status === 'active'); const ens = Store.where('enrollments', e => e.userId === me.id);
  return `<section class="band"><div class="in cols"><div class="main">
  <div class="card pad"><div class="sh"><h2>${L('فرص مقترحة لك', 'Recommended for you')}</h2><span class="muted sm">${L('مرتبة حسب نسبة المطابقة', 'Ranked by match')}</span></div>
    ${recs.map(r => `<details class="mrow"><summary>${ring(r.m.score, 50)}<div class="grow"><b>${esc(r.rec.title)}</b><div class="muted sm">${r.kind === 'job' ? L('وظيفة', 'Job') : L('مشروع', 'Project')} · ${esc(displayName(r.rec.ownerId))}</div></div><a class="btn sm ghost" href="#${r.kind}-${r.rec.id}">${L('فتح', 'Open')}</a></summary>${breakdown(r.m)}</details>`).join('') || empty(L('أكمل ملفك ومهاراتك لتظهر التوصيات', 'Complete your profile and skills to get recommendations'))}</div>
  <div class="card pad"><h2>${L('مهارات تحتاج إلى تطويرها', 'Skills to develop')}</h2><p class="muted sm">${L('مستخرجة من المهارات الناقصة في الفرص القريبة من ملفك، مع أثر تعلّمها (بمستوى متقدم) على متوسط نسبتك.', 'Drawn from skills missing in opportunities close to your profile, with the effect of learning each (at advanced level) on your average match.')}</p>
    ${gaps.map(gp => `<div class="gap"><div class="grow"><b>${esc(skillLabel(gp.sid))}</b><div class="muted sm">${L('مطلوبة في ', 'Needed in ')}${gp.n} ${L('فرص', 'opportunities')}</div></div><span class="up">+${gp.uplift}%</span><div class="gc">${gp.courses.map(c => `<a class="chip lnk" href="#course-${c.id}">${esc(c.title)}</a>`).join('') || `<span class="muted sm">${L('لا دورة متاحة بعد', 'No course yet')}</span>`}</div></div>`).join('') || `<p class="muted">${L('لا فجوات واضحة حالياً', 'No clear gaps right now')}</p>`}</div>
  <div class="card pad"><h2>${L('طلباتي وعروضي', 'My applications & offers')}</h2><table class="stack"><thead><tr><th>${L('الفرصة', 'Opportunity')}</th><th>${L('النوع', 'Type')}</th><th>${L('الحالة', 'Status')}</th><th>${L('التاريخ', 'Date')}</th></tr></thead><tbody>
    ${apps.map(a => { const j = Store.get('jobs', a.jobId); return j ? `<tr><td><a href="#job-${j.id}">${esc(j.title)}</a></td><td>${L('وظيفة', 'Job')}</td><td><span class="st">${esc(lab(APP_STAGES, a.stage))}</span></td><td>${fmtDate(a.createdAt)}</td></tr>` : ''; }).join('')}
    ${props.map(x => { const p = Store.get('clientRequests', x.projectId); return p ? `<tr><td><a href="#project-${p.id}">${esc(p.title)}</a></td><td>${L('عرض مشروع', 'Offer')}</td><td><span class="st">${x.status === 'accepted' ? L('مقبول', 'Accepted') : x.status === 'declined' ? L('غير مختار', 'Not selected') : L('قيد المراجعة', 'Pending')}</span></td><td>${fmtDate(x.createdAt)}</td></tr>` : ''; }).join('')}</tbody></table>${apps.length + props.length ? '' : empty(L('لم تتقدم على فرص بعد', 'No applications yet'), `<a class="btn sm" href="#jobs">${L('تصفح الفرص', 'Browse')}</a>`)}</div>
  ${ks.length ? `<div class="card pad"><h2>${L('مشاريع قيد التنفيذ', 'Active projects')}</h2>${ks.map(k => { const p = Store.get('clientRequests', k.projectId); return `<div class="tl"><a href="#project-${p.id}"><b>${esc(p.title)}</b></a> <span class="st st-${p.status}">${esc(lab(PROJECT_STATUS, p.status))}</span><div class="muted sm">${L('التسليم: ', 'Due: ')}${fmtDate(p.deliveryDate)} · ${fmtMoney(k.amount)}</div></div>`; }).join('')}</div>` : ''}
  </div><aside class="side">
  <div class="card pad"><h3>${L('اكتمال ملفك المهني', 'Profile completeness')}</h3>${meter(cp.pct)}<ul class="sm">${cp.missing.slice(0, 5).map(m => `<li>${esc(m)}</li>`).join('')}</ul><a class="btn wide" href="#profile-edit">${L('أكمل ملفك', 'Complete profile')}</a><a class="btn wide ghost" href="#cv">${L('السيرة الذكية', 'Smart CV')}</a></div>
  <div class="card pad"><h3>${L('أعمالي', 'My works')}</h3><p class="big">${worksOf(me.id).length}</p><a class="btn wide ghost" href="#new-work">${L('أضف عملاً', 'Add work')}</a><a class="lnk" href="#talent-${me.id}">${L('صفحتي العامة', 'My public page')}</a></div>
  <div class="card pad"><h3>${L('دوراتي', 'My courses')}</h3>${ens.map(e => { const c = Store.get('courses', e.courseId); return c ? `<a class="tl" href="#course-${c.id}"><b>${esc(c.title)}</b><div class="muted sm">${Math.round(e.done.length / c.lessons.length * 100)}% ${e.certificateId ? '· ✓ ' + L('شهادة', 'certificate') : ''}</div></a>` : ''; }).join('') || `<p class="muted sm">—</p>`}<a class="lnk" href="#academy">${L('الأكاديمية', 'Academy')}</a></div>
  </aside></div></section>`;
}
function dashOrg(me) {
  const o = orgOf(me); const jobs = Store.where('jobs', j => j.ownerId === me.id); const projects = Store.where('clientRequests', p => p.ownerId === me.id);
  return `<section class="band"><div class="in"><div class="row gap wrap">${me.role === 'org' ? `<a class="btn" href="#new-job">${L('انشر وظيفة', 'Post a job')}</a>` : ''}<a class="btn ${me.role === 'org' ? 'ghost' : ''}" href="#new-project">${L('انشر مشروعاً', 'Post a project')}</a><a class="btn ghost" href="#talents">${L('ابحث عن مواهب', 'Find talent')}</a><a class="btn ghost" href="#org-edit">${L('ملف الجهة', 'Organization profile')}</a></div>
  ${o && !o.verified ? `<p class="warnbox mt">${L('حساب الجهة غير موثق بعد. ', 'Your organization is not verified yet. ')}<a href="#org-edit">${L('اطلب التوثيق', 'Request verification')}</a></p>` : ''}
  ${me.role === 'org' ? `<h2 class="mt">${L('وظائفي', 'My jobs')}</h2><div class="card"><table class="stack"><thead><tr><th>${L('الوظيفة', 'Job')}</th><th>${L('المتقدمون', 'Applicants')}</th><th>${L('أعلى مطابقة', 'Top match')}</th><th>${L('الحالة', 'Status')}</th></tr></thead><tbody>${jobs.map(j => { const n = Store.where('applications', a => a.jobId === j.id).length; const top = runMatching('job', j, { store: false })[0]; return `<tr><td><a href="#job-${j.id}"><b>${esc(j.title)}</b></a></td><td class="num">${n}</td><td>${top ? `${top.score}% — ${esc(displayName(top.userId))}` : '—'}</td><td>${j.status === 'open' ? L('مفتوحة', 'Open') : L('مغلقة', 'Closed')}</td></tr>`; }).join('') || `<tr><td colspan="4">${empty(L('لم تنشر وظائف بعد', 'No jobs yet'))}</td></tr>`}</tbody></table></div>` : ''}
  <h2 class="mt">${L('مشاريعي', 'My projects')}</h2><div class="grid g3">${projects.map(projectCard).join('') || empty(L('لم تنشر مشاريع بعد', 'No projects yet'), `<a class="btn sm" href="#new-project">${L('انشر مشروعك الأول', 'Post your first project')}</a>`)}</div></div></section>`;
}
function dashTrainer(me) {
  const cs = Store.where('courses', c => c.trainerId === me.id); const ens = Store.where('enrollments', e => cs.some(c => c.id === e.courseId));
  const gross = ens.reduce((s, e) => s + (e.paid || 0), 0); const net = Math.round(gross * (1 - COMMISSION.course));
  const cons = Store.where('consultations', x => x.trainerId === me.id);
  return `<section class="band"><div class="in"><div class="kpis">${[[cs.length, L('دورات', 'Courses')], [ens.length, L('متدربون', 'Learners')], [ens.filter(e => e.certificateId).length, L('شهادات صادرة', 'Certificates')], [fmtMoney(net), L('صافي الإيرادات (بعد عمولة 20%)', 'Net revenue (after 20%)')]].map(([v, t]) => `<div class="kpi"><b>${v}</b><span>${t}</span></div>`).join('')}</div>
  <div class="row gap mt"><a class="btn" href="#new-course">${L('أنشئ دورة جديدة', 'Create a course')}</a><a class="btn ghost" href="#trainer-${me.id}">${L('صفحتي', 'My page')}</a></div>
  <h2 class="mt">${L('دوراتي', 'My courses')}</h2><div class="card"><table class="stack"><thead><tr><th>${L('الدورة', 'Course')}</th><th>${L('الحالة', 'Status')}</th><th>${L('المتدربون', 'Learners')}</th><th>${L('السعر', 'Price')}</th><th>${L('التقييم', 'Rating')}</th></tr></thead><tbody>${cs.map(c => { const r = ratingOf(c.id); return `<tr><td><a href="#course-${c.id}"><b>${esc(c.title)}</b></a></td><td>${c.status === 'published' ? L('منشورة', 'Published') : c.status === 'rejected' ? L('مرفوضة', 'Rejected') : L('بانتظار المراجعة', 'In review')}</td><td class="num">${ens.filter(e => e.courseId === c.id).length}</td><td class="nw">${c.price ? fmtMoney(c.price) : L('مجانية', 'Free')}</td><td>${r.n ? r.avg.toFixed(1) : '—'}</td></tr>`; }).join('') || `<tr><td colspan="5">${empty(L('لا دورات بعد', 'No courses yet'))}</td></tr>`}</tbody></table></div>
  <h2 class="mt">${L('المتدربون', 'Learners')}</h2><div class="card"><table class="stack"><thead><tr><th>${L('المتدرب', 'Learner')}</th><th>${L('الدورة', 'Course')}</th><th>${L('التقدم', 'Progress')}</th><th>${L('الشهادة', 'Certificate')}</th></tr></thead><tbody>${ens.map(e => { const c = Store.get('courses', e.courseId); return `<tr><td>${esc(displayName(e.userId))}</td><td>${esc(c.title)}</td><td class="num">${Math.round(e.done.length / c.lessons.length * 100)}%</td><td>${e.certificateId ? esc(e.certificateId) : '—'}</td></tr>`; }).join('') || `<tr><td colspan="4">—</td></tr>`}</tbody></table></div>
  <h2 class="mt">${L('طلبات الجلسات الاستشارية', 'Consultation requests')}</h2><div class="card">${cons.map(x => `<div class="tl pad"><b>${esc(displayName(x.userId))}</b> — ${esc(x.topic)} <span class="muted sm">${esc(String(x.date).replace('T', ' '))}</span> ${x.status === 'requested' ? `<button class="btn sm" onclick="Store.update('consultations','${x.id}',{status:'confirmed'});notify('${x.userId}','consult',L('تم تأكيد جلستك الاستشارية','Your consultation is confirmed'),'messages');route()">${L('تأكيد', 'Confirm')}</button>` : `<span class="chip ok">${L('مؤكدة', 'Confirmed')}</span>`}</div>`).join('') || `<p class="muted pad">—</p>`}</div></div></section>`;
}

/* ---------- Talent profile editor ---------- */
VIEWS['profile-edit'] = () => {
  const g = needLogin(['talent']); if (g) return g; const me = Auth.user(); const p = profileOf(me.id);
  const exps = Store.where('experiences', e => e.userId === me.id); const edus = Store.where('educations', e => e.userId === me.id); const cp = completeness(me.id);
  return `<section class="band"><div class="in cols"><div class="main">
  <form class="card pad" onsubmit="saveProfile(event)"><h1>${L('الملف المهني', 'Professional profile')}</h1>
    <label>${L('الاسم', 'Name')}<input name="name" value="${esc(me.name)}" required></label><label>${L('المسمى المهني', 'Headline')}<input name="headline" value="${esc(p.headline)}" placeholder="${L('مثال: مصور فيديو ومونتير', 'e.g. Videographer & editor')}"></label>
    <div class="g2f"><label>${L('التخصص الرئيسي', 'Main specialty')}<select name="specialty" required>${opts(SPECIALTIES, p.specialty, L('اختر', 'Choose'))}</select></label><label>${L('المدينة', 'City')}<select name="city">${opts(CITIES, p.city, L('اختر', 'Choose'))}</select></label></div>
    <fieldset><legend>${L('تخصصات ثانوية', 'Secondary specialties')}</legend>${checks('secondary', SPECIALTIES, p.secondary)}</fieldset>
    <label>${L('نبذة تعريفية', 'Bio')}<textarea name="bio" rows="5">${esc(p.bio)}</textarea><small class="muted">${L('تلميح: اذكر تخصصك ونوع الأعمال التي أنجزتها ونتيجة ملموسة واحدة على الأقل. ', 'Tip: mention specialty, kind of work, and at least one tangible result. ')}<a href="#cv">${L('اطلب صياغة مقترحة', 'Get a suggested draft')}</a></small></label>
    <fieldset><legend>${L('نوع العمل المفضل', 'Preferred work type')}</legend>${checks('workTypes', WORK_TYPES, p.workTypes)}</fieldset>
    <div class="g2f"><label>${L('الراتب الشهري المتوقع (ر.س)', 'Expected monthly salary (SAR)')}<input name="expectedSalary" type="number" min="0" step="500" value="${esc(p.expectedSalary || '')}"></label><label>${L('أجر المشروع يبدأ من (ر.س)', 'Project rate from (SAR)')}<input name="projectRate" type="number" min="0" step="500" value="${esc(p.projectRate || '')}"></label></div>
    <div class="g2f"><label>${L('التوفر', 'Availability')}<select name="availability"><option value="available">${L('متاح', 'Available')}</option><option value="busy" ${p.availability === 'busy' ? 'selected' : ''}>${L('مشغول حالياً', 'Busy')}</option></select></label><label>${L('الجوال (يظهر حسب إعدادات الخصوصية)', 'Phone (per privacy settings)')}<input name="phone" value="${esc(p.phone || '')}"></label></div>
    <label class="ck"><input type="checkbox" name="relocate" value="1" ${p.relocate ? 'checked' : ''}><span>${L('مستعد للانتقال لمدينة أخرى', 'Willing to relocate')}</span></label><label class="ck"><input type="checkbox" name="student" value="1" ${p.student ? 'checked' : ''}><span>${L('طالب/ة حالياً', 'Currently a student')}</span></label>
    <button class="btn">${L('حفظ', 'Save')}</button></form>
  <div class="card pad"><h2>${L('المهارات ومستواها', 'Skills & level')}</h2>${p.skills.map((s, i) => `<div class="skl"><span>${esc(skillLabel(s.id))}</span><select onchange="profileOf(Auth.uid).skills[${i}].level=+this.value;Store.save()" aria-label="${L('المستوى', 'Level')}">${[1, 2, 3].map(l => `<option value="${l}" ${s.level === l ? 'selected' : ''}>${esc(T(SKILL_LEVELS[l]))}</option>`).join('')}</select><button class="lnk bad" onclick="profileOf(Auth.uid).skills.splice(${i},1);Store.save();route()" aria-label="${L('حذف', 'Remove')}">×</button></div>`).join('')}
    <form class="row gap wrap" onsubmit="event.preventDefault();const p=profileOf(Auth.uid);if(!p.skills.some(s=>s.id===this.s.value)){p.skills.push({id:this.s.value,level:+this.l.value});Store.save()}route()"><select name="s" required>${opts(SKILLS.filter(s => !p.skills.some(x => x.id === s.id)), '', L('أضف مهارة', 'Add a skill'))}</select><select name="l">${[1, 2, 3].map(l => `<option value="${l}" ${l === 2 ? 'selected' : ''}>${esc(T(SKILL_LEVELS[l]))}</option>`).join('')}</select><button class="btn sm">${L('إضافة', 'Add')}</button></form></div>
  <div class="card pad"><h2>${L('الخبرات المهنية', 'Experience')}</h2>${exps.map(e => `<div class="tl row between"><div><b>${esc(e.title)}</b> — ${esc(e.org)}<div class="muted sm">${fmtDate(e.start)} – ${e.end ? fmtDate(e.end) : L('حتى الآن', 'present')}</div></div><button class="lnk bad" onclick="Store.remove('experiences','${e.id}');route()">${L('حذف', 'Remove')}</button></div>`).join('')}
    <form class="subform" onsubmit="event.preventDefault();const d=formObj(this);if(d.end&&d.end<d.start){toast(L('تاريخ الانتهاء قبل البداية','End before start'),'bad');return}Store.insert('experiences',{userId:Auth.uid,title:d.title,org:d.org,start:new Date(d.start).toISOString(),end:d.end?new Date(d.end).toISOString():null,desc:d.desc});route()"><div class="g2f"><input name="title" required placeholder="${L('المسمى', 'Title')}"><input name="org" required placeholder="${L('الجهة', 'Organization')}"></div><div class="g2f"><label class="sm">${L('من', 'From')}<input name="start" type="date" required></label><label class="sm">${L('إلى (اتركه فارغاً إن كان حالياً)', 'To (blank if current)')}<input name="end" type="date"></label></div><textarea name="desc" rows="2" placeholder="${L('الإنجازات والمهام (اذكر أرقاماً إن أمكن)', 'Achievements (use numbers where possible)')}"></textarea><button class="btn sm">${L('إضافة خبرة', 'Add experience')}</button></form></div>
  <div class="card pad"><h2>${L('المؤهلات الأكاديمية', 'Education')}</h2>${edus.map(e => `<div class="tl row between"><div><b>${esc(e.degree)}</b><div class="muted sm">${esc(e.school)} · ${esc(e.year)}</div></div><button class="lnk bad" onclick="Store.remove('educations','${e.id}');route()">${L('حذف', 'Remove')}</button></div>`).join('')}
    <form class="subform" onsubmit="event.preventDefault();const d=formObj(this);Store.insert('educations',{userId:Auth.uid,degree:d.degree,school:d.school,year:d.year});route()"><div class="g2f"><input name="degree" required placeholder="${L('الدرجة والتخصص', 'Degree')}"><input name="school" required placeholder="${L('الجامعة / المعهد', 'Institution')}"></div><input name="year" type="number" min="1970" max="2035" required placeholder="${L('سنة التخرج (أو المتوقعة)', 'Graduation year (or expected)')}"><button class="btn sm">${L('إضافة مؤهل', 'Add education')}</button></form></div>
  <div class="card pad"><h2>${L('اللغات', 'Languages')}</h2>${p.languages.map((l, i) => `<div class="skl"><span>${esc(l.name)}</span><span class="muted">${esc(lab(LANG_LEVELS, l.level))}</span><button class="lnk bad" onclick="profileOf(Auth.uid).languages.splice(${i},1);Store.save();route()">×</button></div>`).join('')}
    <form class="row gap wrap" onsubmit="event.preventDefault();profileOf(Auth.uid).languages.push({name:this.n.value.trim(),level:this.l.value});Store.save();route()"><input name="n" required placeholder="${L('اللغة', 'Language')}"><select name="l">${opts(LANG_LEVELS, 'good')}</select><button class="btn sm">${L('إضافة', 'Add')}</button></form></div>
  <div class="card pad"><h2>${L('روابط الحسابات المهنية', 'Professional links')}</h2>${p.links.map((l, i) => `<div class="skl"><span>${esc(l.label)}</span><span class="muted sm clamp1">${esc(l.url)}</span><button class="lnk bad" onclick="profileOf(Auth.uid).links.splice(${i},1);Store.save();route()">×</button></div>`).join('')}
    <form class="row gap wrap" onsubmit="event.preventDefault();if(!/^https:\\/\\//.test(this.u.value)){toast(L('يجب أن يبدأ الرابط بـ https://','Link must start with https://'),'bad');return}profileOf(Auth.uid).links.push({label:this.n.value.trim(),url:this.u.value.trim()});Store.save();route()"><input name="n" required placeholder="${L('المنصة (LinkedIn، Behance، Vimeo…)', 'Platform')}"><input name="u" type="url" required placeholder="https://"><button class="btn sm">${L('إضافة', 'Add')}</button></form></div>
  </div><aside class="side"><div class="card pad sticky"><h3>${L('اكتمال الملف', 'Completeness')}</h3>${meter(cp.pct)}<ul class="sm">${cp.missing.map(m => `<li>${esc(m)}</li>`).join('')}</ul><a class="btn wide ghost" href="#privacy">${L('الخصوصية والتوثيق', 'Privacy & verification')}</a><a class="btn wide ghost" href="#talent-${me.id}">${L('معاينة صفحتي', 'Preview my page')}</a></div></aside></div></section>`;
};
function saveProfile(e) {
  e.preventDefault(); const d = formObj(e.target); const me = Auth.user();
  Store.update('users', me.id, { name: d.name.trim() });
  Store.update('profiles', profileOf(me.id).id, { headline: d.headline, specialty: d.specialty, city: d.city, secondary: d.secondary.filter(x => x !== d.specialty), bio: d.bio, workTypes: d.workTypes, expectedSalary: +d.expectedSalary || null, projectRate: +d.projectRate || null, availability: d.availability, phone: d.phone, relocate: d.relocate === '1', student: d.student === '1' });
  audit('update', 'profiles', me.id); toast(L('حُفظ الملف — ستتحدث توصياتك تلقائياً', 'Saved — recommendations update automatically')); route();
}

/* ---------- Add / edit portfolio work ---------- */
VIEWS['new-work'] = () => {
  const g = needLogin(['talent'], L('سجّل كموهبة إعلامية لتعرض أعمالك', 'Sign in as a talent to show your work')); if (g) return g;
  const w = S.editWork ? Store.get('mediaProjects', S.editWork) : null; const v = w || {};
  return `<section class="band"><div class="in narrow"><form class="card pad" onsubmit="saveWork(event)"><h1>${w ? L('تعديل العمل', 'Edit work') : L('أضف عملاً إلى معرضك', 'Add a work to your portfolio')}</h1>
  <label>${L('عنوان المشروع', 'Title')}<input name="title" required value="${esc(v.title || '')}"></label><label>${L('وصف المشروع', 'Description')}<textarea name="desc" rows="4" required>${esc(v.desc || '')}</textarea></label>
  <div class="g2f"><label>${L('نوع المحتوى', 'Content type')}<select name="type" required>${ctypeOpts(v.type, L('اختر', 'Choose'))}</select></label><label>${L('المجال الإعلامي', 'Field')}<select name="field" required>${opts(FIELDS, v.field, L('اختر', 'Choose'))}</select></label></div>
  <label>${L('دورك في المشروع (إلزامي)', 'Your role in the project (required)')}<input name="role" required value="${esc(v.role || '')}" placeholder="${L('مثال: تصوير ومونتاج، كتابة السيناريو، تعليق صوتي…', 'e.g. camera & editing, script, voice-over…')}"></label>
  <div class="g2f"><label>${L('تاريخ الإنتاج', 'Production date')}<input name="date" type="date" value="${esc(v.date || '')}"></label><label>${L('الجهة المستفيدة (إن وجدت)', 'Beneficiary (if any)')}<input name="beneficiary" value="${esc(v.beneficiary || '')}"></label></div>
  <label>${L('الأدوات والتقنيات المستخدمة', 'Tools & techniques')}<input name="tools" value="${esc(v.tools || '')}"></label>
  <div class="g2f"><label>${L('رابط العرض', 'View link')}<input name="url" type="url" value="${esc(v.url || '')}" placeholder="https://"></label><label>${L('أو ارفع ملفاً', 'Or upload a file')}<input name="file" type="file" accept="image/*,video/*,audio/*,.pdf"></label></div>
  <fieldset><legend>${L('المهارات المرتبطة بالمشروع', 'Related skills')}</legend>${checks('skills', SKILLS, v.skills, true)}</fieldset>
  <label class="ck"><input type="checkbox" name="decl" value="1" required ${w ? 'checked' : ''}><span>${L('أقر بأن لي دوراً فعلياً في هذا العمل كما وصفته، وأن نشره هنا لا ينتهك حقوق أي طرف. أفهم أن النشر لا يُعد إثباتاً للملكية.', 'I confirm I had the role described, and publishing it here infringes no one’s rights. I understand publishing is not proof of ownership.')}</span></label>
  <p class="note">${L('في هذه النسخة يُحفظ اسم الملف فقط؛ التخزين السحابي للصور والفيديو يُربط عند النشر على الخادم.', 'In this build only the file name is stored; cloud media storage connects with the server deployment.')}</p>
  <div class="row gap"><button class="btn">${w ? L('حفظ', 'Save') : L('نشر العمل', 'Publish work')}</button>${w ? `<button type="button" class="btn ghost" onclick="S.editWork=null;go('work-${w.id}')">${L('إلغاء', 'Cancel')}</button>` : ''}</div></form></div></section>`;
};
function saveWork(e) {
  e.preventDefault(); const f = e.target; const d = formObj(f);
  if (d.url && !/^https:\/\//.test(d.url)) { toast(L('يجب أن يبدأ الرابط بـ https://', 'Link must start with https://'), 'bad'); return; }
  const rec = { title: d.title.trim(), desc: d.desc.trim(), type: d.type, field: d.field, role: d.role.trim(), date: d.date, beneficiary: d.beneficiary, tools: d.tools, url: d.url, skills: d.skills };
  if (f.file.files[0]) rec.fileName = f.file.files[0].name;
  let id;
  if (S.editWork) { id = S.editWork; Store.update('mediaProjects', id, rec); S.editWork = null; }
  else { const pf = Store.one('portfolios', x => x.userId === Auth.uid); id = Store.insert('mediaProjects', Object.assign(rec, { userId: Auth.uid, portfolioId: pf ? pf.id : null, ownership: 'declared', status: 'published', likes: 0 })).id;
    Store.where('follows', x => x.followeeId === Auth.uid).forEach(x => notify(x.followerId, 'post', displayName(Auth.uid) + L(' أضاف عملاً جديداً', ' added a new work'), 'work-' + id)); }
  audit('save', 'mediaProjects', id); toast(L('نُشر العمل في معرضك', 'Published to your portfolio')); go('work-' + id);
}

/* ---------- Post a job ---------- */
VIEWS['new-job'] = () => {
  const g = needLogin(['org', 'admin'], L('سجّل كجهة إعلامية لنشر الوظائف', 'Sign in as an organization to post jobs')); if (g) return g;
  const me = Auth.user(); const j = S.editJob ? Store.get('jobs', S.editJob) : null; const v = j || { requiredFiles: ['cv', 'portfolio'], skills: [] };
  const limit = !j && me.plan === 'org_free' && Store.where('jobs', x => x.ownerId === me.id && x.status === 'open').length >= 1;
  if (limit) return `<section class="band"><div class="in narrow"><div class="gate"><h2>${L('الباقة المجانية تتيح وظيفة نشطة واحدة', 'The free plan allows one active job')}</h2><p>${L('أغلق وظيفة قائمة أو رقِّ الباقة لنشر وظائف غير محدودة.', 'Close an existing job or upgrade for unlimited jobs.')}</p><div class="row gap"><a class="btn" href="#pricing">${L('الباقات', 'Plans')}</a><a class="btn ghost" href="#dashboard">${L('وظائفي', 'My jobs')}</a></div></div></div></section>`;
  return `<section class="band"><div class="in narrow"><form class="card pad" onsubmit="saveJob(event)"><h1>${j ? L('تعديل الوظيفة', 'Edit job') : L('نشر وظيفة إعلامية', 'Post a media job')}</h1>
  <label>${L('المسمى الوظيفي', 'Job title')}<input name="title" required value="${esc(v.title || '')}"></label>
  <div class="g2f"><label>${L('نوع الفرصة', 'Opportunity type')}<select name="jobKind">${opts(JOB_KINDS, v.jobKind)}</select></label><label>${L('نوع التوظيف', 'Employment type')}<select name="workType">${opts(WORK_TYPES, v.workType)}</select></label></div>
  <div class="g2f"><label>${L('التخصص', 'Specialty')}<select name="specialty" required>${opts(SPECIALTIES, v.specialty, L('اختر', 'Choose'))}</select></label><label>${L('سنوات الخبرة المطلوبة', 'Years of experience')}<input name="minYears" type="number" min="0" max="30" value="${esc(v.minYears ?? 0)}"></label></div>
  <label>${L('وصف الوظيفة', 'Description')}<textarea name="desc" rows="5" required>${esc(v.desc || '')}</textarea></label><label>${L('المؤهلات المطلوبة', 'Qualifications')}<input name="qualifications" value="${esc(v.qualifications || '')}"></label>
  <fieldset><legend>${L('المهارات المطلوبة', 'Required skills')}</legend>${checks('skills', SKILLS, v.skills, true)}</fieldset>
  <div class="g2f"><label>${L('موقع العمل', 'Location')}<select name="city" required>${opts(CITIES, v.city, L('اختر', 'Choose'))}</select></label><label class="ck mtl"><input type="checkbox" name="remote" value="1" ${v.remote ? 'checked' : ''}><span>${L('يمكن العمل عن بعد', 'Remote possible')}</span></label></div>
  <div class="g3f"><label>${L('الراتب من', 'Salary from')}<input name="salaryMin" type="number" min="0" step="500" value="${esc(v.salaryMin || '')}"></label><label>${L('إلى', 'to')}<input name="salaryMax" type="number" min="0" step="500" value="${esc(v.salaryMax || '')}"></label><label class="ck mtl"><input type="checkbox" name="salaryDisclosed" value="1" ${v.salaryDisclosed ? 'checked' : ''}><span>${L('إظهار الراتب', 'Show salary')}</span></label></div>
  <div class="g2f"><label>${L('آخر موعد للتقديم', 'Deadline')}<input name="deadline" type="date" required value="${esc((v.deadline || daysFrom(21)).slice(0, 10))}"></label><fieldset><legend>${L('الملفات المطلوبة', 'Required files')}</legend>${checks('requiredFiles', [{ id: 'cv', ar: 'السيرة الذاتية', en: 'CV' }, { id: 'portfolio', ar: 'معرض الأعمال', en: 'Portfolio' }, { id: 'cover', ar: 'خطاب تقديم', en: 'Cover letter' }], v.requiredFiles)}</fieldset></div>
  <button class="btn">${j ? L('حفظ', 'Save') : L('نشر وتحليل بالذكاء الاصطناعي', 'Publish & analyse')}</button></form></div></section>`;
};
function saveJob(e) {
  e.preventDefault(); const d = formObj(e.target); const me = Auth.user();
  if (!d.skills.length) { toast(L('اختر مهارة واحدة على الأقل', 'Pick at least one skill'), 'bad'); return; }
  if (d.salaryMin && d.salaryMax && +d.salaryMax < +d.salaryMin) { toast(L('الحد الأعلى للراتب أقل من الأدنى', 'Max salary below min'), 'bad'); return; }
  const rec = { title: d.title.trim(), jobKind: d.jobKind, workType: d.workType, specialty: d.specialty, minYears: +d.minYears || 0, desc: d.desc, qualifications: d.qualifications, skills: d.skills, city: d.city, remote: d.remote === '1', salaryMin: +d.salaryMin || 0, salaryMax: +d.salaryMax || 0, salaryDisclosed: d.salaryDisclosed === '1', deadline: new Date(d.deadline).toISOString(), requiredFiles: d.requiredFiles };
  let j; if (S.editJob) { j = Store.update('jobs', S.editJob, rec); S.editJob = null; runMatching('job', j); toast(L('حُفظت الوظيفة', 'Saved')); go('job-' + j.id); return; }
  j = Store.insert('jobs', Object.assign(rec, { ownerId: me.id, orgId: me.orgId, status: 'open', weights: null }));
  audit('publish', 'jobs', j.id); afterPublish('job', j);
}
function afterPublish(kind, rec) {
  const res = publishMatchAlerts(kind, rec); const n = res.filter(r => r.score >= 70).length;
  window.__after = () => modal(`<h2>${L('نُشر بنجاح — نتيجة التحليل', 'Published — analysis result')}</h2><dl class="kv">${analyzeNeed(kind, rec).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><h3>${L('أفضل المرشحين الآن', 'Top candidates now')}</h3>${res.slice(0, 3).map(m => `<div class="row gap">${ring(m.score, 44)}<b>${esc(displayName(m.userId))}</b></div>`).join('') || `<p class="muted">—</p>`}<p>${L('أُرسل تنبيه إلى ', 'Alerts sent to ')}<b>${n}</b>${L(' موهبة بنسبة مطابقة 70% فأكثر.', ' talents matching 70%+.')}</p><button class="btn" onclick="closeModal()">${L('عرض التفاصيل والمطابقة', 'See details & matching')}</button>`, true);
  go((kind === 'job' ? 'job-' : 'project-') + rec.id);
}

/* ---------- Post a project ---------- */
VIEWS['new-project'] = () => {
  const g = needLogin(['client', 'org', 'admin'], L('سجّل كعميل أو جهة لطلب خدمة إعلامية', 'Sign in as a client or organization to request a service')); if (g) return g;
  return `<section class="band"><div class="in narrow"><form class="card pad" onsubmit="saveProject(event)"><h1>${L('اطلب خدمة إعلامية', 'Request a media service')}</h1>
  <label>${L('عنوان المشروع', 'Project title')}<input name="title" required placeholder="${L('مثال: إنتاج فيديو تعريفي لجهة حكومية', 'e.g. Explainer video for a public entity')}"></label>
  <div class="g2f"><label>${L('نوع المحتوى المطلوب', 'Content type')}<select name="contentType" required>${ctypeOpts('', L('اختر', 'Choose'))}</select></label><label>${L('التخصص الأقرب', 'Closest specialty')}<select name="specialty" required>${opts(SPECIALTIES, '', L('اختر', 'Choose'))}</select></label></div>
  <label>${L('وصف المشروع', 'Description')}<textarea name="desc" rows="5" required minlength="30"></textarea></label><label>${L('المخرجات المتوقعة', 'Expected deliverables')}<input name="outputs" required></label>
  <div class="g2f"><label>${L('المجال', 'Field')}<select name="field">${opts(FIELDS, '', L('اختر', 'Choose'))}</select></label><label>${L('موقع التنفيذ', 'Location')}<select name="city" required>${opts(CITIES, '', L('اختر', 'Choose'))}</select></label></div>
  <label class="ck"><input type="checkbox" name="remote" value="1"><span>${L('يمكن التنفيذ عن بعد', 'Can be done remotely')}</span></label>
  <div class="g3f"><label>${L('الميزانية من (ر.س)', 'Budget from (SAR)')}<input name="budgetMin" type="number" min="0" step="100" required></label><label>${L('إلى', 'to')}<input name="budgetMax" type="number" min="0" step="100" required></label><label>${L('مدة التنفيذ (أيام)', 'Duration (days)')}<input name="durationDays" type="number" min="1" required></label></div>
  <label>${L('تاريخ التسليم', 'Delivery date')}<input name="deliveryDate" type="date" required></label>
  <fieldset><legend>${L('المهارات المطلوبة', 'Required skills')}</legend>${checks('skills', SKILLS, [], true)}</fieldset>
  <button class="btn">${L('نشر المشروع', 'Publish project')}</button></form></div></section>`;
};
function saveProject(e) {
  e.preventDefault(); const d = formObj(e.target);
  if (!d.skills.length) { toast(L('اختر مهارة واحدة على الأقل', 'Pick at least one skill'), 'bad'); return; }
  if (+d.budgetMax < +d.budgetMin) { toast(L('الحد الأعلى للميزانية أقل من الأدنى', 'Max budget below min'), 'bad'); return; }
  const p = Store.insert('clientRequests', { ownerId: Auth.uid, title: d.title.trim(), contentType: d.contentType, specialty: d.specialty, desc: d.desc, outputs: d.outputs, field: d.field, city: d.city, remote: d.remote === '1', budgetMin: +d.budgetMin, budgetMax: +d.budgetMax, durationDays: +d.durationDays, deliveryDate: new Date(d.deliveryDate).toISOString(), skills: d.skills, status: 'new', weights: null });
  audit('publish', 'clientRequests', p.id); afterPublish('project', p);
}

/* ---------- Create course ---------- */
VIEWS['new-course'] = () => {
  const g = needLogin(['trainer'], L('سجّل كمدرب لإنشاء الدورات', 'Sign in as a trainer to create courses')); if (g) return g;
  return `<section class="band"><div class="in narrow"><form class="card pad" onsubmit="saveCourse(event)"><h1>${L('إنشاء دورة تدريبية', 'Create a course')}</h1>
  <label>${L('عنوان الدورة', 'Title')}<input name="title" required></label><label>${L('وصف الدورة', 'Description')}<textarea name="desc" rows="4" required></textarea></label>
  <div class="g3f"><label>${L('التخصص', 'Specialty')}<select name="specialty" required>${opts(SPECIALTIES, '', L('اختر', 'Choose'))}</select></label><label>${L('المستوى', 'Level')}<select name="level"><option>${L('مبتدئ', 'Beginner')}</option><option>${L('متوسط', 'Intermediate')}</option><option>${L('متقدم', 'Advanced')}</option></select></label><label>${L('السعر (0 = مجانية)', 'Price (0 = free)')}<input name="price" type="number" min="0" step="10" value="0"></label></div>
  <fieldset><legend>${L('المهارات التي تطورها الدورة', 'Skills this course builds')}</legend>${checks('skills', SKILLS, [], true)}</fieldset>
  <label>${L('الدروس — سطر لكل درس بالصيغة: النوع | العنوان | الدقائق', 'Lessons — one per line: type | title | minutes')}<textarea name="lessons" rows="5" required>${L('video | مدخل الدورة | 10\nvideo | الأساسيات | 25\nfile | ملف المراجع | 10\nproject | مشروع تطبيقي | 60', 'video | Introduction | 10\nvideo | Fundamentals | 25\nfile | Reference pack | 10\nproject | Applied project | 60')}</textarea><small class="muted">${L('الأنواع: video، file، project، live', 'Types: video, file, project, live')}</small></label>
  <fieldset><legend>${L('سؤال اختبار (اختياري)', 'Quiz question (optional)')}</legend><input name="qq" placeholder="${L('السؤال', 'Question')}"><div class="g3f"><input name="qa" placeholder="${L('الإجابة الصحيحة', 'Correct answer')}"><input name="qb" placeholder="${L('خيار خاطئ', 'Wrong option')}"><input name="qc" placeholder="${L('خيار خاطئ', 'Wrong option')}"></div></fieldset>
  <div class="g2f"><label class="ck mtl"><input type="checkbox" name="live" value="1"><span>${L('تتضمن جلسة مباشرة', 'Includes a live session')}</span></label><label>${L('موعد الجلسة', 'Session date')}<input name="liveDate" type="date"></label></div>
  <p class="note">${L('تُراجع الدورة من الإدارة قبل نشرها.', 'The course is reviewed by admin before publishing.')}</p><button class="btn">${L('إرسال للمراجعة', 'Submit for review')}</button></form></div></section>`;
};
function saveCourse(e) {
  e.preventDefault(); const d = formObj(e.target);
  const lessons = d.lessons.split('\n').map(x => x.split('|').map(s => s.trim())).filter(x => x[1]).map((x, i) => ({ id: 'l' + (i + 1), kind: ['video', 'file', 'project', 'live'].includes(x[0]) ? x[0] : 'video', title: x[1], min: +x[2] || 10 }));
  if (!lessons.length) { toast(L('أضف درساً واحداً على الأقل', 'Add at least one lesson'), 'bad'); return; }
  const quiz = d.qq && d.qa && d.qb ? [{ q: d.qq, o: [d.qa, d.qb, d.qc].filter(Boolean), a: 0 }] : [];
  const c = Store.insert('courses', { trainerId: Auth.uid, title: d.title, desc: d.desc, specialty: d.specialty, level: d.level, price: +d.price || 0, skills: d.skills, lessons, quiz, live: d.live === '1', liveDate: d.liveDate ? new Date(d.liveDate).toISOString() : null, status: 'pending' });
  Store.where('users', u => u.role === 'admin').forEach(a => notify(a.id, 'course_review', L('دورة جديدة بانتظار المراجعة: ', 'New course awaiting review: ') + c.title, 'admin'));
  audit('create', 'courses', c.id); toast(L('أُرسلت الدورة للمراجعة', 'Sent for review')); go('course-' + c.id);
}

/* ---------- Smart CV ---------- */
function cvSuggestions(id) {
  const p = profileOf(id); const exps = Store.where('experiences', e => e.userId === id); const out = [];
  const weak = ['ساعدت', 'شاركت', 'عملت على', 'كنت مسؤول']; const strong = { 'ساعدت': 'أسهمت في / دعمت', 'شاركت': 'أنتجت / نفّذت', 'عملت على': 'طوّرت / أنجزت', 'كنت مسؤول': 'أدرت / قدت' };
  if (!p.headline) out.push(L('أضف مسمى مهنياً واضحاً يجمع تخصصك ومستواك، مثل «مصور فيديو ومونتير».', 'Add a clear headline combining specialty and level.'));
  if ((p.bio || '').length < 120) out.push(L('النبذة قصيرة (' + (p.bio || '').length + ' حرفاً). اجعلها 3–4 جمل: من أنت، ماذا تنتج، لمن، ونتيجة واحدة ملموسة.', 'Bio is short. Aim for 3–4 sentences: who you are, what you make, for whom, one tangible result.'));
  if (p.bio && !/\d/.test(p.bio)) out.push(L('لا توجد أرقام في النبذة. أضف مؤشراً قابلاً للقياس (عدد الحلقات، المشاهدات، المشاريع).', 'No numbers in your bio. Add a measurable indicator (episodes, views, projects).'));
  weak.forEach(w => { if ((p.bio || '').includes(w) || exps.some(e => (e.desc || '').includes(w))) out.push(L('استبدل الفعل «' + w + '» بفعل أقوى يبيّن دورك: ' + strong[w] + '.', 'Replace weak verbs with stronger ones that show your role.')); });
  if (exps.some(e => !e.desc)) out.push(L('بعض الخبرات بلا وصف. أضف إنجازين لكل خبرة.', 'Some roles have no description. Add two achievements each.'));
  if (p.skills.length < 5) out.push(L('أضف مهارات أكثر (5 على الأقل) مع تحديد مستواها بصدق.', 'Add more skills (5+) with honest levels.'));
  if (worksOf(id).length < 3) out.push(L('أضف 3 أعمال على الأقل في المعرض مع تحديد دورك في كل منها.', 'Add at least 3 portfolio works with your role.'));
  if (p.languages.length < 2) out.push(L('أضف لغة ثانية ومستواها — كثير من الجهات تطلب الإنجليزية.', 'Add a second language — many organizations ask for English.'));
  return out;
}
function bioDraft(id) {
  const p = profileOf(id); const u = Store.get('users', id); const yrs = yearsOf(id); const top = p.skills.slice().sort((a, b) => b.level - a.level).slice(0, 3).map(s => skillLabel(s.id));
  const ws = worksOf(id); const fields = [...new Set(ws.map(w => lab(FIELDS, w.field)))].slice(0, 2);
  return `${p.headline || lab(SPECIALTIES, p.specialty)}${yrs >= 1 ? ` بخبرة ${yrs} سنوات` : p.student ? ' (طالب/ة إعلام)' : ' حديث/ة التخرج'}${p.city ? ` في ${lab(CITIES, p.city)}` : ''}. أتقن ${top.join('، ') || 'مهارات التخصص'}${ws.length ? `، وأنجزت ${ws.length} أعمال منشورة${fields.length ? ` في مجالات ${fields.join(' و')}` : ''}، منها «${ws[0].title}»` : ''}. أبحث عن فرص ${p.workTypes.map(w => lab(WORK_TYPES, w)).slice(0, 2).join(' أو ') || 'مهنية'} أضيف فيها قيمة ملموسة لفريق العمل.`;
}
VIEWS.cv = () => {
  const g = needLogin(['talent']); if (g) return g; const me = Auth.user(); const p = profileOf(me.id);
  const exps = Store.where('experiences', e => e.userId === me.id).sort((a, b) => b.start.localeCompare(a.start)); const edus = Store.where('educations', e => e.userId === me.id);
  const certs = Store.where('enrollments', e => e.userId === me.id && e.certificateId); const ws = worksOf(me.id).slice(0, 4); const sug = cvSuggestions(me.id);
  window.__after = () => initAI();
  return `<section class="band"><div class="in cols"><div class="main"><div class="cvdoc card pad" id="cvdoc"><header><h1>${esc(me.name)}</h1><p class="lead2">${esc(p.headline || lab(SPECIALTIES, p.specialty))}</p><p class="sm">${esc(lab(CITIES, p.city))} · ${esc(me.email)}${p.phone ? ' · ' + esc(p.phone) : ''}</p></header>
    <h3>${L('الملخص المهني', 'Summary')}</h3><p>${esc(p.bio || bioDraft(me.id))}</p>
    <h3>${L('المهارات', 'Skills')}</h3><p>${p.skills.map(s => esc(skillLabel(s.id)) + ' (' + esc(T(SKILL_LEVELS[s.level])) + ')').join(' · ')}</p>
    <h3>${L('الخبرات', 'Experience')}</h3>${exps.map(e => `<p><b>${esc(e.title)}</b> — ${esc(e.org)} <span class="muted">(${fmtDate(e.start)} – ${e.end ? fmtDate(e.end) : L('حتى الآن', 'present')})</span>${e.desc ? '<br>' + esc(e.desc) : ''}</p>`).join('') || `<p class="muted">${L('—', '—')}</p>`}
    <h3>${L('أعمال مختارة', 'Selected work')}</h3>${ws.map(w => `<p><b>${esc(w.title)}</b> — ${esc(ctypeLabel(w.type))}، ${L('الدور: ', 'role: ')}${esc(w.role)}</p>`).join('') || '<p class="muted">—</p>'}
    <h3>${L('التعليم', 'Education')}</h3>${edus.map(e => `<p>${esc(e.degree)} — ${esc(e.school)} (${esc(e.year)})</p>`).join('') || '<p class="muted">—</p>'}
    ${certs.length ? `<h3>${L('الشهادات', 'Certificates')}</h3>${certs.map(e => `<p>${esc((Store.get('courses', e.courseId) || {}).title)} — ${esc(e.certificateId)}</p>`).join('')}` : ''}
    <h3>${L('اللغات', 'Languages')}</h3><p>${p.languages.map(l => esc(l.name) + ' (' + esc(lab(LANG_LEVELS, l.level)) + ')').join(' · ')}</p></div>
    <button class="btn ghost" onclick="copyCV()">${L('نسخ السيرة كنص', 'Copy CV as text')}</button></div>
  <aside class="side"><div class="card pad"><h3>${L('تحسينات مقترحة', 'Suggested improvements')}</h3><p class="muted sm">${L('قواعد تحرير مهنية تُطبق على بيانات ملفك:', 'Professional editing rules applied to your data:')}</p><ul class="sug">${sug.map(s => `<li>${esc(s)}</li>`).join('') || `<li>${L('ملفك في حالة جيدة', 'Your profile looks good')}</li>`}</ul></div>
  <div class="card pad"><h3>${L('صياغة النبذة', 'Bio drafting')}</h3><p class="sm muted">${L('مسودة مولّدة من بياناتك:', 'Draft generated from your data:')}</p><p class="draft" id="draft">${esc(bioDraft(me.id))}</p><button class="btn sm" onclick="applyBio(document.getElementById('draft').textContent)">${L('اعتماد المسودة نبذةً', 'Use as bio')}</button>
  <div id="aibox" class="mt"></div></div></aside></div></section>`;
};
function applyBio(t) { Store.update('profiles', profileOf(Auth.uid).id, { bio: t }); toast(L('حُدّثت النبذة', 'Bio updated')); route(); }
function copyCV() { const t = document.getElementById('cvdoc').innerText; navigator.clipboard.writeText(t).then(() => toast(L('نُسخت السيرة', 'CV copied')), () => toast(L('تعذر النسخ — حدّد النص يدوياً', 'Copy failed — select manually'), 'bad')); }
let SAMPLE = null;
async function initAI() {
  try { if (!window.claude || !window.claude.use) return; SAMPLE = await window.claude.use('sample'); } catch (e) { SAMPLE = null; }
  const box = document.getElementById('aibox'); if (!SAMPLE || !box) return;
  box.innerHTML = `<button class="btn sm ghost" onclick="aiBio()">${L('صياغة احترافية بالذكاء الاصطناعي (Claude)', 'Polish with AI (Claude)')}</button><p class="sm" id="aiout"></p>`;
}
async function aiBio() {
  const out = document.getElementById('aiout'); const me = Auth.user(); const p = profileOf(me.id);
  const data = { headline: p.headline, specialty: lab(SPECIALTIES, p.specialty), years: yearsOf(me.id), skills: p.skills.map(s => skillLabel(s.id)), works: worksOf(me.id).map(w => ({ title: w.title, type: ctypeLabel(w.type), role: w.role })), current_bio: p.bio };
  out.textContent = L('جارٍ الصياغة…', 'Drafting…');
  try {
    const r = await SAMPLE(`اكتب نبذة مهنية بالعربية الفصحى لملف موهبة إعلامية، من 3 إلى 4 جمل، بصيغة المتكلم، دون مبالغة أو ادعاءات غير موجودة في البيانات، وبأفعال قوية تبيّن الدور. أعد النص فقط.\nالبيانات:\n${JSON.stringify(data)}`, { modelTier: 'quick', onText: ({ text }) => { out.textContent = text; } });
    out.textContent = r.text; out.insertAdjacentHTML('afterend', `<button class="btn sm" onclick="applyBio(document.getElementById('aiout').textContent)">${L('اعتماد', 'Use it')}</button>`);
  } catch (e) { out.textContent = e && e.code === 'not_granted' ? L('لم يُمنح الإذن.', 'Permission not granted.') : L('تعذرت الصياغة الآن — استخدم المسودة أعلاه.', 'Could not draft now — use the draft above.'); }
}

/* ---------- Privacy & verification ---------- */
VIEWS.privacy = () => {
  const g = needLogin(); if (g) return g; const me = Auth.user(); const p = profileOf(me.id);
  const vs = Store.where('verifications', v => v.userId === me.id);
  const kinds = me.role === 'talent' ? ['identity', 'qualification', 'certificate', 'experience'] : me.role === 'trainer' ? ['identity', 'qualification', 'certificate'] : ['organization'];
  return `<section class="band"><div class="in narrow"><h1>${L('الخصوصية والتوثيق', 'Privacy & verification')}</h1>
  ${p ? `<form class="card pad" onsubmit="event.preventDefault();const d=formObj(this);Store.update('profiles','${p.id}',{visibility:d.visibility,contactVisibility:d.contactVisibility,matchConsent:d.matchConsent==='1',alerts:d.alerts==='1'});audit('privacy','profiles','${p.id}');toast(L('حُفظت إعدادات الخصوصية','Privacy settings saved'))"><h2>${L('ظهور الملف', 'Profile visibility')}</h2>
    <label>${L('من يرى ملفي المهني؟', 'Who can see my profile?')}<select name="visibility"><option value="public">${L('الجميع', 'Everyone')}</option><option value="registered" ${p.visibility === 'registered' ? 'selected' : ''}>${L('المسجلون فقط', 'Signed-in users only')}</option><option value="private" ${p.visibility === 'private' ? 'selected' : ''}>${L('مخفي (لا يظهر في البحث والمطابقة)', 'Hidden (not in search or matching)')}</option></select></label>
    <label>${L('من يرى بيانات الاتصال؟', 'Who sees my contact details?')}<select name="contactVisibility"><option value="public">${L('الجميع', 'Everyone')}</option><option value="registered" ${p.contactVisibility === 'registered' ? 'selected' : ''}>${L('المسجلون فقط', 'Signed-in only')}</option><option value="hidden" ${p.contactVisibility === 'hidden' ? 'selected' : ''}>${L('لا أحد — المراسلة الداخلية فقط', 'No one — internal messages only')}</option></select></label>
    <label class="ck"><input type="checkbox" name="matchConsent" value="1" ${p.matchConsent !== false ? 'checked' : ''}><span>${L('أوافق على إدراج ملفي في محرك المطابقة الذكية', 'Include my profile in smart matching')}</span></label>
    <label class="ck"><input type="checkbox" name="alerts" value="1" ${p.alerts !== false ? 'checked' : ''}><span>${L('نبّهني عند ظهور وظيفة أو مشروع يتوافق مع مهاراتي', 'Alert me to matching jobs and projects')}</span></label><button class="btn">${L('حفظ', 'Save')}</button></form>` : ''}
  <div class="card pad"><h2>${L('التوثيق', 'Verification')}</h2><p class="sm muted">${L('تُراجع الإدارة المستندات يدوياً وتمنح شارات توثيق واضحة. الأعمال المنشورة لا تُعد دليلاً على الملكية دون توثيق.', 'Admins review documents manually and grant clear badges. Published works are not proof of ownership without verification.')}</p>
    ${kinds.map(k => { const v = vs.filter(x => x.kind === k).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]; return `<div class="skl"><span>${esc(L(...VKIND[k]))}</span>${v ? `<span class="${v.status === 'approved' ? 'vb' : v.status === 'rejected' ? 'badt' : 'muted'}">${v.status === 'approved' ? '✓ ' + L('موثّق', 'Verified') : v.status === 'rejected' ? L('مرفوض', 'Rejected') : L('قيد المراجعة', 'Pending')}</span>` : ''}${!v || v.status === 'rejected' ? `<button class="btn sm ghost" onclick="requestVerify('${k}')">${L('طلب توثيق', 'Request')}</button>` : ''}</div>`; }).join('')}</div>
  <div class="card pad"><h2>${L('بياناتي', 'My data')}</h2><p class="sm">${L('وفق نظام حماية البيانات الشخصية يحق لك الحصول على نسخة من بياناتك أو حذف حسابك.', 'Under the PDPL you can get a copy of your data or delete your account.')}</p><div class="row gap wrap"><button class="btn ghost" onclick="exportMine()">${L('نسخة من بياناتي', 'Export my data')}</button><button class="btn ghost bad" onclick="confirmBox(L('حذف حسابك وجميع بياناته نهائياً؟ لا يمكن التراجع.','Permanently delete your account and all its data? This cannot be undone.'),deleteMine)">${L('حذف الحساب', 'Delete account')}</button></div></div></div></section>`;
};
function myData(id) { const out = {}; TABLES.forEach(t => { const rows = Store.all(t).filter(r => r.id === id || r.userId === id || r.ownerId === id || r.authorId === id || r.from === id || r.to === id || r.trainerId === id); if (rows.length) out[t] = rows.map(r => { const c = Object.assign({}, r); delete c.pass; delete c.salt; return c; }); }); return out; }
function exportMine() { const json = JSON.stringify(myData(Auth.uid), null, 2); modal(`<h3>${L('نسخة من بياناتك', 'Your data')}</h3><textarea rows="14" readonly class="mono">${esc(json)}</textarea><button class="btn" onclick="navigator.clipboard.writeText(this.previousElementSibling.value).then(()=>toast(L('نُسخت','Copied')))">${L('نسخ', 'Copy')}</button>`, true); }
function deleteMine() { const id = Auth.uid; TABLES.forEach(t => { Store.data[t] = Store.data[t].filter(r => !(r.id === id || r.userId === id || r.ownerId === id || r.authorId === id || r.from === id || r.to === id)); }); Store.save(); Auth.logout(); toast(L('حُذف الحساب', 'Account deleted')); go('home'); }

/* ---------- Admin ---------- */
VIEWS.admin = () => {
  const g = needLogin(['admin']); if (g) return g; const D = Store.data;
  const contracts = D.contracts; const doneK = contracts.filter(k => k.status === 'completed').length;
  const closedWithK = D.clientRequests.filter(p => contracts.some(k => k.projectId === p.id)).length;
  const hires = D.applications.filter(a => a.stage === 'hired').length + contracts.length;
  const selections = [...D.applications.filter(a => a.stage === 'hired' || a.stage === 'offer').map(a => ({ kind: 'job', rec: Store.get('jobs', a.jobId), u: a.userId })), ...contracts.map(k => ({ kind: 'project', rec: Store.get('clientRequests', k.projectId), u: k.providerId }))].filter(x => x.rec);
  const top3 = selections.filter(x => runMatching(x.kind, x.rec, { store: false }).slice(0, 3).some(m => m.userId === x.u)).length;
  const fees = D.payments.reduce((s, p) => s + (p.platformFee || 0), 0);
  const count = (arr, key) => { const o = {}; arr.forEach(x => { const k = key(x); if (k) o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const demand = count([...D.jobs, ...D.clientRequests], x => x.specialty).slice(0, 6);
  const recent = [...D.jobs, ...D.clientRequests].filter(x => Date.now() - new Date(x.createdAt) < 30 * 864e5); const older = [...D.jobs, ...D.clientRequests].filter(x => Date.now() - new Date(x.createdAt) >= 30 * 864e5);
  const growth = SKILLS.map(s => [s.id, recent.filter(x => x.skills.includes(s.id)).length - older.filter(x => x.skills.includes(s.id)).length / 2]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const cities = count([...D.profiles.map(p => p.city), ...D.jobs.map(j => j.city), ...D.clientRequests.map(p => p.city), ...D.organizations.map(o => o.city)], x => x).slice(0, 6);
  const months = {}; D.payments.forEach(p => { const m = p.createdAt.slice(0, 7); months[m] = (months[m] || 0) + p.platformFee; }); const mlist = Object.entries(months).sort().slice(-6);
  const bars = (list, labelFn, unit) => { const max = Math.max(1, ...list.map(x => x[1])); return list.map(([k, v]) => `<div class="hbar"><span>${esc(labelFn(k))}</span><span class="track2"><i style="width:${v / max * 100}%"></i></span><b class="num">${unit ? fmtMoney(v) : +v.toFixed(1)}</b></div>`).join('') || `<p class="muted">—</p>`; };
  const pv = D.verifications.filter(v => v.status === 'pending'); const rp = D.reports.filter(r => r.status === 'open'); const pc = D.courses.filter(c => c.status === 'pending');
  const kp = [[D.users.length, L('إجمالي المستخدمين', 'Total users')], [D.users.filter(u => u.role === 'talent').length, L('المواهب', 'Talents')], [D.organizations.length, L('الجهات والعملاء', 'Organizations')], [D.clientRequests.length, L('المشاريع المنشورة', 'Projects')], [D.jobs.length, L('الوظائف', 'Jobs')], [D.courses.length, L('الدورات', 'Courses')], [D.users.filter(u => u.role === 'trainer').length, L('المدربون', 'Trainers')], [closedWithK ? Math.round(doneK / closedWithK * 100) + '%' : '—', L('معدل إتمام المشاريع', 'Project completion')], [selections.length ? Math.round(top3 / selections.length * 100) + '%' : '—', L('نجاح المطابقة (المختار ضمن أعلى 3)', 'Match success (pick in top 3)')], [hires, L('عمليات التوظيف والتعاقد', 'Hires & contracts')], [fmtMoney(fees), L('إيرادات المنصة والعمولات', 'Platform revenue')]];
  return `<section class="band"><div class="in"><div class="sh"><h1>${L('لوحة تحكم الإدارة', 'Admin dashboard')}</h1><button class="btn sm ghost" onclick="copyReport()">${L('نسخ التقرير الدوري', 'Copy periodic report')}</button></div>
  <div class="kpis">${kp.map(([v, t]) => `<div class="kpi"><b>${v}</b><span>${t}</span></div>`).join('')}</div>
  <p class="note">${L('كل الأرقام محسوبة لحظياً من قاعدة البيانات. «نجاح المطابقة» = نسبة التعاقدات/التوظيفات التي كان المختار فيها ضمن أعلى 3 في ترتيب المحرك.', 'All figures are computed live. “Match success” = share of hires/contracts where the chosen person was in the engine’s top 3.')}</p>
  <div class="grid g2 mt"><div class="card pad"><h3>${L('أكثر التخصصات طلباً', 'Most demanded specialties')}</h3>${bars(demand, k => lab(SPECIALTIES, k))}</div><div class="card pad"><h3>${L('أكثر المهارات نمواً (آخر 30 يوماً)', 'Fastest-growing skills (30 days)')}</h3>${bars(growth, skillLabel)}</div>
  <div class="card pad"><h3>${L('المدن الأكثر نشاطاً', 'Most active cities')}</h3>${bars(cities, k => lab(CITIES, k))}</div><div class="card pad"><h3>${L('الإيرادات الشهرية (العمولات والاشتراكات)', 'Monthly revenue (fees & subscriptions)')}</h3>${bars(mlist, k => k, true)}</div></div>
  <h2 class="mt">${L('طلبات التوثيق', 'Verification requests')} <span class="muted">(${pv.length})</span></h2><div class="card">${pv.map(v => `<div class="qrow"><div class="grow"><b>${esc(displayName(v.userId))}</b> — ${esc(L(...VKIND[v.kind]))}<div class="muted sm">${L('المرفق: ', 'Evidence: ')}${v.kind === 'ownership' && Store.get('mediaProjects', v.evidence) ? `<a href="#work-${esc(v.evidence)}">${esc(Store.get('mediaProjects', v.evidence).title)}</a>` : esc(v.evidence || '—')} · ${fmtDate(v.createdAt)}</div></div><button class="btn sm" onclick="decideVerify('${v.id}',true)">${L('اعتماد', 'Approve')}</button><button class="btn sm ghost" onclick="decideVerify('${v.id}',false)">${L('رفض', 'Reject')}</button></div>`).join('') || `<p class="muted pad">${L('لا طلبات معلقة', 'Nothing pending')}</p>`}</div>
  <h2 class="mt">${L('البلاغات', 'Reports')} <span class="muted">(${rp.length})</span></h2><div class="card">${rp.map(r => `<div class="qrow"><div class="grow"><b>${esc({ post: L('منشور', 'Post'), work: L('عمل', 'Work'), profile: L('ملف', 'Profile'), job: L('وظيفة', 'Job'), project: L('مشروع', 'Project') }[r.targetKind])}</b> — ${esc(r.reason)}<div class="muted sm">${L('من ', 'by ')}${esc(displayName(r.reporterId))} · ${fmtDate(r.createdAt)} · <a href="${r.targetKind === 'post' ? '#community' : r.targetKind === 'profile' ? '#talent-' + r.targetId : '#' + r.targetKind + '-' + r.targetId}">${L('عرض', 'View')}</a></div></div><button class="btn sm" onclick="decideReport('${r.id}',true)">${L('إخفاء المحتوى', 'Hide content')}</button><button class="btn sm ghost" onclick="decideReport('${r.id}',false)">${L('رفض البلاغ', 'Dismiss')}</button></div>`).join('') || `<p class="muted pad">${L('لا بلاغات مفتوحة', 'No open reports')}</p>`}</div>
  <h2 class="mt">${L('دورات بانتظار المراجعة', 'Courses awaiting review')} <span class="muted">(${pc.length})</span></h2><div class="card">${pc.map(c => `<div class="qrow"><div class="grow"><a href="#course-${c.id}"><b>${esc(c.title)}</b></a><div class="muted sm">${esc(displayName(c.trainerId))} · ${c.price ? fmtMoney(c.price) : L('مجانية', 'Free')}</div></div><button class="btn sm" onclick="decideCourse('${c.id}',true)">${L('نشر', 'Publish')}</button><button class="btn sm ghost" onclick="decideCourse('${c.id}',false)">${L('رفض', 'Reject')}</button></div>`).join('') || `<p class="muted pad">${L('لا دورات معلقة', 'Nothing pending')}</p>`}</div>
  <h2 class="mt">${L('المستخدمون', 'Users')}</h2><div class="card scroll"><table class="stack"><thead><tr><th>${L('الاسم', 'Name')}</th><th>${L('الفئة', 'Role')}</th><th>${L('البريد', 'Email')}</th><th>${L('الباقة', 'Plan')}</th><th></th></tr></thead><tbody>${D.users.filter(u => u.role !== 'admin').map(u => `<tr><td>${esc(u.name)} ${demoTag(u)}</td><td>${esc(T(ROLES[u.role]))}</td><td class="sm">${esc(u.email)}</td><td class="sm">${esc(u.plan || '')}</td><td><button class="btn sm ghost" onclick="Store.update('users','${u.id}',{suspended:${!u.suspended}});audit('${u.suspended ? 'unsuspend' : 'suspend'}','users','${u.id}');route()">${u.suspended ? L('إلغاء الإيقاف', 'Reinstate') : L('إيقاف', 'Suspend')}</button></td></tr>`).join('')}</tbody></table></div>
  <h2 class="mt">${L('سجل العمليات', 'Audit log')}</h2><div class="card scroll"><table class="stack"><thead><tr><th>${L('الوقت', 'Time')}</th><th>${L('المستخدم', 'User')}</th><th>${L('العملية', 'Action')}</th><th>${L('الجدول', 'Table')}</th></tr></thead><tbody>${D.auditLog.slice(-25).reverse().map(a => `<tr><td class="sm nw">${esc(a.createdAt.replace('T', ' ').slice(0, 16))}</td><td>${a.userId ? esc(displayName(a.userId)) : '—'}</td><td><code>${esc(a.action)}</code></td><td class="sm">${esc(a.entity)}</td></tr>`).join('') || `<tr><td colspan="4">${L('لا عمليات مسجلة بعد', 'No actions logged yet')}</td></tr>`}</tbody></table></div>
  <h2 class="mt">${L('البيانات التجريبية والنسخ الاحتياطي', 'Demo data & backup')}</h2><div class="card pad"><p class="sm">${L('السجلات التجريبية: ', 'Demo records: ')}<b>${TABLES.reduce((s, t) => s + D[t].filter(r => r.demo).length, 0)}</b> · ${L('سجلات حقيقية أُنشئت: ', 'Real records created: ')}<b>${TABLES.reduce((s, t) => s + D[t].filter(r => !r.demo).length, 0)}</b></p>
    <div class="row gap wrap"><button class="btn ghost" onclick="backup()">${L('نسخة احتياطية (JSON)', 'Backup (JSON)')}</button><button class="btn ghost" onclick="restoreBox()">${L('استعادة نسخة', 'Restore')}</button><button class="btn ghost bad" onclick="confirmBox(L('حذف كل البيانات التجريبية؟ ستبقى الحسابات والسجلات التي أنشأتها أنت، وسيُسجَّل خروجك إن كان حسابك تجريبياً.','Delete all demo data? Your own records stay; you will be signed out if on a demo account.'),()=>{const wasDemo=(Auth.user()||{}).demo;Store.deleteDemo();if(wasDemo)Auth.logout();toast(L('حُذفت البيانات التجريبية','Demo data deleted'));go('home')})">${L('حذف البيانات التجريبية', 'Delete demo data')}</button><button class="btn ghost" onclick="confirmBox(L('إعادة تعيين المنصة إلى البيانات التجريبية الأصلية؟','Reset the platform to the original demo data?'),async()=>{Store.wipe();await seedDemo();Auth.uid=null;await Auth.login('admin@medialink.demo',DEMO_PW);toast(L('أعيد التعيين','Reset done'));route()})">${L('إعادة التعيين', 'Reset')}</button></div></div></div></section>`;
};
function decideVerify(id, ok) {
  const v = Store.update('verifications', id, { status: ok ? 'approved' : 'rejected', decidedBy: Auth.uid });
  if (ok && v.kind === 'organization') { const u = Store.get('users', v.userId); if (u && u.orgId) Store.update('organizations', u.orgId, { verified: true }); }
  if (ok && v.kind === 'ownership' && Store.get('mediaProjects', v.evidence)) Store.update('mediaProjects', v.evidence, { ownership: 'verified' });
  notify(v.userId, 'verify', ok ? L('تم اعتماد طلب التوثيق: ', 'Verification approved: ') + L(...VKIND[v.kind]) : L('لم يُعتمد طلب التوثيق: ', 'Verification not approved: ') + L(...VKIND[v.kind]), 'privacy');
  audit(ok ? 'verify_approve' : 'verify_reject', 'verifications', id); route();
}
function decideReport(id, hide) {
  const r = Store.update('reports', id, { status: hide ? 'actioned' : 'dismissed', decidedBy: Auth.uid });
  if (hide) { const map = { post: ['posts', { status: 'hidden' }], work: ['mediaProjects', { status: 'hidden' }], job: ['jobs', { status: 'closed' }], project: ['clientRequests', { status: 'closed' }] };
    if (map[r.targetKind]) { const [t, patch] = map[r.targetKind]; Store.update(t, r.targetId, patch); }
    if (r.targetKind === 'profile') { const p = profileOf(r.targetId); if (p) Store.update('profiles', p.id, { visibility: 'private' }); } }
  audit(hide ? 'moderate_hide' : 'moderate_dismiss', 'reports', id); route();
}
function decideCourse(id, ok) {
  const c = Store.update('courses', id, { status: ok ? 'published' : 'rejected' });
  notify(c.trainerId, 'course_review', ok ? L('نُشرت دورتك: ', 'Your course is live: ') + c.title : L('لم تُعتمد دورتك: ', 'Course not approved: ') + c.title, 'course-' + id);
  if (ok) Store.where('profiles', p => p.alerts !== false && p.skills.some(s => c.skills.includes(s.id))).forEach(p => notify(p.userId, 'new_course', L('دورة جديدة في مجال اهتمامك: ', 'New course in your area: ') + c.title, 'course-' + id));
  audit(ok ? 'course_publish' : 'course_reject', 'courses', id); route();
}
function backup() { const j = JSON.stringify(Store.data); modal(`<h3>${L('نسخة احتياطية كاملة', 'Full backup')}</h3><p class="sm muted">${(j.length / 1024).toFixed(0)} KB</p><textarea rows="10" readonly class="mono">${esc(j)}</textarea><button class="btn" onclick="navigator.clipboard.writeText(this.previousElementSibling.value).then(()=>toast(L('نُسخت','Copied')))">${L('نسخ', 'Copy')}</button>`, true); }
function restoreBox() { modal(`<h3>${L('استعادة نسخة احتياطية', 'Restore backup')}</h3><textarea id="rst" rows="10" class="mono" placeholder="${L('ألصق نص النسخة هنا', 'Paste backup JSON here')}"></textarea><button class="btn" onclick="try{const d=JSON.parse(document.getElementById('rst').value);if(!d.users)throw 0;Store.data=d;TABLES.forEach(t=>{Store.data[t]=Store.data[t]||[]});Store.save();closeModal();toast(L('تمت الاستعادة','Restored'));route()}catch(e){toast(L('نص غير صالح','Invalid backup'),'bad')}">${L('استعادة', 'Restore')}</button>`, true); }
function copyReport() {
  const D = Store.data; const t = [`${L('تقرير ميديا لينك', 'MEDIA LINK report')} — ${fmtDate(nowISO())}`, `${L('المستخدمون', 'Users')}: ${D.users.length}`, `${L('المواهب', 'Talents')}: ${D.users.filter(u => u.role === 'talent').length}`, `${L('الوظائف المفتوحة', 'Open jobs')}: ${D.jobs.filter(j => j.status === 'open').length}`, `${L('المشاريع النشطة', 'Active projects')}: ${D.clientRequests.filter(p => !['completed', 'closed'].includes(p.status)).length}`, `${L('طلبات التوظيف', 'Applications')}: ${D.applications.length}`, `${L('الالتحاق بالدورات', 'Enrollments')}: ${D.enrollments.length}`, `${L('الإيرادات', 'Revenue')}: ${fmtMoney(D.payments.reduce((s, p) => s + p.platformFee, 0))}`].join('\n');
  navigator.clipboard.writeText(t).then(() => toast(L('نُسخ التقرير', 'Report copied')), () => modal(`<textarea rows="10" readonly>${esc(t)}</textarea>`));
}
