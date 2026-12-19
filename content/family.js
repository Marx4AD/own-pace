(function () {
  'use strict';

  // The child may open this page. Every line is about what the parents can do, and is fine for a child to read.
  window.OP_FAMILY = {
    title: '爸媽的功課',
    intro: '這裡寫爸媽要做的事，一週一件，漏了就跳過。每週記到她的只有兩題：睡多久、有沒有警訊。',
    tabs: { week: '這週', talk: '怎麼說', forty: '不用考的分', goals: '學校', timeline: '時程' },
    common: { copy: '複製', copied: '複製好了', copyFailed: '沒有複製成功，請長按文字，自己選取', close: '關閉' },

    homeTip: {
      title: '先加到主畫面，再開始記',
      why: '瀏覽器裡的紀錄，太久沒開可能會被清掉，也不一定會跟著搬到主畫面。',
      ios: [
        '用 Safari 開這一頁，點「分享」',
        '找不到「分享」，就先點「⋯」',
        '往下找「加入主畫面」，再點「加入」',
        '以後從主畫面的圖示打開，在那裡記',
      ],
      android: [
        '用 Chrome 開這一頁，點右上角「⋮」',
        '點「加到主畫面」，再點「安裝」或「新增」',
        '以後從主畫面的圖示打開，在那裡記',
      ],
      done: '好，我知道了',
    },

    week: {
      todo: '做一件事',
      leave: '不要',
      deadline: '下一個期限',
      barsTitle: '上學日睡幾小時',
      barsTarget: '橫線是 {h} 小時。一般建議睡 8 到 10 小時。',
      barsGap: '沒記',
    },

    checkin: {
      button: '記這一週',
      editButton: '修改這週的紀錄',
      thisWeek: '這週',
      lastWeek: '上週',
      save: '存下來',
      saved: '存好了，只在這支手機裡',
      result: '接下來這樣做',
      noSigns: '都沒有',
      groups: { us: '爸媽這一週', her: '她這一週', herNote: '有勾到，就少念一點。' },
      questions: {
        sleep: {
          ask: '上學日她平均睡幾小時？抓個大概就好，不用盯。',
          labels: {
            lt6: '不到 6', '6-6.5': '6–6.5', '6.5-7': '6.5–7', '7-7.5': '7–7.5', '7.5-8': '7.5–8', ge8: '至少 8',
            skip: '不確定，這週不記',
          },
        },
        asked: {
          ask: '成績或功課，我們念了她幾次？主動問起也算。',
          labels: { 0: '0', 1: '1', '2-3': '2–3', '4+': '至少 4' },
        },
        together: {
          ask: '跟學校沒關的事，我們一起做了幾次？',
          labels: { 0: '0', '1-2': '1–2', '3-4': '3–4', '5+': '至少 5' },
        },
        upset: {
          ask: '念「還不寫」「還不睡」，念到不開心，有幾次？',
          labels: { 0: '0', 1: '1', '2-3': '2–3', '4+': '至少 4' },
        },
        outside: {
          ask: '朋友和運動，我們有留時間給她嗎？',
          labels: { both: '兩樣都有', one: '只有一樣', none: '都沒有' },
        },
        signs: {
          ask: '有沒有看到這些？可以選好幾個。',
          labels: { daily: '幾乎每天說壓力大', body: '吃或睡跟平常差很多', interest: '喜歡的事提不起勁', pain: '常說頭痛、肚子痛' },
        },
      },
    },

    suggestions: {
      signs2: {
        title: '先告訴她，3 天內打給學校輔導室',
        body: '連著兩次都看到這些狀況，就不要再等等看了。課業放下不談；晚上想找人問，打 1925。',
        say: '我有點擔心你，想問輔導老師我可以怎麼做。先跟你說一聲。',
      },
      signs1: {
        title: '問問她好不好，課業放下不談',
        body: '看到一次，不一定有事。找個不趕的時候問一句，她說多少就聽多少。',
        say: '你最近好像悶悶的。想講的話，我在客廳。',
      },
      baseline: {
        title: '數數自己這週念了她幾次',
        body: '頭兩週只數自己的，別的都照平常。數過才知道是幾次，之後才看得出有沒有變少。',
      },
      sleep: {
        title: '晚上幫她省一件事',
        body: '宵夜備好、浴室讓她先用，大人也早點關燈。這個年紀，一般建議睡 8 到 10 小時。',
        say: '浴室你先用，我們晚點再洗。',
      },
      upset: {
        title: '想催她的時候，說一次就停',
        body: '到「怎麼說」看「很晚了，功課還沒寫」那一段。說過一次，剩下她自己決定。',
        say: '寫不完就先睡。要不要我跟老師說，你決定。',
      },
      asked: {
        title: '課業的事，留到固定的時段再問',
        body: '平常想到，記在手機裡，不用當場問。那天 10 分鐘問完就停；她想換哪天，就換哪天。',
      },
      friends: {
        title: '把朋友和運動排回來',
        body: '想約誰、做什麼運動都讓她挑，你負責接送。要考試了也一樣留著。',
        say: '這禮拜想找誰出去？我載你。',
      },
      together: {
        title: '一起做一件跟學校沒關的事',
        body: '接送的路上聊天、一起吃宵夜、看一集她在追的都好。沒話講，坐旁邊就行。',
        say: '這集我可以一起看嗎？',
      },
      steady: {
        title: '照舊，不用加碼',
        body: '這樣就夠了。多出來的力氣拿去休息，你也會累。',
      },
    },

    talk: {
      intro: '不用照念。說一句就好，她沒接話就算了。',
      say: '可以說',
      avoid: '別說',
      why: '為什麼',
    },
    situations: [
      {
        id: 'first-talk',
        title: '請她訂幾條規則',
        say: [
          '學校的事，我們以後一週最多問一次，哪一天你挑。',
          '想請你訂規則，管我們的。網頁給你慢慢勾，想給我們看再傳。',
          '升學的規則我們去弄懂，也先問過老師你的紀錄。不想聊就不聊。',
        ],
        avoid: ['我們來討論一下你的讀書計畫。', '只剩一年多了，你要開始緊張了吧？', '我們做這些都是為你好。'],
        why: '先說大人自己要改的。她不想聊，就停在這裡。',
        src: 'E7',
      },
      {
        id: 'got-card',
        title: '收到她的卡片',
        say: ['收到。做得到的，今天就開始。', '這一條我們做不到，我說一下原因。'],
        avoid: ['那你也要答應我們幾件事。', '先看你表現再說。', '我們都做到了，那你呢？'],
        why: '做不到的當天就說。答應了又沒做，她可能就不再傳了。',
        src: 'E7',
      },
      {
        id: 'home-late',
        title: '補完習，剛到家',
        say: ['回來啦，桌上有吃的。', '你坐一下，我去洗碗。'],
        avoid: ['今天上了什麼？聽得懂嗎？', '功課還剩多少？', '都幾點了，快去洗澡。'],
        why: '從進門到該睡，只剩一個多小時。少回答一句，她就多喘一口氣。',
        src: 'D5',
      },
      {
        id: 'procrastinate',
        title: '很晚了，功課還沒寫',
        say: ['我在客廳，要人陪還是要幫忙，叫我一聲。', '寫不完就先睡。要不要我跟老師說，你決定。'],
        avoid: ['你到底要摸到幾點？', '手機拿來，寫完再還你。', '每次都這樣，講幾次了？'],
        why: '28 篇研究合起來看，盯得多緊，跟成績幾乎沒關係。那就不用盯。',
        src: 'E3',
      },
      {
        id: 'bad-grade',
        title: '考得不好的那天',
        say: ['要不要吃宵夜？', '想講就講，我不插嘴。'],
        avoid: ['怎麼會考這樣？', '全班平均多少？', '我早就跟你說過了。'],
        why: '超過四成的國中生說，考不好的時候，覺得爸媽沒那麼重視自己了。所以這天，跟平常一樣。',
        src: 'E1',
      },
      {
        id: 'good-grade',
        title: '考得好的那天',
        say: ['不錯欸。要不要吃宵夜？'],
        avoid: ['下次要保持喔。', '你看，認真就做得到嘛。', '其他科呢？'],
        why: '考好就高興，考差也別變臉。',
        src: 'E1',
      },
      {
        id: 'leave-me',
        title: '她說「不要管我」',
        say: ['好，那我不說了。', '剛剛是我念太久，對不起。'],
        avoid: ['我不管你，誰管你？', '你這是什麼態度？', '好啊，以後都不要來找我。'],
        why: '說完就真的走開，隔天也不補一句。她說不要，就是不要。',
        src: 'E7',
      },
      {
        id: 'exhausted',
        title: '她說好累',
        say: ['那今天就到這裡，去睡吧。', '便當盒放著，我來洗。'],
        avoid: ['大家都很累啊。', '現在就喊累，國三怎麼辦？', '誰叫你昨天那麼晚睡。'],
        why: '國中生睡滿 8 小時的，只有兩成。她說累，就是累。',
        src: 'D2',
      },
      {
        id: 'mock-exam',
        title: '國三，模擬考之後',
        say: ['考完了，今晚什麼都不用看。', '成績單你收著，想一起看再叫我。', '要看的話，只看沒寫對的那幾題，排名不用管。'],
        avoid: ['這個分數上得了哪一間？', '離目標還差多少？', '你同學考得怎麼樣？'],
        why: '自己測一次，本來就是有效的讀法。錯的那幾題用得上，排名幫不上忙。',
        src: 'E6',
      },
    ],

    forty: {
      intro: '入學 100 分裡，「多元發展」占 40 分。紀錄爸媽去查，還差多少告訴她。簡章還沒出，照 115 學年度算。',
      blank: '還沒填。填一格，就會開始算。',
      total: '現在至少有 {n} 分',
      missing: '「不用考的分」還有 {n} 格沒填，沒算進去',
      full: '40 分滿了，再多也不會加，可以放下了。',
      stepsTitle: '還差多少，可以這樣告訴她',
      stepText: {
        service: '這學年再做 {n} 小時服務學習，多 {g} 分。校外的要先跟學校登記。',
        fitness: '體適能再有一項到「中等」，多 {g} 分。',
        balance: '健體、藝術、綜合、科技，再有一個領域平均及格，多 {g} 分。',
        cadre: '當滿一學期幹部，多 {g} 分。想當再當。',
        award: '多一支嘉獎，多 {g} 分。碰到再說，不用特地去拿。',
        cert: '檢定再過一關，多 {g} 分，例如全民英檢初級。想考再考。',
      },
      fields: {
        grade: { label: '現在幾年級', options: { g7: '國一', g8: '國二', g9: '國三' } },
        balanceDomains: {
          label: '四個領域裡，平均及格的有幾個',
          hint: '健體、藝術、綜合、科技。國一上到國三上平均滿 60 就算，3 個拿滿 10 分。',
        },
        serviceHours: {
          label: '服務學習時數',
          hint: '每學年（8/1 到隔年 7/31）分開算：滿 3 小時 1 分，最多 4 分，過了不能補做。',
          unit: '小時',
        },
        fitnessItems: {
          label: '體適能到「中等」以上的有幾項',
          hint: '看學校發的檢測結果，每學年分開填。一項 3 分，一年最多算 4 項。',
          unit: '項',
        },
        more: '其他也能算分的，沒有就跳過',
        cadreTerms: { label: '幹部當滿幾學期（班級、全校幹部，或社長）', unit: '學期' },
        merit: { label: '獎勵（功過相抵之後）', major: '大功', minor: '小功', award: '嘉獎', unit: '支' },
        cert: {
          label: '檢定證照',
          options: { none: '沒有', basic: '10 分：英檢初級初試，或本土語初級', full: '20 分：英檢初級證書，或本土語中級以上' },
        },
        contestPoints: { label: '競賽得名共幾分（縣市前 3 名 6 分、4 到 8 名 3 分，全國各多 3 分）', unit: '分' },
        unknown: '不確定',
      },
    },

    school: {
      title: '跟學校要紀錄',
      askList: [
        '國一、國二各自的服務學習時數',
        '體適能每一項的成績，有沒有到「中等」',
        '獎懲紀錄，還有當過幹部的學期',
        '健體、藝術、綜合、科技的學期成績',
      ],
      message: [
        '老師您好，我是＿年＿班＿＿＿的家長。想了解孩子目前在高雄區免試入學「多元發展」的累積情況，方便時想請您協助：',
        '',
        '1. 國一、國二的服務學習時數（兩個學年分開）。如果有漏登，還能不能補登？',
        '2. 國一體適能各項成績，有沒有達到「中等」？國二什麼時候檢測？',
        '3. 目前的獎懲紀錄，以及擔任過幹部的學期。',
        '4. 健體、藝術、綜合、科技四個領域，各學期的成績。',
        '',
        '另外想請問，這些紀錄家長可以在哪裡自己查？輔導室有沒有近三年高雄區各高中的錄取資料可以參考？',
        '',
        '這是我想先弄懂規則，會自己跟孩子說，老師不用特別提起。不急，謝謝老師。',
      ].join('\n'),
      messageCopy: '複製這段訊息',
      tip: '她問起，就照實說：「我們先問了老師你的紀錄，裡面也有獎懲。你想看，就給你看。」',
    },

    goals: {
      intro: '想念哪裡，由她決定。門檻多半是補習班推估的，不一定準。',
      bands: {
        safe: { name: '會考 22 分以下', text: '1A4B、5B、4B1C' },
        target: { name: '會考 24 到 26 分', text: '2A3B、3A2B' },
        stretch: { name: '會考 28 分以上', text: '4A1B、5A' },
      },
      pick: '選一所學校看看',
      need: '不用考的 40 分拿滿的話，會考大約要 {combo}',
      estimate: '補習班推估',
      reported: '放榜報導',
      onTrack: '照現在填的，不用考的 40 分還拿得滿，會考不用多補。',
      shortfall: '就算接下來都拿滿，不用考的還是會少 {n} 分。幹部或嘉獎可以補一些；都沒有的話，會考至少要 {points} 分。',
      unreachable: '就算接下來都拿滿還是會少，這一所會考滿分 30 也不夠。看看「不用考的分」，幹部或嘉獎可以補一些。',
      talk: '她提到哪一所，就陪她查那一所。順序她排，你的想法等她問了再說。',
    },

    timeline: {
      weeksTitle: '到三月底，一週看一格',
      laterTitle: '三月以後',
      milestonesTitle: '重要的日子',
      now: '現在',
      certainty: { official: '官方公告', tentative: '官方暫訂', estimate: '照往年推估', plan: '家裡自己排的' },
      calendar: '加進行事曆',
      calendarNote: '下載後點開，就能加進 iPhone 行事曆；Google 日曆要在電腦上匯入。推估的日子之後會變。',
    },

    warnings: {
      button: '警訊與求助',
      title: '看到這些，照顧她比課業要緊',
      signs: [
        { id: 'daily', text: '幾乎每天都說壓力大' },
        { id: 'body', text: '吃或睡，跟平常差很多' },
        { id: 'interest', text: '原本喜歡的事，變得提不起勁' },
        { id: 'pain', text: '常說頭痛、肚子痛，或哪裡不舒服' },
      ],
      rule: '連續兩週都有，先告訴她，3 天內聯絡輔導室。她說到想傷害自己，當天就打 1925，不要等。',
      src: 'E5',
      help: [
        { name: '安心專線', phone: '1925', note: '24 小時、免付費，半夜也能打。打不通就再打一次。', src: 'F1' },
        { name: '現在就有危險', phone: '119', note: '別讓她一個人。也可以直接去最近的急診。', src: 'F3' },
        {
          name: '生命線，用打字的',
          phone: null,
          url: 'https://line.me/R/ti/p/@093wgvxu',
          urlText: '打開 LINE 加好友',
          note: '給青少年的。平日下午 1 點到凌晨 1 點，5 點到 6 點休息；週末晚上 9 點到凌晨 1 點。國定假日除外。',
          src: 'F4',
        },
        { name: '學校輔導室', phone: null, note: '平日找得到人。你打去問、她自己去，都可以。', src: 'F2' },
      ],
    },

    partner: {
      button: '複製這週要做的事，傳給另一半',
      template: '{week}，我們念了她：{asked} 次；一起做跟學校沒關的事：{together} 次。接下來：{suggestion}。',
    },

    backup: {
      title: '換手機前，先備份',
      note: '紀錄只在這支手機裡。複製備份文字，貼到自己的記事本，換手機時再貼回來。',
      copy: '複製備份文字',
      restore: '還原',
      placeholder: '把備份文字貼在這裡',
      done: '還原好了',
      bad: '這段不是備份文字，原本的紀錄都還在',
    },

    sources: {
      title: '這些說法從哪裡來',
      items: [
        { id: 'A1', label: '高雄區免試入學簡章（115 學年度）：總分怎麼算', url: 'https://kksh.nsysu.edu.tw/static/file/47/1047/img/693121712.pdf' },
        { id: 'A3', label: '同一份簡章：會考的 A、B、C 各算幾分', url: 'https://kksh.nsysu.edu.tw/static/file/47/1047/img/693121712.pdf' },
        { id: 'A6', label: '同一份簡章：40 分的七個項目（這屆的公布後要再對）', url: 'https://kksh.nsysu.edu.tw/static/file/47/1047/img/693121712.pdf' },
        { id: 'B1', label: '高雄女中的門檻：放榜報導（聯合報）', url: 'https://udn.com/news/story/6898/9612648' },
        { id: 'B2', label: '其他學校的門檻：補習班推估（TKB）', url: 'https://www.tkbgo.com.tw/schoolZone/university/article/toDetail?article_id=1921' },
        { id: 'D1', label: '青少年建議睡多久：美國睡眠醫學會（英文）', url: 'https://aasm.org/advocacy/position-statements/teen-sleep-duration-health-advisory/' },
        { id: 'D2', label: '國中生實際睡多久：兒福聯盟 2026 年調查', url: 'https://www.children.org.tw/publication_research/research_report/3047' },
        { id: 'D5', label: '到家以後剩多少時間：自己算的，每家不同', url: null },
        { id: 'E1', label: '成績和爸媽的反應：兒福聯盟 2026 年調查', url: 'https://www.children.org.tw/publication_research/research_report/3047' },
        { id: 'E3', label: '爸媽盯功課和成績的關係：28 篇研究（英文）', url: 'https://www.psicothema.com/pdf/4826.pdf' },
        { id: 'E5', label: '什麼時候該找人幫忙：專家的提醒（聯合報）', url: 'https://udn.com/news/story/124826/9502098' },
        { id: 'E6', label: '哪些讀書方法有效：Dunlosky（英文）', url: 'https://www.aft.org/ae/fall2013/dunlosky' },
        { id: 'E7', label: '少下命令：研究，只讀過摘要', url: null },
        { id: 'F1', label: '安心專線 1925：衛福部', url: null },
        { id: 'F2', label: '學校輔導室：家長和學生都可以找', url: null },
        { id: 'F3', label: '立即危險：119 或急診', url: null },
        { id: 'F4', label: '生命線用打字的服務：時段和加入方式', url: 'https://www.life1995.org.tw/?aid=2&iid=5' },
        { id: 'H1', label: 'Safari 會清掉網頁紀錄：WebKit 說明（英文）', url: 'https://webkit.org/tracking-prevention/' },
      ],
    },
  };
})();
