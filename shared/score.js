(function () {
  'use strict';

  const YEARS = ['g7', 'g8', 'g9'];
  const BALANCE_POINTS = [0, 3, 6, 10, 10];
  const SUBJECTS = ['zh', 'ma', 'en', 'so', 'sc'];
  const MARKS = { 'A++': 7, 'A+': 6, A: 5, 'B++': 4, 'B+': 3, B: 2, C: 1 };
  const GRADE_POINTS = { A: 6, B: 4, C: 2 };
  const WRITING_MARKS = [null, 0.1, 0.2, 0.4, 0.6, 0.8, 1];
  const FITNESS_STANDARD = {
    13: { curl: 12, reach: 24, jump: 120, run800: 316, shuttle: 23 },
    14: { curl: 12, reach: 23, jump: 122, run800: 323, shuttle: 23 },
    15: { curl: 13, reach: 25, jump: 125, run800: 320, shuttle: 24 },
    16: { curl: 14, reach: 24, jump: 127, run800: 311, shuttle: 25 },
  };

  // Text, negatives, NaN and Infinity all count as 0, so one bad field cannot turn a total into NaN.
  const count = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  const whole = v => Math.floor(count(v));
  const isUnknown = v => v === null || v === undefined;
  const record = v => (v && typeof v === 'object' ? v : {});
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const round2 = v => Math.round(v * 100) / 100;
  const lastYear = YEARS[YEARS.length - 1];

  function diverse(input, grade = lastYear) {
    const i = record(input);
    const merit = record(i.merit);
    const perYear = (byYear, points) => YEARS.reduce((sum, y) => sum + points(count(record(byYear)[y])), 0);
    const items = {
      balance: BALANCE_POINTS[Math.min(4, whole(i.balanceDomains))],
      service: Math.min(10, perYear(i.serviceHours, hours => Math.min(4, Math.floor(hours / 3)))),
      fitness: Math.min(20, perYear(i.fitnessItems, n => 3 * Math.min(4, Math.floor(n)))),
      contest: Math.min(20, count(i.contestPoints)),
      cert: i.cert === 'full' ? 20 : i.cert === 'basic' ? 10 : 0,
      merit: Math.min(10, 4.5 * whole(merit.major) + 1.5 * whole(merit.minor) + 0.5 * whole(merit.award)),
      cadre: Math.min(10, 2 * whole(i.cadreTerms)),
    };
    const raw = Object.values(items).reduce((a, b) => a + b, 0);
    // Only what the student could already know by this grade is "missing".
    const known = YEARS.slice(0, (YEARS.includes(grade) ? YEARS.indexOf(grade) : YEARS.length - 1) + 1);
    const missing = [
      ...(isUnknown(i.balanceDomains) ? ['balanceDomains'] : []),
      ...['serviceHours', 'fitnessItems'].flatMap(key => known.filter(y => isUnknown(record(i[key])[y])).map(y => `${key}.${y}`)),
    ];
    return { items, raw, total: Math.min(40, raw), missing };
  }

  // The most the 40 can still become. From this school year on, service, fitness and balanced learning are topped up to
  // their caps; earlier years keep what was filled in, and a blank counts as full so not knowing never looks like a loss.
  // Contest, certificate, merit and cadre only count as filled in.
  function reachable(input, grade = lastYear) {
    const year = YEARS.includes(grade) ? grade : lastYear;
    const i = record(input);
    const open = YEARS.slice(YEARS.indexOf(year));
    const topUp = (byYear, full) => {
      const filled = record(byYear);
      return Object.fromEntries(YEARS.map(y => [y, open.includes(y) || isUnknown(filled[y]) ? Math.max(count(filled[y]), full) : filled[y]]));
    };
    const best = { ...i, balanceDomains: Math.max(whole(i.balanceDomains), 3), serviceHours: topUp(i.serviceHours, 12), fitnessItems: topUp(i.fitnessItems, 4) };
    return diverse(best, year).total;
  }

  function nextSteps(input, grade) {
    const year = YEARS.includes(grade) ? grade : lastYear;
    const base = diverse(input, year).total;
    if (base >= 40) return [];
    const i = record(input);
    const merit = record(i.merit);
    const withYear = (key, value) => ({ ...i, [key]: { ...record(i[key]), [year]: value } });
    const cert = i.cert === 'basic' ? 'full' : 'basic';
    // Each candidate is "one more of this, in the current school year": last year's service and tests cannot be redone.
    // Its gain is found by scoring the result, so the 40 cap and every sub-cap are respected without repeating them here.
    const candidates = [
      () => {
        const hours = count(record(i.serviceHours)[year]);
        const reach = (Math.floor(hours / 3) + 1) * 3;
        return { id: 'service', input: withYear('serviceHours', reach), need: { hours: round2(reach - hours) } };
      },
      () => ({ id: 'fitness', input: withYear('fitnessItems', whole(record(i.fitnessItems)[year]) + 1), need: { items: 1 } }),
      () => ({ id: 'balance', input: { ...i, balanceDomains: whole(i.balanceDomains) + 1 }, need: { domains: 1 } }),
      () => ({ id: 'cadre', input: { ...i, cadreTerms: whole(i.cadreTerms) + 1 }, need: { terms: 1 } }),
      () => ({ id: 'award', input: { ...i, merit: { ...merit, award: whole(merit.award) + 1 } }, need: { award: 1 } }),
      () => (i.cert === 'full' ? null : { id: 'cert', input: { ...i, cert }, need: { cert } }),
    ];
    const steps = [];
    for (const make of candidates) {
      const step = make();
      const gain = step ? round2(diverse(step.input, year).total - base) : 0;
      if (gain > 0) steps.push({ id: step.id, gain, need: step.need });
      if (steps.length === 3) break;
    }
    return steps;
  }

  function exam(grades, writing) {
    const g = record(grades);
    if (!Number.isInteger(writing) || writing < 1 || writing > 6) return null;
    let points = 0;
    let marks = 0;
    for (const subject of SUBJECTS) {
      const label = g[subject];
      if (typeof label !== 'string' || !hasOwn(MARKS, label)) return null;
      points += GRADE_POINTS[label[0]];
      marks += MARKS[label];
    }
    return { points, marks: Math.round((marks + WRITING_MARKS[writing]) * 10) / 10 };
  }

  function combo(points) {
    if (!Number.isInteger(points) || points < 10 || points > 30 || points % 2) return null;
    // From 5A each 2 points lost turns one subject down a level, first A to B and then B to C.
    // Other mixes reach the same points (4A1C is 26 too); this is the one the notes print.
    const down = (30 - points) / 2;
    const parts = [[Math.max(0, 5 - down), 'A'], [down <= 5 ? down : 10 - down, 'B'], [Math.max(0, down - 5), 'C']];
    return parts.filter(([n]) => n > 0).map(([n, letter]) => `${n}${letter}`).join('');
  }

  // Every point missing from the 40 has to come back in the exam. The result can be odd or above 30, and
  // combo() then has no answer: the caller rounds up to an even number and treats more than 30 as out of reach.
  const shortfall = (points, diverseTotal) => points + (40 - Math.min(40, count(diverseTotal)));

  function fitnessStandard(age) {
    const years = Number.isFinite(age) ? Math.floor(age) : 0;
    return { ...FITNESS_STANDARD[Math.min(16, Math.max(13, years))] };
  }

  window.OP_SCORE = Object.freeze({ diverse, reachable, nextSteps, exam, combo, shortfall, fitnessStandard });
})();
