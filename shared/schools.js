(function () {
  'use strict';

  // B1 and B2, highest points first and then highest marks. The boys-only school (高雄高中 in the brochure,
  // 高雄中學 in B1) is left out because this list is shown to a girl. 高雄女中 takes its numbers from the
  // published results (B1); the cram-school table (B2) contradicts them, so every other row is an estimate.
  // The last column is the district from B4.
  const rows = [
    ['nknu-affiliated', '高師大附中', 30, 28, '5A', 'estimate', 'B2', '苓雅區'],
    ['gaoxiong-girls', '高雄女中', 28, 30, '4A1B', 'reported', 'B1', '前金區'],
    ['fengshan', '鳳山高中', 28, 28, '4A1B', 'estimate', 'B2', '鳳山區'],
    ['xinzhuang', '新莊高中', 26, 23, '3A2B', 'estimate', 'B2', '左營區'],
    ['fengxin', '鳳新高中', 26, 23, '3A2B', 'estimate', 'B2', '鳳山區'],
    ['ruixiang', '瑞祥高中', 24, 22, '2A3B', 'estimate', 'B2', '前鎮區'],
    ['xinxing', '新興高中', 24, 20, '2A3B', 'estimate', 'B2', '新興區'],
    ['nsysu-affiliated', '中山大學附中', 24, 18, '2A3B', 'estimate', 'B2', '楠梓區'],
    ['zhongzheng', '中正高中', 22, 23, '1A4B', 'estimate', 'B2', '苓雅區'],
    ['sanmin', '三民高中', 22, 18, '1A4B', 'estimate', 'B2', '三民區'],
    ['qianzhen', '前鎮高中', 20, 20, '5B', 'estimate', 'B2', '前鎮區'],
    ['fucheng', '福誠高中', 20, 18, '5B', 'estimate', 'B2', '鳳山區'],
    ['zhongshan', '中山高中', 20, 17, '5B', 'estimate', 'B2', '楠梓區'],
    ['wenshan', '文山高中', 20, 15, '5B', 'estimate', 'B2', '鳥松區'],
    ['zuoying', '左營高中', 20, 14, '5B', 'estimate', 'B2', '左營區'],
    ['xiaogang', '小港高中', 20, 11, '5B', 'estimate', 'B2', '小港區'],
    ['gangshan', '岡山高中', 20, 11, '5B', 'estimate', 'B2', '岡山區'],
    ['nanzi', '楠梓高中', 18, 9, '4B1C', 'estimate', 'B2', '楠梓區'],
  ];

  // North to south, the order B4 gives; her page groups the schools by district in this order.
  const areas = ['岡山區', '楠梓區', '左營區', '鳥松區', '三民區', '新興區', '前金區', '苓雅區', '前鎮區', '鳳山區', '小港區'];
  const list = rows.map(([id, name, points, marks, combo, certainty, src, area]) => ({ id, name, points, marks, combo, certainty, src, area }));
  const bandOf = points => (points >= 28 ? 'stretch' : points >= 24 ? 'target' : 'safe');

  window.OP_SCHOOLS = Object.freeze({ areas, list, bandOf });
})();
