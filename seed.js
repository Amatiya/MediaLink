/* MEDIA LINK — demo seed. Every record carries demo:true and can be removed from the admin panel. Names and organizations are fictional. */
'use strict';
const DEMO_PW = 'demo1234';
const DEMO_ACCOUNTS = [
  ['talent', 'reem@medialink.demo', 'ريم العتيبي — مخرجة وثائقية', 'Reem — documentary director'],
  ['talent', 'noura@medialink.demo', 'نورة الزهراني — خريجة صحافة', 'Noura — journalism graduate'],
  ['org', 'ufuq@medialink.demo', 'قناة الأفق (جهة إعلامية)', 'Al-Ufuq TV (organization)'],
  ['client', 'waha@medialink.demo', 'شركة رحلات الواحة (عميل)', 'Waha Travel (client)'],
  ['trainer', 'muna@medialink.demo', 'د. منى الحارثي (مدربة)', 'Dr. Muna (trainer)'],
  ['admin', 'admin@medialink.demo', 'إدارة المنصة', 'Platform admin']
];
async function seedDemo() {
  Store.empty();
  const salt = 'demo-salt';
  const pass = await hashPw(DEMO_PW, salt);
  const D = { demo: true };
  const ins = (t, r) => Store.insert(t, Object.assign({}, D, r), true);
  const ago = d => daysFrom(-d);
  const user = (id, role, name, email, extra) => ins('users', Object.assign({ id, role, name, email, salt, pass, consentAt: ago(120), createdAt: ago(100 + Math.random() * 60), plan: role === 'org' || role === 'client' ? 'org_free' : 'talent_free' }, extra || {}));

  /* ---- Talents ---- */
  const T_ = [
    ['t1', 'ريم العتيبي', 'reem@medialink.demo', { headline: 'مخرجة ومنتجة أفلام وثائقية', specialty: 'documentary', secondary: ['directing', 'videography'], city: 'riyadh', bio: 'مخرجة وثائقية أنتجت أعمالاً عن التراث والسياحة والهوية المحلية. أهتم بالقصة البصرية القائمة على البحث الميداني، وأدير فرق إنتاج صغيرة من الفكرة حتى التسليم.', skills: [['cinematography', 3], ['directing', 3], ['documentary_research', 3], ['scriptwriting', 2], ['premiere', 3], ['davinci', 2], ['drone', 2], ['producing', 2]], workTypes: ['freelance', 'temp', 'full_time'], expectedSalary: 16000, projectRate: 40000, relocate: true, availability: 'available' },
      [['مخرجة أفلام وثائقية', 'استوديو مستقل', 1600, null], ['مساعدة مخرج', 'شركة إنتاج تلفزيوني', 2600, 1600]], [['بكالوريوس الإعلام — إذاعة وتلفزيون', 'جامعة سعودية', 2018]]],
    ['t2', 'فيصل الغامدي', 'faisal@medialink.demo', { headline: 'مصور فيديو ومونتير', specialty: 'videography', secondary: ['editing'], city: 'jeddah', bio: 'مصور فيديو ومونتير أعمل على الإعلانات والفعاليات والتقارير المصورة، مع خبرة في التصوير الجوي وتصحيح الألوان.', skills: [['cinematography', 2], ['premiere', 3], ['davinci', 3], ['after_effects', 2], ['drone', 3], ['lighting', 2]], workTypes: ['freelance', 'full_time'], expectedSalary: 11000, projectRate: 28000, availability: 'available' },
      [['مصور فيديو مستقل', 'عمل حر', 900, null], ['مونتير', 'وكالة إعلانية', 1500, 900]], [['دبلوم إنتاج مرئي', 'كلية تقنية', 2020]]],
    ['t3', 'نورة الزهراني', 'noura@medialink.demo', { headline: 'خريجة صحافة — مهتمة بالصحافة الاستقصائية', specialty: 'journalism', secondary: ['content'], city: 'jeddah', bio: 'خريجة صحافة حديثة، أنجزت خلال الدراسة تحقيقاً استقصائياً عن هدر الغذاء وتقارير ميدانية منشورة في صحيفة الكلية. أبحث عن فرصة أولى في غرفة أخبار رقمية.', skills: [['news_writing', 2], ['investigative', 2], ['interviewing', 2], ['arabic_writing', 3], ['fact_checking', 2], ['english_writing', 1]], workTypes: ['full_time', 'coop'], expectedSalary: 7000, availability: 'available', student: false },
      [], [['بكالوريوس الإعلام — صحافة', 'جامعة سعودية', 2026]]],
    ['t4', 'عبدالله الحربي', 'abdullah@medialink.demo', { headline: 'معلق صوتي ومنتج بودكاست', specialty: 'voiceover', secondary: ['podcast'], city: 'dammam', bio: 'معلق صوتي ومنتج بودكاست، سجلت تعليقات لأفلام تعريفية وإعلانات إذاعية، وأنتجت موسمين من بودكاست ثقافي.', skills: [['voice_acting', 3], ['audio_mixing', 3], ['podcast_production', 3], ['sound_recording', 2], ['scriptwriting', 1]], workTypes: ['freelance', 'remote'], projectRate: 4000, availability: 'busy' },
      [['معلق صوتي مستقل', 'عمل حر', 1200, null]], [['بكالوريوس الإعلام', 'جامعة سعودية', 2021]]],
    ['t5', 'لمى القحطاني', 'lama@medialink.demo', { headline: 'مصممة موشن جرافيك وإنفوجرافيك', specialty: 'animation', secondary: ['design'], city: 'riyadh', bio: 'أصمم موشن جرافيك وإنفوجرافيك يبسّط البيانات والرسائل المؤسسية، وأعمل مع فرق التسويق على هويات بصرية متحركة.', skills: [['motion_graphics', 3], ['after_effects', 3], ['animation_2d', 2], ['illustrator', 3], ['infographics', 3], ['brand_identity', 2]], workTypes: ['remote', 'freelance', 'full_time'], expectedSalary: 12000, projectRate: 9000, availability: 'available' },
      [['مصممة موشن', 'وكالة تسويق رقمي', 1100, null]], [['بكالوريوس التصميم الجرافيكي', 'جامعة سعودية', 2022]]],
    ['t6', 'سلطان الشهري', 'sultan@medialink.demo', { headline: 'مصور فوتوغرافي للفعاليات والسياحة', specialty: 'photography', secondary: [], city: 'abha', bio: 'مصور فوتوغرافي متخصص في الفعاليات وتصوير الطبيعة والسياحة في منطقة عسير، مع خبرة في الإضاءة ومعالجة الصور.', skills: [['event_photography', 3], ['photo_editing', 3], ['lightroom', 3], ['photoshop', 2], ['lighting', 3], ['drone', 1]], workTypes: ['freelance', 'temp'], projectRate: 3500, availability: 'available' },
      [['مصور مستقل', 'عمل حر', 1900, null]], [['دبلوم التصوير الضوئي', 'معهد تدريب', 2019]]],
    ['t7', 'هيا الدوسري', 'haya@medialink.demo', { headline: 'أخصائية إعلام رقمي وإدارة منصات', specialty: 'digital', secondary: ['content'], city: 'khobar', bio: 'أدير حسابات علامات تجارية على منصات التواصل، وأخطط للحملات وأقيس أداءها، وأكتب المحتوى الإعلاني.', skills: [['social_strategy', 3], ['copywriting', 3], ['analytics', 2], ['campaign_mgmt', 2], ['seo', 1], ['ai_tools', 2]], workTypes: ['full_time', 'remote', 'freelance'], expectedSalary: 10000, projectRate: 18000, availability: 'available' },
      [['أخصائية تسويق رقمي', 'شركة تجزئة', 800, null]], [['بكالوريوس العلاقات العامة', 'جامعة سعودية', 2023]]],
    ['t8', 'مازن الشمري', 'mazen@medialink.demo', { headline: 'طالب إعلام — تقديم وإلقاء', specialty: 'presenting', secondary: ['reporting'], city: 'makkah', bio: 'طالب في السنة الثالثة بقسم الإعلام، قدمت فعاليات جامعية وبرنامجاً إذاعياً طلابياً، وأبحث عن تدريب صيفي في التقديم.', skills: [['presenting', 2], ['interviewing', 2], ['live_broadcast', 1], ['voice_acting', 1], ['english_writing', 2]], workTypes: ['summer', 'coop', 'part_time'], availability: 'available', student: true },
      [], [['بكالوريوس الإعلام (قيد الدراسة)', 'جامعة سعودية', 2027]]]
  ];
  T_.forEach(([id, name, email, p, exps, edus]) => {
    user(id, 'talent', name, email, id === 't1' ? { plan: 'talent_pro' } : {});
    ins('profiles', Object.assign({ userId: id, languages: [{ name: 'العربية', level: 'native' }, { name: 'الإنجليزية', level: id === 't8' || id === 't7' ? 'fluent' : 'good' }], links: [{ label: 'LinkedIn', url: 'https://www.linkedin.com/' }], visibility: 'public', contactVisibility: 'registered', phone: '05xxxxxxxx', matchConsent: true, alerts: true, relocate: false }, p, { skills: p.skills.map(([sid, level]) => ({ id: sid, level })) }));
    ins('portfolios', { userId: id, title: 'معرض الأعمال' });
    exps.forEach(([title, org, startAgo, endAgo]) => ins('experiences', { userId: id, title, org, start: ago(startAgo), end: endAgo ? ago(endAgo) : null, desc: '' }));
    edus.forEach(([degree, school, year]) => ins('educations', { userId: id, degree, school, year }));
  });

  /* ---- Organizations, clients, trainers, admin ---- */
  const orgs = [
    ['o1', 'org', 'منسق التوظيف — الأفق', 'ufuq@medialink.demo', 'org1', 'قناة الأفق', 'tv', 'riyadh', true, 'قناة تلفزيونية إخبارية وثقافية تبث من الرياض، وتنتج برامج حوارية وتقارير ميدانية يومية.'],
    ['o2', 'org', 'إدارة التحرير — المدار', 'madar@medialink.demo', 'org2', 'صحيفة المدار الرقمية', 'press', 'jeddah', true, 'صحيفة رقمية تغطي الشأن المحلي والاقتصادي، وتستقطب الخريجين في برنامج سنوي للصحفيين الجدد.'],
    ['o3', 'org', 'استوديو نخلة', 'nakhla@medialink.demo', 'org3', 'استوديو نخلة للإنتاج', 'production', 'riyadh', false, 'شركة إنتاج مرئي ومسموع للأفلام التعريفية والوثائقية والمحتوى المؤسسي.'],
    ['o4', 'org', 'وكالة صدى', 'sada@medialink.demo', 'org4', 'وكالة صدى للتسويق', 'agency', 'dammam', true, 'وكالة إعلان وتسويق رقمي تخدم العلامات التجارية في المنطقة الشرقية.'],
    ['c1', 'client', 'مدير التسويق — الواحة', 'waha@medialink.demo', 'org5', 'شركة رحلات الواحة', 'private', 'abha', true, 'شركة سياحة داخلية تنظم رحلات ثقافية وبيئية في جنوب المملكة.']
  ];
  orgs.forEach(([id, role, name, email, oid, oname, type, city, verified, about]) => {
    user(id, role, name, email, { orgId: oid, plan: id === 'o1' ? 'org_pro' : 'org_free' });
    ins('organizations', { id: oid, name: oname, type, city, verified, about, website: 'https://example.com', ownerId: id, isClient: role === 'client', field: type === 'agency' ? 'business' : type === 'private' ? 'tourism' : 'news' });
  });
  user('c2', 'client', 'خالد المالكي', 'khaled@medialink.demo');
  user('tr1', 'trainer', 'د. منى الحارثي', 'muna@medialink.demo');
  user('tr2', 'trainer', 'أ. ياسر البلوي', 'yasser@medialink.demo');
  ins('instructors', { userId: 'tr1', bio: 'أكاديمية في الصحافة الرقمية، تدرّس التحقق من المعلومات وكتابة السيناريو الوثائقي منذ أكثر من عشر سنوات.', expertise: ['journalism', 'script'], verified: true });
  ins('instructors', { userId: 'tr2', bio: 'مدير تصوير ومونتير عمل على أفلام وثائقية وبرامج تلفزيونية، ويدرّب على التصوير السينمائي وتصحيح الألوان.', expertise: ['videography', 'editing'], verified: true });
  user('ad1', 'admin', 'إدارة المنصة', 'admin@medialink.demo');

  /* ---- Portfolio works ---- */
  const W = [
    ['w1', 't1', 'ذاكرة الطين: عمارة عسير التقليدية', 'documentary', 'tourism', 'إخراج وكتابة', 'فيلم وثائقي قصير (18 دقيقة) يتتبع حرفة البناء بالطين والحجر في قرى عسير عبر ثلاثة أجيال من البنّائين.', 'Sony FX6، DaVinci Resolve، Premiere Pro', 'مهرجان أفلام محلي', ['cinematography', 'documentary_research', 'directing', 'davinci'], 'verified', 420],
    ['w2', 't1', 'رحلة إلى العلا — فيلم ترويجي', 'advideo', 'tourism', 'إخراج وتصوير', 'فيلم ترويجي مدته 90 ثانية لرحلات ثقافية، صُوّر على مدى ثلاثة أيام مع لقطات جوية.', 'DJI Mavic 3، Premiere Pro', 'شركة سياحة', ['cinematography', 'drone', 'premiere'], 'declared', 300],
    ['w3', 't1', 'أصوات السوق القديم', 'short', 'culture', 'إخراج وإنتاج', 'فيلم قصير عن الباعة في سوق شعبي، يعتمد الصوت الطبيعي دون تعليق.', 'Sony A7S III', '', ['directing', 'producing'], 'declared', 200],
    ['w4', 't2', 'تغطية معرض تقني — فيديو ملخص', 'advideo', 'tech', 'تصوير ومونتاج', 'فيديو ملخص لمعرض تقني بثلاث نسخ للمنصات المختلفة.', 'Premiere Pro، After Effects', 'جهة منظمة', ['premiere', 'after_effects', 'cinematography'], 'verified', 150],
    ['w5', 't2', 'لقطات جوية لساحل جدة', 'photo', 'tourism', 'تصوير جوي', 'مجموعة لقطات جوية بالدرون لكورنيش جدة وقت الغروب مع تصحيح ألوان سينمائي.', 'DJI Air 3، DaVinci Resolve', '', ['drone', 'davinci'], 'declared', 120],
    ['w6', 't3', 'تحقيق: أين يذهب فائض المطاعم؟', 'investigation', 'environment', 'إعداد وكتابة', 'تحقيق استقصائي طلابي عن هدر الغذاء في مطاعم جدة، اعتمد على مقابلات وبيانات ميدانية من 40 مطعماً.', 'مقابلات ميدانية، جداول بيانات', 'صحيفة الكلية', ['investigative', 'interviewing', 'arabic_writing', 'fact_checking'], 'declared', 90],
    ['w7', 't3', 'تقرير: الحرفيون الشباب في البلد', 'report', 'culture', 'كتابة وتصوير', 'تقرير ميداني عن جيل جديد من الحرفيين في جدة التاريخية.', 'Canon M50', 'صحيفة الكلية', ['news_writing', 'interviewing'], 'declared', 60],
    ['w8', 't4', 'تعليق صوتي — فيلم تعريفي لمستشفى', 'voiceover', 'health', 'تعليق صوتي وهندسة صوت', 'تعليق صوتي بالعربية الفصحى لفيلم تعريفي مدته 4 دقائق مع مكساج نهائي.', 'Neumann U87، Adobe Audition', 'جهة صحية', ['voice_acting', 'audio_mixing'], 'verified', 70],
    ['w9', 't4', 'بودكاست «حكايا المكان» — الموسم الثاني', 'podcast', 'culture', 'إعداد وتقديم وإنتاج', 'بودكاست ثقافي من 10 حلقات عن تاريخ الأحياء القديمة.', 'Zoom H6، Reaper', '', ['podcast_production', 'sound_recording', 'audio_mixing'], 'declared', 110],
    ['w10', 't5', 'موشن جرافيك: رحلة المعاملة الحكومية', 'motion', 'government', 'تصميم وتحريك', 'فيديو موشن جرافيك (60 ثانية) يشرح خطوات خدمة إلكترونية.', 'After Effects، Illustrator', 'جهة حكومية', ['motion_graphics', 'after_effects', 'illustrator'], 'verified', 230],
    ['w11', 't5', 'إنفوجرافيك: اقتصاد صناعة المحتوى', 'infographic', 'business', 'تصميم', 'سلسلة إنفوجرافيك من 5 لوحات عن أرقام صناعة المحتوى.', 'Illustrator', '', ['infographics', 'illustrator'], 'declared', 140],
    ['w12', 't6', 'مهرجان الورد — تغطية فوتوغرافية', 'photo', 'tourism', 'تصوير', 'تغطية فوتوغرافية لمهرجان موسمي من 120 صورة معالجة.', 'Canon R5، Lightroom', 'جهة منظمة', ['event_photography', 'lightroom', 'photo_editing'], 'verified', 210],
    ['w13', 't7', 'حملة «صيفنا غير» على منصات التواصل', 'adcopy', 'tourism', 'تخطيط وكتابة وإدارة', 'حملة محتوى من 30 منشوراً على ثلاث منصات مع تقرير أداء.', 'Meta Business Suite، Canva', 'شركة سياحة', ['social_strategy', 'copywriting', 'campaign_mgmt'], 'verified', 95],
    ['w14', 't8', 'برنامج «صباح الجامعة» الإذاعي', 'radio', 'education', 'تقديم', 'برنامج إذاعي طلابي أسبوعي، قدمت 12 حلقة منه.', 'إذاعة الجامعة', 'إذاعة طلابية', ['presenting', 'interviewing'], 'declared', 40]
  ];
  W.forEach(([id, userId, title, type, field, role, desc, tools, beneficiary, skills, ownership, likes], i) => ins('mediaProjects', { id, userId, title, type, field, role, desc, tools, beneficiary, skills, ownership, likes, status: 'published', date: ago(60 + i * 25).slice(0, 10), url: 'https://example.com/work/' + id, createdAt: ago(40 + i * 5) }));

  /* ---- Jobs ---- */
  const J = [
    ['j1', 'o1', 'org1', 'مراسل/ة ميداني/ة', 'reporting', 'permanent', 'full_time', 'riyadh', false, 2, ['news_writing', 'interviewing', 'presenting', 'live_broadcast'], 9000, 12000, true, 'تغطية الأحداث الميدانية في الرياض وإعداد تقارير يومية للنشرات، والظهور المباشر عند الحاجة.', 'بكالوريوس إعلام أو ما يعادله', 20, 3],
    ['j2', 'o2', 'org2', 'محرر/ة أخبار رقمية — برنامج حديثي التخرج', 'journalism', 'graduate', 'full_time', 'jeddah', false, 0, ['news_writing', 'arabic_writing', 'fact_checking', 'seo'], 0, 0, false, 'برنامج لمدة عام لتأهيل الخريجين في غرفة الأخبار الرقمية: تحرير، تحقق، وكتابة للويب.', 'بكالوريوس إعلام — دفعة 2025 أو 2026', 25, 6],
    ['j3', 'o1', 'org1', 'مونتير/ة أخبار', 'editing', 'permanent', 'full_time', 'riyadh', false, 2, ['premiere', 'davinci', 'after_effects'], 8000, 11000, true, 'مونتاج التقارير الإخبارية اليومية والبرامج الحوارية ضمن مواعيد بث صارمة.', 'خبرة في غرفة أخبار', 15, 9],
    ['j4', 'o4', 'org4', 'مصمم/ة موشن جرافيك (عن بعد)', 'animation', 'remote', 'remote', 'dammam', true, 2, ['motion_graphics', 'after_effects', 'illustrator', 'animation_2d'], 9000, 13000, true, 'إنتاج فيديوهات موشن للعملاء وحملات المنصات بالتعاون مع فريق إبداعي.', 'معرض أعمال قوي', 30, 2],
    ['j5', 'o2', 'org2', 'تدريب تعاوني — صحافة استقصائية', 'journalism', 'coop', 'coop', 'jeddah', false, 0, ['investigative', 'interviewing', 'arabic_writing'], 0, 0, false, 'تدريب تعاوني لطلاب الإعلام ضمن فريق التحقيقات لمدة فصل دراسي.', 'طالب إعلام في سنة التخرج', 18, 4],
    ['j6', 'o4', 'org4', 'مدير/ة محتوى منصات التواصل', 'digital', 'permanent', 'full_time', 'dammam', false, 2, ['social_strategy', 'copywriting', 'analytics', 'campaign_mgmt'], 10000, 14000, true, 'قيادة خطط المحتوى لعملاء الوكالة وقياس الأداء وإدارة فريق كتّاب.', 'خبرة في الوكالات', 22, 1]
  ];
  J.forEach(([id, ownerId, orgId, title, specialty, jobKind, workType, city, remote, minYears, skills, salaryMin, salaryMax, salaryDisclosed, desc, quals, dl, ago_]) =>
    ins('jobs', { id, ownerId, orgId, title, specialty, jobKind, workType, city, remote, minYears, skills, salaryMin, salaryMax, salaryDisclosed, desc, qualifications: quals, requiredFiles: ['cv', 'portfolio'], deadline: daysFrom(dl), status: 'open', weights: null, createdAt: ago(ago_) }));

  /* ---- Marketplace projects ---- */
  const P = [
    ['p1', 'c1', 'إنتاج فيلم وثائقي قصير عن السياحة في عسير', 'documentary', 'tourism', 'documentary', 35000, 50000, 45, 'abha', false, ['cinematography', 'drone', 'documentary_research', 'premiere', 'davinci', 'scriptwriting'], 'فيلم وثائقي (10–15 دقيقة) يعرّف بالتجارب السياحية الثقافية والطبيعية في عسير، للعرض في المعارض والمنصات.', 'فيلم نهائي بدقة 4K، نسخة قصيرة 60 ثانية، ترجمة إنجليزية', 'receiving', 4],
    ['p2', 'c2', 'تصوير حفل تخرج عائلي', 'photo', 'education', 'photography', 2500, 4000, 1, 'jeddah', false, ['event_photography', 'photo_editing', 'lighting'], 'تصوير حفل تخرج في قاعة (4 ساعات) مع تسليم 150 صورة معالجة.', '150 صورة معالجة خلال أسبوع', 'new', 1],
    ['p3', 'o3', 'تعليق صوتي لفيلم تعريفي (عربي فصيح)', 'voiceover', 'business', 'voiceover', 3000, 6000, 7, 'riyadh', true, ['voice_acting', 'audio_mixing'], 'تعليق صوتي لفيلم تعريفي مدته 5 دقائق مع ملف صوتي نظيف جاهز للمكساج.', 'ملف WAV نهائي + نسخة بدون موسيقى', 'in_progress', 12],
    ['p4', 'c1', 'حملة محتوى لمنصات التواصل — موسم الصيف', 'adcopy', 'tourism', 'digital', 15000, 25000, 30, 'abha', true, ['social_strategy', 'copywriting', 'campaign_mgmt'], 'تخطيط وتنفيذ حملة صيفية على ثلاث منصات للترويج للرحلات.', '30 منشوراً + تقرير أداء', 'completed', 70],
    ['p5', 'o4', 'فيديو موشن جرافيك تعريفي 60 ثانية', 'motion', 'tech', 'animation', 8000, 12000, 21, 'dammam', true, ['motion_graphics', 'after_effects', 'illustrator', 'storyboarding'], 'فيديو موشن يشرح تطبيقاً جديداً لعميل الوكالة، يشمل الستوري بورد والتحريك.', 'ستوري بورد + فيديو نهائي بنسختين', 'reviewing', 6],
    ['p6', 'c2', 'تصوير معرض فني', 'photo', 'culture', 'photography', 2000, 3000, 2, 'abha', false, ['event_photography', 'lightroom'], 'تصوير افتتاح معرض فني مع لقطات للأعمال.', '80 صورة معالجة', 'completed', 90]
  ];
  P.forEach(([id, ownerId, title, contentType, field, specialty, budgetMin, budgetMax, durationDays, city, remote, skills, desc, outputs, status, ago_]) =>
    ins('clientRequests', { id, ownerId, title, contentType, field, specialty, budgetMin, budgetMax, durationDays, city, remote, skills, desc, outputs, status, deliveryDate: daysFrom(durationDays + 10 - ago_), weights: null, createdAt: ago(ago_) }));

  const PR = [
    ['pr1', 'p1', 't1', 42000, 40, 'أقترح معالجة بصرية تعتمد ثلاث شخصيات محلية (مرشد، حرفية، مزارع) مع لقطات جوية للمدرجات الزراعية، وبحث ميداني مسبق لمدة أسبوع.', ['w1', 'w2'], 'pending'],
    ['pr2', 'p1', 't2', 30000, 35, 'تصوير بفريق من شخصين مع درون وتصحيح ألوان سينمائي. أحتاج كاتب سيناريو من طرفكم أو نضيفه بتكلفة إضافية.', ['w5'], 'pending'],
    ['pr3', 'p5', 't5', 9500, 18, 'ستوري بورد خلال 4 أيام ثم التحريك على مرحلتين مع جولتي تعديل.', ['w10'], 'pending'],
    ['pr4', 'p3', 't4', 4500, 5, 'تسجيل في استوديو معزول مع جولة تعديل واحدة.', ['w8'], 'accepted'],
    ['pr5', 'p4', 't7', 20000, 30, 'خطة محتوى أسبوعية مع تقويم نشر وتقارير أداء نصف شهرية.', ['w13'], 'accepted'],
    ['pr6', 'p6', 't6', 2800, 2, 'تغطية كاملة للافتتاح وتسليم خلال 48 ساعة.', ['w12'], 'accepted']
  ];
  PR.forEach(([id, projectId, userId, price, days, text, works, status], i) => ins('proposals', { id, projectId, userId, price, days, text, works, status, createdAt: ago(3 + i) }));
  ins('contracts', { id: 'k1', projectId: 'p3', proposalId: 'pr4', clientId: 'o3', providerId: 't4', amount: 4500, commission: 450, status: 'active', createdAt: ago(10) });
  ins('contracts', { id: 'k2', projectId: 'p4', proposalId: 'pr5', clientId: 'c1', providerId: 't7', amount: 20000, commission: 2000, status: 'completed', createdAt: ago(65), completedAt: ago(35) });
  ins('contracts', { id: 'k3', projectId: 'p6', proposalId: 'pr6', clientId: 'c2', providerId: 't6', amount: 2800, commission: 280, status: 'completed', createdAt: ago(88), completedAt: ago(85) });
  ins('reviews', { targetId: 't7', authorId: 'c1', contractId: 'k2', rating: 5, text: 'التزام بالمواعيد وتقارير أداء واضحة، وتفاعل الجمهور تجاوز توقعاتنا.', createdAt: ago(34) });
  ins('reviews', { targetId: 't6', authorId: 'c2', contractId: 'k3', rating: 4, text: 'صور ممتازة وتسليم سريع، وكان يمكن أن تكون اللقطات العامة أكثر.', createdAt: ago(84) });
  ins('reviews', { targetId: 'o3', authorId: 't4', contractId: 'k1', rating: 5, text: 'وصف واضح للمطلوب ودفع في الموعد.', createdAt: ago(5), kind: 'client' });

  /* ---- Applications ---- */
  [['a1', 'j2', 't3', 'shortlisted'], ['a2', 'j1', 't8', 'submitted'], ['a3', 'j3', 't2', 'interview'], ['a4', 'j4', 't5', 'submitted'], ['a5', 'j5', 't3', 'submitted']]
    .forEach(([id, jobId, userId, stage], i) => ins('applications', { id, jobId, userId, stage, cover: 'أرغب في الانضمام لفريقكم، وأرفقت ملفي ومعرض أعمالي.', notes: '', createdAt: ago(2 + i) }));

  /* ---- Academy ---- */
  const C = [
    ['co1', 'tr1', 'التحقق من الأخبار والمعلومات', 'journalism', 0, ['fact_checking', 'investigative'], 'published', 'منهجية عملية للتحقق من الأخبار والصور والفيديوهات قبل النشر، مع تطبيقات على حالات حقيقية من الإعلام العربي.'],
    ['co2', 'tr2', 'التصوير السينمائي للأفلام الوثائقية', 'videography', 450, ['cinematography', 'lighting', 'drone'], 'published', 'من اختيار العدسة وبناء الكادر إلى الإضاءة الطبيعية والتصوير الجوي في الوثائقي.'],
    ['co3', 'tr2', 'تصحيح الألوان في DaVinci Resolve', 'editing', 300, ['davinci'], 'published', 'سير عمل تصحيح الألوان والتدرج اللوني من اللقطة الخام حتى التسليم.'],
    ['co4', 'tr1', 'كتابة السيناريو الوثائقي', 'script', 250, ['scriptwriting', 'documentary_research'], 'pending', 'بناء البنية السردية للفيلم الوثائقي وكتابة المعالجة والسيناريو.'],
    ['co5', 'tr2', 'الموشن جرافيك للأخبار', 'animation', 350, ['motion_graphics', 'after_effects', 'storyboarding'], 'published', 'تصميم وتحريك عناصر الجرافيك الإخباري والإنفوجرافيك المتحرك.']
  ];
  C.forEach(([id, trainerId, title, specialty, price, skills, status, desc], i) => ins('courses', {
    id, trainerId, title, specialty, price, skills, status, desc, level: i % 2 ? 'متوسط / Intermediate' : 'مبتدئ / Beginner', live: id === 'co2', liveDate: id === 'co2' ? daysFrom(9) : null, createdAt: ago(50 - i * 6),
    lessons: [
      { id: 'l1', kind: 'video', title: 'مدخل وأهداف الدورة', min: 12 },
      { id: 'l2', kind: 'video', title: 'المفاهيم والأدوات الأساسية', min: 25 },
      { id: 'l3', kind: 'file', title: 'دليل مرجعي قابل للتنزيل', min: 10 },
      { id: 'l4', kind: 'project', title: 'مشروع تطبيقي: نفّذ وارفع عملك', min: 60 }
    ],
    quiz: id === 'co1' ? [
      { q: 'ما الخطوة الأولى عند التحقق من صورة متداولة؟', o: ['مشاركتها لمعرفة رأي الجمهور', 'البحث العكسي عن مصدرها الأول', 'التأكد من دقة ألوانها'], a: 1 },
      { q: 'أي مما يلي يُعد مصدراً أولياً؟', o: ['حساب ينقل عن «مصادر مطلعة»', 'البيان الرسمي المنشور من الجهة نفسها', 'تعليق في منتدى'], a: 1 },
      { q: 'ماذا تفعل إذا تعذّر التحقق قبل موعد النشر؟', o: ['تنشر مع الإشارة إلى عدم التحقق أو تؤجل النشر', 'تنشر كخبر مؤكد', 'تحذف المصادر'], a: 0 }
    ] : [
      { q: 'ما الهدف من المشروع التطبيقي في الدورة؟', o: ['ملء الوقت', 'تحويل المهارة إلى عمل قابل للعرض في المعرض', 'لا هدف له'], a: 1 },
      { q: 'متى تحصل على شهادة الإتمام؟', o: ['فور التسجيل', 'بعد إتمام الدروس واجتياز الاختبار', 'بعد دفع رسوم إضافية'], a: 1 }
    ]
  }));
  ins('enrollments', { id: 'e1', courseId: 'co1', userId: 't3', done: ['l1', 'l2', 'l3', 'l4'], quizScore: 100, certificateId: 'ML-CERT-2026-0001', completedAt: ago(12), createdAt: ago(30) });
  ins('enrollments', { id: 'e2', courseId: 'co3', userId: 't2', done: ['l1'], createdAt: ago(8), paid: 300 });
  ins('enrollments', { id: 'e3', courseId: 'co2', userId: 't1', done: ['l1', 'l2'], createdAt: ago(15), paid: 450 });
  ins('reviews', { targetId: 'co1', authorId: 't3', rating: 5, text: 'دورة عملية جداً، طبقت ما تعلمته في تحقيقي الأول.', kind: 'course', createdAt: ago(11) });

  /* ---- Community ---- */
  [['po1', 't1', 'achievement', 'اختير فيلم «ذاكرة الطين» ضمن العروض الرسمية لمهرجان أفلام محلي. شكراً لكل من ساعد في البحث الميداني.', 3],
   ['po2', 't5', 'collab', 'أبحث عن معلق/ة صوتي/ة لفيديو موشن تعريفي (60 ثانية) بالعربية الفصحى. من يرغب في التعاون يراسلني.', 2],
   ['po3', 't3', 'question', 'لخريجي الصحافة: ما أفضل طريقة لعرض تحقيق طلابي في معرض الأعمال دون كشف بيانات المصادر؟', 1],
   ['po4', 'o3', 'opportunity', 'نبحث عن فريق صغير (مصور + مونتير) لسلسلة أفلام مؤسسية قصيرة خلال الربع القادم. التفاصيل قريباً في سوق المشاريع.', 5],
   ['po5', 'tr1', 'discussion', 'كيف تغيّر أدوات الذكاء الاصطناعي عمل غرف الأخبار في التحقق من الصور؟ شاركوا تجاربكم.', 6]]
    .forEach(([id, authorId, kind, text, d]) => ins('posts', { id, authorId, kind, text, likes: [], comments: id === 'po3' ? [{ authorId: 'tr1', text: 'اعرضي المنهجية والنتائج، وأخفي أسماء المصادر مع توضيح أنها محفوظة لديك.', at: ago(0.5) }] : [], status: 'visible', createdAt: ago(d) }));
  ins('follows', { followerId: 't3', followeeId: 'tr1' }); ins('follows', { followerId: 't2', followeeId: 'org1' });

  /* ---- Verification, reports, subscriptions, payments ---- */
  [['t1', 'identity', 'approved'], ['t1', 'qualification', 'approved'], ['t6', 'identity', 'approved'], ['t5', 'identity', 'approved'], ['t7', 'experience', 'approved'],
   ['t3', 'qualification', 'pending'], ['o3', 'organization', 'pending'], ['t2', 'ownership', 'pending']]
    .forEach(([userId, kind, status], i) => ins('verifications', { userId, kind, status, evidence: kind === 'ownership' ? 'w5' : 'مستند مرفق', note: '', createdAt: ago(5 + i) }));
  ins('reports', { targetKind: 'post', targetId: 'po4', reporterId: 't2', reason: 'إعلان قبل نشر التفاصيل الرسمية', status: 'open', createdAt: ago(1) });
  ins('subscriptions', { userId: 'o1', plan: 'org_pro', status: 'active', start: ago(40), renew: daysFrom(-10 + 30) });
  ins('subscriptions', { userId: 't1', plan: 'talent_pro', status: 'active', start: ago(20), renew: daysFrom(10) });
  [['subscription', 'o1', 499, 499, 40], ['subscription', 'o1', 499, 499, 10], ['subscription', 't1', 29, 29, 20], ['project', 'c1', 20000, 2000, 35], ['project', 'c2', 2800, 280, 85], ['course', 't2', 300, 60, 8], ['course', 't1', 450, 90, 15]]
    .forEach(([kind, payerId, amount, fee, d]) => ins('payments', { kind, payerId, amount, platformFee: fee, status: 'paid', simulated: true, createdAt: ago(d) }));

  /* ---- Messages & notifications ---- */
  ins('messages', { from: 'c1', to: 't1', text: 'مرحباً ريم، اطلعنا على عرضك لفيلم عسير. هل يمكن إضافة نسخة عمودية للمنصات ضمن الميزانية؟', read: false, createdAt: ago(1) });
  ins('messages', { from: 't1', to: 'c1', text: 'أهلاً بكم، نعم ممكن نسخة عمودية 60 ثانية دون تكلفة إضافية إذا اعتُمد الجدول المقترح.', read: true, createdAt: ago(0.8) });
  ins('messages', { from: 'o2', to: 't3', text: 'شكراً لتقديمك على برنامج حديثي التخرج. تم إدراجك في القائمة المختصرة وسنتواصل لتحديد موعد المقابلة.', read: false, createdAt: ago(1.5) });
  [['t1', 'new_message', 'رسالة جديدة من شركة رحلات الواحة', 'messages'], ['t3', 'app_update', 'تم نقل طلبك إلى القائمة المختصرة: محرر/ة أخبار رقمية', 'job-j2'],
   ['c1', 'new_offer', 'عرض جديد على مشروعك: إنتاج فيلم وثائقي قصير عن السياحة في عسير', 'project-p1'], ['t4', 'deadline', 'اقترب موعد تسليم: تعليق صوتي لفيلم تعريفي', 'project-p3'],
   ['t1', 'new_course', 'دورة جديدة في مجالك: التصوير السينمائي للأفلام الوثائقية', 'course-co2'], ['ad1', 'admin', 'طلبات توثيق بانتظار المراجعة: 3', 'admin']]
    .forEach(([userId, type, text, link], i) => ins('notifications', { userId, type, text, link, read: false, createdAt: ago(i * 0.3) }));

  /* ---- Pre-computed AI matches for open posts ---- */
  Store.where('jobs', j => j.status === 'open').forEach(j => runMatching('job', j, { store: true }));
  Store.where('clientRequests', p => ['new', 'receiving', 'reviewing'].includes(p.status)).forEach(p => runMatching('project', p, { store: true }));
  Store.data.aiMatches.forEach(m => { m.demo = true; });
  Store.save();
}
