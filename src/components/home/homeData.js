// Static data and pure helpers for the home screen.
import { safeGetJSON, safeSetJSON } from '../../utils/safeStorage';

export const DAILY_VERSES = [
  {
    a: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    e: 'For indeed, with hardship comes ease. Indeed, with hardship comes ease.',
    u: 'بے شک مشکل کے ساتھ آسانی ہے۔ بے شک مشکل کے ساتھ آسانی ہے۔',
    r: 'Ash-Sharh 94:5-6',
    s: 94,
    ay: 5,
  },
  {
    a: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ',
    e: 'And He is with you wherever you are.',
    u: 'اور وہ تمہارے ساتھ ہے جہاں کہیں بھی تم ہو۔',
    r: 'Al-Hadid 57:4',
    s: 57,
    ay: 4,
  },
  {
    a: 'فَاذْكُرُونِي أَذْكُرْكُمْ',
    e: 'So remember Me; I will remember you.',
    u: 'پس تم مجھے یاد کرو، میں تمہیں یاد رکھوں گا۔',
    r: 'Al-Baqarah 2:152',
    s: 2,
    ay: 152,
  },
  {
    a: 'ادْعُونِي أَسْتَجِبْ لَكُمْ',
    e: 'Call upon Me; I will respond to you.',
    u: 'مجھ سے دعا کرو، میں تمہاری دعا قبول کروں گا۔',
    r: 'Ghafir 40:60',
    s: 40,
    ay: 60,
  },
];

/** The six daily markers, in order. Sunrise is a time marker, not a prayer. */
export const SLOTS = [
  { key: 'Fajr', label: 'Fajr', ar: 'الفجر', prayer: true },
  { key: 'Sunrise', label: 'Sunrise', ar: 'الشروق', prayer: false },
  { key: 'Dhuhr', label: 'Dhuhr', ar: 'الظهر', prayer: true },
  { key: 'Asr', label: 'Asr', ar: 'العصر', prayer: true },
  { key: 'Maghrib', label: 'Maghrib', ar: 'المغرب', prayer: true },
  { key: 'Isha', label: 'Isha', ar: 'العشاء', prayer: true },
];

export const FARD = SLOTS.filter((s) => s.prayer);

/** Minutes since local midnight at the prayer location. */
export function localMinutes(nowMs, tz) {
  const d = new Date(nowMs);
  const utcMin = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
  const offset = typeof tz === 'number' ? tz * 60 : -d.getTimezoneOffset();
  return ((utcMin + offset) % 1440 + 1440) % 1440;
}

const toMin = (h) => ((h % 24) + 24) % 24 * 60;

/**
 * Status of each of the six slots for the current moment.
 * A slot is "current" while now is between its start and the next slot's start,
 * "past" once the next slot has started, otherwise "upcoming".
 * Before Fajr every slot is upcoming (the night still belongs to yesterday's Isha).
 * Also returns the window the timeline progress bar should show.
 */
export function computeSchedule(times, nowMin) {
  const starts = SLOTS.map((s) => toMin(times[s.key]));
  const slots = SLOTS.map((s, i) => {
    const start = starts[i];
    const end = i < SLOTS.length - 1 ? starts[i + 1] : starts[0] + 1440;
    let status = 'upcoming';
    if (nowMin >= starts[0]) {
      if (nowMin >= end) status = 'past';
      else if (nowMin >= start) status = 'current';
    }
    return { ...s, start, status };
  });

  // Progress window: from the latest marker that has begun to the next one.
  let from;
  let to;
  let fromLabel;
  const currentIdx = slots.findIndex((s) => s.status === 'current');
  if (currentIdx === -1) {
    // Before Fajr: from last night's Isha to Fajr.
    from = starts[5] - 1440;
    to = starts[0];
    fromLabel = 'Isha';
  } else {
    from = starts[currentIdx];
    to = currentIdx < 5 ? starts[currentIdx + 1] : starts[0] + 1440;
    fromLabel = SLOTS[currentIdx].label;
  }
  const span = Math.max(1, to - from);
  const progress = Math.max(0, Math.min(1, (nowMin - from) / span));
  return { slots, currentIdx, fromLabel, progress };
}

/* ── Prayer log (real tap-to-mark checklist) ─────────────────── */
export function todayKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `mos_prayer_log_${y}-${m}-${day}`;
}

export function readPrayerLog(key) {
  const value = safeGetJSON(key, []);
  return Array.isArray(value) ? value.filter((n) => FARD.some((p) => p.key === n)) : [];
}

export function writePrayerLog(key, done) {
  safeSetJSON(key, done);
}

/* ── Location / Qibla ────────────────────────────────────────── */
export function placeName(location) {
  if (!location) return null;
  if (location.city && location.city !== 'Your location') return location.city.split(',')[0];
  if (location.label && location.label.includes('(default)')) return location.label.replace(' (default)', '');
  return null;
}

const CARDINALS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export function cardinal(deg) {
  return CARDINALS[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
}

export function distanceToKaabaKm(lat, lng) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(21.4225 - lat);
  const dLng = rad(39.8262 - lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(21.4225)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

export function formatCountdownParts(countdown) {
  const [h = '00', m = '00', s = '00'] = String(countdown || '').split(':');
  return { h, m, s };
}

export function formatDaysUntil(days) {
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}
