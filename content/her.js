// Read every line as someone tired who expects a lecture. If it steers, praises or worries, cut it.
(function () {
  'use strict';
  window.OP_HER = {
    title: '我的步調',
    intro: '你在這裡寫的東西只留在你的手機，爸媽看不到。不想用，關掉就好。',
    introAlso: '爸媽也有一頁，叫「爸媽的功課」。',
    keepTip: '想留著就截圖。太久沒開，瀏覽器可能會清掉。',
    tabs: { rules: '給爸媽的規則', night: '今晚', forty: '不用考的分', schools: '想去的學校' },
    common: { copy: '複製文字', copied: '複製好了', copyFailed: '沒複製到，長按文字也可以自己複製。', share: '分享', close: '關閉' },

    rules: {
      lead: '挑幾條你希望爸媽做到的，也可以自己寫。最多 5 條，再多他們記不住。要不要傳，你決定。',
      max: 5,
      full: '已經 5 條了。想換的話，先取消一條。',
      items: [
        { id: 'talk-once', text: '一週只聊一次課業，時間我選', slot: true },
        { id: 'after-bad', text: '考差了不要問，我想講會講' },
        { id: 'rest-20', text: '我到家後，先讓我休息 20 分鐘' },
        { id: 'no-compare', text: '不要拿我跟別人比' },
        { id: 'remind-once', text: '提醒一次就好，我有聽到' },
        { id: 'friends-day', text: '每週留一天給朋友，不要排別的事' },
        { id: 'sport-safe', text: '功課再多，也不要叫我停掉運動' },
        { id: 'ask-first', text: '跟我有關的事，先問過我再決定' },
        { id: 'no-checking', text: '不要翻我的手機、書包，直接問我' },
        { id: 'just-listen', text: '我抱怨的時候聽就好，不用給意見' },
      ],
      own: { ask: '自己寫一條，不算在 5 條裡', placeholder: '例如：進我房間先敲門' },
      days: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'],
      times: ['早上', '下午', '晚上', '在車上'],
      slotText: '{day}{time}',
      promiseLead: '想的話，加一件你會做的。這不是交換，不加也行。',
      promises: [
        { id: 'tell-result', text: '考完我會自己說，不用先問' },
        { id: 'say-when', text: '提醒我，我會說幾點做，不用再念' },
        { id: 'own-bedtime', text: '時間到我會自己去睡，不用催' },
        { id: 'say-tired', text: '真的很累我會說，不用一直問' },
      ],
      make: '看我的卡片',
      empty: '這張還是空的。挑一條或寫一條就有，不用湊滿。',
      card: { head: '給爸媽的規則：', promiseHead: '我這邊：', foot: '做不到的，跟我說一聲。' },
    },

    night: {
      lead: '今晚最多再做一件事，什麼都不做也行。',
      wakeAsk: '明天幾點起床',
      taskAsk: '今晚還要做什麼',
      tasks: [
        { id: 'wash', text: '洗個澡，其他不做了', minutes: 0 },
        { id: 'selftest', text: '複習 5 分鐘，時間到就停', minutes: 5 },
        { id: 'homework', text: '寫明天要交的，抓 45 分鐘', minutes: 45 },
      ],
      choose: '選一個，看幾點能躺下。',
      result: '照這樣 {lie} 躺下，能睡 {sleep}。',
      stop: '今天可以收工了。沒做完的明天再說，{lie} 前躺下就好。',
      daytime: '這頁晚上才用得到，現在不用管它。',
      usualAsk: '平常大概幾點睡',
      usualNone: '不填',
      step: '想多睡一點的話，這週可以試試 {time} 睡，不用一次早太多。',
      enough: '這個時間剛好，不用再提早。',
      selfTest: {
        title: '先想再看，比重看一遍有用',
        steps: [
          '書先不要翻，把今天記得的寫下來。想不起來就空著。',
          '翻開對一下，把剛剛沒想到的圈起來。',
          '沒圈完也停。圈起來的，過幾天再這樣想一次。',
        ],
        src: 'E6',
      },
      // \u2011 is a hyphen that does not let a narrow screen split V-ing over two lines.
      english: { text: '英文 to V／V\u2011ing 練習', url: 'https://marx4ad.github.io/to-or-ing/' },
    },

    forty: {
      lead: '升高中看 100 分，其中 40 分跟會考無關。你可能已經有一些了，記得多少填多少。',
      blank: '還沒填，先不算。',
      total: '算到現在，至少 {n} 分',
      missing: '還有 {n} 格空著沒算，想到再填。',
      full: '40 分滿了，這一頁不用再管了。',
      stepsTitle: '想再多幾分的話，從這裡挑一個',
      stepText: {
        service: '這學年再做 {n} 小時服務，多 {g} 分',
        fitness: '體適能再過一項，多 {g} 分',
        balance: '健體、藝術、綜合、科技再一個平均滿 60 分，多 {g} 分',
        cadre: '當滿一學期幹部，多 {g} 分',
        award: '拿一支嘉獎，多 {g} 分',
        cert: '語言檢定再過一關，多 {g} 分',
      },
      fields: {
        grade: { label: '現在幾年級', options: { g7: '國一', g8: '國二', g9: '國三' } },
        balanceDomains: { label: '幾個領域平均有 60 分', hint: '健體、藝術、綜合、科技。先用到現在的平均，最後算到國三上。3 個就滿 10 分。' },
        serviceHours: { label: '服務時數', hint: '每學年分開算，8/1 重新開始。3 小時 1 分，一學年最多 4 分。', unit: '小時' },
        fitnessItems: { label: '體適能過了幾項', hint: '到「中等」就算過，一項 3 分，一學年最多 12 分。', unit: '項' },
        more: '還有這些也算，沒有就跳過',
        cadreTerms: { label: '當過幾學期幹部（社長也算）', unit: '學期' },
        merit: { label: '獎勵（功過相抵後）', major: '大功', minor: '小功', award: '嘉獎', unit: '支' },
        cert: {
          label: '語言檢定（國小過的也算）',
          options: { none: '沒有', basic: '英檢初級初試，或本土語初級', full: '英檢初級證書，或本土語中級' },
        },
        contestPoints: { label: '比賽得名共幾分（縣市前 3 名 6 分，4 到 8 名 3 分，全國各多 3 分）', unit: '分' },
        unknown: '不記得',
      },
      fitness: {
        title: '體適能怎樣算過',
        lead: '這是「中等」的標準，一項 3 分。跑步有兩種，看學校測哪一種。',
        ageAsk: '測的時候幾歲',
        ageUnit: '歲',
        items: {
          curl: '仰臥捲腹 {n} 次以上',
          reach: '坐姿體前彎 {n} 公分以上',
          jump: '立定跳遠 {n} 公分以上',
          run800: '800 公尺 {n}以內',
          shuttle: '漸速折返跑 {n} 趟以上',
        },
        ageNote: '滿 7 個月就進一歲：測的時候 14 歲 7 個月，就看 15 歲的標準。',
        src: 'A7',
      },
    },

    schools: {
      lead: '有興趣的分一分，隨時可以換。照行政區排，不是排名。高職、五專也能選，這裡還沒列。',
      bins: { stretch: '挑戰', target: '目標', safe: '保底', no: '不要' },
      unsorted: '還沒分',
      need: '大概要 {combo}',
      estimate: '推估',
      later: '國三再排也行。大概要幾 A，是以「不用考的分」拿滿 40 分來算。標「推估」的是補習班算的，不一定準。',
    },

    support: {
      button: '有點撐不住',
      lead: '按這個，爸媽不會收到通知。',
      lines: [
        '先停一下，什麼都不用做完。接下來五分鐘，喝口水，坐著就好。',
        '想找人說又不知道怎麼開口，傳一句「我今天不太好」就夠了。',
        '不想跟認識的人說，就打 1925，不用先想好要講什麼。怕被聽到，用下面的 LINE 打字。',
        '有想傷害自己的念頭時，不要一個人待著。現在就打 1925，或去找信得過的大人。',
      ],
      help: [
        { name: '安心專線', phone: '1925', note: '24 小時，免付費，半夜也能打。打不通就再打一次。', src: 'F1' },
        {
          name: '生命線，用打字的', phone: null, url: 'https://line.me/R/ti/p/@093wgvxu', urlText: '打開 LINE',
          note: '平日下午 1 到 5 點、晚上 6 點到凌晨 1 點；週末晚上 9 點到凌晨 1 點。國定假日沒有。', src: 'F4',
        },
        { name: '學校輔導室', phone: null, note: '平日都找得到人。要說什麼、說多少，你決定。', src: 'F2' },
        { name: '緊急', phone: '119', note: '有人受傷或馬上有危險時打，或直接去急診。', src: 'F3' },
      ],
    },
  };
})();
