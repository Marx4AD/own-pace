(function () {
  'use strict';

  const { el, fill, minutes, today, copy, share, isStandalone } = window.OP_UI;
  const C = window.OP_HER;
  const SCORE = window.OP_SCORE;
  const SCHOOLS = window.OP_SCHOOLS;
  const NIGHT = window.OP_NIGHT;

  const KEY = 'ownpace.her.v1';
  const TABS = ['rules', 'night', 'forty', 'schools'];
  const YEARS = ['g7', 'g8', 'g9'];
  const BINS = ['stretch', 'target', 'safe', 'no'];
  const FITNESS = ['curl', 'reach', 'jump', 'run800', 'shuttle'];
  const CERTS = ['none', 'basic', 'full'];
  // The notes give standards for these ages only (A7), so those are the only ones offered.
  const AGES = [13, 14, 15, 16];
  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  const LIMIT = 999;
  const OWN_MAX = 30;
  const FEEDBACK_MS = 2000;

  // ---------------------------------------------------------------------------------------------
  // State. Anything unreadable falls back to a fresh start; a blank number stays null, never 0.

  const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const oneOf = (value, list, fallback = null) => (list.includes(value) ? value : fallback);
  const clockText = (value, fallback) => (typeof value === 'string' && TIME.test(value) ? value : fallback);
  const count = value => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.min(LIMIT, Math.floor(value)) : null);
  const perYear = source => Object.fromEntries(YEARS.map(y => [y, count(isObject(source) ? source[y] : null)]));

  function sanitize(raw) {
    const r = isObject(raw) ? raw : {};
    const f = isObject(r.forty) ? r.forty : {};
    const merit = isObject(f.merit) ? f.merit : {};
    const ruleIds = C.rules.items.map(item => item.id);
    const bins = {};
    for (const school of SCHOOLS.list) {
      const bin = isObject(r.bins) ? r.bins[school.id] : null;
      if (BINS.includes(bin)) bins[school.id] = bin;
    }
    return {
      v: 1,
      rules: [...new Set(Array.isArray(r.rules) ? r.rules : [])].filter(id => ruleIds.includes(id)).slice(0, C.rules.max),
      day: oneOf(r.day, C.rules.days),
      time: oneOf(r.time, C.rules.times),
      promise: oneOf(r.promise, C.rules.promises.map(p => p.id)),
      own: typeof r.own === 'string' ? [...r.own].slice(0, OWN_MAX).join('') : '',
      wake: clockText(r.wake, '07:00'),
      usual: clockText(r.usual, null),
      forty: {
        grade: oneOf(f.grade, YEARS, 'g8'),
        balanceDomains: oneOf(f.balanceDomains, [0, 1, 2, 3, 4]),
        serviceHours: perYear(f.serviceHours),
        fitnessItems: perYear(f.fitnessItems),
        contestPoints: count(f.contestPoints),
        cert: oneOf(f.cert, CERTS),
        merit: { major: count(merit.major), minor: count(merit.minor), award: count(merit.award) },
        cadreTerms: count(f.cadreTerms),
      },
      age: oneOf(r.age, AGES, 14),
      bins,
    };
  }

  const store = window.OP_STORE.open(KEY, sanitize);
  const state = store.load();
  const persist = () => store.save(state);

  // ---------------------------------------------------------------------------------------------
  // Small helpers

  // Cuts a template at its {names} so the numbers can be set apart; the text reads the same as fill().
  function emphasise(template, vars, strong) {
    return template.split(/(\{\w+\})/).map(part => {
      const match = /^\{(\w+)\}$/.exec(part);
      if (!match || !(match[1] in vars)) return part;
      return strong.includes(match[1]) ? el('strong', { class: 'num', text: String(vars[match[1]]) }) : String(vars[match[1]]);
    });
  }

  function flasher(button, idleText) {
    let timer = 0;
    return text => {
      button.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = idleText; }, FEEDBACK_MS);
    };
  }

  // The 800 m standard is kept in seconds; 323 reads better as "5 分 23 秒".
  const minSec = total => [Math.floor(total / 60) ? `${Math.floor(total / 60)} 分` : '', total % 60 ? `${total % 60} 秒` : ''].filter(Boolean).join(' ');

  // The card opens below the fold on a phone, so bring it and its buttons into view.
  function reveal(node) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }

  const mark = shape => el('span', { class: `pick-mark pick-mark--${shape}`, 'aria-hidden': 'true' });
  const pick = (testid, text, shape, onClick) => el('button', { type: 'button', class: 'chip pick', 'aria-pressed': 'false', 'data-testid': testid, on: { click: onClick } }, mark(shape), el('span', { text }));
  const setPressed = (button, on) => button.setAttribute('aria-pressed', String(on));
  const nowText = () => {
    const now = today();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  // ---------------------------------------------------------------------------------------------
  // Rules

  function buildRules() {
    const R = C.rules;
    const buttons = {};
    const promiseButtons = {};
    let fullNote = false;
    let cardOpen = false;

    const slotGroup = (kind, options) => {
      const chips = options.map(option => el('button', {
        type: 'button', class: 'chip', 'aria-pressed': 'false', text: option,
        on: { click: () => { state[kind] = state[kind] === option ? null : option; persist(); sync(); } },
      }));
      return { node: el('div', { class: 'chips', 'data-testid': `slot-${kind}` }, ...chips), options, chips, kind };
    };
    const slots = [slotGroup('day', R.days), slotGroup('time', R.times)];
    const slotBox = el('div', { class: 'slot' }, ...slots.map(s => s.node));

    function toggleRule(id) {
      const at = state.rules.indexOf(id);
      if (at >= 0) {
        state.rules.splice(at, 1);
        fullNote = false;
      } else if (state.rules.length >= R.max) {
        fullNote = true;
        sync();
        return;
      } else {
        state.rules.push(id);
        fullNote = false;
      }
      persist();
      sync();
    }

    const rows = R.items.map(item => {
      buttons[item.id] = pick(`rule-${item.id}`, item.text, 'box', () => toggleRule(item.id));
      return el('li', null, buttons[item.id], item.slot ? slotBox : null);
    });
    const list = el('ul', { class: 'rule-list' }, ...rows);
    const note = el('p', { class: 'note', 'aria-live': 'polite', 'data-testid': 'rules-note' });

    // One rule she writes herself: plain text only (it is only ever set as text), cut to OWN_MAX, and not one of the five.
    const own = el('input', { type: 'text', maxlength: OWN_MAX, autocomplete: 'off', enterkeyhint: 'done', placeholder: R.own.placeholder, value: state.own, 'data-testid': 'rule-own' });
    own.addEventListener('input', () => {
      // A value set by a script or a paste manager is not held to maxlength by the browser, so hold it here.
      state.own = [...own.value].slice(0, OWN_MAX).join('');
      if (own.value !== state.own) own.value = state.own;
      persist();
      sync();
    });

    const promises = R.promises.map(p => {
      promiseButtons[p.id] = pick(`promise-${p.id}`, p.text, 'dot', () => {
        state.promise = state.promise === p.id ? null : p.id;
        persist();
        sync();
      });
      return el('li', null, promiseButtons[p.id]);
    });

    // The card. Its text is also the copied text, line for line, so what she sees is what she sends.
    const paper = el('div', { class: 'paper', 'data-testid': 'card-text' });
    const copyButton = el('button', { type: 'button', class: 'btn btn--primary', 'data-testid': 'card-copy', text: C.common.copy });
    const shareButton = el('button', { type: 'button', class: 'btn', 'data-testid': 'card-share', text: C.common.share });
    const status = el('p', { class: 'note', 'aria-live': 'polite', 'data-testid': 'card-status' });
    const actions = el('div', { class: 'row' });
    const flashCopy = flasher(copyButton, C.common.copy);
    const flashShare = flasher(shareButton, C.common.share);

    function cardLines() {
      const lines = [{ kind: 'head', text: R.card.head }];
      for (const id of state.rules) {
        const item = R.items.find(i => i.id === id);
        // The slot rule leads into her choice, so the choice follows it on the same line.
        const slot = item.slot && (state.day || state.time) ? fill(R.slotText, { day: state.day ?? '', time: state.time ?? '' }) : '';
        lines.push({ kind: 'item', text: `・${item.text}${slot ? `：${slot}` : ''}`, keep: slot });
      }
      const mine = state.own.trim();
      if (mine) lines.push({ kind: 'item', text: `・${mine}` });
      const promise = R.promises.find(p => p.id === state.promise);
      if (promise) lines.push({ kind: 'gap', text: '' }, { kind: 'head', text: R.card.promiseHead }, { kind: 'item', text: `・${promise.text}` });
      lines.push({ kind: 'gap', text: '' }, { kind: 'foot', text: R.card.foot });
      return lines;
    }
    const cardString = () => cardLines().map(line => line.text).join('\n');

    // "週日" at the end of one line and "晚上" at the start of the next reads wrong, so the time never splits.
    function lineNode(line) {
      const at = line.keep ? line.text.lastIndexOf(line.keep) : -1;
      const parts = at < 0 ? [line.text] : [line.text.slice(0, at), el('span', { class: 'nowrap', text: line.keep }), line.text.slice(at + line.keep.length)];
      return el('span', { class: `line line--${line.kind}` }, ...parts);
    }

    copyButton.addEventListener('click', async () => {
      status.textContent = '';
      if (await copy(cardString())) flashCopy(C.common.copied);
      else status.textContent = C.common.copyFailed;
    });
    shareButton.addEventListener('click', async () => {
      status.textContent = '';
      const result = await share({ title: C.title, text: cardString() });
      if (result === 'copied') flashShare(C.common.copied);
      else if (result === 'failed') status.textContent = C.common.copyFailed;
    });

    const make = el('button', { type: 'button', class: 'btn btn--primary', 'aria-expanded': 'false', 'data-testid': 'card-make', text: R.make, on: { click: () => { cardOpen = !cardOpen; sync(); if (cardOpen) reveal(cardBox); } } });
    const cardBox = el('div', { class: 'stack', hidden: true }, paper, actions, status);

    function renderCard() {
      cardBox.hidden = !cardOpen;
      make.setAttribute('aria-expanded', String(cardOpen));
      if (!cardOpen) return;
      status.textContent = '';
      if (!state.rules.length && !state.own.trim()) {
        paper.className = 'paper is-empty';
        paper.replaceChildren(R.empty);
        actions.replaceChildren();
        return;
      }
      paper.className = 'paper';
      // Newlines between the line elements are collapsed by the layout but kept in textContent.
      paper.replaceChildren(...cardLines().flatMap((line, i) => [i ? '\n' : '', lineNode(line)]));
      actions.replaceChildren(copyButton, shareButton);
    }

    function sync() {
      const full = state.rules.length >= R.max;
      for (const item of R.items) {
        const on = state.rules.includes(item.id);
        setPressed(buttons[item.id], on);
        buttons[item.id].classList.toggle('is-full', full && !on);
      }
      const slotRule = R.items.find(i => i.slot);
      slotBox.hidden = !(slotRule && state.rules.includes(slotRule.id));
      for (const group of slots) group.chips.forEach((chip, i) => setPressed(chip, state[group.kind] === group.options[i]));
      for (const p of R.promises) setPressed(promiseButtons[p.id], state.promise === p.id);
      note.textContent = fullNote ? R.full : '';
      renderCard();
    }

    const keepTip = el('p', { class: 'muted', 'data-testid': 'keep-tip', hidden: isStandalone(), text: C.keepTip });
    sync();
    return el('div', { class: 'stack-lg' },
      el('p', { class: 'muted', text: R.lead }),
      el('div', null, list, note),
      el('label', { class: 'field' }, el('span', { text: R.own.ask }), own),
      el('div', { class: 'stack' }, el('h2', { text: R.promiseLead }), el('ul', { class: 'rule-list' }, ...promises)),
      el('div', { class: 'stack' }, make, cardBox),
      keepTip);
  }

  // ---------------------------------------------------------------------------------------------
  // Tonight

  function buildNight() {
    const N = C.night;
    // Tonight's task is not kept: every evening starts with none chosen.
    let task = null;

    const result = el('p', { class: 'lamp', 'aria-live': 'polite', 'data-testid': 'night-result' });
    const taskButtons = {};
    const tasks = N.tasks.map(t => {
      taskButtons[t.id] = pick(`task-${t.id}`, t.text, 'dot', () => { task = task === t.id ? null : t.id; render(); });
      return el('li', null, taskButtons[t.id]);
    });
    const taskBox = el('div', { class: 'stack' }, el('h2', { text: N.taskAsk }), el('ul', { class: 'rule-list' }, ...tasks));

    const selfTest = el('div', { class: 'card stack', 'data-testid': 'self-test', 'data-src': N.selfTest.src, hidden: true },
      el('h2', { text: N.selfTest.title }),
      el('ol', { class: 'steps' }, ...N.selfTest.steps.map(step => el('li', { text: step }))),
      el('a', { class: 'link', 'data-testid': 'english', href: N.english.url, target: '_blank', rel: 'noopener', text: N.english.text }));

    const wake = el('input', { type: 'time', value: state.wake, 'data-testid': 'wake' });
    wake.addEventListener('input', () => {
      if (!TIME.test(wake.value)) return;
      state.wake = wake.value;
      persist();
      render();
    });
    wake.addEventListener('change', () => { wake.value = state.wake; });

    const usual = el('input', { type: 'time', value: state.usual || '', 'data-testid': 'usual' });
    const usualNone = pick('usual-none', N.usualNone, 'dot', () => { state.usual = null; usual.value = ''; persist(); render(); });
    usual.addEventListener('input', () => {
      if (usual.value === '') state.usual = null;
      else if (TIME.test(usual.value)) state.usual = usual.value;
      else return;
      persist();
      render();
    });
    usual.addEventListener('change', () => { usual.value = state.usual || ''; });
    const stepBox = el('div');

    function render() {
      const chosen = N.tasks.find(t => t.id === task);
      const plan = NIGHT.plan({ now: nowText(), wake: state.wake, taskMinutes: chosen ? chosen.minutes : 0 });
      const daytime = !!(plan && plan.daytime);
      for (const t of N.tasks) setPressed(taskButtons[t.id], task === t.id);
      taskBox.hidden = daytime;
      selfTest.hidden = daytime || task !== 'selftest';
      result.hidden = !plan;
      if (plan && daytime) {
        result.dataset.state = 'daytime';
        result.replaceChildren(N.daytime);
      } else if (plan && plan.stop) {
        // Stopping means leaving the task: the earliest bedtime is the one without it.
        result.dataset.state = 'stop';
        result.replaceChildren(...emphasise(N.stop, { lie: plan.skip.lieDown }, ['lie']));
      } else if (plan && task === null) {
        // A bedtime worked out for "no task" is not one she chose, so until she picks she is only invited to.
        result.dataset.state = 'choose';
        result.replaceChildren(N.choose);
      } else if (plan) {
        result.dataset.state = 'result';
        result.replaceChildren(...emphasise(N.result, { lie: plan.lieDown, sleep: minutes(plan.sleepMinutes) }, ['lie', 'sleep']));
      }
      setPressed(usualNone, state.usual === null);
      const next = state.usual ? NIGHT.nextBedtime(state.usual, state.wake) : null;
      stepBox.replaceChildren(...(next ? [el('p', { 'data-testid': 'night-step', text: next === state.usual ? N.enough : fill(N.step, { time: next }) })] : []));
    }

    const settings = el('div', { class: 'card stack' },
      el('label', { class: 'field' }, el('span', { text: N.wakeAsk }), wake),
      el('div', { class: 'stack' }, el('label', { class: 'field' }, el('span', { text: N.usualAsk }), usual), usualNone),
      stepBox);
    render();
    return { node: el('div', { class: 'stack-lg' }, el('p', { class: 'muted', text: N.lead }), result, taskBox, selfTest, settings), render };
  }

  // ---------------------------------------------------------------------------------------------
  // 40 points

  function buildForty() {
    const F = C.forty;
    const fields = F.fields;
    const f = state.forty;
    const changed = () => { persist(); sync(); };

    const asText = value => (value === null ? '' : String(value));
    // name is for the fields whose visible label is only a unit; the question itself is the legend above.
    function numberInput(testid, read, write, name) {
      const input = el('input', {
        type: 'number', inputmode: 'numeric', min: 0, max: LIMIT, step: 1, autocomplete: 'off', placeholder: fields.unknown,
        value: asText(read()), 'aria-label': name, 'data-testid': testid,
      });
      input.addEventListener('input', () => { write(input.value.trim() === '' ? null : count(Number(input.value))); changed(); });
      input.addEventListener('change', () => { input.value = asText(read()); });
      return input;
    }
    const labelled = (label, input, unit) => el('label', { class: label ? 'num-row' : 'num-row num-row--bare' }, label ? el('span', { text: label }) : null, input, unit ? el('span', { class: 'unit muted', text: unit }) : null);
    const question = (label, hint, ...body) => el('fieldset', { class: 'stack' }, el('legend', { text: label }), hint ? el('p', { class: 'muted hint', text: hint }) : null, ...body);

    const gradeChips = YEARS.map(y => el('button', {
      type: 'button', class: 'chip', 'aria-pressed': 'false', 'data-testid': `grade-${y}`, text: fields.grade.options[y],
      on: { click: () => { f.grade = y; changed(); } },
    }));

    const balance = el('select', { 'aria-label': fields.balanceDomains.label, 'data-testid': 'field-balanceDomains' },
      el('option', { value: '', text: fields.unknown }), ...[0, 1, 2, 3, 4].map(n => el('option', { value: String(n), text: String(n) })));
    balance.value = f.balanceDomains === null ? '' : String(f.balanceDomains);
    balance.addEventListener('change', () => { f.balanceDomains = balance.value === '' ? null : Number(balance.value); changed(); });

    const yearRows = { serviceHours: {}, fitnessItems: {} };
    const yearQuestion = key => question(fields[key].label, fields[key].hint, ...YEARS.map(y => {
      const row = labelled(fields.grade.options[y], numberInput(`field-${key}-${y}`, () => f[key][y], v => { f[key][y] = v; }), fields[key].unit);
      yearRows[key][y] = row;
      return row;
    }));

    const serviceQuestion = yearQuestion('serviceHours');
    const fitnessQuestion = yearQuestion('fitnessItems');
    // The certificate choices are whole sentences, so they get a full row each.
    const certChips = CERTS.map(c => pick(`field-cert-${c}`, fields.cert.options[c], 'dot', () => { f.cert = f.cert === c ? null : c; changed(); }));
    const more = el('details', { class: 'stack', 'data-testid': 'forty-more' },
      el('summary', { text: fields.more }),
      question(fields.cadreTerms.label, null, labelled('', numberInput('field-cadreTerms', () => f.cadreTerms, v => { f.cadreTerms = v; }, fields.cadreTerms.label), fields.cadreTerms.unit)),
      question(fields.merit.label, null, ...['major', 'minor', 'award'].map(k => labelled(fields.merit[k], numberInput(`field-merit-${k}`, () => f.merit[k], v => { f.merit[k] = v; }), fields.merit.unit))),
      question(fields.cert.label, null, el('ul', { class: 'rule-list' }, ...certChips.map(chip => el('li', null, chip)))),
      question(fields.contestPoints.label, null, labelled('', numberInput('field-contestPoints', () => f.contestPoints, v => { f.contestPoints = v; }, fields.contestPoints.label), fields.contestPoints.unit)));

    const touched = () => f.balanceDomains !== null || f.contestPoints !== null || f.cert !== null || f.cadreTerms !== null
      || [f.serviceHours, f.fitnessItems, f.merit].some(group => Object.values(group).some(v => v !== null));

    const total = el('p', { class: 'total', 'data-testid': 'forty-total' });
    const missing = el('p', { class: 'muted', 'data-testid': 'forty-missing' });
    const stepList = el('ul', { class: 'steps' });
    const stepsBox = el('section', { class: 'stack', 'data-testid': 'forty-steps' }, el('h2', { text: F.stepsTitle }), stepList);

    // The fitness table: what counts as passing, by age.
    const ageSelect = el('select', { 'data-testid': 'age' }, ...AGES.map(a => el('option', { value: String(a), text: `${a} ${F.fitness.ageUnit}` })));
    ageSelect.value = String(state.age);
    ageSelect.addEventListener('change', () => { state.age = Number(ageSelect.value); persist(); sync(); });
    const fitnessLines = Object.fromEntries(FITNESS.map(item => [item, el('li', { 'data-testid': `fitness-${item}` })]));
    const fitness = el('section', { class: 'stack', 'data-src': F.fitness.src },
      el('h2', { text: F.fitness.title }),
      el('p', { class: 'muted', text: F.fitness.lead }),
      el('label', { class: 'field' }, el('span', { text: F.fitness.ageAsk }), ageSelect),
      el('ul', { class: 'card plain-list' }, ...Object.values(fitnessLines)),
      el('p', { class: 'muted', text: F.fitness.ageNote }));

    function sync() {
      const result = SCORE.diverse(f, f.grade);
      const full = result.total >= 40;
      // Before her first answer there is no total to show: a "0" would read as a score.
      const blank = !touched();
      total.dataset.state = blank ? 'blank' : full ? 'full' : 'total';
      total.replaceChildren(...(blank ? [F.blank] : full ? [F.full] : emphasise(F.total, { n: result.total }, ['n'])));
      missing.hidden = blank || full || !result.missing.length;
      missing.textContent = fill(F.missing, { n: result.missing.length });
      // A list of things to do the moment the tab opens reads like homework, so it waits for her first answer.
      const next = full || blank ? [] : SCORE.nextSteps(f, f.grade);
      stepList.replaceChildren(...next.map(s => el('li', { 'data-testid': 'step', text: fill(F.stepText[s.id], { n: s.need && s.need.hours, g: s.gain }) })));
      stepsBox.hidden = !next.length;
      YEARS.forEach((y, i) => {
        gradeChips[i].setAttribute('aria-pressed', String(f.grade === y));
        for (const key of Object.keys(yearRows)) yearRows[key][y].hidden = i > YEARS.indexOf(f.grade);
      });
      CERTS.forEach((c, i) => setPressed(certChips[i], f.cert === c));
      const standard = SCORE.fitnessStandard(state.age);
      for (const item of FITNESS) fitnessLines[item].textContent = fill(F.fitness.items[item], { n: item === 'run800' ? minSec(standard[item]) : standard[item] });
    }

    sync();
    return el('div', { class: 'stack-lg' },
      el('p', { class: 'muted', text: F.lead }),
      el('div', { class: 'card total-bar' }, total, missing),
      stepsBox,
      el('div', { class: 'stack-lg' },
        question(fields.grade.label, null, el('div', { class: 'chips' }, ...gradeChips)),
        question(fields.balanceDomains.label, fields.balanceDomains.hint, balance),
        serviceQuestion,
        fitnessQuestion,
        more),
      fitness);
  }

  // ---------------------------------------------------------------------------------------------
  // Schools

  function buildSchools() {
    const S = C.schools;
    const groups = el('div', { class: 'stack-lg' });
    const order = ['stretch', 'target', 'safe', 'unsorted', 'no'];
    // North to south, as OP_SCHOOLS lists the districts. The sort is stable, so schools in one district keep the list's order.
    const areas = SCHOOLS.areas || [];
    const rank = school => (areas.includes(school.area) ? areas.indexOf(school.area) : areas.length);
    const byDistrict = [...SCHOOLS.list].sort((a, b) => rank(a) - rank(b));

    function place(id, bin) {
      if (state.bins[id] === bin) delete state.bins[id];
      else state.bins[id] = bin;
      persist();
      render();
      const moved = groups.querySelector(`[data-testid="bin-${id}-${bin}"]`);
      if (moved) moved.focus({ preventScroll: true });
    }

    const row = school => el('li', { class: 'card school', 'data-testid': `school-${school.id}`, 'data-src': school.src },
      el('div', { class: 'school-head' },
        el('strong', { text: school.name }),
        school.area ? el('span', { class: 'tag', 'data-testid': `area-${school.id}`, text: school.area }) : null,
        school.certainty === 'estimate' ? el('span', { class: 'tag tag--estimate', text: S.estimate }) : null),
      school.combo ? el('p', { class: 'muted', text: fill(S.need, { combo: school.combo }) }) : null,
      el('div', { class: 'chips' }, ...BINS.map(bin => el('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(state.bins[school.id] === bin), 'aria-label': `${S.bins[bin]} ${school.name}`,
        'data-testid': `bin-${school.id}-${bin}`, text: S.bins[bin], on: { click: () => place(school.id, bin) },
      }))));

    function render() {
      const sections = [];
      for (const bin of order) {
        const schools = byDistrict.filter(s => (state.bins[s.id] || 'unsorted') === bin);
        if (!schools.length) continue;
        sections.push(el('section', { class: 'stack', 'data-testid': `group-${bin}` },
          el('h2', { text: bin === 'unsorted' ? S.unsorted : S.bins[bin] }),
          el('ul', { class: 'school-list' }, ...schools.map(row))));
      }
      groups.replaceChildren(...sections);
    }

    render();
    return el('div', { class: 'stack-lg' }, el('div', { class: 'stack' }, el('p', { text: S.lead }), el('p', { class: 'muted', text: S.later })), groups);
  }

  // ---------------------------------------------------------------------------------------------
  // Support

  function buildSupport() {
    const S = C.support;
    const numbers = S.help.filter(h => h.phone).map(h => h.phone);
    // A number a line mentions is a link too, so it can be tapped without scrolling down to the cards. Splitting on
    // runs of digits keeps "119" from matching inside "1192" without regex look-behind, which older iOS Safari
    // refuses when it parses the whole script.
    const withPhones = line => line.split(/(\d+)/).map(part => (numbers.includes(part) ? el('a', { class: 'phone', href: `tel:${part}`, text: part }) : part));
    const dialog = el('dialog', { class: 'support', 'aria-label': S.button, 'data-testid': 'support' });
    const close = () => { if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open'); };
    dialog.append(el('div', { class: 'support-body' },
      el('div', { class: 'row support-bar' }, el('button', { type: 'button', class: 'btn', 'data-testid': 'support-close', text: C.common.close, on: { click: close } })),
      el('p', { class: 'support-lead', text: S.lead }),
      ...S.lines.map(line => el('p', null, ...withPhones(line))),
      el('ul', { class: 'help' }, ...S.help.map(h => el('li', { class: 'card help-item', 'data-src': h.src },
        el('div', { class: 'help-row' },
          el('strong', { text: h.name }),
          h.phone || h.url ? el('div', { class: 'help-actions' },
            h.phone ? el('a', { class: 'btn btn--primary', href: `tel:${h.phone}`, text: h.phone }) : null,
            h.url ? el('a', { class: 'btn btn--primary', href: h.url, target: '_blank', rel: 'noopener', text: h.urlText || h.name }) : null) : null),
        el('p', { class: 'muted', text: h.note }))))));
    // A press on the dim area outside the sheet is a press on the dialog itself.
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    const open = () => { if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', ''); };
    return { dialog, open };
  }

  // ---------------------------------------------------------------------------------------------
  // The page

  function build() {
    document.title = C.title;
    const app = document.getElementById('app');
    const support = buildSupport();
    const night = buildNight();
    const bodies = { rules: buildRules(), night: night.node, forty: buildForty(), schools: buildSchools() };
    const tabs = {};
    const panels = {};

    function show(tab, focus) {
      for (const t of TABS) {
        const on = t === tab;
        tabs[t].setAttribute('aria-selected', String(on));
        tabs[t].tabIndex = on ? 0 : -1;
        panels[t].hidden = !on;
      }
      if (tab === 'night') night.render();
      if (focus) tabs[tab].focus();
      window.scrollTo(0, 0);
    }

    for (const t of TABS) {
      tabs[t] = el('button', { type: 'button', role: 'tab', id: `tab-${t}`, 'aria-controls': `panel-${t}`, 'aria-selected': 'false', 'data-testid': `tab-${t}`, text: C.tabs[t], on: { click: () => show(t) } });
      panels[t] = el('section', { class: 'panel', role: 'tabpanel', id: `panel-${t}`, 'aria-labelledby': `tab-${t}`, 'data-testid': `panel-${t}`, hidden: true }, bodies[t]);
    }
    const tablist = el('nav', { class: 'tabs', role: 'tablist' }, ...TABS.map(t => tabs[t]));
    tablist.addEventListener('keydown', event => {
      const at = TABS.findIndex(t => tabs[t] === document.activeElement);
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (at < 0 || !step) return;
      event.preventDefault();
      show(TABS[(at + step + TABS.length) % TABS.length], true);
    });

    app.append(
      el('header', { class: 'top' },
        el('h1', { text: C.title }),
        el('button', { type: 'button', class: 'btn', 'data-testid': 'support-open', text: C.support.button, on: { click: support.open } })),
      el('p', { class: 'intro', 'data-testid': 'intro', text: C.intro }),
      el('p', { class: 'intro', 'data-testid': 'intro-also', text: C.introAlso }),
      el('main', null, ...TABS.map(t => panels[t])),
      tablist,
      support.dialog);
    show('rules');

    // The plan is read from the clock, so it is read again whenever she comes back to the page.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) night.render(); });
    window.addEventListener('pageshow', night.render);
  }

  build();
})();
