import { useEffect, useMemo, useState } from 'react';
import {
  calculatePrayerTimes,
  formatTime,
  getCountdown,
  getCurrentPrayer,
  getNextPrayer,
} from '../utils/prayerCalc';

/**
 * Today's prayer times plus the next prayer and a live countdown.
 * tickMs controls how often the countdown refreshes (1000 for a seconds display,
 * 30000 for places that only show minutes).
 */
export default function usePrayerSchedule(location, calcMethodIdx, tickMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), tickMs);
    return () => window.clearInterval(id);
  }, [tickMs]);

  const dayKey = new Date(now).toDateString();
  const times = useMemo(
    () => calculatePrayerTimes(location.lat, location.lng, location.tz, calcMethodIdx),
    // Recalculate when the day, place or method changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.lat, location.lng, location.tz, calcMethodIdx, dayKey],
  );

  const next = getNextPrayer(times, location.tz);
  const current = getCurrentPrayer(times, location.tz);
  const countdown = getCountdown(next.time % 24, location.tz);

  return {
    times,
    next: { ...next, label: formatTime(next.time) },
    current,
    countdown,
    now,
  };
}
