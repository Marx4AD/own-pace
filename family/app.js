(function () {
  'use strict';

  const { el, fill, today, dates, copy, isStandalone, isIOS } = window.OP_UI;
  const C = window.OP_FAMILY;
  const T = window.OP_TIMELINE;
  const S = window.OP_SCORE;
  const SCH = window.OP_SCHOOLS;
  const CK = window.OP_CHECKIN;
  const Y = window.OP_SYNC;

  const KEY = 'ownpace.family.v1';
  const SYNC_KEY = 'ownpace.family.sync.v1';
  // '' until the parents have set up their own server: then nothing here sends a request or reads the sync key.
  const SYNC_URL = window.OP_SYNC_URL || '';
  const DEVICE_ID = /^[A-Za-z0-9_-]{22}$/;
  const NOTICES = ['stopped', 'stoppedByOther'];
  const RETRY_LATER = ['network', 'busy', 'server', 'bad_response'];
  const NO_ROOM = ['full', 'too_big'];
  const STALE_AFTER = 60000;
  const PREFIX = 'OP1.';
  const TABS = ['week', 'talk', 'forty', 'goals', 'timeline'];
  const YEARS = ['g7', 'g8', 'g9'];
  const SINGLE = ['sleep', 'asked', 'together', 'upset', 'outside'];
  // What the parents did comes first; what is about her (sleep, the warning signs) is kept apart under her name.
  const US_QUESTIONS = ['asked', 'together', 'upset', 'outside'];
  const HER_QUESTIONS = ['sleep', 'signs'];
  const CERTS = ['none', 'basic', 'full'];
  const MAX_ENTRIES = 260;
  const BAR_WEEKS = 8;
  // The chart only needs a range tall enough to tell 5.5 h from 8 h apart; it is not a claim about sleep.
  const AXIS = { low: 4, high: 9 };
  // A6: the seven items together count for at most 40 points. A3: the 會考 is worth at most 30.
  const DIVERSE_MAX = 40;
  const EXAM_MAX = 30;

  const pad = n => String(n).padStart(2, '0');
  const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const fmt = n => String(Math.round(n * 10) / 10);

  function parseDay(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    // An impossible date such as 02-31 rolls over into March, so it no longer prints the way it came in.
    return isoOf(d) === text ? d : null;
  }
  const addDays = (iso, n) => { const d = parseDay(iso); return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
  const weekRange = week => dates(week, addDays(week, 6));
  // Stamps decide which phone's edit wins. Anything but a positive number means "never", so old records keep their shape.
  const stampOf = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

  const cleanNum = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100000 ? v : null);
  const cleanYears = o => Object.fromEntries(YEARS.map(y => [y, cleanNum(isObj(o) ? o[y] : null)]));

  function cleanForty(raw) {
    const f = isObj(raw) ? raw : {};
    const merit = isObj(f.merit) ? f.merit : {};
    return {
      grade: YEARS.includes(f.grade) ? f.grade : 'g8',
      balanceDomains: Number.isInteger(f.balanceDomains) && f.balanceDomains >= 0 && f.balanceDomains <= 4 ? f.balanceDomains : null,
      serviceHours: cleanYears(f.serviceHours),
      fitnessItems: cleanYears(f.fitnessItems),
      contestPoints: cleanNum(f.contestPoints),
      cert: CERTS.includes(f.cert) ? f.cert : 'none',
      merit: { major: cleanNum(merit.major), minor: cleanNum(merit.minor), award: cleanNum(merit.award) },
      cadreTerms: cleanNum(f.cadreTerms),
    };
  }

  // An entry with any option the page does not know is dropped whole: half an answer would feed the rules a wrong week.
  function cleanEntry(raw) {
    if (!isObj(raw) || typeof raw.week !== 'string') return null;
    const day = parseDay(raw.week);
    if (!day) return null;
    const entry = { week: CK.weekStart(day) };
    for (const q of SINGLE) {
      if (!CK.OPTIONS[q].includes(raw[q])) return null;
      entry[q] = raw[q];
    }
    if (!Array.isArray(raw.signs) || raw.signs.some(s => !CK.OPTIONS.signs.includes(s))) return null;
    entry.signs = CK.OPTIONS.signs.filter(s => raw.signs.includes(s));
    if (stampOf(raw.updatedAt)) entry.updatedAt = raw.updatedAt;
    return entry;
  }

  // Later lists win, so the imported entry replaces a stored one for the same week.
  function mergeEntries(...lists) {
    const byWeek = new Map();
    for (const list of lists) for (const e of list) byWeek.set(e.week, e);
    return [...byWeek.values()].sort((a, b) => (a.week < b.week ? -1 : a.week > b.week ? 1 : 0)).slice(-MAX_ENTRIES);
  }

  function sanitize(raw) {
    if (!isObj(raw) || raw.v !== 1) raw = {};
    const clean = {
      v: 1,
      entries: mergeEntries((Array.isArray(raw.entries) ? raw.entries : []).map(cleanEntry).filter(Boolean)),
      forty: cleanForty(raw.forty),
      school: typeof raw.school === 'string' && SCH.list.some(s => s.id === raw.school) ? raw.school : null,
      tipDone: raw.tipDone === true,
    };
    for (const key of ['fortyAt', 'schoolAt']) if (stampOf(raw[key])) clean[key] = raw[key];
    return clean;
  }

  const BLANK_FORTY = JSON.stringify(cleanForty(null));
  // What the other phone gets: no tipDone, and no form or school that nobody ever touched. Nothing was stamped before
  // sync existed, and in a tie the JSON text decides, where null sorts above digits, so a fresh phone's defaults would
  // replace what was filled in earlier. Left out, they are no candidate.
  function toPayload(s) {
    const payload = { v: 1, entries: s.entries };
    if (s.fortyAt || JSON.stringify(s.forty) !== BLANK_FORTY) payload.forty = s.forty;
    if (s.schoolAt || s.school !== null) payload.school = s.school;
    if (s.fortyAt) payload.fortyAt = s.fortyAt;
    if (s.schoolAt) payload.schoolAt = s.schoolAt;
    return payload;
  }
  const cleanPayload = p => toPayload(sanitize({ ...p, v: 1 }));

  const store = window.OP_STORE.open(KEY, sanitize);
  let state = store.load();
  function commit(next) { state = next; store.save(state); }
  function editForty(change) {
    const next = JSON.parse(JSON.stringify(state.forty));
    change(next);
    // A tap on what is already chosen is no edit: stamped, a blank form would outrank the one filled in on the other phone.
    if (JSON.stringify(next) === JSON.stringify(state.forty)) return;
    commit({ ...state, forty: next, fortyAt: Date.now() });
    changed();
  }
  const hasEntry = week => state.entries.some(e => e.week === week);

  // The pairing is kept apart from the record, so it never ends up in the backup text. Once pairing ends, what is left is
  // a config without a code that holds the sentence still to be shown.
  function cleanPairing(raw) {
    if (!isObj(raw) || raw.v !== 1) return null;
    const notice = NOTICES.includes(raw.notice) ? raw.notice : '';
    const code = typeof raw.code === 'string' ? Y.normalizeCode(raw.code) : null;
    if (!code || !DEVICE_ID.test(raw.deviceId)) return notice ? { v: 1, notice } : null;
    return {
      v: 1, code, deviceId: raw.deviceId, created: raw.created === true, lastOk: stampOf(raw.lastOk) || null,
      pending: raw.pending === true, notice, others: Number.isInteger(raw.others) && raw.others > 0 ? raw.others : 0,
    };
  }
  const pairingStore = window.OP_STORE.open(SYNC_KEY, cleanPairing);
  let pairing = SYNC_URL ? pairingStore.load() : null;
  function keepPairing(next) { pairing = next; if (next) pairingStore.save(next); else pairingStore.clear(); }
  function paired() { return Boolean(pairing && pairing.code); }

  // Plain text that survives a chat app: "OP1." followed by the base64 of the UTF-8 JSON state.
  function encodeBackup(value) {
    let binary = '';
    for (const byte of new TextEncoder().encode(JSON.stringify(value))) binary += String.fromCharCode(byte);
    return PREFIX + btoa(binary);
  }

  function decodeBackup(text) {
    const compact = String(text).replace(/\s+/g, '');
    if (!compact.startsWith(PREFIX)) return null;
    try {
      const binary = atob(compact.slice(PREFIX.length));
      const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
      const raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      return isObj(raw) && raw.v === 1 ? sanitize(raw) : null;
    } catch (_) {
      return null;
    }
  }

  // Years the grade has not reached yet are not asked about, so what was typed for them earlier must not count either.
  function scoreInput(f) {
    const reached = YEARS.indexOf(f.grade);
    const upTo = o => Object.fromEntries(YEARS.map((y, i) => [y, i <= reached ? o[y] : null]));
    return { balanceDomains: f.balanceDomains, serviceHours: upTo(f.serviceHours), fitnessItems: upTo(f.fitnessItems), contestPoints: f.contestPoints, cert: f.cert, merit: f.merit, cadreTerms: f.cadreTerms };
  }
  const scoreNow = () => S.diverse(scoreInput(state.forty), state.forty.grade);

  // "Nothing typed": every box blank and no certificate chosen. The grade is a setting, not an answer.
  function isBlank(f) {
    const noYears = o => YEARS.every(y => o[y] === null);
    return f.balanceDomains === null && noYears(f.serviceHours) && noYears(f.fitnessItems) && f.contestPoints === null
      && f.cadreTerms === null && f.merit.major === null && f.merit.minor === null && f.merit.award === null && f.cert === 'none';
  }

  const ui = { open: false, week: null, draft: null, saved: false, backupMessage: '' };
  const panels = {};
  const tabButtons = {};
  let sheet = null;
  let placeSchool = () => {};

  const isHttps = url => typeof url === 'string' && /^https:\/\//.test(url);
  const tag = (value, kind) => el('span', { class: kind ? `tag ${kind}` : 'tag', text: value });
  // A cited source is shown by what it is called, never by its internal ID; an ID the list does not know shows nothing.
  function sourceNote(id) {
    const item = C.sources.items.find(x => x.id === id);
    if (!item) return null;
    // Only https addresses become links; anything else in the content is shown as plain text.
    return el('p', { class: 'source' }, isHttps(item.url) ? el('a', { href: item.url, target: '_blank', rel: 'noopener', text: item.label }) : el('span', { text: item.label }));
  }
  const certaintyTag = kind => tag(C.timeline.certainty[kind], `tag--${kind}`);
  const fillNode = (node, children) => node.replaceChildren(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  const setPressed = (node, on) => node.setAttribute('aria-pressed', on ? 'true' : 'false');

  function chip(label, on, onClick, testid) {
    return el('button', { type: 'button', class: 'chip', 'aria-pressed': on ? 'true' : 'false', 'data-testid': testid, on: { click: onClick } }, label);
  }

  // After any tap every chip in the registry re-reads its own state, so no chip needs to know which one changed.
  function chips(registry, items, isOn, pick) {
    return items.map(item => {
      const node = chip(item.label, isOn(item.key), () => { pick(item.key); registry.forEach(sync => sync()); }, item.testid);
      registry.push(() => setPressed(node, isOn(item.key)));
      return node;
    });
  }

  // When the clipboard refuses, the text goes into a box that can be selected by hand.
  function copyBlock(label, value, ids) {
    const status = el('p', { class: 'muted', role: 'status', hidden: true, 'data-testid': ids.status });
    const spill = el('textarea', { readonly: true, hidden: true, rows: '4', 'aria-label': label });
    const button = el('button', {
      type: 'button', class: 'btn', 'data-testid': ids.button,
      on: {
        click: async () => {
          const ok = await copy(value);
          status.textContent = ok ? C.common.copied : C.common.copyFailed;
          status.hidden = false;
          spill.hidden = ok;
          if (!ok) { spill.value = value; spill.focus(); spill.select(); }
        },
      },
    }, label);
    return el('div', { class: 'stack' }, button, status, spill);
  }

  function openSheet() {
    if (sheet.open) return;
    if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
  }
  function closeSheet() {
    if (typeof sheet.close === 'function') sheet.close(); else sheet.removeAttribute('open');
  }

  function helpActions(h) {
    const actions = [];
    if (h.phone) actions.push(el('a', { class: 'btn btn--primary', href: `tel:${h.phone}`, text: h.phone }));
    if (isHttps(h.url)) actions.push(el('a', { class: 'btn', href: h.url, target: '_blank', rel: 'noopener', text: h.urlText || h.name }));
    return actions.length ? el('div', { class: 'row' }, actions) : null;
  }

  function buildSheet() {
    const W = C.warnings;
    const node = el('dialog', { class: 'sheet', 'aria-labelledby': 'warnings-title', 'data-testid': 'warnings' },
      el('div', { class: 'sheet-body stack-lg' },
        el('div', { class: 'top' },
          el('h2', { id: 'warnings-title', text: W.title }),
          el('button', { type: 'button', class: 'btn', 'data-testid': 'warnings-close', on: { click: closeSheet } }, C.common.close)),
        el('ul', { class: 'stack' }, W.signs.map(s => el('li', { 'data-sign': s.id, text: s.text }))),
        el('p', { class: 'notice', text: W.rule }),
        el('ul', { class: 'plain' }, W.help.map(h => el('li', { class: 'card stack' },
          el('p', null, el('strong', { text: h.name })),
          el('p', { class: 'muted', text: h.note }),
          helpActions(h))))));
    // The body has its own padding, so a click that lands on the dialog itself is a click on the dimmed page behind it.
    node.addEventListener('click', e => { if (e.target === node) closeSheet(); });
    return node;
  }

  function weekHeading(cur) {
    if (cur.kind === 'week') return el('div', { class: 'row' }, el('h2', { text: `${C.tabs.week} ${dates(cur.start, cur.end)}` }), cur.phase ? tag(cur.phase) : null);
    return el('div', { class: 'row' }, el('h2', { text: cur.phase }));
  }

  function fact(testid, label, body, extra) {
    return el('div', { 'data-testid': testid }, el('p', { class: 'label', text: label }), el('p', { class: 'fact', text: body }), extra);
  }

  function factsCard(cur, next) {
    const L = C.week;
    return el('div', { class: 'card facts' },
      cur.todo ? fact('todo', L.todo, cur.todo) : null,
      cur.leave ? fact('leave', L.leave, cur.leave) : null,
      next ? fact('deadline', L.deadline, `${dates(next.start, next.end)} ${next.title}`, el('p', { class: 'row' }, certaintyTag(next.certainty), next.note ? el('span', { class: 'muted', text: next.note }) : null)) : null);
  }

  const complete = d => SINGLE.every(q => d[q]) && Array.isArray(d.signs);

  function startDraft(week) {
    const saved = state.entries.find(e => e.week === week);
    ui.week = week;
    ui.draft = saved
      ? { sleep: saved.sleep, asked: saved.asked, together: saved.together, upset: saved.upset, outside: saved.outside, signs: [...saved.signs] }
      : { sleep: null, asked: null, together: null, upset: null, outside: null, signs: null };
  }

  function openCheckin() {
    ui.open = true;
    ui.saved = false;
    ui.backupMessage = '';
    startDraft(CK.defaultWeek(today(), state.entries));
    renderWeek();
    const card = panels.week.querySelector('[data-testid="checkin"]');
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start' });
  }

  function closeCheckin() {
    ui.open = false;
    ui.draft = null;
    renderWeek();
  }

  function saveDraft() {
    const d = ui.draft;
    if (!complete(d)) return;
    const entry = { week: ui.week, sleep: d.sleep, asked: d.asked, together: d.together, upset: d.upset, outside: d.outside, signs: CK.OPTIONS.signs.filter(s => d.signs.includes(s)), updatedAt: Date.now() };
    commit({ ...state, entries: mergeEntries(state.entries, [entry]) });
    ui.open = false;
    ui.draft = null;
    ui.saved = true;
    ui.backupMessage = '';
    renderWeek();
    const box = panels.week.querySelector('[data-testid="suggestion"]');
    if (box) { box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); }
    changed();
  }

  function checkinButton() {
    const K = C.checkin;
    return el('button', { type: 'button', class: 'btn btn--primary btn--block', 'data-testid': 'checkin-open', on: { click: openCheckin } },
      hasEntry(CK.defaultWeek(today(), state.entries)) ? K.editButton : K.button);
  }

  function checkinCard() {
    const K = C.checkin;
    const thisWeek = CK.weekStart(today());
    const lastWeek = addDays(thisWeek, -7);
    const reg = [];
    const heading = el('h2');
    const save = el('button', { type: 'button', class: 'btn btn--primary', disabled: true, 'data-testid': 'checkin-save', on: { click: saveDraft } }, K.save);
    const group = (q, nodes) => el('fieldset', { class: 'group' }, el('legend', { text: K.questions[q].ask }), el('div', { class: 'chips' }, nodes));

    const weekChips = chips(reg,
      [{ key: thisWeek, label: `${K.thisWeek} ${weekRange(thisWeek)}`, testid: 'week-this' }, { key: lastWeek, label: `${K.lastWeek} ${weekRange(lastWeek)}`, testid: 'week-last' }],
      week => ui.week === week, week => startDraft(week));

    const single = q => group(q, chips(reg,
      CK.OPTIONS[q].map(o => ({ key: o, label: K.questions[q].labels[o], testid: `opt-${q}-${o}` })),
      o => ui.draft[q] === o, o => { ui.draft[q] = o; }));

    // "none" and the four signs exclude each other; switching the only sign off leaves the question unanswered, not "none".
    const signs = () => group('signs', chips(reg,
      [...CK.OPTIONS.signs.map(s => ({ key: s, label: K.questions.signs.labels[s], testid: `opt-signs-${s}` })), { key: 'none', label: K.noSigns, testid: 'opt-signs-none' }],
      k => (k === 'none' ? Array.isArray(ui.draft.signs) && ui.draft.signs.length === 0 : (ui.draft.signs || []).includes(k)),
      k => {
        if (k === 'none') { ui.draft.signs = []; return; }
        const now = ui.draft.signs || [];
        const next = now.includes(k) ? now.filter(x => x !== k) : [...now, k];
        ui.draft.signs = next.length ? next : null;
      }));

    reg.push(() => {
      heading.textContent = hasEntry(ui.week) ? K.editButton : K.button;
      save.disabled = !complete(ui.draft);
    });
    reg.forEach(sync => sync());

    const ask = q => (q === 'signs' ? signs() : single(q));
    return el('section', { class: 'card stack-lg', tabindex: '-1', 'data-testid': 'checkin' },
      heading,
      el('div', { class: 'chips', role: 'group' }, weekChips),
      el('section', { class: 'group-block stack-lg', 'data-testid': 'checkin-group-us' },
        el('h3', { text: K.groups.us }),
        US_QUESTIONS.map(ask)),
      el('section', { class: 'group-block stack-lg', 'data-testid': 'checkin-group-her' },
        el('div', { class: 'stack' }, el('h3', { text: K.groups.her }), el('p', { class: 'muted', 'data-testid': 'checkin-her-note', text: K.groups.herNote })),
        HER_QUESTIONS.map(ask)),
      el('div', { class: 'row' }, save, el('button', { type: 'button', class: 'btn btn--text', 'data-testid': 'checkin-close', on: { click: closeCheckin } }, C.common.close)));
  }

  function suggestionCard(result) {
    const s = result && result.week ? C.suggestions[result.rule] : null;
    if (!s) return null;
    const needsHelp = result.rule === 'signs1' || result.rule === 'signs2';
    return el('section', { class: 'card stack', tabindex: '-1', 'data-testid': 'suggestion' },
      ui.saved ? el('p', { class: 'saved', role: 'status', 'data-testid': 'checkin-saved', text: paired() ? C.checkin.savedSynced : C.checkin.saved }) : null,
      el('p', { class: 'label', text: C.checkin.result }),
      el('h3', { text: s.title }),
      el('p', { text: s.body }),
      s.say ? el('div', null, el('p', { class: 'label', text: C.talk.say }), el('p', { class: 'say', text: s.say })) : null,
      needsHelp ? el('button', { type: 'button', class: 'btn', on: { click: openSheet } }, C.warnings.button) : null);
  }

  function tipCard() {
    if (state.entries.length || state.tipDone || isStandalone()) return null;
    const H = C.homeTip;
    return el('section', { class: 'notice stack', 'data-testid': 'home-tip' },
      el('h2', { text: H.title }),
      el('p', { text: H.why }),
      el('ol', null, (isIOS() ? H.ios : H.android).map(step => el('li', { text: step }))),
      el('button', { type: 'button', class: 'btn', on: { click: () => { commit({ ...state, tipDone: true }); renderWeek(); } } }, H.done));
  }

  function barsCard(now) {
    const L = C.week;
    const thisWeek = CK.weekStart(now);
    const window8 = Array.from({ length: BAR_WEEKS }, (_, i) => addDays(thisWeek, -7 * (BAR_WEEKS - 1 - i)));
    // "Not sure" has no hours, so that week is drawn exactly like a week with no record.
    const slept = state.entries.filter(e => Number.isFinite(CK.sleepValue(e.sleep)));
    const byWeek = new Map(slept.map(e => [e.week, e]));
    const first = slept.length ? slept[0].week : null;
    // Weeks before the very first record are "not started", not "skipped", so the chart begins at the first record.
    const shown = window8.filter(w => first !== null && w >= first);
    if (!shown.some(w => byWeek.has(w))) return null;
    const target = CK.sleepTarget(thisWeek);
    const labels = C.checkin.questions.sleep.labels;
    const height = hours => Math.max(3, Math.min(100, ((hours - AXIS.low) / (AXIS.high - AXIS.low)) * 100));
    const columns = shown.map(week => {
      const e = byWeek.get(week);
      return el('li', { 'data-week': week, 'data-state': e ? 'entry' : 'gap' },
        e ? el('span', { class: 'bar', 'aria-hidden': 'true', style: `height:${height(CK.sleepValue(e.sleep)).toFixed(1)}%` }) : null,
        el('span', { class: 'sr-only', text: `${weekRange(week)} ${e ? labels[e.sleep] : L.barsGap}` }));
    });
    return el('section', { class: 'card stack' },
      el('h2', { text: L.barsTitle }),
      el('p', { class: 'muted', 'data-testid': 'bars-caption', text: fill(L.barsTarget, { h: target }) }),
      el('div', { class: 'chart', 'data-testid': 'bars' },
        el('ol', { class: 'bars' }, columns),
        el('span', { class: 'target-line', 'aria-hidden': 'true', 'data-testid': 'bars-target', 'data-hours': String(target), style: `bottom:${height(target).toFixed(1)}%` })),
      el('div', { class: 'axis' }, el('span', { text: dates(shown[0]) }), shown.length > 1 ? el('span', { text: dates(shown[shown.length - 1]) }) : null));
  }

  function partnerCard(result) {
    const entry = result && result.week ? state.entries.find(e => e.week === result.week) : null;
    if (!entry) return null;
    const q = C.checkin.questions;
    // Her sleep and the upsets stay out of it: the summary is about what the parents did.
    const text = fill(C.partner.template, {
      week: weekRange(entry.week),
      asked: q.asked.labels[entry.asked],
      together: q.together.labels[entry.together],
      suggestion: (C.suggestions[result.rule] || {}).title || '',
    });
    return copyBlock(C.partner.button, text, { button: 'partner-copy', status: 'partner-status' });
  }

  function restore(input, say) {
    const imported = decodeBackup(input.value);
    if (!imported) { say(C.backup.bad); return; }
    commit({
      ...state,
      entries: mergeEntries(state.entries, imported.entries),
      // A stamp travels with the value it dates.
      forty: imported.forty,
      fortyAt: imported.fortyAt,
      school: imported.school || state.school,
      schoolAt: imported.school ? imported.schoolAt : state.schoolAt,
      tipDone: state.tipDone || imported.tipDone,
    });
    restores += 1;
    ui.open = false;
    ui.draft = null;
    ui.saved = false;
    ui.backupMessage = C.backup.done;
    renderWeek();
    renderForty();
    renderGoals();
    changed();
  }

  function backupCard() {
    const B = C.backup;
    const message = el('p', { class: 'muted', role: 'status', hidden: true, 'data-testid': 'backup-message' });
    const say = value => { ui.backupMessage = value; message.textContent = value; message.hidden = !value; };
    const input = el('textarea', { rows: '3', placeholder: B.placeholder, 'aria-label': B.placeholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-testid': 'backup-input' });
    const copyButton = el('button', {
      type: 'button', class: 'btn', 'data-testid': 'backup-copy',
      on: {
        click: async () => {
          const value = encodeBackup(state);
          const ok = await copy(value);
          say(ok ? C.common.copied : C.common.copyFailed);
          if (!ok) { input.value = value; input.focus(); input.select(); }
        },
      },
    }, B.copy);
    const restoreButton = el('button', { type: 'button', class: 'btn', 'data-testid': 'backup-restore', on: { click: () => restore(input, say) } }, B.restore);
    say(ui.backupMessage);
    return el('section', { class: 'card stack' }, el('h2', { text: B.title }), el('p', { class: 'muted', text: paired() ? B.noteSynced : B.note }), copyButton, input, restoreButton, message);
  }

  function sourcesCard() {
    const R = C.sources;
    return el('details', { class: 'card', 'data-testid': 'sources' },
      el('summary', { text: R.title }),
      el('ul', { class: 'plain' }, R.items.map(item => el('li', { class: 'src' },
        isHttps(item.url) ? el('a', { href: item.url, target: '_blank', rel: 'noopener', text: item.label }) : el('span', { text: item.label })))));
  }

  // What the sync card shows but does not keep.
  const syncView = { syncing: false, stopping: false, error: '', unreadable: false, notice: '', joining: false, typed: '', showCode: false, countOutdated: false, confirmStop: false };
  const stale = new Set();
  let edits = 0; // changes made here, so that an answer knows whether it already misses one
  let restores = 0;
  let inFlight = null;
  let again = false;
  let lastAttempt = 0;

  // Every change to the synced record goes up.
  function changed() {
    edits += 1;
    if (!paired()) return;
    keepPairing({ ...pairing, pending: true });
    requestSync();
  }

  // One request at a time; whatever asks while one is on its way gets a single run after it.
  function requestSync() {
    if (!paired() || syncView.stopping) return;
    if (inFlight) { again = true; return; }
    inFlight = runSync().finally(() => {
      inFlight = null;
      if (!again) return;
      again = false;
      requestSync();
    });
  }

  async function runSync() {
    const used = pairing;
    const editsSent = edits;
    const restoresSent = restores;
    lastAttempt = Date.now();
    Object.assign(syncView, { syncing: true, error: '', unreadable: false });
    drawSync();
    let result;
    try {
      result = await Y.sync({ url: SYNC_URL, code: used.code, deviceId: used.deviceId, payload: toPayload(state), create: used.created || used.lastOk !== null, clean: cleanPayload });
    } catch (_) {
      result = { ok: false, error: 'failed' }; // only Web Crypto itself can throw here
    }
    syncView.syncing = false;
    settle(result, editsSent, restoresSent);
  }

  function settle(result, editsSent, restoresSent) {
    const { ok, error } = result;
    if (error === 'deleted') unpair({ notice: 'stoppedByOther' });
    else if (error === 'not_found') unpair({ error: 'notFound' });
    else if (error === 'too_many_devices') unpair({ error: 'tooMany' });
    else if (ok) {
      keepPairing({ ...pairing, lastOk: Date.now(), pending: edits !== editsSent, others: result.others });
      // Not by an answer that was asked for before a queued run.
      if (!again) syncView.countOutdated = false;
      syncView.unreadable = result.skipped > 0;
      syncView.typed = '';
      // A restore brings older stamps that the copy just sent would outvote, so the run it queued does the merging.
      if (restores === restoresSent) apply(result.payload);
    } else if (RETRY_LATER.includes(error) || NO_ROOM.includes(error)) {
      keepPairing({ ...pairing, pending: true });
      syncView.error = NO_ROOM.includes(error) ? 'full' : 'retry';
    } else {
      syncView.error = 'failed';
    }
    drawSync();
  }

  // Merged with what the phone holds now, not with what it sent, so a save made in the meantime is kept.
  function apply(payload) {
    const next = sanitize({ ...Y.merge(toPayload(state), payload), tipDone: state.tipDone });
    if (JSON.stringify(toPayload(next)) === JSON.stringify(toPayload(state))) return;
    commit(next);
    for (const name of Object.keys(REDRAW)) redraw(name);
  }

  // Ends the pairing on this phone; the record stays.
  function unpair({ notice = '', error = '' }) {
    keepPairing(notice ? { v: 1, notice } : null);
    Object.assign(syncView, { error, unreadable: false, showCode: false, confirmStop: false, joining: error === 'notFound' });
    redraw('week');
  }

  // A tab that is being typed in is left alone until it is shown again, so no draft is lost and the focus stays put.
  const waits = name => (name === 'week' ? ui.open : !panels[name].hidden && panels[name].contains(document.activeElement));
  const REDRAW = { week: rerenderWeek, forty: renderForty, goals: renderGoals };
  function redraw(name) {
    if (waits(name)) { stale.add(name); return; }
    stale.delete(name);
    REDRAW[name]();
  }

  // A redraw replaces the button just tapped; the focus moves on to its successor, or back to a node that was carried over.
  function keepingFocus(area, draw) {
    const active = area.contains(document.activeElement) ? document.activeElement : null;
    draw();
    if (!active) return;
    const next = active.isConnected ? active : panels.week.querySelector(`[data-testid="${active.dataset.testid}"]`);
    next?.focus({ preventScroll: true });
  }

  // The week tab redrawn under the reader's eyes: what was pasted, opened or focused comes along.
  function rerenderWeek() {
    const part = id => panels.week.querySelector(`[data-testid="${id}"]`);
    const pasted = part('backup-input').value;
    const sourcesOpen = part('sources').open;
    keepingFocus(panels.week, () => {
      renderWeek();
      part('backup-input').value = pasted;
      part('sources').open = sourcesOpen;
    });
  }

  // Only the card is replaced, so a change of status disturbs nothing else on the tab.
  function drawSync() {
    const old = panels.week.querySelector('[data-testid="sync-card"]');
    if (old) keepingFocus(old, () => old.replaceWith(syncCard()));
  }

  function syncCard() {
    if (!SYNC_URL) return null;
    const L = C.sync;
    return el('section', { class: 'card stack', 'data-testid': 'sync-card' }, el('h2', { text: L.title }), paired() ? pairedParts(L) : unpairedParts(L));
  }

  const syncButton = (testid, label, onClick, props) => el('button', { type: 'button', class: 'btn', 'data-testid': testid, on: { click: onClick }, ...props }, label);
  const syncNote = (testid, text) => el('p', { class: 'notice', role: 'status', 'data-testid': testid, text });

  function unpairedParts(L) {
    // Said once: the stored copy goes as soon as the sentence is drawn, so the next visit does not repeat it.
    if (pairing) {
      syncView.notice = pairing.notice;
      keepPairing(null);
    }
    return [
      syncView.notice ? syncNote('sync-notice', L[syncView.notice]) : null,
      el('p', { class: 'muted', text: L.offNote }),
      el('p', { class: 'muted', text: L.onNote }),
      isIOS() && !isStandalone()
        ? el('div', { class: 'notice stack', 'data-testid': 'sync-home-first' }, el('p', { text: L.homeFirst }), el('ol', null, C.homeTip.ios.map(step => el('li', { text: step }))))
        : null,
      el('p', { text: L.createNote }),
      el('div', { class: 'row' },
        syncButton('sync-create', L.create, () => pairUp(Y.newCode(), true), { class: 'btn btn--primary' }),
        syncButton('sync-join', L.join, openJoin, { 'aria-expanded': String(syncView.joining) })),
      syncView.joining ? joinForm(L) : null,
      syncView.error ? syncNote('sync-error', L[syncView.error]) : null,
    ];
  }

  function openJoin() {
    syncView.joining = true;
    drawSync();
    panels.week.querySelector('[data-testid="sync-code-input"]').focus();
  }

  function joinForm(L) {
    const input = el('input', {
      type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'data-testid': 'sync-code-input',
      value: syncView.typed, on: { input: () => { syncView.typed = input.value; } },
    });
    return el('form', { class: 'stack', on: { submit: e => { e.preventDefault(); join(); } } },
      el('label', { class: 'field' }, el('span', { text: L.codeLabel }), input),
      el('button', { type: 'submit', class: 'btn btn--primary', 'data-testid': 'sync-start' }, L.start));
  }

  function join() {
    const code = Y.normalizeCode(syncView.typed);
    // The check character catches a typo here, so nothing is sent and no second family can start.
    if (!code) { syncView.error = 'badCode'; drawSync(); return; }
    pairUp(code, false);
  }

  function pairUp(code, created) {
    keepPairing({ v: 1, code, deviceId: Y.newDeviceId(), created, lastOk: null, pending: true, notice: '', others: 0 });
    Object.assign(syncView, { error: '', unreadable: false, notice: '', joining: false, showCode: created, countOutdated: false, confirmStop: false });
    codeNode = null;
    rerenderWeek();
    requestSync();
  }

  const clockText = ms => { const d = new Date(ms); return `${dates(isoOf(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  function pairedParts(L) {
    const status = syncView.syncing ? L.syncing : pairing.lastOk ? fill(L.last, { time: clockText(pairing.lastOk) }) : L.never;
    return [
      el('p', { class: 'muted', text: L.onNote }),
      el('p', { class: 'fact', role: 'status', 'data-testid': 'sync-status', text: status }),
      // Two parents who each made a code stay alone for good; this sentence on both phones is the only sign of it.
      // Not while the code is up, though: no other phone can be expected yet, and above the code it reads as a fault.
      !syncView.showCode && !syncView.countOutdated && pairing.lastOk && pairing.others === 0 ? syncNote('sync-alone', L.alone) : null,
      syncView.error ? syncNote('sync-error', L[syncView.error]) : null,
      syncView.unreadable ? syncNote('sync-unreadable', L.unreadable) : null,
      syncView.showCode ? codeBlock(L) : null,
      el('div', { class: 'row' },
        syncButton('sync-now', L.now, requestSync),
        syncButton('sync-code-toggle', syncView.showCode ? L.hideCode : L.showCode, toggleCode, { 'aria-expanded': String(syncView.showCode) })),
      syncView.confirmStop ? stopConfirm(L) : syncButton('sync-stop', L.stop, () => { syncView.confirmStop = true; drawSync(); }),
    ];
  }

  // The same node goes into every redraw of the card, so "copied" and the hand-copy box outlive a sync that ends meanwhile.
  let codeNode = null;
  function codeBlock(L) {
    const code = Y.formatCode(pairing.code);
    codeNode ??= el('div', { class: 'stack' },
      el('h3', { text: L.codeTitle }),
      el('p', { class: 'code', 'data-testid': 'sync-code', text: code }),
      el('p', { text: L.codeNote }),
      el('p', { class: 'muted', text: L.codeKeep }),
      copyBlock(L.copyCode, code, { button: 'sync-copy-code', status: 'sync-code-status' }));
    return codeNode;
  }

  function toggleCode() {
    syncView.showCode = !syncView.showCode;
    // The other phone may have joined while the code was up, so "alone" waits for a fresh answer.
    syncView.countOutdated = !syncView.showCode;
    codeNode = null;
    drawSync();
    // The first phone stays open while its code is copied, and nothing else fires then: the count would stay as it was.
    if (!syncView.showCode) requestSync();
  }

  function stopConfirm(L) {
    const busy = { disabled: syncView.stopping };
    return el('div', { class: 'stack' },
      el('p', { text: L.stopNote }),
      el('div', { class: 'row' },
        syncButton('sync-stop-yes', L.stopYes, stopSync, busy),
        syncButton('sync-stop-no', L.stopNo, () => { syncView.confirmStop = false; drawSync(); }, busy)));
  }

  async function stopSync() {
    Object.assign(syncView, { stopping: true, error: '' });
    again = false;
    drawSync();
    // A sync on its way lands first; answered after the delete, it would read as the other phone having stopped.
    await inFlight;
    if (paired()) {
      let result;
      try { result = await Y.remove({ url: SYNC_URL, code: pairing.code }); } catch (_) { result = { ok: false }; }
      if (result.ok) unpair({ notice: 'stopped' });
      else syncView.error = 'stopFailed';
    }
    syncView.stopping = false;
    drawSync();
  }

  function renderWeek() {
    const now = today();
    const cur = T.current(now);
    const result = state.entries.length ? CK.evaluate(state.entries) : null;
    fillNode(panels.week, [
      el('div', { class: 'stack' }, el('p', { class: 'muted', text: C.intro }), weekHeading(cur), factsCard(cur, T.nextDeadline(now))),
      ui.open ? checkinCard() : checkinButton(),
      suggestionCard(result),
      tipCard(),
      barsCard(now),
      partnerCard(result),
      syncCard(),
      backupCard(),
      sourcesCard(),
    ]);
  }

  function renderTalk() {
    const D = C.talk;
    const lines = (kind, list) => el('ul', { class: 'plain' }, list.map(t => el('li', { class: kind, text: t })));
    fillNode(panels.talk, [
      el('p', { text: D.intro }),
      el('div', { class: 'stack' }, C.situations.map(s => el('details', { class: 'sit', name: 'situation', 'data-testid': `situation-${s.id}` },
        el('summary', { text: s.title }),
        el('div', { class: 'sit-body stack' },
          el('h3', { class: 'label', text: D.say }), lines('say', s.say),
          el('h3', { class: 'label', text: D.avoid }), lines('avoid', s.avoid),
          el('h3', { class: 'label', text: D.why }), el('p', { text: s.why }),
          sourceNote(s.src))))),
    ]);
  }

  function renderForty() {
    const F = C.forty;
    const FD = F.fields;
    const blankEl = el('p', { 'data-testid': 'forty-blank', text: F.blank });
    const totalEl = el('p', { class: 'total', 'data-testid': 'forty-total' });
    const missingEl = el('p', { 'data-testid': 'forty-missing' });
    const fullEl = el('p', { 'data-testid': 'forty-full', text: F.full });
    const stepsEl = el('section', { class: 'stack', 'data-testid': 'steps' });
    const formEl = el('div', { class: 'stack-lg' });

    function update() {
      const grade = state.forty.grade;
      const input = scoreInput(state.forty);
      const blank = isBlank(input);
      const r = S.diverse(input, grade);
      // Nothing typed yet: no total, no count of what is missing and no next steps, because "0 points" would read as a verdict.
      blankEl.hidden = !blank;
      totalEl.hidden = blank;
      totalEl.textContent = blank ? '' : fill(F.total, { n: fmt(r.total) });
      missingEl.textContent = blank ? '' : fill(F.missing, { n: r.missing.length });
      missingEl.hidden = blank || r.missing.length === 0;
      fullEl.hidden = blank || r.total < DIVERSE_MAX;
      const steps = !blank && r.total < DIVERSE_MAX ? S.nextSteps(input, grade) : [];
      stepsEl.hidden = steps.length === 0;
      fillNode(stepsEl, steps.length
        ? [el('h2', { text: F.stepsTitle }), el('ol', { class: 'steps' }, steps.map(s => el('li', { 'data-testid': 'step', text: fill(F.stepText[s.id], { g: fmt(s.gain), ...(s.need && s.need.hours !== undefined ? { n: fmt(s.need.hours) } : {}) }) })))]
        : []);
    }

    // A blank box is "not known" and is stored as null; only a typed number, including 0, is a known value.
    function numberInput(testid, read, write) {
      const input = el('input', {
        type: 'number', inputmode: 'decimal', min: '0', step: 'any', placeholder: FD.unknown, 'data-testid': testid,
        value: read() === null ? '' : String(read()),
        on: {
          input: () => {
            const raw = input.value.trim();
            const n = raw === '' ? null : Number(raw);
            editForty(f => write(f, n !== null && Number.isFinite(n) && n >= 0 ? n : null));
            update();
          },
        },
      });
      return input;
    }
    const field = (label, control, unit) => el('label', { class: 'field' }, el('span', { text: label }), el('span', { class: 'with-unit' }, control, unit ? el('span', { text: unit }) : null));
    const group = (legend, ...children) => el('fieldset', { class: 'group' }, el('legend', { text: legend }), ...children);
    const hint = value => el('p', { class: 'muted', text: value });

    function buildForm() {
      const reg = [];
      const years = YEARS.slice(0, YEARS.indexOf(state.forty.grade) + 1);
      const perYear = (testid, key, unit) => el('div', { class: 'year-grid' }, years.map(y => field(FD.grade.options[y], numberInput(`${testid}-${y}`, () => state.forty[key][y], (f, v) => { f[key][y] = v; }), unit)));
      const gradeChips = chips(reg, YEARS.map(y => ({ key: y, label: FD.grade.options[y], testid: `forty-grade-${y}` })), k => state.forty.grade === k, k => {
        editForty(f => { f.grade = k; });
        buildForm();
        update();
        const again = formEl.querySelector(`[data-testid="forty-grade-${k}"]`);
        if (again) again.focus();
      });
      const balanceChips = chips(reg,
        [0, 1, 2, 3, 4].map(n => ({ key: n, label: String(n), testid: `forty-balance-${n}` })).concat([{ key: null, label: FD.unknown, testid: 'forty-balance-unknown' }]),
        k => state.forty.balanceDomains === k, k => { editForty(f => { f.balanceDomains = k; }); update(); });
      const certChips = chips(reg, CERTS.map(k => ({ key: k, label: FD.cert.options[k], testid: `forty-cert-${k}` })), k => state.forty.cert === k, k => { editForty(f => { f.cert = k; }); update(); });
      const merit = key => field(FD.merit[key], numberInput(`forty-merit-${key}`, () => state.forty.merit[key], (f, v) => { f.merit[key] = v; }), FD.merit.unit);

      fillNode(formEl, [
        group(FD.grade.label, el('div', { class: 'chips' }, gradeChips)),
        group(FD.balanceDomains.label, hint(FD.balanceDomains.hint), el('div', { class: 'chips' }, balanceChips)),
        group(FD.serviceHours.label, hint(FD.serviceHours.hint), perYear('forty-service', 'serviceHours', FD.serviceHours.unit)),
        group(FD.fitnessItems.label, hint(FD.fitnessItems.hint), perYear('forty-fitness', 'fitnessItems', FD.fitnessItems.unit)),
        el('h2', { text: FD.more }),
        field(FD.cadreTerms.label, numberInput('forty-cadre', () => state.forty.cadreTerms, (f, v) => { f.cadreTerms = v; }), FD.cadreTerms.unit),
        group(FD.merit.label, el('div', { class: 'year-grid' }, merit('major'), merit('minor'), merit('award'))),
        group(FD.cert.label, el('div', { class: 'chips' }, certChips)),
        field(FD.contestPoints.label, numberInput('forty-contest', () => state.forty.contestPoints, (f, v) => { f.contestPoints = v; }), FD.contestPoints.unit),
      ]);
    }

    const K = C.school;
    const intro = el('p', { text: F.intro });
    const schoolCard = el('section', { class: 'card stack', 'data-testid': 'school-card' },
      el('h2', { text: K.title }),
      el('ul', null, K.askList.map(t => el('li', { text: t }))),
      // What to say to her comes before the text to send, so nobody copies the message without having read it.
      el('p', { class: 'fact', 'data-testid': 'school-tip', text: K.tip }),
      el('pre', { class: 'message', 'data-testid': 'school-message', text: K.message }),
      copyBlock(K.messageCopy, K.message, { button: 'message-copy', status: 'message-status' }));
    // The next steps sit below the form: the first number typed makes them appear, and above the form they would push the box
    // that is being typed into down by a screen.
    fillNode(panels.forty, [
      intro,
      el('div', { class: 'card stack sticky', role: 'status' }, blankEl, totalEl, missingEl, fullEl),
      formEl,
      stepsEl,
    ]);
    // The records card explains what to ask for, so it leads an empty form. Once someone has started on the form the form is
    // what they came for, so the card goes below it. It only moves when the tab is opened, never while a box is being typed in.
    placeSchool = () => (isBlank(scoreInput(state.forty)) ? intro : stepsEl).after(schoolCard);
    placeSchool();
    buildForm();
    update();
  }

  function renderGoals() {
    const G = C.goals;
    const r = scoreNow();
    const slot = el('div', { class: 'stack' });
    const bands = ['safe', 'target', 'stretch'].map(b => el('div', { class: 'card stack', 'data-testid': `band-${b}`, 'data-band': b }, el('h3', { text: G.bands[b].name }), el('p', { text: G.bands[b].text })));
    const select = el('select', {
      'aria-label': G.pick, 'data-testid': 'school-select',
      on: { change: () => { commit({ ...state, school: select.value || null, schoolAt: Date.now() }); changed(); showSchool(); } },
    }, el('option', { value: '', text: G.pick }), SCH.list.map(s => el('option', { value: s.id, text: s.name, selected: s.id === state.school })));

    function showSchool() {
      const s = SCH.list.find(x => x.id === state.school) || null;
      const here = s ? SCH.bandOf(s.points) : null;
      for (const node of bands) {
        if (node.dataset.band === here) node.setAttribute('aria-current', 'true'); else node.removeAttribute('aria-current');
      }
      if (!s) { fillNode(slot, []); return; }
      const estimate = s.certainty === 'estimate';
      const parts = [el('section', { class: 'card stack', 'data-testid': 'goal-need' },
        el('h3', { text: s.name }),
        el('p', { class: 'row' }, tag(G.bands[here].name), tag(estimate ? G.estimate : G.reported, estimate ? 'tag--estimate' : '')),
        el('p', { class: 'fact', text: fill(G.need, { combo: s.combo }) }))];
      // A page only warns about points that can no longer be earned: what is still open this year and next is not a loss.
      if (r.total < DIVERSE_MAX && r.missing.length) {
        // reachable() counts a blank earlier year as full, so a verdict over blanks ("40 can still be reached") would read as a promise.
        // Even with nothing typed this is the sentence used: it names the tab, which the blank note ("not filled in yet") does not.
        parts.push(el('p', { class: 'card', 'data-testid': 'goal-missing', text: fill(C.forty.missing, { n: r.missing.length }) }));
      } else if (r.total < DIVERSE_MAX) {
        const best = S.reachable(scoreInput(state.forty), state.forty.grade);
        if (best >= DIVERSE_MAX) {
          parts.push(el('p', { class: 'card saved', 'data-testid': 'goal-on-track', text: G.onTrack }));
        } else {
          const gap = S.shortfall(s.points, best);
          const box = el('div', { class: 'notice stack', 'data-testid': 'goal-shortfall' });
          if (gap > EXAM_MAX) {
            box.append(el('p', { text: G.unreachable }));
          } else {
            // The gap can be odd or fractional, but a real 會考 score is always even and combo() only knows even scores:
            // a gap of 27 needs the 28-point combination.
            const reach = Math.ceil(gap / 2 - 1e-9) * 2;
            const combo = S.combo(reach);
            // goals.need is worded for a full 40, so it is not reused here; the combination follows the sentence as a bare tag.
            box.append(el('p', null, fill(G.shortfall, { n: fmt(DIVERSE_MAX - best), points: fmt(reach) }), combo ? [' ', el('span', { class: 'tag', 'data-testid': 'goal-shortfall-need', text: combo })] : null));
          }
          parts.push(box);
        }
      }
      fillNode(slot, parts);
    }

    fillNode(panels.goals, [
      el('p', { text: G.intro }),
      el('div', { class: 'stack' }, bands),
      el('div', { class: 'stack' }, select, slot),
      el('p', { class: 'muted', text: G.talk }),
    ]);
    showSchool();
  }

  function renderTimeline() {
    const L = C.timeline;
    const cur = T.current(today());
    const line = (label, value) => (value ? el('p', null, el('span', { class: 'label', text: `${label} ` }), value) : null);
    const nowTag = () => tag(L.now, 'tag--official');

    const weekRows = T.weeks.map(w => {
      const now = cur.kind === 'week' && cur.start === w.start;
      return el('li', { class: now ? 'is-now' : null, 'aria-current': now ? 'date' : null, 'data-testid': 'timeline-week', 'data-start': w.start },
        el('p', { class: 'row' }, el('strong', { text: dates(w.start, w.end) }), tag(w.phase), now ? nowTag() : null),
        line(C.week.todo, w.todo), line(C.week.leave, w.leave));
    });
    const phaseRows = T.phases.map(p => {
      const now = cur.kind === 'phase' && cur.start === p.from;
      return el('li', { class: now ? 'is-now' : null, 'aria-current': now ? 'date' : null, 'data-testid': 'timeline-phase' },
        el('p', { class: 'row' }, el('strong', { text: p.name }), now ? nowTag() : null),
        el('p', { class: 'muted', text: dates(p.from, p.to, true) }),
        line(C.week.todo, p.todo), line(C.week.leave, p.leave));
    });
    const milestoneRows = T.milestones.map(m => el('li', { class: 'ms', 'data-certainty': m.certainty, 'data-testid': 'timeline-milestone' },
      el('p', { class: 'row' }, el('strong', { text: dates(m.start, m.end, true) }), certaintyTag(m.certainty)),
      el('p', { text: m.title }),
      m.note ? el('p', { class: 'muted', text: m.note }) : null,
      m.src ? sourceNote(m.src) : null));
    const section = (title, rows) => el('section', { class: 'stack' }, el('h2', { text: title }), el('ol', { class: 'rows' }, rows));

    fillNode(panels.timeline, [
      section(L.weeksTitle, weekRows),
      section(L.laterTitle, phaseRows),
      section(L.milestonesTitle, milestoneRows),
      el('section', { class: 'card stack' },
        el('a', { class: 'btn btn--primary', href: '../calendar/milestones.ics', download: true, 'data-testid': 'ics', text: L.calendar }),
        el('p', { class: 'muted', text: L.calendarNote })),
    ]);
  }

  function showTab(name, byUser) {
    for (const n of TABS) {
      tabButtons[n].setAttribute('aria-selected', n === name ? 'true' : 'false');
      panels[n].hidden = n !== name;
    }
    for (const n of [...stale]) redraw(n);
    // Goals depends on what was typed on the 40-point tab, so it is drawn again whenever it comes into view.
    if (name === 'goals') renderGoals();
    if (name === 'forty') placeSchool();
    if (!byUser) return;
    window.scrollTo(0, 0);
    if (name === 'timeline') {
      const now = panels.timeline.querySelector('[aria-current]');
      if (now) now.scrollIntoView({ block: 'center' });
    }
  }

  function build() {
    for (const name of TABS) {
      panels[name] = el('section', { id: `panel-${name}`, class: 'panel stack-lg', role: 'tabpanel', 'aria-labelledby': `tab-${name}`, 'data-testid': `panel-${name}`, hidden: true });
      tabButtons[name] = el('button', { type: 'button', role: 'tab', id: `tab-${name}`, 'aria-controls': `panel-${name}`, 'aria-selected': 'false', 'data-testid': `tab-${name}`, on: { click: () => showTab(name, true) } }, C.tabs[name]);
    }
    sheet = buildSheet();
    document.getElementById('app').replaceChildren(
      el('header', { class: 'top' },
        el('h1', { text: C.title }),
        el('button', { type: 'button', class: 'btn btn--text', 'data-testid': 'warnings-open', on: { click: openSheet } }, C.warnings.button)),
      ...TABS.map(n => panels[n]),
      el('nav', { class: 'tabs', role: 'tablist', 'aria-label': C.title }, TABS.map(n => tabButtons[n])),
      sheet);
  }

  // A phone keeps the page alive for days; when it wakes on a new day the week shown must follow the date.
  let drawnOn = isoOf(today());
  function followTheDate() {
    if (document.visibilityState === 'hidden' || isoOf(today()) === drawnOn) return;
    drawnOn = isoOf(today());
    ui.open = false;
    ui.draft = null;
    renderWeek();
    renderTimeline();
  }
  document.addEventListener('visibilitychange', followTheDate);
  window.addEventListener('pageshow', followTheDate);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && paired() && (pairing.pending || Date.now() - lastAttempt > STALE_AFTER)) requestSync();
  });
  window.addEventListener('online', () => { if (paired() && pairing.pending) requestSync(); });

  document.title = C.title;
  build();
  renderWeek();
  renderTalk();
  renderForty();
  renderGoals();
  renderTimeline();
  showTab('week', false);
  requestSync();
})();
