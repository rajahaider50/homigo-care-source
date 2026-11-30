// English / Urdu strings for patient-facing screens (WP14). Missing Urdu falls back to English.
// Urdu text needs review by a native speaker before the pitch.
import { useSyncExternalStore } from "react";

export type Lang = "en" | "ur";
const KEY = "homigo-lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

export function getLang(): Lang {
  if (current) return current;
  try {
    current = localStorage.getItem(KEY) === "ur" ? "ur" : "en";
  } catch {
    current = "en";
  }
  return current;
}
export function setLang(l: Lang) {
  current = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* blocked storage */
  }
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  return { lang, setLang, t: (k: string) => tr(k, lang), rtl: lang === "ur" };
}

const ur: Record<string, string> = {
  // Tabs and navigation
  Home: "ہوم",
  Book: "بکنگ کریں",
  Bookings: "بکنگز",
  "Health File": "ہیلتھ فائل",
  Chat: "چیٹ",
  Back: "واپس",
  Listen: "سنیں",
  Stop: "روکیں",
  Language: "زبان",
  // Welcome
  "Because Care Begins at Home": "کیونکہ دیکھ بھال گھر سے شروع ہوتی ہے",
  "Professional Home Care": "پیشہ ورانہ گھریلو نگہداشت",
  "Book verified nurses and doctors to come to your home.":
    "تصدیق شدہ نرسیں اور ڈاکٹر اپنے گھر بلائیں۔",
  "Verified & Trusted Professionals": "تصدیق شدہ اور قابلِ اعتماد ماہرین",
  "Every nurse and doctor is document-checked and tested before joining.":
    "ہر نرس اور ڈاکٹر کے کاغذات چیک کیے جاتے ہیں اور ٹیسٹ لیا جاتا ہے۔",
  "Your Safety is Our Priority": "آپ کی حفاظت ہماری ترجیح ہے",
  "Notes are mandatory, records are patient-controlled, and SOS is always one press away.":
    "ہر وزٹ کے نوٹس لازمی ہیں، ریکارڈ آپ کے کنٹرول میں ہے، اور SOS صرف ایک بٹن دور ہے۔",
  Skip: "چھوڑیں",
  Next: "اگلا",
  "Get Started": "شروع کریں",
  // Patient home
  "Good evening,": "السلام علیکم،",
  "Emergency help": "ہنگامی مدد",
  "Press to alert your family and the nearest nurse.":
    "اپنے گھر والوں اور قریبی نرس کو اطلاع دینے کے لیے دبائیں۔",
  Nurse: "نرس",
  "Home visit": "گھر پر وزٹ",
  Doctor: "ڈاکٹر",
  Consultation: "معائنہ",
  Lab: "لیب",
  "Sample at home": "گھر سے سیمپل",
  Medicine: "دوا",
  Reminders: "یاد دہانیاں",
  Pharmacy: "فارمیسی",
  "Order medicines": "دوائیں منگوائیں",
  Equipment: "آلات",
  "Wheelchair, bed, oxygen": "وہیل چیئر، بیڈ، آکسیجن",
  "Clinics & hospitals": "کلینک اور ہسپتال",
  "Verified facilities": "تصدیق شدہ ادارے",
  "My orders": "میرے آرڈرز",
  "Family File": "فیملی فائل",
  "My profile": "میری پروفائل",
  "All services & professionals": "تمام سروسز اور ماہرین",
  Upcoming: "آنے والی",
  "Everything for your family, in one place.": "آپ کے خاندان کے لیے سب کچھ، ایک جگہ۔",
  "Medicine library": "ادویات کی لائبریری",
  "Today's medicines": "آج کی دوائیں",
  // Common screens
  "Book care": "دیکھ بھال بک کریں",
  "My bookings": "میری بکنگز",
  "Health Passport": "ہیلتھ پاسپورٹ",
  Overview: "خلاصہ",
  Visits: "وزٹس",
  Documents: "دستاویزات",
  Vitals: "وائٹلز",
  "Access log": "رسائی کا ریکارڈ",
  Services: "سروسز",
  Notifications: "اطلاعات",
  "Who is the care for?": "دیکھ بھال کس کے لیے ہے؟",
  Service: "سروس",
  Professional: "ماہر",
  Date: "تاریخ",
  "Available times": "دستیاب اوقات",
  "Price breakdown": "قیمت کی تفصیل",
  Total: "کل",
  "Choose a time": "وقت منتخب کریں",
  "Search medicine by name": "دوا کا نام لکھ کر تلاش کریں",
  "Prescription required": "نسخہ ضروری ہے",
  "No prescription needed": "نسخے کی ضرورت نہیں",
  "Add reminder": "یاد دہانی شامل کریں",
  Taken: "لے لی",
  "Snooze 10 min": "10 منٹ بعد",
  "Skip dose": "چھوڑ دیں",
  Missed: "رہ گئی",
  Skipped: "چھوڑی گئی",
  Pending: "باقی",
  "Due now": "ابھی لینی ہے",
  "Later today": "آج بعد میں",
  "Doses taken in the last 7 days": "پچھلے 7 دنوں میں لی گئی خوراکیں",
  "Follow your doctor's prescription. This app does not change your dose.":
    "اپنے ڈاکٹر کے نسخے پر عمل کریں۔ یہ ایپ آپ کی خوراک تبدیل نہیں کرتی۔",
  "How to take": "کیسے لیں",
  "Used for": "کس لیے",
  Cautions: "احتیاط",
  "Add to cart": "کارٹ میں ڈالیں",
  "Place order": "آرڈر کریں",
  Cart: "کارٹ",
  "Blood group": "بلڈ گروپ",
  Allergies: "الرجی",
  Conditions: "بیماریاں",
  "Current medications": "موجودہ ادویات",
  "Emergency contact": "ہنگامی رابطہ",
  "Critical alert": "اہم انتباہ",
  "Reveal code": "کوڈ دکھائیں",
  "Access code": "رسائی کوڈ",
  "Flag this note": "اس نوٹ کی شکایت کریں",
  "Blood pressure (BP)": "بلڈ پریشر (BP)",
  Sugar: "شوگر",
  Temperature: "درجہ حرارت",
  "Verified by Homigo Care": "ہومیگو کیئر سے تصدیق شدہ",
  Settings: "ترتیبات",
  "Reset demo data": "ڈیمو ڈیٹا دوبارہ ترتیب دیں",
  "Search by name, see the box": "نام سے تلاش کریں، ڈبہ دیکھیں",
  "Labs, pharmacy, equipment": "لیب، فارمیسی، آلات",
  "Health ID, allergies, emergency contact": "ہیلتھ آئی ڈی، الرجی، ہنگامی رابطہ",
  "Lab tests": "لیب ٹیسٹ",
  "Equipment rental": "آلات کرایہ پر",
  "Professional profile": "ماہر کی پروفائل",
  "Visit in progress": "وزٹ جاری ہے",
  Messages: "پیغامات",
  "Who is this for?": "یہ کس کے لیے ہے؟",
  "Facility profile": "ادارے کی پروفائل",
};

export function tr(k: string, lang: Lang = getLang()) {
  return lang === "ur" ? (ur[k] ?? k) : k;
}
