(function () {
  'use strict';

  const OPTIONS = {
    // skip: the parents are not sure, so no hours are recorded for that week.
    sleep: ['lt6', '6-6.5', '6.5-7', '7-7.5', '7.5-8', 'ge8', 'skip'],
    asked: ['0', '1', '2-3', '4+'],
    together: ['0', '1-2', '3-4', '5+'],
    upset: ['0', '1', '2-3', '4+'],
    outside: ['both', 'one', 'none'],
    signs: ['daily', 'body', 'interest', 'pain'],
  };
  const ANSWERS = ['sleep', 'asked', 'together', 'upset', 'outside'];
  // The middle of each band; the two open-ended bands get a nearby value so a bar can still be drawn.
  const SLEEP_HOURS = { lt6: 5.5, '6-6.5': 6.25, '6.5-7': 6.75, '7-7.5': 7.25, '7.5-8': 7.75, ge8: 8.25 };
  // The first week of 國三, when the sleep floor and target rise (M1). Weeks are YYYY-MM-DD, so strings compare correctly.
  const GRADE9_WEEK = '2027-08-30';
  // A skipped week must not break "two weeks running"; a skipped month does.
  const MAX_GAP_DAYS = 21;
  const DAY_MS = 86400000;

  const pad = n => String(n).padStart(2, '0');
  const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const validDate = d => d !== null && typeof d === 'object' && typeof d.getTime === 'function' && Number.isFinite(d.getTime());
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // Built from the local calendar fields, so a daylight-saving change cannot move the answer by a day.
  const mondayOf = (date, shiftDays) => isoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7) + shiftDays));

  // Days since 1970-01-01 for a real calendar date, otherwise NaN ("2027-13-45" matches the pattern but is not a day).
  function dayNumber(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!m) return NaN;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const ms = Date.UTC(y, mo - 1, d);
    const back = new Date(ms);
    return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? ms / DAY_MS : NaN;
  }

  const isEntry = e => e !== null && typeof e === 'object'
    && Number.isFinite(dayNumber(e.week))
    && ANSWERS.every(key => OPTIONS[key].includes(e[key]))
    && Array.isArray(e.signs) && e.signs.every(sign => OPTIONS.signs.includes(sign));

  // Valid entries only, one per week (a later duplicate replaces the earlier one), oldest first.
  function recorded(entries) {
    const byWeek = new Map();
    for (const e of Array.isArray(entries) ? entries : []) if (isEntry(e)) byWeek.set(e.week, e);
    return [...byWeek.values()].sort((a, b) => dayNumber(a.week) - dayNumber(b.week));
  }

  const weekStart = date => (validDate(date) ? mondayOf(date, 0) : null);

  function defaultWeek(date, entries) {
    if (!validDate(date)) return null;
    const lastWeek = mondayOf(date, -7);
    const early = date.getDay() >= 1 && date.getDay() <= 3;
    const list = recorded(entries);
    // With nothing recorded yet there is no last week to catch up on.
    return early && list.length && !list.some(e => e.week === lastWeek) ? lastWeek : mondayOf(date, 0);
  }

  const sleepFloor = week => (week < GRADE9_WEEK ? 6.5 : 7);
  const sleepTarget = week => (week < GRADE9_WEEK ? 7 : 7.5);
  const sleepValue = option => (hasOwn(SLEEP_HOURS, option) ? SLEEP_HOURS[option] : null);
  // Each week is held to the floor of its own week: the week before 國三 was still fine at 6.5–7 hours.
  // A skipped week has no hours; the explicit check matters because null < 6.5 is true in JavaScript.
  const underFloor = e => {
    const hours = sleepValue(e.sleep);
    return hours !== null && hours < sleepFloor(e.week);
  };

  // The first rule that matches wins, in the design's priority order: signs, the baseline weeks, then the habits.
  function choose(now, previous, weeksRecorded) {
    if (now.signs.length) return previous && previous.signs.length ? 'signs2' : 'signs1';
    if (weeksRecorded < 3) return 'baseline';
    if (previous && underFloor(now) && underFloor(previous)) return 'sleep';
    if (now.upset === '2-3' || now.upset === '4+') return 'upset';
    if (now.asked === '2-3' || now.asked === '4+') return 'asked';
    if (now.outside === 'none') return 'friends';
    if (now.together === '0' || now.together === '1-2') return 'together';
    return 'steady';
  }

  function evaluate(entries) {
    const list = recorded(entries);
    if (!list.length) return { rule: 'baseline', week: null };
    const now = list[list.length - 1];
    const before = list[list.length - 2];
    const previous = before && dayNumber(now.week) - dayNumber(before.week) <= MAX_GAP_DAYS ? before : null;
    return { rule: choose(now, previous, list.length), week: now.week };
  }

  // Pages get copies, so nothing they do to the lists can change which answers count as valid here.
  const options = Object.fromEntries(Object.entries(OPTIONS).map(([key, list]) => [key, [...list]]));

  window.OP_CHECKIN = Object.freeze({ OPTIONS: options, weekStart, defaultWeek, sleepFloor, sleepTarget, sleepValue, evaluate });
})();
