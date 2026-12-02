import { formatDateYMD } from './helpers.js';

/**
 * Calculates current active day streak and longest streak from user's ActivityLog entries.
 * A day counts as active if workoutCompleted is true OR steps >= 5000 OR activeMinutes >= 20.
 */
export const calculateStreak = (logs) => {
  if (!Array.isArray(logs) || logs.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDaysLast7: 0 };
  }

  const activeSet = new Set(
    logs
      .filter((l) => l.workoutCompleted || (l.steps || 0) >= 5000 || (l.activeMinutes || 0) >= 20)
      .map((l) => l.date)
  );

  // Current streak walking backwards from today (or yesterday if today hasn't finished yet)
  let currentStreak = 0;
  const today = new Date();
  const todayStr = formatDateYMD(today);

  let cursor = new Date(today);
  if (!activeSet.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = formatDateYMD(cursor);
    if (activeSet.has(key)) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Longest streak across all sorted dates
  const sortedDates = Array.from(activeSet).sort();
  let longestStreak = 0;
  let running = 0;
  let prevTime = null;

  for (const dateStr of sortedDates) {
    const t = new Date(`${dateStr}T00:00:00Z`).getTime();
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = t;
  }

  // Active days in last 7 days
  let activeDaysLast7 = 0;
  for (let i = 0; i < 7; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    if (activeSet.has(formatDateYMD(d))) activeDaysLast7 += 1;
  }

  return { currentStreak, longestStreak, activeDaysLast7 };
};
