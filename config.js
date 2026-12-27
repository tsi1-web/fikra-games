// إعدادات الموقع
window.FIKRA = {
  // رابط بيانات الألعاب من Apps Script (لوحة التحكم). يُكتب بعد إضافة خاصية api في Code.gs
  API_URL: 'https://script.google.com/macros/s/AKfycbzfg71j0vAuze7H1uPJraRiJZdNaoMVhLN67T02JihOWUSYHM5xtWlkd7Gwgi1hN9ZUdA/exec?api=games',
  // نسخة احتياطية من البيانات تُستخدم إذا تعذّر الوصول إلى Apps Script
  FALLBACK_URL: 'data/games.json',
  // صور المشاهد المحفوظة داخل الموقع (assets/frames/المعرّف_رقم.jpg) — أسرع وأضمن من Drive
  // اللعبة غير الموجودة هنا تُعرض صورها من Google Drive تلقائيًا
  LOCAL_FRAMES: { hurricane: 5, boats: 3, balance: 3, tower: 4, basketball: 3, cups: 3, fishing: 2, chef: 3, train: 4, letters: 3, gmxd8fumn: 5, gmxef4289: 5, gmxn7lkiy: 5, hospital: 5, missing: 5 },
  // ألعاب مستضافة داخل الموقع (play/الاسم.html) لتحفظ أسئلة المعلم على جهازه
  LOCAL_PLAY: {
    hurricane: '/play/hurricane', boats: '/play/boats', balance: '/play/balance',
    tower: '/play/tower', basketball: '/play/basketball', cups: '/play/cups', chef: '/play/chef',
    gmxd8fumn: '/play/mazad', // المزاد المعرفي
    gmxef4289: '/play/salal' // السلال المراوغة
  },
  // ألعاب تُعرض من هنا مباشرة (بدون لوحة التحكم)
  EXTRA_GAMES: [
    { id: 'hospital', title: 'مستشفى المعلومة', url: 'https://fikra-games.vercel.app/play/hospital', video: '1dla8w4w3CcYU1jBxc0QnmEM6xzhv1j4C', poster: '', frames: [],
      desc: 'وصلت المعلومة الخاطئة بسيارة الإسعاف، ونبضها غير مستقر! يفحص الطالب الجملة ليكتشف الكلمة المصابة، ثم يختار من صيدلية التصحيح الدواء الصحيح، فتتعافى المعلومة ويظهر التقرير الطبي. يضيف المعلم أسئلة درسه من «غرفة المعلم والمعلمة» ويعدّلها متى شاء.',
      steps: ['شاهد فيديو الشرح.', 'اضغط «ابدأ اللعب الآن»، وافتح «غرفة المعلم والمعلمة» وأضف أسئلة درسك.', 'اختر القسم واعرض اللعبة على شاشة الفصل.'] },
    { id: 'missing', title: 'السؤال المفقود', url: 'https://fikra-games.vercel.app/play/missing', video: '19MQotpJA2dEDIHZnroBTL4Oun80VWKDr', poster: '', frames: [],
      desc: 'الإجابة موجودة… لكن أين سؤالها؟ يفتح الطلاب ملفات التحقيق واحدًا تلو الآخر، وفي كل ملف إجابة جاهزة عليهم أن يكتشفوا السؤال الذي يقود إليها. وفي النهاية تجتمع الأدلة كلها لحل «القضية الأخيرة». تُلعب فرديًا أو بين الفرق، ويكتب المعلم أسئلة درسه من خانة «التحديات» ويعدّلها متى شاء.',
      steps: ['شاهد فيديو الشرح، ثم اضغط «ابدأ اللعب الآن» و«ابدأ التحقيق»، واختر اللعب الفردي أو الفرق.', 'افتح خانة «التحديات» واكتب إجابات درسك وأسئلتها. تُحفظ على جهازك تلقائيًا.', 'اضغط «افتح ملف القضية» واعرض اللعبة على شاشة الفصل.'] }
  ],
  // بوسترات «كيف ألعب؟» المحفوظة داخل الموقع. اللعبة غير الموجودة هنا تأخذ البوستر من لوحة التحكم (إن وُجد)
  LOCAL_POSTERS: {
    hurricane: 'assets/posters/hurricane.webp', boats: 'assets/posters/boats.webp',
    balance: 'assets/posters/balance.webp', tower: 'assets/posters/tower.webp',
    basketball: 'assets/posters/basketball.webp', cups: 'assets/posters/cups.webp',
    fishing: 'assets/posters/fishing.webp', chef: 'assets/posters/chef.webp',
    train: 'assets/posters/train.webp', letters: 'assets/posters/letters.webp',
    gmxd8fumn: 'assets/posters/gmxd8fumn.webp', // المزاد المعرفي
    gmxef4289: 'assets/posters/gmxef4289.webp', // السلال المراوغة
    gmxn7lkiy: 'assets/posters/gmxn7lkiy.webp', // عجلة الأسماء
    hospital: 'assets/posters/hospital.webp', // مستشفى المعلومة
    missing: 'assets/posters/missing.webp' // السؤال المفقود
  }
};
