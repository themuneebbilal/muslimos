// Static data and pure helpers for the Worship screen.
import { MORNING_ADHKAR, EVENING_ADHKAR } from '../../data/adhkar';
import DUAS_DATA from '../../data/duas';

export const TASBEEH_MODES = [
  { id: 'subhanallah', label: 'SubhanAllah', arabic: 'سُبْحَانَ ٱللَّٰهِ', target: 1000 },
  { id: 'alhamdulillah', label: 'Alhamdulillah', arabic: 'ٱلْحَمْدُ لِلَّٰهِ', target: 1000 },
  { id: 'allahuakbar', label: 'Allahu Akbar', arabic: 'ٱللَّٰهُ أَكْبَرُ', target: 1000 },
  { id: 'lailahaillallah', label: 'La ilaha illAllah', arabic: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', target: 1000 },
];

export const TARGET_OPTIONS = [33, 99, 100, 1000];

const SLEEP_ADHKAR = [
  { id: 'sleep_1', a: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', en: 'In Your name, O Allah, I die and I live.', ur: 'اے اللہ! تیرے نام کے ساتھ میں مرتا ہوں اور جیتا ہوں۔', c: 1, source: 'Sahih al-Bukhari' },
  { id: 'sleep_2', a: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ', en: 'O Allah, protect me from Your punishment on the Day You resurrect Your servants.', ur: 'اے اللہ! مجھے اپنے عذاب سے بچا جس دن تو اپنے بندوں کو اٹھائے گا۔', c: 3, source: 'Sunan Abi Dawud' },
  { id: 'sleep_3', a: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَاللَّهُ أَكْبَرُ', en: 'SubhanAllah, Alhamdulillah, Allahu Akbar.', ur: 'سبحان اللہ، الحمدللہ، اللہ اکبر۔', c: 33, source: 'Sahih al-Bukhari' },
];

export const CHECKLIST_ITEMS = [
  { id: 'fajr', label: 'Fajr prayer' },
  { id: 'morning_adhkar', label: 'Morning adhkar' },
  { id: 'quran', label: 'Quran reading' },
  { id: 'dhuhr', label: 'Dhuhr prayer' },
  { id: 'asr', label: 'Asr prayer' },
  { id: 'evening_adhkar', label: 'Evening adhkar' },
  { id: 'maghrib', label: 'Maghrib prayer' },
  { id: 'isha', label: 'Isha prayer' },
  { id: 'taraweeh', label: 'Taraweeh (Ramadan)' },
  { id: 'witr', label: 'Witr prayer' },
  { id: 'night_adhkar', label: 'Night adhkar' },
  { id: 'istighfar', label: '100x Istighfar' },
];

export function parseCount(value) {
  return Number.parseInt(String(value).replace(/\D/g, ''), 10) || 1;
}

export function getWorshipPeriod() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 20) return 'evening';
  return 'night';
}

/** The worship day rolls over at 5am, so late-night ticks count for the same day. */
export function getWorshipDayKey(date = new Date()) {
  const shifted = new Date(date);
  shifted.setHours(shifted.getHours() - 5);
  // Local calendar date (toISOString would use UTC and roll over mid-morning east of GMT).
  const pad = (n) => String(n).padStart(2, '0');
  return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}-${pad(shifted.getDate())}`;
}

export function getIslamicMonth() {
  try {
    const monthPart = new Intl.DateTimeFormat('en-TN-u-ca-islamic', { month: 'numeric' })
      .formatToParts(new Date())
      .find((part) => part.type === 'month');
    return Number(monthPart?.value || 0);
  } catch {
    return 0;
  }
}

// adhkar.js only carries English translations, so `ur` is left empty and the
// card falls back to English when Urdu is selected. They carry no source.
const mapAdhkar = (list, prefix) => list.map((item, index) => ({
  ...item,
  id: `${prefix}_${index + 1}`,
  en: item.t,
  ur: null,
  c: parseCount(item.c),
  source: null,
}));

export const ADHKAR_SECTIONS = {
  morning: { id: 'morning', label: 'Morning', title: 'Morning adhkar', items: mapAdhkar(MORNING_ADHKAR, 'morning') },
  evening: { id: 'evening', label: 'Evening', title: 'Evening adhkar', items: mapAdhkar(EVENING_ADHKAR, 'evening') },
  night: { id: 'night', label: 'Sleep', title: 'Sleep adhkar', items: SLEEP_ADHKAR },
};

export function getSuggestedDuas(period) {
  const day = new Date().getDay();
  const categories = [];
  if (period === 'morning') categories.push('morning_evening', 'forgiveness');
  if (period === 'evening') categories.push('morning_evening', 'protection');
  if (period === 'night') categories.push('sleep', 'forgiveness');
  if (day === 5) categories.push('salah');
  return DUAS_DATA.filter((category) => categories.includes(category.id)).flatMap((category) => category.duas).slice(0, 4);
}

export { DUAS_DATA };
