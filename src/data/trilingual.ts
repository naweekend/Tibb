export type AppLocale = 'en' | 'ur' | 'roman';

export interface AppDictionary {
  appName: string;
  tagline: string;
  careMadeSimple: string;
  heroHeadline: string;
  heroSubline: string;
  oneQuestionLabel: string;
  yes: string;
  no: string;
  unsure: string;
  urduAudio: string;
  voiceInput: string;
  recordingStop: string;
  transcribingAudio: string;
  helpMeNow: string;
  gharanaMode: string;
  bhuMode: string;
  sosEmergency: string;
  lockVault: string;
  episodesCountLabel: string;
  navHome: string;
  navCheckup: string;
  navCoach: string;
  navTriage: string;
  navChat: string;
  navRecords: string;
  navVitals: string;
  navLabs: string;
  navAlarms: string;
  navAlarmsReports: string;
  navQueue: string;
  navKit: string;
  // Person Switcher & Onboarding
  addPersonBtn: string;
  activePersonLabel: string;
  editProfileBtn: string;
  onboardingTitle: string;
  onboardingSubtitle: string;
  setPinBtn: string;
  offlineEncryptedLabel: string;
  // Chat & Calm / Stabilization
  newChatBtn: string;
  liveCameraBtn: string;
  uploadReportBtn: string;
  calmPacerTitle: string;
  calmPacerSubtitle: string;
  farHospitalTitle: string;
  farHospitalSubtitle: string;
  recordsTitle: string;
  recordsSubtitle: string;
  printSummaryBtn: string;
  // Auth
  authHeadline: string;
  authSubline: string;
  authFeature1: string;
  authFeature2: string;
  unlockVaultTitle: string;
  createVaultTitle: string;
  newAccountBtn: string;
  existingAccountsBtn: string;
  selectAccountLabel: string;
  workspaceRoleLabel: string;
  accountNameLabel: string;
  accountNamePlaceholderGharana: string;
  accountNamePlaceholderBhu: string;
  pinLabelCreate: string;
  pinLabelUnlock: string;
  pinPlaceholder: string;
  unlockBtn: string;
  createBtn: string;
  derivingKey: string;
  // Engine & Triage
  agentModeBtn: string;
  structuredCheckupBtn: string;
  agentPromptTitle: string;
  agentPromptPlaceholder: string;
  agentSendBtn: string;
  agentThinking: string;
  agentQuickChipsLabel: string;
  activeEngineCloud: string;
  activeEngineOffline: string;
  resetConversationBtn: string;
  // Result, Emergency First Aid & Location
  redBannerLabel: string;
  redHeadline: string;
  redSubline: string;
  firstAidDoNowTitle: string;
  firstAidDoNotTitle: string;
  firstAidTriggersTitle: string;
  amberBannerLabel: string;
  greenBannerLabel: string;
  homeCareStepsTitle: string;
  verifiedExplanationTitle: string;
  groundTruthVerified: string;
  amrGuardTriggered: string;
  qrSlipTitle: string;
  qrSlipSubline: string;
  locationRequiredTitle: string;
  locationRequiredBody: string;
  useGpsBtn: string;
  locatingGps: string;
  orChooseArea: string;
  allDistrictsOption: string;
  nearestFacilitiesTitle: string;
  callBtn: string;
  startNewCheckupBtn: string;
  followUpPlaceholder: string;
  followUpSubmitBtn: string;
  // Vitals
  vitalsTitle: string;
  vitalsSubtitle: string;
  vitalsTabBpSugar: string;
  vitalsTabTap: string;
  vitalsTabCamera: string;
  upperBpLabel: string;
  upperBpHint: string;
  lowerBpLabel: string;
  lowerBpHint: string;
  bpCombinedLabel: string;
  sugarLabel: string;
  sugarTypeFasting: string;
  sugarTypeRandom: string;
  vitalsSummaryTitle: string;
  analyzeVitalsBtn: string;
  saveVitalsBtn: string;
  vitalsSavedNotice: string;
  breathCounterLabel: string;
  pulseCounterLabel: string;
  tapCircleHint: string;
  resetCounterBtn: string;
  cameraDisclaimer: string;
  startCameraScanBtn: string;
  stopCameraScanBtn: string;
  // Labs, Alarms, Queue, Kit
  labsTitle: string;
  labsSubtitle: string;
  labsUploadLabel: string;
  labsSaveBtn: string;
  labsHistoryTitle: string;
  labsEmptyText: string;
  alarmsTitle: string;
  alarmsSubtitle: string;
  alarmsTestVoiceBtn: string;
  alarmsAddBtn: string;
  alarmsScheduledTitle: string;
  alarmsEmptyText: string;
  alarmsTakenToday: string;
  alarmsMarkTaken: string;
  weeklyDigestTitle: string;
  weeklyDigestSubtitle: string;
  exportPdfBtn: string;
  queueTitle: string;
  queueSubtitle: string;
  queueEpisodesTitle: string;
  queueEmptyText: string;
  queueVerifyTitle: string;
  queueVerifyBtn: string;
  kitTitle: string;
  kitSubtitle: string;
  kitMemoryTitle: string;
  kitBackupTitle: string;
  kitExportBtn: string;
  kitLoadBtn: string;
  kitRestoreBtn: string;
  kitWipeBtn: string;
  kitCommandsTitle: string;
}

export const I18N: Record<AppLocale, AppDictionary> = {
  en: {
    appName: 'tibb.',
    tagline: 'Your Health, In Perfect Tibb.',
    careMadeSimple: 'CARE, MADE SIMPLE.',
    heroHeadline: 'How are you feeling today?',
    heroSubline: 'Fast offline triage, visual first-aid pacers, and daily care.',
    oneQuestionLabel: 'ONE QUESTION AT A TIME',
    yes: 'Yes',
    no: 'No',
    unsure: 'Not Sure',
    urduAudio: 'Listen',
    voiceInput: 'Speak',
    recordingStop: 'Stop',
    transcribingAudio: 'Listening...',
    helpMeNow: 'Start Checkup',
    gharanaMode: 'Family',
    bhuMode: 'BHU / Clinic',
    sosEmergency: 'SOS',
    lockVault: 'Lock',
    episodesCountLabel: 'Checkups',
    navHome: 'Home',
    navCheckup: 'Checkup',
    navCoach: 'Diet & Fit',
    navTriage: 'Guided Form',
    navChat: 'Calm Chat',
    navRecords: 'Records',
    navVitals: 'Vitals',
    navLabs: 'Lab Checker',
    navAlarms: 'Alarms',
    navAlarmsReports: 'Alarms & Labs',
    navQueue: 'Queue',
    navKit: 'Offline APK',
    addPersonBtn: '+ Add Member',
    activePersonLabel: 'Active',
    editProfileBtn: 'Edit Profile',
    onboardingTitle: 'Doctor Intake Profile',
    onboardingSubtitle: 'Stored strictly offline in your encrypted vault.',
    setPinBtn: 'PIN Lock',
    offlineEncryptedLabel: 'Encrypted Vault',
    newChatBtn: '+ New Chat',
    liveCameraBtn: 'Symptom Notes',
    uploadReportBtn: 'Add Note',
    calmPacerTitle: '2-min Grounding',
    calmPacerSubtitle: 'Focus · Breathe · Reset',
    farHospitalTitle: 'Live First-Aid Pacers',
    farHospitalSubtitle: 'CPR, rescue breath, choking, burn & bleeding timers.',
    recordsTitle: 'Health Vault',
    recordsSubtitle: 'Private logs, checkups, vitals & labs.',
    printSummaryBtn: 'Print / PDF',
    authHeadline: 'Your Health, In Perfect Tibb.',
    authSubline: '100% offline medical triage & daily family care.',
    authFeature1: 'PBKDF2 + AES-GCM-256 local encryption.',
    authFeature2: 'Offline WHO emergency rules & first-aid pacers.',
    unlockVaultTitle: 'Unlock Vault',
    createVaultTitle: 'Create Vault',
    newAccountBtn: 'New Vault',
    existingAccountsBtn: 'Saved Vaults',
    selectAccountLabel: 'Select Vault',
    workspaceRoleLabel: 'Mode',
    accountNameLabel: 'Vault Name',
    accountNamePlaceholderGharana: 'e.g. Khan Family',
    accountNamePlaceholderBhu: 'e.g. Tarnol BHU 1',
    pinLabelCreate: 'Create 4–8 Digit PIN',
    pinLabelUnlock: 'Enter Vault PIN',
    pinPlaceholder: '4–8 digits',
    unlockBtn: 'Unlock Vault',
    createBtn: 'Create & Start',
    derivingKey: 'Unlocking...',
    agentModeBtn: 'Symptom Chat',
    structuredCheckupBtn: 'Guided Form',
    agentPromptTitle: 'Describe symptoms or an emergency',
    agentPromptPlaceholder: 'e.g. chest pain, high fever, period cramps, post-op fever...',
    agentSendBtn: 'Check',
    agentThinking: 'Checking rules...',
    agentQuickChipsLabel: 'Quick check-in',
    activeEngineCloud: '100% Offline Clinical Rules',
    activeEngineOffline: 'Offline WHO Safety Engine',
    resetConversationBtn: 'New Checkup',
    redBannerLabel: 'RED EMERGENCY · ACT NOW',
    redHeadline: 'Call Rescue & Start First Aid',
    redSubline: 'Follow these steps while heading to the nearest hospital.',
    firstAidDoNowTitle: 'Do Right Now',
    firstAidDoNotTitle: 'Do NOT Do',
    firstAidTriggersTitle: 'Danger Signs',
    amberBannerLabel: 'AMBER · SEE DOCTOR TODAY',
    greenBannerLabel: 'GREEN · HOME CARE',
    homeCareStepsTitle: 'Safe Home Care Steps',
    verifiedExplanationTitle: 'Clinical Guidance (DRAP Guarded)',
    groundTruthVerified: 'Rule-Verified',
    amrGuardTriggered: 'Rx Guard Active',
    qrSlipTitle: 'Offline QR Slip',
    qrSlipSubline: 'Scannable at any clinic or hospital desk.',
    locationRequiredTitle: 'Pin or select your location',
    locationRequiredBody: 'Choose GPS or drop a pin to see nearest hospitals.',
    useGpsBtn: 'Use GPS',
    locatingGps: 'Locating...',
    orChooseArea: 'Or search city / area:',
    allDistrictsOption: 'Select area...',
    nearestFacilitiesTitle: 'Nearest Hospitals & Clinics',
    callBtn: 'Call',
    startNewCheckupBtn: 'New Checkup',
    followUpPlaceholder: 'Ask a follow-up question...',
    followUpSubmitBtn: 'Ask',
    vitalsTitle: 'BP, Sugar & Pulse',
    vitalsSubtitle: 'Instant offline clinical checks & breathing tap counter.',
    vitalsTabBpSugar: 'BP & Sugar',
    vitalsTabTap: 'Breath & Pulse Tap',
    vitalsTabCamera: 'Notes',
    upperBpLabel: 'Upper BP (Systolic)',
    upperBpHint: 'Normal ~110–120 mmHg',
    lowerBpLabel: 'Lower BP (Diastolic)',
    lowerBpHint: 'Normal ~70–80 mmHg',
    bpCombinedLabel: 'Reading',
    sugarLabel: 'Blood Sugar (mg/dL)',
    sugarTypeFasting: 'Fasting',
    sugarTypeRandom: 'Random',
    vitalsSummaryTitle: 'Reading Result',
    analyzeVitalsBtn: 'Evaluate',
    saveVitalsBtn: 'Save Vitals',
    vitalsSavedNotice: 'Vitals saved.',
    breathCounterLabel: 'Count Breaths',
    pulseCounterLabel: 'Count Pulse',
    tapCircleHint: 'Tap on each beat or breath',
    resetCounterBtn: 'Reset',
    cameraDisclaimer: 'Clinical tracking only.',
    startCameraScanBtn: 'Start',
    stopCameraScanBtn: 'Stop',
    labsTitle: 'Lab Panel Analyzer',
    labsSubtitle: 'Enter values or paste lab text for instant Low / Normal / High flags.',
    labsUploadLabel: 'Quick Paste Lab Text',
    labsSaveBtn: 'Save to Vault',
    labsHistoryTitle: 'Saved Lab History',
    labsEmptyText: 'No lab panels saved yet.',
    alarmsTitle: 'Medicine & Health Alarms',
    alarmsSubtitle: 'Offline chimes, Urdu voice alerts & weekly PDF digest.',
    alarmsTestVoiceBtn: 'Test Alarm',
    alarmsAddBtn: 'Add Alarm',
    alarmsScheduledTitle: 'Scheduled Alarms',
    alarmsEmptyText: 'No alarms set yet.',
    alarmsTakenToday: 'Taken',
    alarmsMarkTaken: 'Mark Taken',
    weeklyDigestTitle: 'Weekly Health PDF',
    weeklyDigestSubtitle: 'Generated offline directly from your encrypted vault.',
    exportPdfBtn: 'Export PDF',
    queueTitle: 'BHU Walk-In Queue',
    queueSubtitle: 'Episodes sorted by urgency with QR referral verify.',
    queueEpisodesTitle: 'Episodes',
    queueEmptyText: 'No episodes in this filter.',
    queueVerifyTitle: 'Verify QR Slip',
    queueVerifyBtn: 'Complete Referral',
    kitTitle: 'Offline APK & Encrypted Backup',
    kitSubtitle: 'Zero external AI, deterministic Android APK setup & AES-256 backup.',
    kitMemoryTitle: 'Zero-Lag Offline Architecture',
    kitBackupTitle: 'Encrypted Backup & Wipe',
    kitExportBtn: 'Export .tibb-backup',
    kitLoadBtn: 'Load Backup',
    kitRestoreBtn: 'Restore Vault',
    kitWipeBtn: 'Delete Account & Data',
    kitCommandsTitle: 'Build 100% Offline Android APK (Capacitor)',
  },
  ur: {
    appName: 'طب',
    tagline: 'آپ کی صحت، مکمل توازن میں۔',
    careMadeSimple: 'صحت کی دیکھ بھال، اب آسان۔',
    heroHeadline: 'آج طبیعت کیسی ہے؟',
    heroSubline: 'تیز آف لائن طبی رہنمائی، ابتدائی امداد اور روزمرہ دیکھ بھال۔',
    oneQuestionLabel: 'ایک وقت میں ایک سوال',
    yes: 'جی ہاں',
    no: 'نہیں',
    unsure: 'معلوم نہیں',
    urduAudio: 'سنیں',
    voiceInput: 'بولیں',
    recordingStop: 'روکیں',
    transcribingAudio: 'سمجھا جا رہا ہے...',
    helpMeNow: 'معائنہ شروع کریں',
    gharanaMode: 'خاندان',
    bhuMode: 'مرکزِ صحت',
    sosEmergency: 'ایمرجنسی',
    lockVault: 'لاک',
    episodesCountLabel: 'معائنے',
    navHome: 'ہوم',
    navCheckup: 'معائنہ',
    navCoach: 'غذا و ورزش',
    navTriage: 'تفصیلی فارم',
    navChat: 'پُرسکون چیٹ',
    navRecords: 'ریکارڈ',
    navVitals: 'نبض و بی پی',
    navLabs: 'لیب چیکر',
    navAlarms: 'الارم',
    navAlarmsReports: 'الارم و لیب',
    navQueue: 'مریض قطار',
    navKit: 'آف لائن ایپ',
    addPersonBtn: '+ نیا فرد',
    activePersonLabel: 'منتخب',
    editProfileBtn: 'ترمیم',
    onboardingTitle: 'طبی پروفائل',
    onboardingSubtitle: 'صرف آپ کے فون میں محفوظ۔',
    setPinBtn: 'پِن لاک',
    offlineEncryptedLabel: 'محفوظ والٹ',
    newChatBtn: '+ نئی چیٹ',
    liveCameraBtn: 'علامات نوٹ',
    uploadReportBtn: 'نوٹ شامل کریں',
    calmPacerTitle: '2 منٹ پُرسکون سانس',
    calmPacerSubtitle: 'توجہ · سانس · سکون',
    farHospitalTitle: 'لائیو ابتدائی امداد ٹائمر',
    farHospitalSubtitle: 'سی پی آر، ڈوبنے، گلا بند ہونے، جلنے اور خون روکنے کے ٹائمر۔',
    recordsTitle: 'صحت ریکارڈ',
    recordsSubtitle: 'معائنے، بلڈ پریشر، شوگر اور لیب ہسٹری۔',
    printSummaryBtn: 'پرنٹ / پی ڈی ایف',
    authHeadline: 'آپ کی صحت، مکمل توازن میں۔',
    authSubline: '100 فیصد آف لائن طبی رہنمائی اور روزمرہ دیکھ بھال۔',
    authFeature1: 'PBKDF2 اور AES-GCM-256 مقامی انکرپشن۔',
    authFeature2: 'آف لائن ہنگامی اصول اور لائیو فرسٹ ایڈ ٹائمر۔',
    unlockVaultTitle: 'والٹ کھولیں',
    createVaultTitle: 'والٹ بنائیں',
    newAccountBtn: 'نیا والٹ',
    existingAccountsBtn: 'محفوظ والٹ',
    selectAccountLabel: 'اکاؤنٹ منتخب کریں',
    workspaceRoleLabel: 'استعمال',
    accountNameLabel: 'نام',
    accountNamePlaceholderGharana: 'مثلاً خان فیملی',
    accountNamePlaceholderBhu: 'مثلاً ترنول بی ایچ یو',
    pinLabelCreate: '4 سے 8 ہندسوں کا پِن',
    pinLabelUnlock: 'پِن درج کریں',
    pinPlaceholder: '4–8 ہندسے',
    unlockBtn: 'والٹ کھولیں',
    createBtn: 'بنائیں اور شروع کریں',
    derivingKey: 'کھول رہے ہیں...',
    agentModeBtn: 'علامت چیٹ',
    structuredCheckupBtn: 'تفصیلی فارم',
    agentPromptTitle: 'علامات یا ہنگامی کیفیت لکھیں',
    agentPromptPlaceholder: 'مثلاً سینے میں درد، بخار، ماہواری درد، آپریشن کے بعد بخار...',
    agentSendBtn: 'جانچیں',
    agentThinking: 'جانچ جاری ہے...',
    agentQuickChipsLabel: 'فوری انتخاب',
    activeEngineCloud: '100% آف لائن طبی نظام',
    activeEngineOffline: 'آف لائن ڈبلیو ایچ او اصول فعال',
    resetConversationBtn: 'نیا معائنہ',
    redBannerLabel: 'ہنگامی حالت · فوری عمل',
    redHeadline: 'فوری مدد بلائیں اور ابتدائی امداد شروع کریں',
    redSubline: 'ہسپتال پہنچنے تک نیچے دیے گئے مراحل پر عمل کریں۔',
    firstAidDoNowTitle: 'ابھی کریں',
    firstAidDoNotTitle: 'ہرگز نہ کریں',
    firstAidTriggersTitle: 'خطرے کی علامات',
    amberBannerLabel: 'آج ہی ڈاکٹر کو دکھائیں',
    greenBannerLabel: 'گھریلو دیکھ بھال',
    homeCareStepsTitle: 'محفوظ گھریلو دیکھ بھال',
    verifiedExplanationTitle: 'طبی وضاحت',
    groundTruthVerified: 'تصدیق شدہ',
    amrGuardTriggered: 'دوا تحفظ فعال',
    qrSlipTitle: 'آف لائن کیو آر سلپ',
    qrSlipSubline: 'بغیر انٹرنیٹ ہسپتال میں اسکین کریں۔',
    locationRequiredTitle: 'اپنا مقام منتخب کریں',
    locationRequiredBody: 'قریبی ہسپتال دیکھنے کے لیے پِن لگائیں یا شہر چنیں۔',
    useGpsBtn: 'GPS استعمال کریں',
    locatingGps: 'تلاش جاری...',
    orChooseArea: 'یا شہر تلاش کریں:',
    allDistrictsOption: 'علاقہ منتخب کریں...',
    nearestFacilitiesTitle: 'قریبی ہسپتال اور کلینک',
    callBtn: 'کال',
    startNewCheckupBtn: 'نیا معائنہ',
    followUpPlaceholder: 'مزید سوال پوچھیں...',
    followUpSubmitBtn: 'پوچھیں',
    vitalsTitle: 'بی پی، شوگر اور نبض',
    vitalsSubtitle: 'فوری آف لائن تجزیہ اور سانس گننے کا کاؤنٹر۔',
    vitalsTabBpSugar: 'بی پی اور شوگر',
    vitalsTabTap: 'سانس و نبض',
    vitalsTabCamera: 'نوٹس',
    upperBpLabel: 'اوپر والا بی پی',
    upperBpHint: 'نارمل ~110–120',
    lowerBpLabel: 'نیچے والا بی پی',
    lowerBpHint: 'نارمل ~70–80',
    bpCombinedLabel: 'ریڈنگ',
    sugarLabel: 'شوگر (mg/dL)',
    sugarTypeFasting: 'نہار منہ',
    sugarTypeRandom: 'کھانے کے بعد',
    vitalsSummaryTitle: 'تجزیہ کا نتیجہ',
    analyzeVitalsBtn: 'تجزیہ کریں',
    saveVitalsBtn: 'محفوظ کریں',
    vitalsSavedNotice: 'محفوظ ہو گیا۔',
    breathCounterLabel: 'سانس گنیں',
    pulseCounterLabel: 'نبض گنیں',
    tapCircleHint: 'ہر دھڑکن یا سانس پر دبائیں',
    resetCounterBtn: 'دوبارہ',
    cameraDisclaimer: 'صرف ریکارڈ کے لیے۔',
    startCameraScanBtn: 'شروع',
    stopCameraScanBtn: 'روکیں',
    labsTitle: 'لیب پینل تجزیہ',
    labsSubtitle: 'لیب نمبرز درج کریں یا ٹیکسٹ پیسٹ کر کے فوری نارمل/زیادہ/کم دیکھیں۔',
    labsUploadLabel: 'لیب ٹیکسٹ پیسٹ کریں',
    labsSaveBtn: 'والٹ میں محفوظ کریں',
    labsHistoryTitle: 'محفوظ لیب ریکارڈ',
    labsEmptyText: 'ابھی کوئی لیب ریکارڈ نہیں ہے۔',
    alarmsTitle: 'دوا اور صحت کے الارم',
    alarmsSubtitle: 'آف لائن گھنٹی، اُردو آواز اور ہفتہ وار پی ڈی ایف۔',
    alarmsTestVoiceBtn: 'الارم ٹیسٹ کریں',
    alarmsAddBtn: 'الارم لگائیں',
    alarmsScheduledTitle: 'مقررہ الارم',
    alarmsEmptyText: 'ابھی کوئی الارم نہیں ہے۔',
    alarmsTakenToday: 'لے لی',
    alarmsMarkTaken: 'نشان لگائیں',
    weeklyDigestTitle: 'ہفتہ وار پی ڈی ایف',
    weeklyDigestSubtitle: 'آپ کے محفوظ والٹ سے فوری پی ڈی ایف تیار ہوتی ہے۔',
    exportPdfBtn: 'پی ڈی ایف بنائیں',
    queueTitle: 'بی ایچ یو مریض قطار',
    queueSubtitle: 'ہنگامی ترجیح کے لحاظ سے معائنے۔',
    queueEpisodesTitle: 'معائنے',
    queueEmptyText: 'کوئی ریکارڈ نہیں۔',
    queueVerifyTitle: 'کیو آر تصدیق',
    queueVerifyBtn: 'مکمل کریں',
    kitTitle: 'آف لائن ایپ اور بیک اپ',
    kitSubtitle: 'بغیر کسی بیرونی API کے اینڈرائیڈ ایپ اور AES-256 بیک اپ۔',
    kitMemoryTitle: 'تیز رفتار آف لائن نظام',
    kitBackupTitle: 'بیک اپ اور مکمل صفائی',
    kitExportBtn: 'بیک اپ ڈاؤن لوڈ',
    kitLoadBtn: 'فائل منتخب کریں',
    kitRestoreBtn: 'بحال کریں',
    kitWipeBtn: 'اکاؤنٹ حذف کریں',
    kitCommandsTitle: 'اینڈرائیڈ APK بنانے کی ہدایات',
  },
  roman: {
    appName: 'tibb.',
    tagline: 'Aap ki sehat, mukammal tawazun mein.',
    careMadeSimple: 'SEHAT KI HIFAZAT, ASAAN.',
    heroHeadline: 'Aaj tabiyat kaisi hai?',
    heroSubline: 'Tez offline triage, first-aid pacers aur rozana dekhbhal.',
    oneQuestionLabel: 'AIK WAQT MEIN AIK SAWAL',
    yes: 'Jee Haan',
    no: 'Nahi',
    unsure: 'Maloom Nahi',
    urduAudio: 'Sunein',
    voiceInput: 'Bolein',
    recordingStop: 'Rokein',
    transcribingAudio: 'Samajh rahay hain...',
    helpMeNow: 'Checkup Shuru Karein',
    gharanaMode: 'Khandan',
    bhuMode: 'BHU / Clinic',
    sosEmergency: 'SOS',
    lockVault: 'Lock',
    episodesCountLabel: 'Checkups',
    navHome: 'Home',
    navCheckup: 'Checkup',
    navCoach: 'Ghaza & Fit',
    navTriage: 'Guided Form',
    navChat: 'Calm Chat',
    navRecords: 'Records',
    navVitals: 'Vitals',
    navLabs: 'Lab Checker',
    navAlarms: 'Alarms',
    navAlarmsReports: 'Alarms & Labs',
    navQueue: 'Queue',
    navKit: 'Offline APK',
    addPersonBtn: '+ Naya Fard',
    activePersonLabel: 'Active',
    editProfileBtn: 'Edit',
    onboardingTitle: 'Doctor Intake Profile',
    onboardingSubtitle: 'Sirf aap ke phone mein mehfooz.',
    setPinBtn: 'PIN Lock',
    offlineEncryptedLabel: 'Encrypted Vault',
    newChatBtn: '+ Nayi Chat',
    liveCameraBtn: 'Symptom Notes',
    uploadReportBtn: 'Note Likhein',
    calmPacerTitle: '2-min Grounding',
    calmPacerSubtitle: 'Focus · Saans · Sukoon',
    farHospitalTitle: 'Live First-Aid Pacers',
    farHospitalSubtitle: 'CPR, rescue breath, choking, burn aur bleeding timers.',
    recordsTitle: 'Sehat Vault',
    recordsSubtitle: 'Checkups, BP, sugar aur lab logs.',
    printSummaryBtn: 'Print / PDF',
    authHeadline: 'Aap ki sehat, mukammal tawazun mein.',
    authSubline: '100% offline tibbi rehnumai aur khandani dekhbhal.',
    authFeature1: 'PBKDF2 aur AES-GCM-256 encryption.',
    authFeature2: 'Offline WHO rules aur first-aid pacers.',
    unlockVaultTitle: 'Vault Kholein',
    createVaultTitle: 'Vault Banayein',
    newAccountBtn: 'Naya Vault',
    existingAccountsBtn: 'Saved Vaults',
    selectAccountLabel: 'Vault Chunein',
    workspaceRoleLabel: 'Mode',
    accountNameLabel: 'Naam',
    accountNamePlaceholderGharana: 'Maslan Khan Family',
    accountNamePlaceholderBhu: 'Maslan Tarnol BHU 1',
    pinLabelCreate: '4–8 Hindson Ka PIN',
    pinLabelUnlock: 'PIN Darj Karein',
    pinPlaceholder: '4–8 hindse',
    unlockBtn: 'Vault Kholein',
    createBtn: 'Banayein Aur Kholein',
    derivingKey: 'Khul Raha Hai...',
    agentModeBtn: 'Symptom Chat',
    structuredCheckupBtn: 'Guided Form',
    agentPromptTitle: 'Takleef ya emergency likhein',
    agentPromptPlaceholder: 'Maslan seenay dard, bukhar, mahwari dard, surgery bukhar...',
    agentSendBtn: 'Check',
    agentThinking: 'Check ho raha hai...',
    agentQuickChipsLabel: 'Fori Intikhab',
    activeEngineCloud: '100% Offline Rules',
    activeEngineOffline: 'Offline WHO Engine Active',
    resetConversationBtn: 'Naya Checkup',
    redBannerLabel: 'RED EMERGENCY · FORI AMAL',
    redHeadline: 'Madad Bulayein Aur First Aid Shuru Karein',
    redSubline: 'Haspatal pohanchnay tak neechay diye steps follow karein.',
    firstAidDoNowTitle: 'Abhi Karein',
    firstAidDoNotTitle: 'Hargiz Na Karein',
    firstAidTriggersTitle: 'Khatray Ki Alamat',
    amberBannerLabel: 'AAJ HI DOCTOR KO DIKHAYEIN',
    greenBannerLabel: 'GHAR PAR DEKHBHAL',
    homeCareStepsTitle: 'Mehfooz Gharelu Dekhbhal',
    verifiedExplanationTitle: 'Tibbi Wazahat',
    groundTruthVerified: 'Tasdeeq Shuda',
    amrGuardTriggered: 'Rx Guard Active',
    qrSlipTitle: 'Offline QR Slip',
    qrSlipSubline: 'Haspatal desk par bina internet scan ho sakti hai.',
    locationRequiredTitle: 'Apni jagah chunein',
    locationRequiredBody: 'Qareebi haspatal dekhnay ke liye pin lagayein ya shehar chunein.',
    useGpsBtn: 'GPS Lein',
    locatingGps: 'Talash...',
    orChooseArea: 'Ya shehar likhein:',
    allDistrictsOption: 'Ilaka chunein...',
    nearestFacilitiesTitle: 'Qareebi Haspatal Aur Clinics',
    callBtn: 'Call',
    startNewCheckupBtn: 'Naya Checkup',
    followUpPlaceholder: 'Mazeed sawal poochein...',
    followUpSubmitBtn: 'Poochein',
    vitalsTitle: 'BP, Sugar Aur Nabz',
    vitalsSubtitle: 'Fori offline jaanch aur saans ginti counter.',
    vitalsTabBpSugar: 'BP aur Sugar',
    vitalsTabTap: 'Saans & Nabz',
    vitalsTabCamera: 'Notes',
    upperBpLabel: 'Oopar Wala BP',
    upperBpHint: 'Normal ~110–120 mmHg',
    lowerBpLabel: 'Neechay Wala BP',
    lowerBpHint: 'Normal ~70–80 mmHg',
    bpCombinedLabel: 'Reading',
    sugarLabel: 'Blood Sugar (mg/dL)',
    sugarTypeFasting: 'Nehaar Munh',
    sugarTypeRandom: 'Khaanay Ke Baad',
    vitalsSummaryTitle: 'Jaanch Ka Natija',
    analyzeVitalsBtn: 'Check Karein',
    saveVitalsBtn: 'Save Karein',
    vitalsSavedNotice: 'Mehfooz ho gaya.',
    breathCounterLabel: 'Saans Ginein',
    pulseCounterLabel: 'Nabz Ginein',
    tapCircleHint: 'Har dhadkan ya saans par tap karein',
    resetCounterBtn: 'Dobara',
    cameraDisclaimer: 'Sirf record ke liye.',
    startCameraScanBtn: 'Shuru',
    stopCameraScanBtn: 'Rokein',
    labsTitle: 'Lab Panel Analyzer',
    labsSubtitle: 'Values darj karein ya report text paste kar ke Low/Normal/High dekhein.',
    labsUploadLabel: 'Lab Text Paste Karein',
    labsSaveBtn: 'Vault Mein Save',
    labsHistoryTitle: 'Lab History',
    labsEmptyText: 'Abhi koi lab report nahi hai.',
    alarmsTitle: 'Dawa Aur Sehat Alarms',
    alarmsSubtitle: 'Offline ghanti, Urdu awaaz aur weekly PDF.',
    alarmsTestVoiceBtn: 'Alarm Test',
    alarmsAddBtn: 'Alarm Lagayein',
    alarmsScheduledTitle: 'Muqarrar Alarms',
    alarmsEmptyText: 'Abhi koi alarm nahi.',
    alarmsTakenToday: 'Le Li',
    alarmsMarkTaken: 'Mark Karein',
    weeklyDigestTitle: 'Weekly PDF',
    weeklyDigestSubtitle: 'Encrypted vault se seedha PDF banti hai.',
    exportPdfBtn: 'PDF Banayein',
    queueTitle: 'BHU Walk-In Queue',
    queueSubtitle: 'Urgency ke mutabiq mareezon ki list.',
    queueEpisodesTitle: 'Episodes',
    queueEmptyText: 'Is filter mein koi record nahi.',
    queueVerifyTitle: 'Verify QR Slip',
    queueVerifyBtn: 'Complete Karein',
    kitTitle: 'Offline APK Aur Encrypted Backup',
    kitSubtitle: 'Zero external AI, Android APK setup aur AES-256 backup.',
    kitMemoryTitle: 'Zero-Lag Offline Engine',
    kitBackupTitle: 'Backup Aur Data Wipe',
    kitExportBtn: 'Export .tibb-backup',
    kitLoadBtn: 'Load Backup',
    kitRestoreBtn: 'Restore Vault',
    kitWipeBtn: 'Account Delete Karein',
    kitCommandsTitle: 'Offline Android APK Build Commands',
  },
};

export const UI_STRINGS = I18N;

export const URDU_AUDIO_SCRIPTS = {
  medicineReminder: 'دوا کا وقت ہو گیا ہے۔ براہِ کرم مقررہ وقت پر دوا لیں۔',
  emergencyRedirect:
    'خطرے کی علامت ظاہر ہوئی ہے۔ فوری طور پر قریبی ہسپتال جائیں یا 1122 پر کال کریں۔ دی گئی ابتدائی امداد پر عمل کریں۔',
  greenHomeCare: 'کوئی فوری خطرہ نہیں پایا گیا۔ دی گئی حفاظتی ہدایات پر عمل کریں۔',
};
