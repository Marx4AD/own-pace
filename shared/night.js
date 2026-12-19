(function () {
  'use strict';

  const DAY = 24 * 60;
  const REST = 20;
  const WIND_DOWN = 30;
  const QUARTER = 15;
  const MAX_SLEEP = 9 * 60;
  const ENOUGH_SLEEP = 7 * 60;
  const STEP_LIMIT = 8 * 60;
  // Lying down now still takes this long to get ready.
  const RIGHT_AWAY = 10;
  // From waking up until this time it is not "tonight" yet.
  const DAY_ENDS = 17 * 60;
  const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

  const pad = n => String(n).padStart(2, '0');

  function toMinutes(text) {
    const m = typeof text === 'string' ? TIME.exec(text) : null;
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }

  function toText(minutes) {
    const m = ((minutes % DAY) + DAY) % DAY;
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  }

  function plan(request) {
    const { now, wake, taskMinutes } = request !== null && typeof request === 'object' ? request : {};
    const n = toMinutes(now);
    const w = toMinutes(wake);
    if (n === null || w === null) return null;
    if (n >= w && n < DAY_ENDS) return { daytime: true };

    // Minutes from now until she has to be up. After midnight this is the same night, so no special case.
    const left = (w - n + DAY) % DAY;
    // `lead` is how long she needs from now until she lies down.
    const night = lead => {
      // Rounding the clock time keeps lie-down times on quarter hours even across midnight (1440 is a multiple of 15).
      const gone = Math.ceil((n + lead) / QUARTER) * QUARTER - n;
      const asleep = left - gone;
      // An early evening would give more than 9 hours; offer the 9-hour point instead of "go to bed now".
      const lieDown = asleep > MAX_SLEEP ? w - MAX_SLEEP : n + gone;
      return { lieDown: toText(lieDown), sleepMinutes: Math.max(0, Math.min(MAX_SLEEP, asleep)) };
    };

    const task = Number.isFinite(taskMinutes) && taskMinutes > 0 ? taskMinutes : 0;
    const withTask = night(REST + task + WIND_DOWN);
    const bare = night(REST + WIND_DOWN);
    // Skipping the task is the alternative to doing it. If that still leaves under 7 hours, the page is telling her
    // to lie down first, so the alternative is to lie down now rather than a bedtime later than she could have.
    const skip = bare.sleepMinutes < ENOUGH_SLEEP ? night(RIGHT_AWAY) : bare;
    return { ...withTask, skip, stop: withTask.sleepMinutes < ENOUGH_SLEEP };
  }

  // Bedtime moves 15 minutes earlier at a time (D4), but never beyond 8 hours of sleep, and a bedtime that
  // already gives 8 hours or more stays where it is.
  function nextBedtime(usual, wake) {
    const u = toMinutes(usual);
    const w = toMinutes(wake);
    if (u === null || w === null) return null;
    const sleep = (w - u + DAY) % DAY;
    return toText(sleep >= STEP_LIMIT ? u : w - Math.min(sleep + QUARTER, STEP_LIMIT));
  }

  window.OP_NIGHT = Object.freeze({ plan, nextBedtime });
})();
