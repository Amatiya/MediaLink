/* MEDIA LINK — core: i18n, taxonomies, data store, auth, matching engine, notifications */
'use strict';

/* ---------- i18n ---------- */
let LANG = 'ar';
try { LANG = localStorage.getItem('ml_lang') || 'ar'; } catch (e) {}
const L = (ar, en) => (LANG === 'ar' ? ar : (en ?? ar));
const T = o => (o ? (LANG === 'ar' ? o.ar : o.en) : '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowISO = () => new Date().toISOString();
const daysFrom = d => new Date(Date.now() + d * 864e5).toISOString();
const fmtDate = iso => { try { return new Date(iso).toLocaleDateString(LANG === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return String(iso).slice(0, 10); } };
const fmtMoney = n => (n == null || n === '' ? '—' : Number(n).toLocaleString('en-US') + ' ' + L('ر.س', 'SAR'));
const uid = p => p.replace(/[^a-z]/gi, '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Taxonomies ---------- */
const SPECIALTIES = [
  { id: 'journalism', ar: 'الصحافة والتحرير', en: 'Journalism & editing' },
  { id: 'reporting', ar: 'المراسلة الميدانية', en: 'Field reporting' },
  { id: 'presenting', ar: 'التقديم والإلقاء', en: 'Presenting' },
  { id: 'photography', ar: 'التصوير الفوتوغرافي', en: 'Photography' },
  { id: 'videography', ar: 'تصوير الفيديو', en: 'Videography' },
  { id: 'directing', ar: 'الإخراج والإنتاج', en: 'Directing & producing' },
  { id: 'content', ar: 'كتابة المحتوى والتقارير', en: 'Content & report writing' },
  { id: 'script', ar: 'كتابة السيناريو', en: 'Scriptwriting' },
  { id: 'documentary', ar: 'الأفلام الوثائقية', en: 'Documentary film' },
  { id: 'podcast', ar: 'البودكاست', en: 'Podcasting' },
  { id: 'voiceover', ar: 'التعليق الصوتي', en: 'Voice-over' },
  { id: 'design', ar: 'التصميم الإبداعي', en: 'Creative design' },
  { id: 'editing', ar: 'المونتاج والمؤثرات البصرية', en: 'Editing & VFX' },
  { id: 'animation', ar: 'الرسوم المتحركة والموشن جرافيك', en: 'Animation & motion' },
  { id: 'digital', ar: 'الإعلام الرقمي وإدارة المنصات', en: 'Digital media & social' },
  { id: 'pr', ar: 'العلاقات العامة والاتصال المؤسسي', en: 'PR & corporate comms' }
];
const SKILLS = [
  { id: 'news_writing', ar: 'تحرير الأخبار', en: 'News writing', sp: ['journalism', 'reporting'] },
  { id: 'investigative', ar: 'الصحافة الاستقصائية', en: 'Investigative journalism', sp: ['journalism'] },
  { id: 'interviewing', ar: 'إجراء المقابلات', en: 'Interviewing', sp: ['journalism', 'reporting', 'presenting', 'podcast'] },
  { id: 'fact_checking', ar: 'التحقق من المعلومات', en: 'Fact-checking', sp: ['journalism', 'content'] },
  { id: 'arabic_writing', ar: 'الكتابة العربية المتقنة', en: 'Advanced Arabic writing', sp: ['journalism', 'content', 'script'] },
  { id: 'english_writing', ar: 'الكتابة بالإنجليزية', en: 'English writing', sp: ['journalism', 'content'] },
  { id: 'presenting', ar: 'التقديم أمام الكاميرا', en: 'On-camera presenting', sp: ['presenting', 'reporting'] },
  { id: 'live_broadcast', ar: 'البث المباشر', en: 'Live broadcasting', sp: ['presenting', 'reporting'] },
  { id: 'cinematography', ar: 'التصوير السينمائي', en: 'Cinematography', sp: ['videography', 'documentary', 'directing'] },
  { id: 'drone', ar: 'التصوير الجوي (درون)', en: 'Drone filming', sp: ['videography', 'photography'] },
  { id: 'lighting', ar: 'الإضاءة', en: 'Lighting', sp: ['videography', 'photography'] },
  { id: 'directing', ar: 'الإخراج', en: 'Directing', sp: ['directing', 'documentary'] },
  { id: 'producing', ar: 'إدارة الإنتاج', en: 'Production management', sp: ['directing', 'documentary'] },
  { id: 'documentary_research', ar: 'البحث الوثائقي', en: 'Documentary research', sp: ['documentary', 'script'] },
  { id: 'scriptwriting', ar: 'كتابة السيناريو', en: 'Scriptwriting', sp: ['script', 'documentary'] },
  { id: 'storyboarding', ar: 'القصة المصورة (ستوري بورد)', en: 'Storyboarding', sp: ['script', 'directing', 'animation'] },
  { id: 'premiere', ar: 'Adobe Premiere Pro', en: 'Adobe Premiere Pro', sp: ['editing'] },
  { id: 'davinci', ar: 'DaVinci Resolve وتصحيح الألوان', en: 'DaVinci Resolve & color', sp: ['editing'] },
  { id: 'after_effects', ar: 'Adobe After Effects', en: 'Adobe After Effects', sp: ['editing', 'animation'] },
  { id: 'final_cut', ar: 'Final Cut Pro', en: 'Final Cut Pro', sp: ['editing'] },
  { id: 'motion_graphics', ar: 'الموشن جرافيك', en: 'Motion graphics', sp: ['animation'] },
  { id: 'animation_2d', ar: 'الرسوم المتحركة ثنائية الأبعاد', en: '2D animation', sp: ['animation'] },
  { id: 'blender', ar: 'النمذجة ثلاثية الأبعاد (Blender)', en: '3D (Blender)', sp: ['animation'] },
  { id: 'illustrator', ar: 'Adobe Illustrator', en: 'Adobe Illustrator', sp: ['design', 'animation'] },
  { id: 'photoshop', ar: 'Adobe Photoshop', en: 'Adobe Photoshop', sp: ['design', 'photography'] },
  { id: 'infographics', ar: 'الإنفوجرافيك', en: 'Infographics', sp: ['design', 'content'] },
  { id: 'brand_identity', ar: 'الهوية البصرية', en: 'Brand identity', sp: ['design'] },
  { id: 'event_photography', ar: 'تصوير الفعاليات', en: 'Event photography', sp: ['photography'] },
  { id: 'photo_editing', ar: 'معالجة الصور', en: 'Photo retouching', sp: ['photography', 'design'] },
  { id: 'lightroom', ar: 'Adobe Lightroom', en: 'Adobe Lightroom', sp: ['photography'] },
  { id: 'sound_recording', ar: 'التسجيل الصوتي', en: 'Sound recording', sp: ['podcast', 'voiceover', 'videography'] },
  { id: 'audio_mixing', ar: 'الهندسة والمكساج الصوتي', en: 'Audio mixing', sp: ['podcast', 'voiceover'] },
  { id: 'voice_acting', ar: 'الأداء الصوتي', en: 'Voice acting', sp: ['voiceover', 'podcast', 'presenting'] },
  { id: 'podcast_production', ar: 'إنتاج البودكاست', en: 'Podcast production', sp: ['podcast'] },
  { id: 'social_strategy', ar: 'استراتيجية منصات التواصل', en: 'Social media strategy', sp: ['digital'] },
  { id: 'copywriting', ar: 'الكتابة الإعلانية', en: 'Copywriting', sp: ['digital', 'content'] },
  { id: 'analytics', ar: 'تحليل بيانات المنصات', en: 'Social analytics', sp: ['digital'] },
  { id: 'seo', ar: 'تحسين محركات البحث', en: 'SEO', sp: ['digital', 'content'] },
  { id: 'campaign_mgmt', ar: 'إدارة الحملات الإعلامية', en: 'Campaign management', sp: ['digital', 'pr'] },
  { id: 'media_relations', ar: 'العلاقات الإعلامية', en: 'Media relations', sp: ['pr'] },
  { id: 'crisis_comm', ar: 'اتصال الأزمات', en: 'Crisis communication', sp: ['pr'] },
  { id: 'ai_tools', ar: 'أدوات الذكاء الاصطناعي في الإعلام', en: 'AI tools for media', sp: ['digital', 'content', 'editing'] }
];
const CITIES = [
  { id: 'riyadh', ar: 'الرياض', en: 'Riyadh' }, { id: 'jeddah', ar: 'جدة', en: 'Jeddah' }, { id: 'makkah', ar: 'مكة المكرمة', en: 'Makkah' },
  { id: 'madinah', ar: 'المدينة المنورة', en: 'Madinah' }, { id: 'dammam', ar: 'الدمام', en: 'Dammam' }, { id: 'khobar', ar: 'الخبر', en: 'Khobar' },
  { id: 'abha', ar: 'أبها', en: 'Abha' }, { id: 'taif', ar: 'الطائف', en: 'Taif' }, { id: 'tabuk', ar: 'تبوك', en: 'Tabuk' }
];
const WORK_TYPES = [
  { id: 'full_time', ar: 'دوام كامل', en: 'Full-time' }, { id: 'part_time', ar: 'دوام جزئي', en: 'Part-time' },
  { id: 'freelance', ar: 'عمل حر', en: 'Freelance' }, { id: 'remote', ar: 'عن بعد', en: 'Remote' },
  { id: 'coop', ar: 'تدريب تعاوني', en: 'Co-op training' }, { id: 'summer', ar: 'تدريب صيفي', en: 'Summer internship' },
  { id: 'temp', ar: 'مشاريع مؤقتة', en: 'Temporary projects' }
];
const JOB_KINDS = [
  { id: 'permanent', ar: 'وظيفة دائمة', en: 'Permanent' }, { id: 'temporary', ar: 'وظيفة مؤقتة', en: 'Temporary' },
  { id: 'internship', ar: 'فرصة تدريب', en: 'Internship' }, { id: 'coop', ar: 'تدريب تعاوني', en: 'Co-op' },
  { id: 'graduate', ar: 'للخريجين الجدد', en: 'Graduate' }, { id: 'remote', ar: 'عن بعد', en: 'Remote' }, { id: 'freelance', ar: 'عمل حر', en: 'Freelance' }
];
const CONTENT = {
  read: { ar: 'محتوى مقروء', en: 'Written', types: [
    ['article', 'مقال صحفي', 'Article'], ['report', 'تقرير إعلامي', 'Media report'], ['investigation', 'تحقيق صحفي', 'Investigation'],
    ['study', 'دراسة إعلامية', 'Media study'], ['script', 'نص وسيناريو', 'Script'], ['story', 'قصة صحفية', 'Feature story'],
    ['adcopy', 'محتوى إعلاني', 'Ad copy'], ['newsletter', 'نشرة إعلامية', 'Newsletter']] },
  visual: { ar: 'محتوى مرئي', en: 'Visual', types: [
    ['documentary', 'فيلم وثائقي', 'Documentary'], ['short', 'فيلم قصير', 'Short film'], ['tvreport', 'تقرير تلفزيوني', 'TV report'],
    ['advideo', 'فيديو إعلاني', 'Ad video'], ['videointerview', 'مقابلة مصورة', 'Video interview'], ['photo', 'تصوير فوتوغرافي', 'Photography'],
    ['infographic', 'إنفوجرافيك', 'Infographic'], ['animation', 'رسوم متحركة', 'Animation'], ['motion', 'موشن جرافيك', 'Motion graphics'], ['design', 'تصميم إبداعي', 'Creative design']] },
  audio: { ar: 'محتوى مسموع', en: 'Audio', types: [
    ['podcast', 'بودكاست', 'Podcast'], ['radio', 'برنامج إذاعي', 'Radio show'], ['voiceover', 'تعليق صوتي', 'Voice-over'],
    ['audiointerview', 'مقابلة صوتية', 'Audio interview'], ['music', 'إنتاج موسيقي إعلامي', 'Media music'], ['audioreport', 'تقرير صوتي', 'Audio report'], ['audiobook', 'كتاب صوتي', 'Audiobook']] }
};
const CTYPES = Object.entries(CONTENT).flatMap(([cat, c]) => c.types.map(([id, ar, en]) => ({ id, ar, en, cat })));
const FIELDS = [
  { id: 'news', ar: 'الأخبار والشؤون العامة', en: 'News & public affairs' }, { id: 'tourism', ar: 'السياحة والتراث', en: 'Tourism & heritage' },
  { id: 'culture', ar: 'الثقافة والفنون', en: 'Culture & arts' }, { id: 'sports', ar: 'الرياضة', en: 'Sports' },
  { id: 'government', ar: 'الاتصال الحكومي', en: 'Government comms' }, { id: 'health', ar: 'الصحة', en: 'Health' },
  { id: 'education', ar: 'التعليم', en: 'Education' }, { id: 'tech', ar: 'التقنية', en: 'Technology' },
  { id: 'business', ar: 'الأعمال والاقتصاد', en: 'Business & economy' }, { id: 'entertainment', ar: 'الترفيه', en: 'Entertainment' },
  { id: 'environment', ar: 'البيئة', en: 'Environment' }
];
const LANG_LEVELS = [{ id: 'native', ar: 'لغة أم', en: 'Native' }, { id: 'fluent', ar: 'طلاقة', en: 'Fluent' }, { id: 'good', ar: 'جيد', en: 'Good' }, { id: 'basic', ar: 'مبتدئ', en: 'Basic' }];
const SKILL_LEVELS = { 1: { ar: 'أساسي', en: 'Basic' }, 2: { ar: 'متقدم', en: 'Advanced' }, 3: { ar: 'خبير', en: 'Expert' } };
const PROJECT_STATUS = [
  { id: 'new', ar: 'جديد', en: 'New' }, { id: 'receiving', ar: 'استقبال العروض', en: 'Receiving offers' },
  { id: 'reviewing', ar: 'مراجعة العروض', en: 'Reviewing offers' }, { id: 'selected', ar: 'تم اختيار مقدم الخدمة', en: 'Provider selected' },
  { id: 'in_progress', ar: 'قيد التنفيذ', en: 'In progress' }, { id: 'awaiting_review', ar: 'بانتظار المراجعة', en: 'Awaiting review' },
  { id: 'completed', ar: 'مكتمل', en: 'Completed' }, { id: 'closed', ar: 'مغلق', en: 'Closed' }
];
const APP_STAGES = [
  { id: 'submitted', ar: 'طلب جديد', en: 'Submitted' }, { id: 'shortlisted', ar: 'قائمة مختصرة', en: 'Shortlisted' },
  { id: 'interview', ar: 'دعوة لمقابلة', en: 'Interview' }, { id: 'offer', ar: 'عرض وظيفي', en: 'Offer' },
  { id: 'hired', ar: 'تم التوظيف', en: 'Hired' }, { id: 'rejected', ar: 'غير مناسب', en: 'Not selected' }
];
const ORG_TYPES = [
  { id: 'tv', ar: 'قناة تلفزيونية', en: 'TV channel' }, { id: 'radio', ar: 'إذاعة', en: 'Radio' }, { id: 'press', ar: 'صحيفة / مجلة', en: 'Newspaper / magazine' },
  { id: 'production', ar: 'شركة إنتاج إعلامي', en: 'Production company' }, { id: 'agency', ar: 'وكالة إعلان وتسويق', en: 'Ad & marketing agency' },
  { id: 'pr', ar: 'شركة علاقات عامة', en: 'PR firm' }, { id: 'gov', ar: 'جهة حكومية', en: 'Government entity' },
  { id: 'private', ar: 'شركة خاصة', en: 'Private company' }, { id: 'edu', ar: 'مؤسسة تعليمية', en: 'Educational institution' }, { id: 'npo', ar: 'منظمة غير ربحية', en: 'Non-profit' }
];
const ROLES = {
  talent: { ar: 'موهبة إعلامية', en: 'Media talent' }, org: { ar: 'جهة إعلامية', en: 'Media organization' },
  client: { ar: 'عميل', en: 'Client' }, trainer: { ar: 'مدرب / خبير', en: 'Trainer / expert' }, admin: { ar: 'إدارة المنصة', en: 'Platform admin' }
};
const PLANS = [
  { id: 'talent_free', role: 'talent', price: 0, ar: 'موهبة — مجاني', en: 'Talent — Free', feat: [['ملف مهني ومعرض أعمال كامل', 'Full profile & portfolio'], ['التقديم على الوظائف والمشاريع', 'Apply to jobs & projects'], ['توصيات المطابقة الأساسية', 'Basic match recommendations']] },
  { id: 'talent_pro', role: 'talent', price: 29, ar: 'موهبة — احترافي', en: 'Talent — Pro', feat: [['ظهور مميز في نتائج البحث', 'Highlighted in search'], ['تحليل فجوات المهارات المفصل', 'Detailed skill-gap analysis'], ['عروض غير محدودة في سوق المشاريع', 'Unlimited marketplace proposals']] },
  { id: 'org_free', role: 'org', price: 0, ar: 'جهة — مجاني', en: 'Organization — Free', feat: [['نشر وظيفة نشطة واحدة', 'One active job'], ['ترتيب المرشحين بنسبة المطابقة', 'Ranked candidates'], ['ملف الجهة في الدليل', 'Directory listing']] },
  { id: 'org_pro', role: 'org', price: 499, ar: 'جهة — احترافي', en: 'Organization — Pro', feat: [['وظائف ومشاريع غير محدودة', 'Unlimited jobs & projects'], ['تعديل أوزان المطابقة والمقارنة', 'Custom match weights & comparison'], ['البحث المتقدم في المواهب', 'Advanced talent search']] },
  { id: 'enterprise', role: 'org', price: null, ar: 'جهات حكومية وكبرى', en: 'Government & enterprise', feat: [['باقات استقطاب مخصصة', 'Custom hiring packages'], ['تقييم مواهب وخدمات استشارية', 'Talent assessment & advisory'], ['تقارير وتكامل عبر API', 'Reports & API integration']] }
];
const COMMISSION = { project: 0.10, course: 0.20 };
const lab = (list, id) => T(list.find(x => x.id === id)) || id || '—';
const skillLabel = id => lab(SKILLS, id);
const ctypeLabel = id => lab(CTYPES, id);

/* ---------- Data store (schema mirrors the specified tables) ---------- */
const TABLES = ['users', 'profiles', 'organizations', 'skills', 'experiences', 'educations', 'portfolios', 'mediaProjects', 'jobs', 'applications',
  'clientRequests', 'proposals', 'contracts', 'courses', 'instructors', 'enrollments', 'reviews', 'messages', 'notifications', 'subscriptions',
  'payments', 'aiMatches', 'posts', 'follows', 'verifications', 'reports', 'consultations', 'auditLog'];
const DB_KEY = 'medialink_db_v1';
let MEM_ONLY = false;
const Store = {
  data: null,
  load() {
    try { const raw = localStorage.getItem(DB_KEY); if (raw) { this.data = JSON.parse(raw); TABLES.forEach(t => { this.data[t] = this.data[t] || []; }); return true; } }
    catch (e) { MEM_ONLY = true; }
    return false;
  },
  empty() { this.data = {}; TABLES.forEach(t => { this.data[t] = []; }); },
  save() { if (MEM_ONLY) return; try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); } catch (e) { MEM_ONLY = true; } },
  all(t) { return this.data[t]; },
  get(t, id) { return this.data[t].find(r => r.id === id); },
  where(t, fn) { return this.data[t].filter(fn); },
  one(t, fn) { return this.data[t].find(fn); },
  insert(t, rec, silent) { if (!rec.id) rec.id = uid(t.slice(0, 3)); if (!rec.createdAt) rec.createdAt = nowISO(); this.data[t].push(rec); if (!silent) this.save(); return rec; },
  update(t, id, patch) { const r = this.get(t, id); if (r) { Object.assign(r, patch, { updatedAt: nowISO() }); this.save(); } return r; },
  remove(t, id) { this.data[t] = this.data[t].filter(r => r.id !== id); this.save(); },
  deleteDemo() { TABLES.forEach(t => { this.data[t] = this.data[t].filter(r => !r.demo); }); this.save(); },
  wipe() { try { localStorage.removeItem(DB_KEY); localStorage.removeItem('ml_session'); } catch (e) {} }
};
function audit(action, entity, id) { const u = Auth.user(); Store.insert('auditLog', { userId: u ? u.id : null, action, entity, entityId: id || null }); }

/* ---------- Auth ---------- */
async function hashPw(pw, salt) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 7; for (const c of salt + ':' + pw) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; }
}
const Auth = {
  uid: null,
  init() { try { this.uid = localStorage.getItem('ml_session'); } catch (e) {} if (this.uid && !Store.get('users', this.uid)) this.uid = null; },
  user() { return this.uid ? Store.get('users', this.uid) : null; },
  role() { const u = this.user(); return u ? u.role : null; },
  async login(email, pw) {
    const u = Store.one('users', x => x.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!u) return L('لا يوجد حساب بهذا البريد', 'No account with this email');
    if (u.suspended) return L('الحساب موقوف من الإدارة', 'Account suspended by admin');
    if (await hashPw(pw, u.salt) !== u.pass) return L('كلمة المرور غير صحيحة', 'Incorrect password');
    this.uid = u.id; try { localStorage.setItem('ml_session', u.id); } catch (e) {}
    audit('login', 'users', u.id); return null;
  },
  async register(d) {
    if (Store.one('users', x => x.email.toLowerCase() === d.email.toLowerCase())) return [null, L('البريد مسجل مسبقاً', 'Email already registered')];
    const salt = Math.random().toString(36).slice(2);
    const u = Store.insert('users', { name: d.name, email: d.email.toLowerCase(), role: d.role, salt, pass: await hashPw(d.pw, salt), consentAt: nowISO(), plan: d.role === 'org' || d.role === 'client' ? 'org_free' : 'talent_free' });
    if (d.role === 'talent') {
      Store.insert('profiles', { userId: u.id, headline: '', specialty: d.specialty || '', secondary: [], bio: '', city: d.city || '', skills: [], languages: [{ name: 'العربية', level: 'native' }], workTypes: [], links: [], visibility: 'public', contactVisibility: 'registered', matchConsent: true, alerts: true, availability: 'available', relocate: false, student: !!d.student });
      Store.insert('portfolios', { userId: u.id, title: L('معرض الأعمال', 'Portfolio') });
    }
    if (d.role === 'org' || d.role === 'client' && d.orgName) {
      const o = Store.insert('organizations', { name: d.orgName || d.name, type: d.orgType || 'private', city: d.city || '', about: '', website: '', ownerId: u.id, verified: false, isClient: d.role === 'client' });
      Store.update('users', u.id, { orgId: o.id });
    }
    if (d.role === 'trainer') Store.insert('instructors', { userId: u.id, bio: '', expertise: [], verified: false });
    this.uid = u.id; try { localStorage.setItem('ml_session', u.id); } catch (e) {}
    audit('register', 'users', u.id);
    notify(u.id, 'welcome', L('مرحباً بك في ميديا لينك! أكمل ملفك لتحصل على توصيات أدق.', 'Welcome to MEDIA LINK! Complete your profile for sharper recommendations.'), d.role === 'talent' ? 'profile-edit' : 'dashboard');
    return [u, null];
  },
  logout() { audit('logout', 'users', this.uid); this.uid = null; try { localStorage.removeItem('ml_session'); } catch (e) {} }
};

/* ---------- Helpers over data ---------- */
const profileOf = id => Store.one('profiles', p => p.userId === id);
const orgOf = u => (u && u.orgId ? Store.get('organizations', u.orgId) : null);
const displayName = id => { const u = Store.get('users', id); if (!u) return '—'; const o = orgOf(u); return o && (u.role === 'org' || u.role === 'client') ? o.name : u.name; };
const worksOf = id => Store.where('mediaProjects', w => w.userId === id && w.status !== 'hidden');
function yearsOf(id) {
  const ms = Store.where('experiences', e => e.userId === id).reduce((s, e) => s + Math.max(0, new Date(e.end || nowISO()) - new Date(e.start)), 0);
  return Math.round(ms / 3.156e10 * 10) / 10;
}
function ratingOf(id) { const r = Store.where('reviews', x => x.targetId === id && !x.hidden); return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0 }; }
function badgesOf(id) { return Store.where('verifications', v => v.userId === id && v.status === 'approved').map(v => v.kind); }
function isVerifiedOrg(o) { return o && o.verified; }
function completeness(id) {
  const p = profileOf(id); if (!p) return { pct: 0, missing: [] };
  const checks = [
    [!!p.headline, L('مسمى مهني', 'Professional headline')], [(p.bio || '').length >= 80, L('نبذة تعريفية (80 حرفاً على الأقل)', 'Bio (80+ characters)')],
    [!!p.specialty, L('التخصص الرئيسي', 'Main specialty')], [p.skills.length >= 4, L('4 مهارات على الأقل', 'At least 4 skills')],
    [Store.where('experiences', e => e.userId === id).length + Store.where('educations', e => e.userId === id).length > 0, L('مؤهل أو خبرة', 'Education or experience')],
    [p.languages.length > 0, L('اللغات', 'Languages')], [p.workTypes.length > 0, L('نوع العمل المفضل', 'Preferred work type')],
    [!!p.city, L('المدينة', 'City')], [worksOf(id).length >= 2, L('عملان على الأقل في المعرض', 'At least 2 portfolio works')],
    [p.links.length > 0, L('رابط حساب مهني', 'A professional link')], [!!(p.expectedSalary || p.projectRate), L('الأجر المتوقع', 'Expected pay')]
  ];
  const done = checks.filter(c => c[0]).length;
  return { pct: Math.round(done / checks.length * 100), missing: checks.filter(c => !c[0]).map(c => c[1]) };
}
function workQuality(w) {
  // Documented-quality tier: completeness of documentation + verified ownership + client endorsement. Not a judgement of artistic merit.
  let s = 0; ['desc', 'role', 'tools', 'date', 'field'].forEach(k => { if (w[k] && String(w[k]).length) s += 1; });
  if ((w.skills || []).length) s += 1; if (w.url || w.fileName) s += 1; if (w.ownership === 'verified') s += 2; if (w.beneficiary) s += 1;
  return s >= 9 ? 'excellent' : s >= 6 ? 'good' : 'basic';
}
const QUALITY = { excellent: { ar: 'موثّق بالكامل', en: 'Fully documented' }, good: { ar: 'موثّق جيداً', en: 'Well documented' }, basic: { ar: 'توثيق أساسي', en: 'Basic documentation' } };

/* ---------- Notifications ---------- */
function notify(userId, type, text, link) { if (!userId) return; Store.insert('notifications', { userId, type, text, link: link || '', read: false }); }
function unreadCount() { const u = Auth.user(); return u ? Store.where('notifications', n => n.userId === u.id && !n.read).length : 0; }
function unreadMsgs() { const u = Auth.user(); return u ? Store.where('messages', m => m.to === u.id && !m.read).length : 0; }

/* ---------- AI Matching engine (explainable, weighted) ---------- */
const CRITERIA = [
  { key: 'skills', ar: 'تطابق المهارات', en: 'Skills match' },
  { key: 'experience', ar: 'تطابق الخبرة', en: 'Experience match' },
  { key: 'portfolio', ar: 'تطابق الأعمال السابقة', en: 'Past-work relevance' },
  { key: 'specialty', ar: 'تطابق التخصص', en: 'Specialty match' },
  { key: 'location', ar: 'الموقع والتوفر', en: 'Location & availability' },
  { key: 'rating', ar: 'التقييمات المهنية', en: 'Professional ratings' },
  { key: 'budget', ar: 'ملاءمة الأجر للميزانية', en: 'Pay vs budget fit' }
];
const W_JOB = { skills: 35, experience: 15, portfolio: 20, specialty: 15, location: 10, rating: 5, budget: 0 };
const W_PROJECT = { skills: 30, experience: 10, portfolio: 25, specialty: 10, location: 10, rating: 5, budget: 10 };
const LVL = { 1: 0.6, 2: 0.85, 3: 1 };

function needOf(kind, r) {
  return { kind, skills: r.skills || [], specialty: r.specialty, minYears: +r.minYears || 0, city: r.city, remote: !!r.remote,
    workType: r.workType || '', field: r.field || '', contentType: r.contentType || '',
    budget: kind === 'project' ? +r.budgetMax || 0 : (r.salaryDisclosed ? +r.salaryMax || 0 : 0) };
}
function analyzeNeed(kind, r) {
  // Step 1 — need analysis: structured reading of what the posting asks for.
  const n = needOf(kind, r); const out = [];
  out.push([L('نوع الطلب', 'Request type'), kind === 'job' ? L('وظيفة', 'Job') + ' — ' + lab(JOB_KINDS, r.jobKind) : L('مشروع', 'Project') + ' — ' + ctypeLabel(r.contentType)]);
  out.push([L('التخصص', 'Specialty'), lab(SPECIALTIES, n.specialty)]);
  out.push([L('المهارات المطلوبة', 'Required skills'), n.skills.map(skillLabel).join('، ') || '—']);
  out.push([L('الخبرة اللازمة', 'Experience needed'), n.minYears ? n.minYears + ' ' + L('سنوات', 'years') : L('لا يشترط خبرة سابقة', 'No prior experience required')]);
  const lvl = n.minYears >= 5 ? L('خبير', 'Senior') : n.minYears >= 2 ? L('متوسط', 'Mid-level') : L('مبتدئ / حديث تخرج', 'Entry / graduate');
  out.push([L('مستوى الاحترافية', 'Seniority'), lvl]);
  out.push([L('الموقع', 'Location'), n.remote ? L('عن بعد', 'Remote') : lab(CITIES, n.city)]);
  if (n.field) out.push([L('المجال', 'Field'), lab(FIELDS, n.field)]);
  if (kind === 'project') { out.push([L('الميزانية', 'Budget'), fmtMoney(r.budgetMin) + ' – ' + fmtMoney(r.budgetMax)]); out.push([L('مدة التنفيذ', 'Duration'), (r.durationDays || '—') + ' ' + L('يوماً', 'days')]); }
  return out;
}
function scoreTalent(need, userId, W, override) {
  const p = Object.assign({}, profileOf(userId), override || {});
  const works = worksOf(userId); const yrs = yearsOf(userId); const rt = ratingOf(userId);
  const has = {}; (p.skills || []).forEach(s => { has[s.id] = s.level; });
  const parts = []; const matched = []; const missing = [];
  // 1. Skills
  let sk = 1; const skNotes = [];
  if (need.skills.length) {
    let sum = 0;
    need.skills.forEach(sid => {
      if (has[sid]) { sum += LVL[has[sid]]; matched.push(sid); }
      else {
        const sps = (SKILLS.find(s => s.id === sid) || { sp: [] }).sp;
        const near = Object.keys(has).find(h => (SKILLS.find(s => s.id === h) || { sp: [] }).sp.some(x => sps.includes(x)));
        if (near) { sum += 0.3; skNotes.push(L('مهارة قريبة من «', 'Related skill to “') + skillLabel(sid) + L('»: ', '”: ') + skillLabel(near)); }
        missing.push(sid);
      }
    });
    sk = sum / need.skills.length;
    if (matched.length) skNotes.unshift(L('يمتلك: ', 'Has: ') + matched.map(skillLabel).join('، '));
    if (missing.length) skNotes.push(L('ينقصه: ', 'Missing: ') + missing.map(skillLabel).join('، '));
  } else skNotes.push(L('لم تُحدد مهارات', 'No skills specified'));
  parts.push({ key: 'skills', s: sk, notes: skNotes });
  // 2. Experience
  let ex; const exN = [];
  if (!need.minYears) { ex = 1; exN.push(L('لا يشترط خبرة — تُعتمد المهارات والأعمال', 'No experience required — skills and work count')); }
  else { ex = Math.min(1, yrs / need.minYears); exN.push(L('خبرة موثقة ', 'Documented experience ') + yrs + L(' سنة من ', ' yrs of ') + need.minYears + L(' مطلوبة', ' required')); }
  parts.push({ key: 'experience', s: ex, notes: exN });
  // 3. Portfolio relevance
  let rel = 0; const relWorks = [];
  works.forEach(w => {
    let r = 0; const ws = w.skills || [];
    if (need.contentType && w.type === need.contentType) r += 0.5;
    else if (need.contentType && (CTYPES.find(c => c.id === w.type) || {}).cat === (CTYPES.find(c => c.id === need.contentType) || {}).cat) r += 0.15;
    else if (!need.contentType && need.specialty && ws.some(s => (SKILLS.find(x => x.id === s) || { sp: [] }).sp.includes(need.specialty))) r += 0.3;
    if (need.field && w.field === need.field) r += 0.2;
    const ov = ws.filter(s => need.skills.includes(s)).length;
    r += 0.5 * Math.min(1, ov / 2);
    if (w.ownership !== 'verified') r *= 0.85;
    if (r >= 0.2) { relWorks.push(w.title); rel += r; }
  });
  const pf = Math.min(1, rel / 1.5);
  parts.push({ key: 'portfolio', s: pf, notes: [relWorks.length ? L('أعمال مرتبطة: ', 'Related works: ') + relWorks.slice(0, 3).join('، ') : L('لا توجد أعمال مرتبطة بالطلب في المعرض', 'No related works in portfolio'),
    works.some(w => w.ownership === 'verified') ? L('بعض الأعمال موثقة الملكية', 'Some works have verified ownership') : L('ملكية الأعمال مصرّح بها دون توثيق', 'Ownership declared, not verified')] });
  // 4. Specialty
  let sp = 0; let spN;
  if (!need.specialty) { sp = 1; spN = L('لم يُحدد تخصص', 'No specialty set'); }
  else if (p.specialty === need.specialty) { sp = 1; spN = L('التخصص الرئيسي مطابق', 'Main specialty matches'); }
  else if ((p.secondary || []).includes(need.specialty)) { sp = 0.6; spN = L('تخصص ثانوي مطابق', 'Secondary specialty matches'); }
  else if ((p.skills || []).some(s => (SKILLS.find(x => x.id === s.id) || { sp: [] }).sp.includes(need.specialty))) { sp = 0.3; spN = L('مهارات ضمن التخصص دون أن يكون تخصصه المعلن', 'Has skills in this specialty, not declared specialty'); }
  else spN = L('تخصص مختلف: ', 'Different specialty: ') + lab(SPECIALTIES, p.specialty);
  parts.push({ key: 'specialty', s: sp, notes: [spN] });
  // 5. Location & availability
  let lc; const lcN = [];
  if (need.remote) { lc = (p.workTypes || []).includes('remote') || (p.workTypes || []).includes('freelance') ? 1 : 0.8; lcN.push(L('العمل عن بعد', 'Remote work') + (lc === 1 ? L(' — يفضّله', ' — preferred') : '')); }
  else if (p.city === need.city) { lc = 1; lcN.push(L('في نفس المدينة: ', 'Same city: ') + lab(CITIES, p.city)); }
  else if (p.relocate) { lc = 0.7; lcN.push(L('مستعد للانتقال من ', 'Willing to relocate from ') + lab(CITIES, p.city)); }
  else { lc = 0.25; lcN.push(L('مدينة مختلفة: ', 'Different city: ') + lab(CITIES, p.city)); }
  if (need.workType && (p.workTypes || []).length && !(p.workTypes || []).includes(need.workType)) { lc *= 0.7; lcN.push(L('نوع العمل غير مفضّل لديه: ', 'Work type not preferred: ') + lab(WORK_TYPES, need.workType)); }
  if (p.availability === 'busy') { lc *= 0.6; lcN.push(L('مشغول حالياً', 'Currently busy')); }
  parts.push({ key: 'location', s: lc, notes: lcN });
  // 6. Ratings
  const rs = rt.n ? rt.avg / 5 : 0.6;
  parts.push({ key: 'rating', s: rs, notes: [rt.n ? L('متوسط ', 'Average ') + rt.avg.toFixed(1) + '/5 ' + L('من ', 'from ') + rt.n + L(' تقييم', ' reviews') : L('لا توجد تقييمات بعد — قيمة محايدة 60%', 'No reviews yet — neutral 60%')] });
  // 7. Budget
  let bd = 0.7; let bdN = L('لا توجد ميزانية/راتب معلن — قيمة محايدة', 'No budget/salary disclosed — neutral');
  const ask = need.kind === 'project' ? +p.projectRate || 0 : +p.expectedSalary || 0;
  if (need.budget && ask) { bd = ask <= need.budget ? 1 : need.budget / ask; bdN = L('الأجر المتوقع ', 'Expected pay ') + fmtMoney(ask) + L(' مقابل ', ' vs ') + fmtMoney(need.budget); }
  else if (need.budget) bdN = L('لم يحدد أجره المتوقع — قيمة محايدة', 'Pay not set — neutral');
  parts.push({ key: 'budget', s: bd, notes: [bdN] });
  const tw = CRITERIA.reduce((s, c) => s + (+W[c.key] || 0), 0) || 1;
  parts.forEach(x => { x.w = +W[x.key] || 0; x.pts = x.w * x.s / tw * 100; x.dir = x.w === 0 ? 'off' : x.s >= 0.8 ? 'up' : x.s < 0.5 ? 'down' : 'mid'; });
  const score = Math.round(parts.reduce((s, x) => s + x.pts, 0));
  return { userId, score, parts, matched, missing, completeness: completeness(userId).pct };
}
function eligibleTalents() {
  return Store.where('users', u => u.role === 'talent' && !u.suspended).filter(u => { const p = profileOf(u.id); return p && p.visibility !== 'private' && p.matchConsent !== false; });
}
function runMatching(kind, rec, opts) {
  opts = opts || {};
  const W = rec.weights || (kind === 'job' ? W_JOB : W_PROJECT);
  const need = needOf(kind, rec);
  const res = eligibleTalents().filter(u => u.id !== rec.ownerId).map(u => scoreTalent(need, u.id, W)).sort((a, b) => b.score - a.score);
  if (opts.store !== false) {
    Store.data.aiMatches = Store.data.aiMatches.filter(m => !(m.targetId === rec.id));
    res.slice(0, 20).forEach(r => Store.insert('aiMatches', { targetKind: kind, targetId: rec.id, userId: r.userId, score: r.score, weights: Object.assign({}, W), breakdown: r.parts.map(x => ({ k: x.key, s: +x.s.toFixed(3), w: x.w })), demo: rec.demo || undefined }, true));
    Store.save();
  }
  return res;
}
function openTargets() {
  return [
    ...Store.where('jobs', j => j.status === 'open').map(j => ({ kind: 'job', rec: j })),
    ...Store.where('clientRequests', p => ['new', 'receiving', 'reviewing'].includes(p.status)).map(p => ({ kind: 'project', rec: p }))
  ];
}
function recommendationsFor(userId) {
  return openTargets().filter(t => t.rec.ownerId !== userId).map(t => ({ ...t, m: scoreTalent(needOf(t.kind, t.rec), userId, t.rec.weights || (t.kind === 'job' ? W_JOB : W_PROJECT)) }))
    .sort((a, b) => b.m.score - a.m.score);
}
function skillGaps(userId) {
  const recs = recommendationsFor(userId).filter(r => r.m.score >= 35 && r.m.score < 95);
  const freq = {}; recs.forEach(r => r.m.missing.forEach(s => { freq[s] = (freq[s] || 0) + 1; }));
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const p = profileOf(userId);
  return top.map(([sid, n]) => {
    const affected = recs.filter(r => r.m.missing.includes(sid));
    const uplift = affected.length ? Math.round(affected.reduce((s, r) => {
      const ov = { skills: [...p.skills, { id: sid, level: 2 }] };
      return s + (scoreTalent(needOf(r.kind, r.rec), userId, r.rec.weights || (r.kind === 'job' ? W_JOB : W_PROJECT), ov).score - r.m.score);
    }, 0) / affected.length) : 0;
    const courses = Store.where('courses', c => c.status === 'published' && (c.skills || []).includes(sid));
    return { sid, n, uplift, courses };
  });
}
function publishMatchAlerts(kind, rec) {
  const res = runMatching(kind, rec);
  res.filter(r => r.score >= 70).slice(0, 10).forEach(r => {
    const p = profileOf(r.userId); if (p && p.alerts === false) return;
    notify(r.userId, kind === 'job' ? 'match_job' : 'match_project',
      (kind === 'job' ? L('وظيفة مناسبة لك: ', 'A job that fits you: ') : L('مشروع يتوافق مع مهاراتك: ', 'A project matching your skills: ')) + rec.title + ' (' + r.score + '%)', (kind === 'job' ? 'job-' : 'project-') + rec.id);
  });
  return res;
}
