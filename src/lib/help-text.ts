// Spoken screen descriptions for the speaker button (WP14.3). About 20 seconds each.
// Recorded clips, when added, go in public/audio/{en,ur}/<key>.mp3 and play first.
export const HELP: Record<string, { en: string; ur: string }> = {
  welcome: {
    en: "Welcome to Homigo Care. Book verified nurses and doctors at home, keep your family's health records safe, and get medicine reminders. Tap Next to continue, or Skip to start.",
    ur: "ہومیگو کیئر میں خوش آمدید۔ یہاں آپ گھر پر تصدیق شدہ نرس اور ڈاکٹر بلا سکتے ہیں، اپنے خاندان کا صحت کا ریکارڈ محفوظ رکھ سکتے ہیں، اور دوا کی یاد دہانی لے سکتے ہیں۔ آگے بڑھنے کے لیے اگلا دبائیں۔",
  },
  start: {
    en: "Choose who is using the app: patient, doctor, nurse or admin. All panels share the same bookings and messages on this device.",
    ur: "منتخب کریں کہ ایپ کون استعمال کر رہا ہے: مریض، ڈاکٹر، نرس یا ایڈمن۔ سب پینل ایک ہی بکنگ اور پیغامات استعمال کرتے ہیں۔",
  },
  patient: {
    en: "This is your home screen. Press the red SOS button in an emergency. Below you can book a nurse or doctor, order lab tests and medicines, rent equipment, and see your family health file.",
    ur: "یہ آپ کی ہوم اسکرین ہے۔ ایمرجنسی میں سرخ SOS بٹن دبائیں۔ نیچے آپ نرس یا ڈاکٹر بک کر سکتے ہیں، لیب ٹیسٹ اور دوائیں منگوا سکتے ہیں، آلات کرائے پر لے سکتے ہیں اور فیملی ہیلتھ فائل دیکھ سکتے ہیں۔",
  },
  book: {
    en: "Book care in four steps. Choose who needs care, choose the service, choose a verified professional, then pick a free time. The price is shown before you send the request.",
    ur: "چار مراحل میں بکنگ کریں۔ پہلے منتخب کریں کہ دیکھ بھال کس کے لیے ہے، پھر سروس، پھر تصدیق شدہ ماہر، اور آخر میں خالی وقت۔ درخواست بھیجنے سے پہلے قیمت دکھائی جاتی ہے۔",
  },
  bookings: {
    en: "Here are all your bookings. Open a booking to see its status, message the professional, cancel, or rate the visit. When a nurse arrives, tap Reveal code and share the six digit code so they can see your records.",
    ur: "یہاں آپ کی تمام بکنگز ہیں۔ بکنگ کھول کر اس کی صورتحال دیکھیں، پیغام بھیجیں، منسوخ کریں یا ریٹنگ دیں۔ جب نرس آئے تو کوڈ دکھائیں دبا کر چھ ہندسوں کا کوڈ بتائیں تاکہ وہ آپ کا ریکارڈ دیکھ سکے۔",
  },
  file: {
    en: "This is the Health Passport. Overview shows allergies, blood group and medicines. Visits shows every note written by your nurse or doctor. Vitals shows graphs. Access log shows who viewed your records.",
    ur: "یہ ہیلتھ پاسپورٹ ہے۔ خلاصے میں الرجی، بلڈ گروپ اور دوائیں ہیں۔ وزٹس میں نرس یا ڈاکٹر کے لکھے ہوئے تمام نوٹس ہیں۔ وائٹلز میں گراف ہیں۔ رسائی کے ریکارڈ میں دیکھیں کہ آپ کا ریکارڈ کس نے دیکھا۔",
  },
  services: {
    en: "These are the services you can book now, with prices, and the verified professionals who provide them. Tap a professional to see their checked documents and ratings.",
    ur: "یہ وہ سروسز ہیں جو آپ ابھی بک کر سکتے ہیں، قیمت کے ساتھ، اور وہ تصدیق شدہ ماہرین جو یہ سروس دیتے ہیں۔ کسی ماہر پر دبا کر اس کے تصدیق شدہ کاغذات اور ریٹنگ دیکھیں۔",
  },
  professional: {
    en: "This profile shows what Homigo Care checked: identity, council registration, degree, experience and test results, each with a date. Press Book to request a visit.",
    ur: "یہ پروفائل دکھاتی ہے کہ ہومیگو کیئر نے کیا چیک کیا: شناخت، کونسل رجسٹریشن، ڈگری، تجربہ اور ٹیسٹ کے نتائج، ہر ایک تاریخ کے ساتھ۔ وزٹ کے لیے بک کریں دبائیں۔",
  },
  facilities: {
    en: "These are verified clinics, hospitals and partners. Open one to see its checked documents, services, opening hours and the doctors who work there.",
    ur: "یہ تصدیق شدہ کلینک، ہسپتال اور پارٹنرز ہیں۔ کسی ایک کو کھول کر اس کے تصدیق شدہ کاغذات، سروسز، اوقات اور وہاں کے ڈاکٹر دیکھیں۔",
  },
  labs: {
    en: "Choose lab tests, add them to the cart and place the order. Many tests can be collected at home. When the result is ready it appears in your Health Passport.",
    ur: "لیب ٹیسٹ منتخب کریں، کارٹ میں ڈالیں اور آرڈر کریں۔ کئی ٹیسٹ کے سیمپل گھر سے لیے جا سکتے ہیں۔ رزلٹ تیار ہونے پر آپ کے ہیلتھ پاسپورٹ میں نظر آئے گا۔",
  },
  pharmacy: {
    en: "Order medicines for home delivery. Some medicines need a prescription. Upload a photo of it or choose a prescription written by a Homigo doctor.",
    ur: "گھر پر ڈیلیوری کے لیے دوائیں منگوائیں۔ کچھ دواؤں کے لیے نسخہ ضروری ہے۔ اس کی تصویر اپلوڈ کریں یا ہومیگو ڈاکٹر کا لکھا ہوا نسخہ منتخب کریں۔",
  },
  equipment: {
    en: "Rent a wheelchair, hospital bed, oxygen cylinder or nebulizer. Choose the number of days and the price is calculated for you. You can follow delivery and collection.",
    ur: "وہیل چیئر، ہسپتال بیڈ، آکسیجن سلنڈر یا نیبولائزر کرائے پر لیں۔ دن منتخب کریں، قیمت خود حساب ہو جائے گی۔ آپ ڈیلیوری اور واپسی کی صورتحال دیکھ سکتے ہیں۔",
  },
  orders: {
    en: "Here you can follow every lab, pharmacy and equipment order step by step: placed, confirmed, on the way and delivered.",
    ur: "یہاں آپ ہر لیب، فارمیسی اور آلات کے آرڈر کو مرحلہ وار دیکھ سکتے ہیں: آرڈر ہوا، تصدیق ہوئی، راستے میں اور پہنچ گیا۔",
  },
  medicines: {
    en: "Search for a medicine by its name. Each card shows a photo of the box, what it is used for, and whether a prescription is needed. Open a medicine to add a reminder.",
    ur: "دوا کا نام لکھ کر تلاش کریں۔ ہر کارڈ پر ڈبے کی تصویر، دوا کس لیے ہے، اور نسخہ ضروری ہے یا نہیں، لکھا ہے۔ یاد دہانی لگانے کے لیے دوا کھولیں۔",
  },
  medicine: {
    en: "This page shows the medicine box, how to take it and common cautions. Always follow your doctor's prescription. This app does not change your dose.",
    ur: "اس صفحے پر دوا کا ڈبہ، لینے کا طریقہ اور عام احتیاطیں ہیں۔ ہمیشہ اپنے ڈاکٹر کے نسخے پر عمل کریں۔ یہ ایپ آپ کی خوراک تبدیل نہیں کرتی۔",
  },
  reminders: {
    en: "These are today's medicines. When a dose is due, press Taken after you take it, Snooze for ten minutes, or Skip. A dose not recorded within one hour is marked missed and your family is told.",
    ur: "یہ آج کی دوائیں ہیں۔ جب خوراک کا وقت ہو تو لینے کے بعد لے لی دبائیں، دس منٹ بعد یاد دلانے کے لیے بعد میں دبائیں، یا چھوڑ دیں۔ ایک گھنٹے میں درج نہ ہونے والی خوراک رہ گئی شمار ہوگی اور گھر والوں کو اطلاع ملے گی۔",
  },
  profile: {
    en: "This is your patient profile with your Health ID, blood group, allergies, conditions, medicines and emergency contact. Each family member has their own passport.",
    ur: "یہ آپ کی مریض پروفائل ہے جس میں ہیلتھ آئی ڈی، بلڈ گروپ، الرجی، بیماریاں، دوائیں اور ہنگامی رابطہ ہے۔ ہر فیملی ممبر کا اپنا پاسپورٹ ہے۔",
  },
  visit: {
    en: "Your visit is in progress. You can see the nurse's details and the visit checklist. In an emergency press SOS. This prototype alerts the Homigo team only, not real emergency services. Call 1122 for an ambulance.",
    ur: "آپ کا وزٹ جاری ہے۔ آپ نرس کی تفصیل اور وزٹ کی چیک لسٹ دیکھ سکتے ہیں۔ ایمرجنسی میں SOS دبائیں۔ یہ پروٹوٹائپ صرف ہومیگو ٹیم کو اطلاع دیتا ہے، اصل ایمرجنسی سروس کو نہیں۔ ایمبولینس کے لیے 1122 پر کال کریں۔",
  },
  messages: {
    en: "Chat with your nurse, doctor or the Homigo Care team. Chat is not for emergencies. For urgent help use SOS or call 1122.",
    ur: "اپنی نرس، ڈاکٹر یا ہومیگو کیئر ٹیم سے بات کریں۔ چیٹ ایمرجنسی کے لیے نہیں ہے۔ فوری مدد کے لیے SOS استعمال کریں یا 1122 پر کال کریں۔",
  },
  notifications: {
    en: "Here are your notifications: booking updates, order updates, medicine reminders and messages from Homigo Care.",
    ur: "یہاں آپ کی اطلاعات ہیں: بکنگ کی اپڈیٹس، آرڈر کی اپڈیٹس، دوا کی یاد دہانیاں اور ہومیگو کیئر کے پیغامات۔",
  },
  settings: {
    en: "Settings. Change the language between English and Urdu, and reset the demo data on this device.",
    ur: "ترتیبات۔ یہاں زبان انگریزی یا اردو میں تبدیل کریں، اور اس ڈیوائس کا ڈیمو ڈیٹا دوبارہ ترتیب دیں۔",
  },
  pro: {
    en: "Professional panel. See new requests, accept visits, open patient records with the patient's access code, and submit the required service notes after each visit.",
    ur: "پروفیشنل پینل۔ نئی درخواستیں دیکھیں، وزٹ قبول کریں، مریض کے کوڈ سے ریکارڈ کھولیں، اور ہر وزٹ کے بعد لازمی نوٹس جمع کریں۔",
  },
  admin: {
    en: "Admin panel. Review applications document by document, record register checks, manage facilities and orders, and respond to SOS alerts.",
    ur: "ایڈمن پینل۔ درخواستوں کے ہر کاغذ کا جائزہ لیں، رجسٹر چیک درج کریں، اداروں اور آرڈرز کا انتظام کریں، اور SOS الرٹس کا جواب دیں۔",
  },
};

/** Maps a path to its help key. */
export function helpKeyFor(path: string): string {
  const p = path.replace(/\/$/, "") || "/";
  if (p === "/") return "start";
  if (p.startsWith("/medicines/")) return "medicine";
  if (p.startsWith("/professional/")) return "professional";
  if (p.startsWith("/facilities")) return "facilities";
  if (p.startsWith("/admin")) return "admin";
  if (p.startsWith("/pro") || p === "/upload") return "pro";
  const k = p.slice(1).split("/")[0] ?? "";
  return HELP[k] ? k : "patient";
}
