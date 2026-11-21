import { UserAtlasDatabase } from "@/types/atlas";

/**
 * 首次启动时的默认私人档案种子
 * 用户可随时编辑、删除任何条目，或在「个人中心」一键清空为纯白画布。
 */
export function createDefaultUserAtlas(blank = false): UserAtlasDatabase {
  const nowIso = new Date().toISOString();

  if (blank) {
    return {
      schemaVersion: 1,
      profile: {
        nickname: "旅人",
        motto: "按照自己的步调，把好奇心活成真实的人生。",
        bio: "正在绘制属于自己的人生地图。",
        stageLabel: "当下 · 自由探索期",
        createdAt: nowIso,
        theme: "warm-paper",
        privacyPrivateByDefault: true,
        showSignatureOnCard: true,
        customCategories: [],
        bookmarkedInspirationIds: [],
        skippedInspirationIds: [],
      },
      wishes: [],
      memories: [],
      futureHorizons: {
        now: "",
        nextStage: "",
        distantFuture: "",
        importantQuestions: [],
        updatedAt: nowIso,
      },
      letters: [],
      lifeVersions: [],
      updatedAt: nowIso,
    };
  }

  return {
    schemaVersion: 1,
    profile: {
      nickname: "林间漫游者",
      motto: "不追赶别人的时钟，只收集真正让自己眼睛发亮的瞬间。",
      bio: "喜欢慢火车、独立书店、旧器物与山野的风。把这座私人档案馆当作写给时间的情书。",
      stageLabel: "当下 · 重建生活秩序与好奇心",
      createdAt: "2026-09-01T09:00:00.000Z",
      theme: "warm-paper",
      privacyPrivateByDefault: true,
      showSignatureOnCard: true,
      customCategories: [
        {
          id: "custom-slow-ten-years",
          name: "十年慢事",
          description: "不设期限，打算用十年时间慢慢收集的生命长线",
          tone: "moss",
        },
      ],
      bookmarkedInspirationIds: ["insp-004", "insp-017", "insp-048"],
      skippedInspirationIds: [],
    },
    wishes: [
      {
        id: "wish-seed-01",
        sourceInspirationId: "insp-063",
        title: "把父母当作独立的传记主角，为他们做一次完整的口述历史录音",
        description:
          "趁一个回家的长周末，放下日常琐碎的寒暄，认真听爸妈讲讲他们二十岁时的梦想、遗憾与年轻往事。",
        coverImage:
          "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1000&q=80",
        category: "relationships",
        status: "preparing",
        priority: "essential",
        tags: ["父母口述史", "家庭珍藏", "代际倾听"],
        whyWantToDo:
          "上次翻老相册时突然意识到，我几乎不知道爸爸妈妈在成为我父母之前，曾做过怎样的少年梦。",
        expectedExperience:
          "留下一份带着故乡方言温度的真实录音，以后还能排版印成几本家庭小册子。",
        targetTime: "今年冬至回家时",
        budget: "¥150（小册子印刷费）",
        nextAction: "在备忘录里列出 10 个不生硬、从老照片切入的聊天问题",
        preparations: [
          { id: "prep-1", text: "翻出家里那盒九十年代的老照片扫描存档", done: true },
          { id: "prep-2", text: "准备十个具体的年代提问提纲", done: false },
          { id: "prep-3", text: "测试手机无损录音与备用存储空间", done: false },
        ],
        personalNotes: "不要像正式采访那样正襟危坐，最好是一边剥橘子晒太阳一边自然聊起来。",
        statusHistory: [
          {
            from: null,
            to: "saved",
            changedAt: "2026-09-12T14:20:00.000Z",
          },
          {
            from: "saved",
            to: "preparing",
            changedAt: "2026-10-18T20:10:00.000Z",
            note: "给家里打了电话，约好冬天回去一起翻老相册",
          },
        ],
        createdAt: "2026-09-12T14:20:00.000Z",
        updatedAt: "2026-10-18T20:10:00.000Z",
      },
      {
        id: "wish-seed-02",
        sourceInspirationId: "insp-004",
        title: "去一次暗夜保护区，亲眼辨认横跨天际的银河核心",
        description:
          "远离城市光污染，在没有月光干扰的晴夜仰望苍穹，找回宇宙尺度的宁静。",
        coverImage:
          "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80",
        category: "explore-world",
        status: "saved",
        priority: "warm",
        tags: ["观星", "荒野自然", "敬畏感"],
        whyWantToDo: "在城市屏幕前待久了，很想让眼睛重新看看几万光年外传来的真实星光。",
        expectedExperience: "躺在防潮垫上听风声，什么也不想，完整看一场星空流转。",
        targetTime: "明年盛夏的新月周",
        budget: "¥1,500 左右",
        nextAction: "收藏全国暗夜星空地图，留意夏季银心升起月份",
        preparations: [
          { id: "prep-4", text: "下载星图识别工具熟悉夏季大三角", done: false },
        ],
        personalNotes: "不必强求拍出大片，用肉眼记住那份震撼更重要。",
        statusHistory: [
          {
            from: null,
            to: "saved",
            changedAt: "2026-10-03T11:00:00.000Z",
          },
        ],
        createdAt: "2026-10-03T11:00:00.000Z",
        updatedAt: "2026-10-03T11:00:00.000Z",
      },
      {
        id: "wish-seed-03",
        sourceInspirationId: "insp-002",
        title: "独自坐一趟绿皮慢火车，在车窗边读完一本中篇小说",
        description:
          "避开匆忙的高铁，买一张靠窗硬座或软卧，听铁轨咔哒声穿过山谷隧道。",
        coverImage:
          "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1000&q=80",
        category: "explore-world",
        status: "experienced",
        priority: "warm",
        tags: ["铁道旅行", "独处", "深度阅读"],
        whyWantToDo: "想体验一段不被效率裹挟、合法“浪费”在路上的缓慢时光。",
        expectedExperience: "合上书本最后一页时，刚好看见窗外山谷亮起傍晚的炊烟。",
        targetTime: "2026 年深秋",
        budget: "¥180",
        nextAction: "已圆满体验并归入人生档案",
        preparations: [
          { id: "prep-5", text: "挑一本川端康成或汪曾祺的薄书", done: true },
          { id: "prep-6", text: "带一只保温杯泡正山小种", done: true },
        ],
        personalNotes: "慢下来的四个半小时，比平时一整个周末还要充实绵长。",
        statusHistory: [
          {
            from: null,
            to: "saved",
            changedAt: "2026-09-20T09:00:00.000Z",
          },
          {
            from: "saved",
            to: "experienced",
            changedAt: "2026-11-08T19:30:00.000Z",
            note: "坐上了穿行浙西南山区的慢车，读完了整本《枕草子》选译",
          },
        ],
        createdAt: "2026-09-20T09:00:00.000Z",
        updatedAt: "2026-11-08T19:30:00.000Z",
      },
      {
        id: "wish-seed-04",
        title: "考取繁重昂贵的专业金融精算证书",
        description: "曾受同辈焦虑影响跟风定下的硬性目标，后来发现并非内心真正热爱。",
        coverImage:
          "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1000&q=80",
        category: "know-yourself",
        status: "released",
        priority: "gentle",
        tags: ["自我觉察", "放下执念"],
        whyWantToDo: "最初只是害怕落后于身边忙碌的同龄人。",
        expectedExperience: "以为拿到头衔就能消除不确定感。",
        targetTime: "不再设定",
        budget: "-",
        nextAction: "",
        preparations: [],
        personalNotes:
          "诚实地承认自己真正热爱的是人文与创造，允许自己放下不属于自己的赛跑，心里一下子轻松了。",
        statusHistory: [
          { from: null, to: "saved", changedAt: "2026-09-05T10:00:00.000Z" },
          {
            from: "saved",
            to: "released",
            changedAt: "2026-10-25T22:00:00.000Z",
            note: "看清了这是外界制造的焦虑，温柔释怀",
          },
        ],
        createdAt: "2026-09-05T10:00:00.000Z",
        updatedAt: "2026-10-25T22:00:00.000Z",
      },
    ],
    memories: [
      {
        id: "mem-seed-01",
        archiveNo: "LA-2026-001",
        title: "在穿行秋日山谷的绿皮慢车上，读完了整本小书",
        occurredAt: "2026-11-08",
        location: "金温铁路 · 溪口至丽水段",
        photos: [
          {
            id: "ph-01",
            url: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
            caption: "下午三点半，阳光斜斜照进 04 号车厢的墨绿窗框",
          },
        ],
        story:
          "周日清晨临时买了一张只要二十几块钱的普快硬座票。车厢里人不多，对面坐着一位挑着两筐柿子去探亲的老伯。火车沿着瓯江支流慢慢拐弯，每次钻出隧道，漫山遍野的乌桕红叶和芦苇荡就扑面而来。手机在山洞间断断续续没信号，索性彻底关了网，就着热茶一页页把搁置了半年的书读到了尾页。",
        feelings:
          "老伯下车前塞给我两个软糯的红柿子。那一刻突然明白，所谓远方并不需要昂贵的机票，只要把赶路的心放慢下来，风和善意都会主动走近你。",
        linkedWishId: "wish-seed-03",
        tags: ["铁道旅行", "独处", "秋日山谷", "阅读"],
        companions: "独自一人（偶遇送柿子的老伯）",
        seasonNote: "立冬次日 · 晴朗微凉 17℃",
        createdAt: "2026-11-08T21:15:00.000Z",
        updatedAt: "2026-11-08T21:15:00.000Z",
      },
      {
        id: "mem-seed-02",
        archiveNo: "LA-2026-002",
        title: "大雨突至的傍晚，在街角旧书店屋檐下听了一个小时雨声",
        occurredAt: "2026-10-14",
        location: "老城区梧桐街 · 无名旧书室",
        photos: [
          {
            id: "ph-02",
            url: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80",
            caption: "玻璃门外的雨帘与屋里泛黄的台灯光晕",
          },
        ],
        story:
          "这原本不在任何计划清单里。下班步行回家途中遇到一场毫无征兆的秋雨，没带伞便躲进路边一家半地下旧书店。店主正在放巴赫的大提琴组曲，既不招呼也不打扰。我在角落高高的木梯旁淘到一本 1988 年印的植物图谱，坐在小木凳上听门外雨水顺着铁皮雨棚滴落。",
        feelings:
          "生命里很多最温柔的记忆，恰恰是计划被打乱时的意外馈赠。幸好今天没有急着打车逃离这场雨。",
        tags: ["意外奇遇", "旧书店", "秋雨", "日常诗意"],
        companions: "独处",
        seasonNote: "深秋阵雨 · 桂花尾声",
        createdAt: "2026-10-14T22:00:00.000Z",
        updatedAt: "2026-10-14T22:00:00.000Z",
      },
    ],
    futureHorizons: {
      now: "正在学着从“必须时刻高效”的惯性里松绑。每周留出一个不安排社交与工作的半天，重新找回对真实季节、植物、器物与人的感知力。",
      nextStage:
        "未来 1 到 3 年，希望能完成父母口述史小册子的印制；学会一门用双手创造实物的手艺（木作或陶艺）；拥有一笔让自己从容说“不”的自由储备，去喜欢的南方小城旅居一个月。",
      distantFuture:
        "如果不受眼前条件限制，想住在一间推窗见树、步行十分钟能到菜市场和独立书店的安静屋子里。上午专注写作或做喜欢的小产品，下午打理花草、招待远道而来的老友。",
      importantQuestions: [
        {
          id: "iq-01",
          question: "有哪些事情，哪怕没有任何外在掌声与世俗回报，我也愿意在周日下午安静地做上三小时？",
          currentThought: "整理影像档案、给在乎的人做顿热饭、在陌生街巷散步观察建筑细节。",
          createdAt: "2026-09-15T10:00:00.000Z",
        },
        {
          id: "iq-02",
          question: "八十岁回望此刻时，我会庆幸自己把时间花在了哪里？",
          currentThought: "花在真实的体验、健康的身体，以及陪伴挚爱之人的耐心上，而不是无休止的焦虑比较里。",
          createdAt: "2026-10-20T21:00:00.000Z",
        },
      ],
      updatedAt: "2026-11-10T18:00:00.000Z",
    },
    letters: [
      {
        id: "letter-seed-unlocked",
        title: "致刚推开人生图鉴大门的你",
        content:
          "你好呀。\n\n写下这封信的时候，窗外正好有微风吹过树梢。我们总以为“理想生活”是一道需要攒够无数条件才能跨过去的遥远门槛，后来才慢慢发现，人生其实是由一个个微小的、诚实的选择拼成的。\n\n不必着急把清单填满，也不必为某件事“不再向往”而愧疚。愿这座安静的私人档案馆，陪你记下每一次久违的心动，也妥善珍藏每一段真实的经历。",
        moodWhenWritten: "平静而怀抱好奇",
        createdAt: "2026-09-01T09:30:00.000Z",
        unlockDate: "2026-11-01",
        isOpened: false,
      },
      {
        id: "letter-seed-sealed",
        title: "给一年后深秋的自己：你还记得那个慢火车的下午吗？",
        content:
          "一年后的你好吗？\n\n写这封信的今天，我刚从浙西南的慢火车回来，桌角还放着老伯送的红柿子。不知道这一年里，你有没有给爸妈录完那份口述历史？有没有去成暗夜保护区看银河？\n\n就算计划改了也没关系，只要你依然对明天抱有好奇、依然好好吃饭睡觉，就已经很好了。",
        moodWhenWritten: "旅途归来后的温热笃定",
        createdAt: "2026-11-09T22:10:00.000Z",
        unlockDate: "2027-11-09",
        isOpened: false,
      },
    ],
    lifeVersions: [
      {
        id: "ver-seed-01",
        versionName: "Chapter 2026 · 初冬版",
        createdAt: "2026-11-12T20:00:00.000Z",
        mostWanted: "为父母录制一份口述历史，并在明年夏天去暗夜保护区看一次真正的银河。",
        changedWishes:
          "正式放下了跟风考证的执念（标记为「已不再向往」），不再用别人的评价体系惩罚自己。",
        realizedThings:
          "独自坐了一趟穿行秋日山谷的绿皮慢火车；在秋雨傍晚偶遇了一家如琥珀般安静的旧书店。",
        newInterests: "开始对田野录音、金缮修复和地方菜市场风物产生浓厚好奇。",
        reflectionNote:
          "这一阶段最大的成长，是学会了区分“别人看起来很厉害的事”与“真正滋养我生命的事”。",
      },
    ],
    updatedAt: nowIso,
  };
}
