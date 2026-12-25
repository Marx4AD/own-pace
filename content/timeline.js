(function () {
  'use strict';

  // Local date parts, not toISOString(): that would read UTC and show last week's text until the morning.
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const COUNT = '先數自己一週念她幾次';
  const SELF = '先調整自己的做法';
  const HOLIDAY = '寒假到開學';
  const SETTLE = '開學後，慢慢調整';
  const EXAM = '段考週';

  // The school is asked for her records in the first week, so that missing service hours can still fit into the winter break. The rules
  // invitation comes in the 12/28 week, the week after the teacher message, and may be declined. Every `leave` is printed after the
  // label 不要, so it starts with a verb, never 先 or 不.
  const weeks = [
    { start: '2026-12-21', end: '2026-12-27', phase: COUNT, todo: '把「不用考的分」裡的訊息傳給老師；數數自己念了她幾次', leave: '急著改變任何事' },
    { start: '2026-12-28', end: '2027-01-03', phase: COUNT, todo: '元旦假期，把她那頁傳給她，請她訂幾條管我們的規則，不想就算了', leave: '拿會考催她' },
    { start: '2027-01-04', end: '2027-01-10', phase: SELF, todo: '課業的事，一週只在固定時段聊一次', leave: '天天追問功課' },
    { start: '2027-01-11', end: '2027-01-17', phase: SELF, todo: '段考週到 1/19，只顧宵夜和接送', leave: '追問考得怎樣' },
    { start: '2027-01-18', end: '2027-01-24', phase: SELF, todo: '1/21 起放寒假，宵夜和接送照舊', leave: '替她安排寒假' },
    { start: '2027-01-25', end: '2027-01-31', phase: HOLIDAY, todo: '對照她的卡片，看自己做到幾條；沒卡片就別再問', leave: '拿卡片跟她談條件' },
    { start: '2027-02-01', end: '2027-02-07', phase: HOLIDAY, todo: '2/6 是農曆初一，家人和朋友的時間都留著', leave: '在親戚面前談她的課業' },
    { start: '2027-02-08', end: '2027-02-14', phase: HOLIDAY, todo: '2/11 開學，宵夜和接送照舊', leave: '開學第一週就談成績' },
    { start: '2027-02-15', end: '2027-02-21', phase: SETTLE, todo: '補習回到家，先讓她安靜休息 20 分鐘', leave: '一進門就問東問西' },
    { start: '2027-02-22', end: '2027-02-28', phase: SETTLE, todo: '大人早 15 分鐘關燈，她跟不跟都行', leave: '盯她幾點睡' },
    { start: '2027-03-01', end: '2027-03-07', phase: SETTLE, todo: '她訂的規則，做得到的就做；她不想訂，就維持原樣', leave: '自己再加新規則' },
    { start: '2027-03-08', end: '2027-03-14', phase: SETTLE, todo: '確認運動和朋友的時間還在這週裡', leave: '為了複習取消運動或朋友' },
    { start: '2027-03-15', end: '2027-03-21', phase: SETTLE, todo: '大人再早 15 分鐘關燈；段考前不加新計畫', leave: '臨時加碼' },
    { start: '2027-03-22', end: '2027-03-28', phase: EXAM, todo: '段考週 3/22–26，只顧宵夜和接送', leave: '用分數評斷這三個月' },
  ];

  // The notes hold no calendar for the 116 school year. 國二下 ends with the last 段考週 in C1 (6/29), and 國三
  // starts 8/30. Everything after that follows the 會考 estimate (C3) or a guessed break, so it says 推估.
  const phases = [
    { from: '2027-03-29', to: '2027-06-29', name: '國二下', todo: '服務時數還差多少，告訴她；7/31 前都來得及', leave: '段考週盯她幾點睡' },
    { from: '2027-06-30', to: '2027-08-29', name: '暑假（推估）', todo: '讓暑假有留白，大人繼續早關燈', leave: '把暑假排滿課業' },
    { from: '2027-08-30', to: '2028-01-16', name: '國三上（推估）', todo: '模擬考後，成績單放她那裡，她叫再看', leave: '拿她的成績和別人比' },
    { from: '2028-01-17', to: '2028-02-13', name: '國三寒假（推估）', todo: '簡章公布後，看看不用考的分有沒有改規則', leave: '把寒假排成密集補課' },
    { from: '2028-02-14', to: '2028-04-30', name: '國三下（推估）', todo: '紀錄大人去查，還差多少告訴她', leave: '為了複習取消運動或朋友' },
    { from: '2028-05-01', to: '2028-05-21', name: '會考前的最後三週（推估）', todo: '運動和朋友的時間照舊，大人繼續早關燈', leave: '臨時加補習或新規則' },
    { from: '2028-05-22', to: '2028-07-31', name: '考完之後（推估）', todo: '先讓她休息，她想看再一起看志願', leave: '追問考得怎樣、估算分數' },
  ];

  const TERM_EXAM = '教育局訂的考查週，實際日期看學校公告';

  // Sorted by start, because nextDeadline() returns the first match. The 116 會考 (May 2027) belongs to the year above hers, so it is not listed.
  const milestones = [
    { id: 'first-talk', start: '2026-12-28', end: '2027-01-03', title: '請她訂幾條管我們的規則', note: '她不想訂，就算了', certainty: 'plan' },
    { id: 'term-exam-jan', start: '2027-01-11', end: '2027-01-19', title: '第 3 次段考週', note: TERM_EXAM, certainty: 'official', src: 'C1' },
    { id: 'records', start: '2027-01-20', title: '向學校要到多元發展的紀錄', note: '12/21 那週就問，1/20 課程結束前拿到', certainty: 'plan', src: 'C1', deadline: true },
    { id: 'break', start: '2027-01-21', end: '2027-02-10', title: '寒假', note: '農曆初一是 2/6', certainty: 'official', src: 'C2' },
    { id: 'school-start', start: '2027-02-11', title: '第二學期開學', certainty: 'official', src: 'C1' },
    { id: 'term-exam-mar', start: '2027-03-22', end: '2027-03-26', title: '段考週', note: TERM_EXAM, certainty: 'official', src: 'C1' },
    { id: 'term-exam-may', start: '2027-05-03', end: '2027-05-07', title: '段考週', note: TERM_EXAM, certainty: 'official', src: 'C1' },
    { id: 'term-exam-jun', start: '2027-06-21', end: '2027-06-29', title: '段考週', note: TERM_EXAM, certainty: 'official', src: 'C1' },
    { id: 'service-deadline', start: '2027-07-31', title: '國二服務學習時數截止', note: '滿 12 小時拿滿 4 分，過了這天不能補', certainty: 'official', src: 'A6', deadline: true },
    // Only the month is known, so the whole month is marked.
    { id: 'brochure', start: '2028-01-01', end: '2028-01-31', title: '117 學年度簡章公布（推估）', note: '115 學年度版在 1 月公布，照此推估', certainty: 'estimate', src: 'A12' },
    { id: 'cutoff', start: '2028-05-18', title: '比序採計截止（推估）', note: '115 學年度在會考前兩天截止，照此推估', certainty: 'estimate', src: 'A11', deadline: true },
    { id: 'exam', start: '2028-05-20', end: '2028-05-21', title: '會考（推估）', note: '官方還沒公布；照前幾年 5 月第 3 個週末推估', certainty: 'estimate', src: 'C3' },
    // Windows around the 115 dates (A11): one exact day, once imported into a calendar, would read as a fact.
    { id: 'scores', start: '2028-06-01', end: '2028-06-10', title: '比序積分查詢（推估）', note: '115 學年度實際是 6/5，所以推估落在這段時間', certainty: 'estimate', src: 'A11' },
    { id: 'choices', start: '2028-06-15', end: '2028-06-30', title: '查序位、選填志願（推估）', note: '115 學年度實際是 6/18–24，所以推估落在這段時間', certainty: 'estimate', src: 'A11' },
    { id: 'announce', start: '2028-07-01', end: '2028-07-10', title: '放榜（推估）', note: '115 學年度實際是 7/7，所以推估落在這段時間', certainty: 'estimate', src: 'A11' },
  ];

  const BEFORE = { phase: '還沒開始', todo: '先熟悉這個頁面，12/21 起每週記一次', leave: '現在就改變家裡的做法' };
  const AFTER = { phase: '時程已走完', todo: '這份時程到此為止，之後讓她自己決定步調', leave: '繼續追蹤她的作息和成績' };

  function current(date) {
    const day = iso(date);
    const week = weeks.find(w => w.start <= day && day <= w.end);
    if (week) return { kind: 'week', phase: week.phase, todo: week.todo, leave: week.leave, start: week.start, end: week.end };
    const phase = phases.find(p => p.from <= day && day <= p.to);
    if (phase) return { kind: 'phase', phase: phase.name, todo: phase.todo, leave: phase.leave, start: phase.from, end: phase.to };
    return day < weeks[0].start ? { kind: 'before', ...BEFORE } : { kind: 'after', ...AFTER };
  }

  function nextDeadline(date, days = 60) {
    const from = iso(date);
    // Calendar arithmetic, so a daylight-saving change on the device cannot move the limit by a day.
    const to = iso(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
    return milestones.find(m => m.deadline && from <= m.start && m.start <= to) || null;
  }

  window.OP_TIMELINE = { weeks, phases, milestones, current, nextDeadline };
})();
