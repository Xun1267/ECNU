"use strict";

(() => {
  const POETRY_CACHE_PREFIX = "leornian-poetry:";
  const GUTEN_CACHE_PREFIX = "leornian-gutendex:";
  const WIKI_CACHE_PREFIX = "leornian-wiki:";
  const memoryCache = new Map();
  let wikiWarmedUp = false;

  function warmWikiProxy() {
    if (wikiWarmedUp || location.protocol === "file:") return;
    wikiWarmedUp = true;
    fetch("/api/wiki?ping=1").catch(() => {});
  }

  // 已核验的 Project Gutenberg 公版原著目录（作即时渲染与 Gutendex 网络波动兜底）
  const GUTENDEX_CATALOG = {
    6130: {
      id: 6130,
      title: "The Iliad",
      zhTitle: "伊利亚特",
      author: "Homer（亚历山大·蒲柏英译本）",
      years: "约前8世纪",
      lang: "en",
      subjects: ["Epic poetry, Greek", "Achilles (Mythological character)", "Trojan War"],
      note: "古希腊英雄史诗代表作。以“阿喀琉斯的愤怒”为结构核心，在战争行动中揭示英雄荣誉、城邦命运与神的意志之间的张力。",
    },
    1001: {
      id: 1001,
      title: "Divine Comedy, Longfellow's Translation, Hell",
      zhTitle: "神曲·地狱篇",
      author: "Dante Alighieri（朗费罗英译本）",
      years: "1265–1321",
      lang: "en",
      subjects: ["Italian poetry -- To 1400", "Hell -- Poetry", "Allegory"],
      note: "中世纪象征叙事的高峰。以维吉尔为向导的游历结构，把道德秩序、历史人物与灵魂审判织入空间层次。",
    },
    1524: {
      id: 1524,
      title: "Hamlet, Prince of Denmark",
      zhTitle: "哈姆雷特",
      author: "William Shakespeare",
      years: "1564–1616",
      lang: "en",
      subjects: ["Tragedies", "Hamlet (Legendary character) -- Drama", "Denmark -- Drama"],
      note: "文艺复兴人文主义悲剧典范。延宕、戏中戏与七段独白把复仇行动转化为对人的理性、伦理与生存困境的追问。",
    },
    996: {
      id: 996,
      title: "Don Quixote",
      zhTitle: "堂吉诃德",
      author: "Miguel de Cervantes Saavedra",
      years: "1547–1616",
      lang: "en",
      subjects: ["Knights and knighthood -- Fiction", "Spain -- Social life and customs -- Fiction", "Picaresque literature"],
      note: "现代长篇小说的起点。借主仆二人对“骑士幻象”与“世俗现实”的对话，展开多视角反讽与元小说式的阅读自省。",
    },
    2027: {
      id: 2027,
      title: "Tartuffe; Or, The Hypocrite",
      zhTitle: "伪君子",
      author: "Molière",
      years: "1622–1673",
      lang: "en",
      subjects: ["Comedies", "French drama", "Hypocrisy -- Drama"],
      note: "法国古典主义喜剧代表作。严格遵循三一律，借奥尔恭全家对答尔丢夫的盲信与拆穿，塑造“伪善者”的性格典型。",
    },
    829: {
      id: 829,
      title: "Gulliver's Travels into Several Remote Nations of the World",
      zhTitle: "格列佛游记",
      author: "Jonathan Swift",
      years: "1667–1745",
      lang: "en",
      subjects: ["Satire", "Voyages, Imaginary", "Travelers -- Fiction"],
      note: "18世纪英国启蒙讽刺小说。通过比例缩放与异域游历制造陌生化视角，以冷静写实笔调反讽英国政治与人类理性。",
    },
    19942: {
      id: 19942,
      title: "Candide",
      zhTitle: "老实人",
      author: "Voltaire",
      years: "1694–1778",
      lang: "en",
      subjects: ["Satire", "Optimism -- Fiction", "Adventure stories"],
      note: "法国启蒙哲理小说。以快节奏灾难游历瓦解“一切皆善”的乐观主义哲学，结尾归于“种好我们自己的园地”。",
    },
    2678: {
      id: 2678,
      title: "The Hunchback of Notre Dame",
      zhTitle: "巴黎圣母院",
      author: "Victor Hugo",
      years: "1802–1885",
      lang: "en",
      subjects: ["Paris (France) -- History -- 15th century -- Fiction", "Notre-Dame de Paris (Cathedral)", "Romanticism"],
      note: "法国浪漫主义小说代表。以《〈克伦威尔〉序言》提出的“美丑对照原则”塑造卡西莫多与克洛德，体现宿命主题。",
    },
    14591: {
      id: 14591,
      title: "Father Goriot",
      zhTitle: "高老头",
      author: "Honoré de Balzac",
      years: "1799–1850",
      lang: "en",
      subjects: ["Paris (France) -- Fiction", "Fathers and daughters -- Fiction", "Realism"],
      note: "《人间喜剧》的枢纽作品。伏盖公寓的空间分层、金钱对父女伦理的侵蚀与拉斯蒂涅的人生觉醒，构成典型环境范本。",
    },
    1399: {
      id: 1399,
      title: "Anna Karenina",
      zhTitle: "安娜·卡列尼娜",
      author: "Leo Tolstoy",
      years: "1828–1910",
      lang: "en",
      subjects: ["Married women -- Fiction", "Russia -- Social conditions -- Fiction", "Adultery -- Fiction"],
      note: "19世纪俄国批判现实主义巅峰。安娜的爱情悲剧与列文的土地精神探索形成双线复调结构，擅用“心灵辩证法”。",
    },
    5200: {
      id: 5200,
      title: "Metamorphosis",
      zhTitle: "变形记",
      author: "Franz Kafka",
      years: "1883–1924",
      lang: "en",
      subjects: ["Psychological fiction", "Alienation (Social psychology) -- Fiction", "Metamorphosis -- Fiction"],
      note: "表现主义与现代主义经典。首句即给出非现实设定，随后用极端客观、琐碎的日常细节写人与家庭、劳动的异化。",
    },
    1260: {
      id: 1260,
      title: "Jane Eyre: An Autobiography",
      zhTitle: "简·爱",
      author: "Charlotte Brontë",
      years: "1816–1855",
      lang: "en",
      subjects: ["Bildungsromans", "Governesses -- Fiction", "Women -- England -- Fiction"],
      note: "第一人称成长叙事典范。在当代文化与后殖民批评中，阁楼上的“疯女人”伯莎·梅森常成为解读文本权力裂隙的关键。",
    },
    7169: {
      id: 7169,
      title: "Gitanjali",
      zhTitle: "吉檀迦利",
      author: "Rabindranath Tagore",
      years: "1861–1941",
      lang: "en",
      subjects: ["Bengali poetry -- Translations into English", "Indic poetry", "Devotional poetry"],
      note: "印度近代文学与东方抒情诗经典（1913年诺贝尔文学奖）。将宗教哲思化入日常自然意象，对中国新诗发生过深远影响。",
    },
    1497: {
      id: 1497,
      title: "The Republic",
      zhTitle: "理想国",
      author: "Plato",
      years: "前427–前347",
      lang: "en",
      subjects: ["Political science -- Early works to 1800", "Justice -- Early works to 1800", "Utopias"],
      note: "西方文论模仿说的源头之一。第十卷提出“理式—现实—艺术”三层关系（床喻），并从城邦伦理角度审视诗人的位置。",
    },
    1974: {
      id: 1974,
      title: "The Poetics of Aristotle",
      zhTitle: "诗学",
      author: "Aristotle",
      years: "前384–前322",
      lang: "en",
      subjects: ["Aesthetics -- Early works to 1800", "Poetry -- Early works to 1800", "Tragedy"],
      note: "西方第一部系统的文学理论专著。界定悲剧“对一个严肃、完整、有一定长度的行动的模仿”，并分析情节、性格与卡塔西斯（净化）。",
    },
    1322: {
      id: 1322,
      title: "Leaves of Grass",
      zhTitle: "草叶集",
      author: "Walt Whitman",
      years: "1819–1892",
      lang: "en",
      subjects: ["American poetry -- 19th century", "Free verse"],
      note: "现代自由诗的奠基诗集。破除传统格律，以长行排比和民主抒情主体重构“自我”与“大众”的诗学关系。",
    },
  };

  // 8 门文学课程各章精选作品选读卡
  const READING_CARDS = [
    // ---- 中国古代文学史 ----
    {
      id: "ancient-jianjia",
      courseId: "ancient",
      chapterIndex: 0,
      title: "《诗经·秦风·蒹葭》",
      author: "先秦民歌",
      era: "先秦 · 诗歌",
      type: "poem",
      excerpt:
        "蒹葭苍苍，白露为霜。所谓伊人，在水一方。溯洄从之，道阻且长。溯游从之，宛在水中央。\n蒹葭萋萋，白露未晞。所谓伊人，在水之湄。溯洄从之，道阻且跻。溯游从之，宛在水中坻。\n蒹葭采采，白露未已。所谓伊人，在水之涘。溯洄从之，道阻且右。溯游从之，宛在水中沚。",
      note: "细读题眼：注意三章“重章叠沓”中仅换韵字（苍苍/萋萋/采采、为霜/未晞/未已、一方/之湄/之涘）所构成的清晨时间推移与“可望而不可即”的审美空间；这是《诗经》比兴与抒情融合的经典例证。",
    },
    {
      id: "ancient-duangexing",
      courseId: "ancient",
      chapterIndex: 2,
      title: "《短歌行》（对酒当歌）",
      author: "曹操",
      era: "汉末建安 · 四言诗",
      type: "poem",
      excerpt:
        "对酒当歌，人生几何！譬如朝露，去日苦多。慨当以慷，忧思难忘。何以解忧？唯有杜康。\n青青子衿，悠悠我心。但为君故，沉吟至今。呦呦鹿鸣，食野之苹。我有嘉宾，鼓瑟吹笙。\n明明如月，何时可掇？忧从中来，不可断绝。越陌度阡，枉用相存。契阔谈䜩，心念旧恩。\n月明星稀，乌鹊南飞。绕树三匝，何枝可依？山不厌高，海不厌深。周公吐哺，天下归心。",
      note: "细读题眼：曹操用四言古体写出跌宕顿挫之气。全诗把人生短促之忧转化为求贤建业之志，化用《诗经》《管子》典故而不板滞，是“建安风骨”慷慨悲凉、梗概多气的典型文本。",
    },
    {
      id: "ancient-guiyuantianju",
      courseId: "ancient",
      chapterIndex: 2,
      title: "《归园田居（其一）》",
      author: "陶渊明",
      era: "东晋 · 田园诗",
      type: "poem",
      excerpt:
        "少无适俗韵，性本爱丘山。误落尘网中，一去三十年。\n羁鸟恋旧林，池鱼思故渊。开荒南野际，守拙归园田。\n方宅十余亩，草屋八九间。榆柳荫后檐，桃李罗堂前。\n暧暧远人村，依依墟里烟。狗吠深巷中，鸡鸣桑树颠。\n户庭无尘杂，虚室有余闲。久在樊笼里，复得返自然。",
      note: "细读题眼：比较陶诗“从容日常的真淳”与谢灵运山水诗“模山范水的精工”。注意“方宅—草屋—榆柳—桃李—远村—墟烟—狗吠—鸡鸣”由近及远、声景交融的白描层次。",
    },
    {
      id: "ancient-denggao",
      courseId: "ancient",
      chapterIndex: 3,
      title: "《登高》",
      author: "杜甫",
      era: "盛唐大历 · 七言律诗",
      type: "poem",
      excerpt:
        "风急天高猿啸哀，渚清沙白鸟飞回。\n无边落木萧萧下，不尽长江滚滚来。\n万里悲秋常作客，百年多病独登台。\n艰难苦恨繁霜鬓，潦倒新停浊酒杯。",
      note: "细读题眼：全诗八句皆对仗，前四句写景由局部听觉视觉推向宏阔时空（“无边”“不尽”），后四句收拢至身世迟暮与家国之忧。胡应麟称此诗“一篇之中，句句皆律，一句之中，字字皆律”。",
    },
    {
      id: "ancient-dingfengbo",
      courseId: "ancient",
      chapterIndex: 4,
      title: "《定风波》（莫听穿林打叶声）",
      author: "苏轼",
      era: "北宋元丰 · 词",
      type: "poem",
      excerpt:
        "三月七日，沙湖道中遇雨，雨具先去，同行皆狼狈，余独不觉。已而遂晴，故作此词。\n\n莫听穿林打叶声，何妨吟啸且徐行。竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。\n料峭春风吹酒醒，微冷，山头斜照却相迎。回首向来萧瑟处，归去，也无风雨也无晴。",
      note: "细读题眼：小序交代纪实语境，“以诗为词”打破晚唐五代艳科藩篱。从遇雨“不觉”到“已而遂晴”，将日常遇雨瞬间升华为超越逆顺的旷达哲思，“也无风雨也无晴”尤见宋词理趣。",
    },
    {
      id: "ancient-shengshengman",
      courseId: "ancient",
      chapterIndex: 4,
      title: "《声声慢》（寻寻觅觅）",
      author: "李清照",
      era: "南宋 · 慢词",
      type: "poem",
      excerpt:
        "寻寻觅觅，冷冷清清，凄凄惨惨戚戚。乍暖还寒时候，最难将息。三杯两盏淡酒，怎敌他、晚来风急！雁过也，正伤心，却是旧时相识。\n满地黄花堆积，憔悴损，如今有谁堪摘？守着窗儿，独自怎生得黑！梧桐更兼细雨，到黄昏、点点滴滴。这次第，怎一个愁字了得！",
      note: "细读题眼：连用十四叠字不落纤巧，从动作（寻觅）、环境（冷清）到心境（凄惨戚）层层坠落；多用入声字与口语词（“怎生得黑”“这次第”），以日常物象承载家国沦丧后的深沉孤寂。",
    },
    {
      id: "ancient-tianjingsha",
      courseId: "ancient",
      chapterIndex: 5,
      title: "《天净沙·秋思》",
      author: "马致远",
      era: "元代 · 散曲小令",
      type: "poem",
      excerpt:
        "枯藤老树昏鸦，小桥流水人家，古道西风瘦马。夕阳西下，断肠人在天涯。",
      note: "细读题眼：前三句连用九组名词性意象并置，不着一动词与虚字，形成极高密度的画面空间；末两句“夕阳西下，断肠人在天涯”点出时间流逝与羁旅主体的抒情聚焦（也是《文学理论教程》意境分析常用例证）。",
    },
    {
      id: "ancient-shishuo",
      courseId: "ancient",
      chapterIndex: 10,
      title: "《师说》（节选）",
      author: "韩愈",
      era: "中唐 · 古文",
      type: "prose",
      excerpt:
        "古之学者必有师。师者，所以传道受业解惑也。人非生而知之者，孰能无惑？惑而不从师，其为惑也，终不解矣。\n……圣人无常师。孔子师郯子、苌弘、师襄、老聃。郯子之徒，其贤不及孔子。孔子曰：“三人行，则必有我师。”是故弟子不必不如师，师不必贤于弟子，闻道有先后，术业有专攻，如是而已。",
      note: "细读题眼：中唐古文运动“文以明道”的标志性议论文。开篇立论“传道受业解惑”，中段以三组对比层层破除“耻学于师”的世俗成见，句式整散结合、气势充沛，注意其针对时弊（中唐士大夫门第观念）的现实针对性。",
    },
    {
      id: "ancient-chibifu",
      courseId: "ancient",
      chapterIndex: 13,
      title: "《赤壁赋》（节选）",
      author: "苏轼",
      era: "北宋 · 文赋",
      type: "prose",
      excerpt:
        "苏子曰：“客亦知夫水与月乎？逝者如斯，而未尝往也；盈虚者如彼，而卒莫消长也。盖将自其变者而观之，则天地曾不能以一瞬；自其不变者而观之，则物与我皆无尽也，而又何羡乎！且夫天地之间，物各有主，苟非吾之所有，虽一毫而莫取。惟江上之清风，与山间之明月，耳得之而为声，目遇之而成色，取之无禁，用之不竭，是造物者之无尽藏也，而吾与子之所共适。”",
      note: "细读题眼：宋代“文赋”的典范——保留主客问答、抑扬铺陈与押韵换韵的赋体形式，但摆脱汉大赋藻丽堆积与六朝骈赋声律束缚，以散文笔法抒写清旷哲思。",
    },
    {
      id: "ancient-yongyule",
      courseId: "ancient",
      chapterIndex: 14,
      title: "《永遇乐·京口北固亭怀古》",
      author: "辛弃疾",
      era: "南宋 · 豪放词",
      type: "poem",
      excerpt:
        "千古江山，英雄无觅，孙仲谋处。舞榭歌台，风流总被，雨打风吹去。斜阳草树，寻常巷陌，人道寄奴曾住。想当年，金戈铁马，气吞万里如虎。\n元嘉草草，封狼居胥，赢得仓皇北顾。四十三年，望中犹记，烽火扬州路。可堪回首，佛狸祠下，一片神鸦社鼓。凭谁问：廉颇老矣，尚能饭否？",
      note: "细读题眼：用典密集而浑然一体（孙权、刘裕、刘义隆、拓跋焘、廉颇五典），每组典故皆扣紧登临所见与南宋北伐现实处境（开禧北伐前夕），构成沉郁悲壮的历史反思结构。",
    },

    // ---- 中国现代文学史 ----
    {
      id: "modern-kuangren",
      courseId: "modern",
      chapterIndex: 0,
      title: "《狂人日记》（小序与第一则）",
      author: "鲁迅",
      era: "1918 · 现代白话小说开山之作",
      type: "prose",
      excerpt:
        "某君昆仲，今隐其名，皆余昔日在中学校时良友；分隔多年，消息渐阙。日前偶闻其一大病；适归故乡，迂道往访，则仅晤一人，言病者其弟也。劳君远道来视，然已早愈，赴某地候补矣。因大笑，出示日记二册，谓可见当日病状，不妨献诸旧友。持归阅一过，知所患盖“迫害狂”之类。语颇错杂无伦次，又多荒唐之言；亦不著月日，惟墨色字体不一，知非一时所书。间亦有略具联络者，今撮录一篇，以供医家研究。记中语误，一字不易；惟人名虽皆村人，不为世间所知，无关大体，然亦悉易去。至于书名，则本人愈后所题，亦不复改。七年四月二日识。\n\n一\n今天晚上，很好的月光。\n我不见他，已是三十多年；今天见了，精神分外爽快。才知道以前的三十多年，全是发昏；然而须十分小心。不然，那赵家的狗，何以看我两眼呢？\n我怕得有理。",
      note: "细读题眼：小序用文言写“已愈赴某地候补”，正文用白话写“狂人”的清醒洞察。这一“文言框套 vs 白话独白”的叙事结构本身即揭示了五四时期启蒙者的悖论与反讽张力。",
    },
    {
      id: "modern-biancheng",
      courseId: "modern",
      chapterIndex: 1,
      title: "《边城》细读导引卡（京派牧歌与悲剧结构）",
      author: "沈从文",
      era: "1934 · 第二个十年",
      type: "excerpt",
      excerpt:
        "提示要点：湘西茶峒渡口、端午赛龙舟与中秋对歌的民俗节庆循环；翠翠、爷爷与天保、傩送之间因“善意误会”与语言错位酿成的悲剧；结尾“这个人也许永远不回来了，也许明天回来！”的开放余韵。",
      note: "细读题眼：沈从文用“牧歌的湘西”对比都市现代文明的功利与异化，但《边城》并非纯粹田园赞歌——老船夫的死、二老的出走揭示了人性伦理在现代进程中的脆弱与哀愁。",
    },
    {
      id: "modern-jinsuoji",
      courseId: "modern",
      chapterIndex: 2,
      title: "《倾城之恋》《金锁记》细读导引卡（海派/沦陷区书写）",
      author: "张爱玲",
      era: "1943 · 第三个十年",
      type: "excerpt",
      excerpt:
        "提示要点：注意“月亮”“镜子”“苍凉”等意象体系与参差对照美学；《金锁记》中曹七巧从金钱欲望的受害者转化为精神施暴者的心理异化轨迹；《倾城之恋》中战争毁灭一座城市以“成全”一场精明算计的婚姻的反讽。",
      note: "细读题眼：对比左翼/解放区文学的宏大历史叙事，观察张爱玲如何在沦陷区孤岛语境中以“日常世俗性”与“苍凉感”重写现代人的欲望与生存。",
    },

    // ---- 中国当代文学史 ----
    {
      id: "contemporary-baihehua",
      courseId: "contemporary",
      chapterIndex: 0,
      title: "《百合花》细读导引卡（十七年短篇小说）",
      author: "茹志鹃",
      era: "1958 · 1949—1966 年文学",
      type: "excerpt",
      excerpt:
        "提示要点：以“我”（女文工团员）的有限第一人称视角展开；全篇围绕“借被子”串联起小通讯员（衣肩撕破、枪筒插野菊花、两个馒头）与新媳妇（枣红底白色百合花新被）之间的情感转变。",
      note: "细读题眼：在追求宏大史诗的“十七年”时期，茹志鹃反其道以女性视角、抒情笔调与道具细节写战争中的人情美，常考“宏大叙事与日常细节”“物象隐喻”。",
    },
    {
      id: "contemporary-xianfeng",
      courseId: "contemporary",
      chapterIndex: 2,
      title: "《爸爸爸》《十八岁出门远行》细读导引卡（寻根与先锋）",
      author: "韩少功 / 余华",
      era: "1985–1987 · 新时期文学",
      type: "excerpt",
      excerpt:
        "提示要点：寻根文学（《爸爸爸》中只会说“爸爸爸”与“×妈妈”的丙崽、鸡头寨的原始巫风文化反思）与先锋小说（《十八岁出门远行》中“旅店—司机—抢苹果—红背包”打破因果与经验真实性的零度叙述）在“如何写”上的根本转向。",
      note: "细读题眼：847 真题常要求辨析“寻根文学”与“先锋小说”的差异——前者重文化反思与原型重塑，后者则从根本上实验叙事语言和真实性本身。",
    },

    // ---- 外国文学史（集成 PoetryDB + Gutendex） ----
    {
      id: "world-iliad",
      courseId: "world",
      chapterIndex: 0,
      title: "《伊利亚特》（The Iliad）原典书目卡",
      author: "荷马 Homer",
      era: "古希腊 · 英雄史诗",
      type: "excerpt",
      excerpt:
        "核心阅读线索：全诗并非从特洛伊战争开端写起，而是截取战争第十年中的 51 天，以“阿喀琉斯的愤怒”贯穿始终——由争执退战、帕特洛克罗斯阵亡到赫克托耳之死、普里阿摩斯赎尸，最终在生者与死者的同悲中落幕。",
      note: "细读题眼：对比《伊利亚特》的行动史诗结构与索福克勒斯《俄狄浦斯王》的“发现与突转”悲剧结构。",
      gutendex: { id: 6130 },
    },
    {
      id: "world-inferno",
      courseId: "world",
      chapterIndex: 1,
      title: "《神曲·地狱篇》（Inferno）原典书目卡",
      author: "但丁 Dante Alighieri",
      era: "中世纪 · 宗教象征长诗",
      type: "excerpt",
      excerpt:
        "核心阅读线索：三十五岁迷失于黑暗森林，“理性的化身”维吉尔引领主人公下行九层地狱。注意每层刑罚与生前罪孽之间的“报应律（Contrapasso）”对应，以及但丁作为中世纪与文艺复兴之交诗人的二重性。",
      note: "细读题眼：理解中世纪文学的寓意（Allegory）传统与三韵句（Terza rima）的建筑感结构。",
      gutendex: { id: 1001 },
    },
    {
      id: "world-hamlet",
      courseId: "world",
      chapterIndex: 2,
      title: "《哈姆雷特》与莎士比亚十四行诗",
      author: "莎士比亚 William Shakespeare",
      era: "文艺复兴 · 悲剧与十四行诗",
      type: "poem",
      excerpt:
        "核心阅读线索：关注“生存还是毁灭（To be, or not to be）”独白、戏中戏《贡扎古之死》以及哈姆雷特由“行动迟疑”到最终接受命运（“一切在于准备 / Readiness is all”）的转变。下方可直接调取莎士比亚代表十四行诗英文全文。",
      note: "细读题眼：把戏剧独白与十四行诗（Sonnet 18）的“诗艺对抗时间”主题对读，体会文艺复兴人文主义对个体价值与时间焦虑的书写。",
      poetryDb: {
        author: "William Shakespeare",
        title: "Sonnet 18: Shall I compare thee to a summer's day?",
        label: "莎士比亚《十四行诗 第18首》英文原诗（PoetryDB 实时拉取）",
      },
      gutendex: { id: 1524 },
    },
    {
      id: "world-quixote",
      courseId: "world",
      chapterIndex: 2,
      title: "《堂吉诃德》（Don Quixote）原典书目卡",
      author: "塞万提斯 Cervantes",
      era: "文艺复兴 · 现代小说起点",
      type: "excerpt",
      excerpt:
        "核心阅读线索：阿隆索·吉哈诺因沉迷骑士小说而自封“堂吉诃德”，与务实的桑丘·潘沙踏上三次出游。注意第二部中人物已“读过”第一部及伪作，形成极早的互文性与虚构自指。",
      note: "细读题眼：堂吉诃德身上兼具“荒唐可笑”与“理想主义悲壮”的双重性，是文艺复兴人文主义理想与西班牙帝国现实落差的写照。",
      gutendex: { id: 996 },
    },
    {
      id: "world-tartuffe",
      courseId: "world",
      chapterIndex: 3,
      title: "《伪君子》（Tartuffe）原典书目卡",
      author: "莫里哀 Molière",
      era: "17 世纪 · 法国古典主义喜剧",
      type: "excerpt",
      excerpt:
        "核心阅读线索：前两幕答尔丢夫并未出场，却通过全家人的激烈争论早已把他的虚伪与支配力立在舞台上（延迟出场技巧）；第三幕首次登场即以“盖住胸脯”的伪虔诚口吻显出原型。",
      note: "细读题眼：古典主义“三一律”的紧凑约束下，莫里哀如何通过性格夸张与悲剧因素入喜剧来突破单纯滑稽戏。",
      gutendex: { id: 2027 },
    },
    {
      id: "world-enlightenment",
      courseId: "world",
      chapterIndex: 4,
      title: "《格列佛游记》与《老实人》原典书目卡",
      author: "斯威夫特 / 伏尔泰",
      era: "18 世纪 · 启蒙讽刺与哲理小说",
      type: "excerpt",
      excerpt:
        "核心阅读线索：斯威夫特用小人国、大人国、飞岛与慧骃国逐层解构人类自负；伏尔泰则用邦葛罗斯的“最佳世界论”在里斯本大地震等灾变面前的滑稽破产，展现启蒙理性的实践转向。",
      note: "细读题眼：把握 18 世纪启蒙小说中“可靠口吻叙述荒诞世界”所制造的反讽距离。",
      gutendex: { id: 829 },
    },
    {
      id: "world-shelley-hugo",
      courseId: "world",
      chapterIndex: 5,
      title: "《西风颂》（Ode to the West Wind）与浪漫主义诗歌",
      author: "雪莱 Percy Bysshe Shelley",
      era: "19 世纪前期 · 英国浪漫主义",
      type: "poem",
      excerpt:
        "雪莱将西风塑造为“毁灭者与保存者（Destroyer and Preserver）”的双重意象：前三个诗节分写西风对落叶（大地）、乱云（天空）、波涛（海洋）的震撼力，第四、五节转入抒情主体自身对自由与新生预言的呼告（“If Winter comes, can Spring be far behind?”）。",
      note: "细读题眼：对照雨果《巴黎圣母院》的美丑对照浪漫主义叙事，体会浪漫主义如何借自然崇高意象投射革命理想与主体激情。",
      poetryDb: {
        author: "Percy Bysshe Shelley",
        title: "Ode to the West Wind",
        label: "雪莱《西风颂》英文全诗（PoetryDB 实时拉取）",
      },
      gutendex: { id: 2678 },
    },
    {
      id: "world-realism",
      courseId: "world",
      chapterIndex: 6,
      title: "《高老头》与《安娜·卡列尼娜》原典书目卡",
      author: "巴尔扎克 / 托尔斯泰",
      era: "19 世纪 · 现实主义长篇小说",
      type: "excerpt",
      excerpt:
        "核心阅读线索：《高老头》开篇用大段篇幅描摹伏盖公寓逐层递增的贫寒格局，以此定调外省青年拉斯蒂涅在巴黎名利场的教育；《安娜·卡列尼娜》则以“幸福的家庭都是相似的，不幸的家庭各有各的不幸”展开双线社会横断面。",
      note: "细读题眼：理解恩格斯所说的“典型环境中的典型人物”以及托尔斯泰心理描写的“心灵辩证法”。",
      gutendex: { id: 1399 },
    },
    {
      id: "world-metamorphosis",
      courseId: "world",
      chapterIndex: 8,
      title: "《变形记》（The Metamorphosis）原典书目卡",
      author: "卡夫卡 Franz Kafka",
      era: "1915 · 20 世纪现代主义",
      type: "excerpt",
      excerpt:
        "核心阅读线索：“一天早晨，格里高尔·萨姆沙从不安的睡梦中醒来，发现自己躺在床上变成了一只巨大的甲虫。”开篇不作任何神怪解释，随即冷静叙述他担心错过早班车、计算债务、以及家人态度的冷漠化。",
      note: "细读题眼：注意“荒诞前提 + 写实细节”所制造的现代主义异化感，并与伍尔夫《墙上的斑点》的意识流心理时间对比阅读。",
      gutendex: { id: 5200 },
    },
    {
      id: "world-gitanjali",
      courseId: "world",
      chapterIndex: 10,
      title: "《吉檀迦利》（Gitanjali）原典书目卡",
      author: "泰戈尔 Rabindranath Tagore",
      era: "1912 · 亚非现代文学",
      type: "excerpt",
      excerpt:
        "核心阅读线索：泰戈尔亲译英文散文诗集，包含 103 首诗篇。融合印度奥义书泛神论传统与孟加拉民歌精神，影响过冰心、郭沫若、郑振铎等五四新文学作家。",
      note: "细读题眼：考察亚非文学在现代中外文学关系史中的桥梁作用。",
      gutendex: { id: 7169 },
    },

    // ---- 文学理论基础 ----
    {
      id: "theory-guxiang",
      courseId: "theory",
      chapterIndex: 0,
      title: "《故乡》（叙事开端与抒情结尾节选）",
      author: "鲁迅",
      era: "1921 · 文学活动案例",
      type: "prose",
      excerpt:
        "我冒了严寒，回到相隔二千余里，别了二十余年的故乡去。\n时候既然是深冬；渐近故乡时，天气又阴晦了，冷风吹进船舱中，呜呜的响，从篷隙向外一望，苍黄的天底下，远近横着几个萧索的荒村，没有一些活气。我的心禁不住悲凉起来了。\n……\n我想：希望是本无所谓有，无所谓无的。这正如地上的路；其实地上本没有路，走的人多了，也便成了路。",
      note: "细读题眼：用艾布拉姆斯“文学四要素（世界、作家、作品、读者）”拆解《故乡》：深冬荒村怎样把客观风景转化为叙述者主观的“悲凉”心境，结尾议论又如何激发读者阐释。",
    },
    {
      id: "theory-whitman",
      courseId: "theory",
      chapterIndex: 2,
      title: "惠特曼《草叶集》与自由诗语言实验",
      author: "华尔特·惠特曼 Walt Whitman",
      era: "19 世纪美国 · 诗体与语言",
      type: "poem",
      excerpt:
        "对应本页手稿插图：惠特曼打破传统格律诗节，用散文化长句与复沓排比建立诗行呼吸。下方可从 PoetryDB 拉取其短诗《Whispers of Heavenly Death》，或查阅《草叶集》公版全文。",
      note: "细读题眼：对比马致远《天净沙·秋思》的古典凝练与惠特曼自由诗的铺陈节奏，理解“文学语言陌生化与形式意味”。",
      poetryDb: {
        author: "Walt Whitman",
        title: "Whispers of Heavenly Death",
        label: "惠特曼英文原诗《Whispers of Heavenly Death》（PoetryDB 实时拉取）",
      },
      gutendex: { id: 1322 },
    },
    {
      id: "theory-kongyiji",
      courseId: "theory",
      chapterIndex: 3,
      title: "《孔乙己》（叙述视角与限知结构）",
      author: "鲁迅",
      era: "1919 · 叙事视角分析范本",
      type: "prose",
      excerpt:
        "我从十二岁起，便在镇口的咸亨酒店里当伙计，掌柜说，样子太傻，怕侍候不了长衫主顾，就在外面做点事罢。\n……\n自此以后，又长久没有看见孔乙己。到了年关，掌柜取下粉板说，“孔乙己还欠十九个钱呢！”到第二年的端午，又说“孔乙己还欠十九个钱呢！”到中秋可是没有说，再到年关也没有看见他。\n我到现在终于没有见——大约孔乙己的确死了。",
      note: "细读题眼：十二岁小伙计是“第一人称限知观察者”。孔乙己被打断腿的过程不是直接描写，而是经由喝酒人闲谈转述；结尾“大约”与“的确”的矛盾修辞，恰体现看客社会对底层生命的冷漠遮蔽。",
    },

    // ---- 中国古代文论 ----
    {
      id: "cc-maoshixu",
      courseId: "classical-criticism",
      chapterIndex: 0,
      title: "《毛诗大序》（节选）",
      author: "汉代经学诗论",
      era: "先秦两汉诗学",
      type: "criticism",
      excerpt:
        "诗者，志之所之也，在心为志，发言为诗。情动于中而形于言，言之不足，故嗟叹之，嗟叹之不足，故咏歌之，咏歌之不足，不知手之舞之，足之蹈之也。\n情发于声，声成文谓之音。治世之音安以乐，其政和；乱世之音怨以怒，其政乖；亡国之音哀以思，其民困。故正得失，动天地，感鬼神，莫近于诗。",
      note: "细读题眼：把握先秦两汉诗论的纲领性命题——从“诗言志”走向“情志合一”，确立“美刺”“比兴”“六义（风雅颂赋比兴）”及诗歌社会教化功能体系。",
    },
    {
      id: "cc-wenxindiaolong",
      courseId: "classical-criticism",
      chapterIndex: 1,
      title: "《文心雕龙·神思》（节选）",
      author: "刘勰",
      era: "南朝梁 · 魏晋南北朝文论",
      type: "criticism",
      excerpt:
        "古人云：“形在江海之上，心存魏阙之下。”神思之谓也。文之思也，其神远矣。故寂然凝虑，思接千载；悄焉动容，视通万里；吟咏之间，吐纳珠玉之声；眉睫之前，卷舒风云之色。其思理之致乎！\n故思理为妙，神与物游。神居胸臆，而志气统其关键；物沿耳目，而辞令管其枢机。",
      note: "细读题眼：中国古代文论最早系统论述艺术想象（“神思”）的文献。“思接千载”“视通万里”“神与物游”揭示审美构思超越时空限制的特征，同时指出“积学”“酌理”“意翻空而易奇，言征实而难巧”的言意难题。",
    },
    {
      id: "cc-canglang",
      courseId: "classical-criticism",
      chapterIndex: 2,
      title: "《沧浪诗话·诗辨》（节选）",
      author: "严羽",
      era: "南宋 · 唐宋诗文理论",
      type: "criticism",
      excerpt:
        "夫诗有别材，非关书也；诗有别趣，非关理也。然非多读书、多穷理，则不能极其至，所谓不涉理路，不落言筌者，上也。诗者，吟咏情性也。盛唐诸人，惟在兴趣，羚羊挂角，无迹可求。故其妙处，透彻玲珑，不可凑泊，如空中之音，相中之色，水中之月，镜中之象，言有尽而意无穷。",
      note: "细读题眼：针对宋诗“以文字为诗、以才学为诗、以议论为诗”的流弊提出“以禅喻诗”。注意严羽并非否定读书穷理，而是强调诗的审美特质在“别材别趣”与“兴趣妙悟”。",
    },
    {
      id: "cc-renjiancihua",
      courseId: "classical-criticism",
      chapterIndex: 3,
      title: "《人间词话》（境界说三则）",
      author: "王国维",
      era: "晚清 · 词学与现代转型",
      type: "criticism",
      excerpt:
        "词以境界为最上。有境界则自成高格，自有名句。五代北宋之词所以独绝者在此。\n有有我之境，有无我之境。“泪眼问花花不语，乱红飞过秋千去。”“可堪孤馆闭春寒，杜鹃声里斜阳暮。”有我之境也。“采菊东篱下，悠然见南山。”“寒波澹澹起，白鸟悠悠下。”无我之境也。有我之境，以我观物，故物皆着我之色彩。无我之境，以物观物，故不知何者为我，何者为物。\n境非独谓景物也。喜怒哀乐，亦人心中之一境界。故能写真景物、真感情者，谓之有境界。否则谓之无境界。",
      note: "细读题眼：王国维融合中国传统意境说与叔本华/康德美学提出“境界说”，需掌握“有我之境/无我之境”“造境/写境”“隔/不隔”几组核心范畴。",
    },

    // ---- 西方文论史 ----
    {
      id: "wc-poetics",
      courseId: "western-criticism",
      chapterIndex: 0,
      title: "柏拉图《理想国》与亚里士多德《诗学》原典卡",
      author: "柏拉图 / 亚里士多德",
      era: "古希腊 · 模仿说与悲剧论",
      type: "criticism",
      excerpt:
        "核心命题对照：柏拉图在《理想国》第十卷认为现实是对理式的模仿，艺术则是“模仿的模仿”，与真理隔了三层；亚里士多德在《诗学》中为模仿正名，指出悲剧通过“发现”与“突转”激发怜悯与恐惧，从而达到情感的净化（Catharsis），并提出“诗比历史更富于哲学意味”。",
      note: "细读题眼：847 名词解释与论述高频考点（“模仿说”“卡塔西斯/净化说”“诗与历史的区别”）。",
      gutendex: { id: 1974 },
    },
    {
      id: "wc-wordsworth",
      courseId: "western-criticism",
      chapterIndex: 3,
      title: "华兹华斯《〈抒情歌谣集〉序言》与浪漫主义诗论",
      author: "威廉·华兹华斯 William Wordsworth",
      era: "1800 · 英国浪漫主义文论",
      type: "poem",
      excerpt:
        "华兹华斯提出“诗是强烈情感的自然流露（the spontaneous overflow of powerful feelings）”，但它源于“在平静中回忆起来的情感（emotion recollected in tranquillity）”；主张诗歌采用普通人的日常语言与微贱乡村生活。下方可实时拉取其代表诗作检验诗学主张。",
      note: "细读题眼：比较华兹华斯“情感回忆说”与中国古代文论“感物吟志”的异同，体会西方文论从“镜子（模仿）”转向“灯（表现）”的历史拐点（艾布拉姆斯《镜与灯》）。",
      poetryDb: {
        author: "William Wordsworth",
        title: "I Wandered Lonely As a Cloud",
        label: "华兹华斯《我孤独地漫游，像一朵云》（PoetryDB 实时拉取）",
      },
    },

    // ---- 当代西方文艺理论 ----
    {
      id: "mc-xue",
      courseId: "modern-criticism",
      chapterIndex: 0,
      title: "《野草·雪》（文本细读与陌生化范本）",
      author: "鲁迅",
      era: "1925 · 形式主义与新批评对照",
      type: "prose",
      excerpt:
        "暖国的雨，向来没有变过冰冷的坚硬的灿烂的雪花。博识的人们觉得他单调，他自己也以为不幸否耶？江南的雪，可是滋润美艳之至了；那是还在隐约着的青春的消息，是极壮健的处子的皮肤。\n……\n但是，朔方的雪花在纷飞之后，却永远如粉，如沙，他们决不粘连，撒在屋上，地上，枯草上，就是这样。……在无边的旷野上，在凛冽的天宇下，闪闪地旋转升腾着的是雨的精魂……\n是的，那是孤独的雪，是死掉的雨，是雨的精魂。",
      note: "细读题眼：俄国形式主义视角看“死掉的雨”“雨的精魂”如何打破日常语言自动化感知（陌生化）；新批评视角看江南雪（滋润、消融）与朔方雪（孤独、升腾）构成的张力与反讽结构。",
    },
    {
      id: "mc-zhufu",
      courseId: "modern-criticism",
      chapterIndex: 1,
      title: "《祝福》（叙事层次、时序与聚焦）",
      author: "鲁迅",
      era: "1924 · 结构主义与叙事学范本",
      type: "prose",
      excerpt:
        "“我”回到鲁镇，在大雪纷飞的祝福前夕遇见沦为乞丐的祥林嫂。她突然向“我”追问：“一个人死了之后，究竟有没有魂灵的？”次日傍晚，“我”从短工口中得知祥林嫂已经死了；随后正文用倒叙回溯她两嫁、丧夫失子、捐门槛仍被排斥的一生。",
      note: "细读题眼：区分热奈特叙事学中的“故事时间（Story Time）”与“文本时间（Text Time）”——开篇先揭示死亡结局，把悬念从“命运结果”转移到“她为何一步步走到这一步”的社会文化机制。",
    },
    {
      id: "mc-janeeyre",
      courseId: "modern-criticism",
      chapterIndex: 4,
      title: "《简·爱》（Jane Eyre）解构与文化批评原典卡",
      author: "夏洛蒂·勃朗特 Charlotte Brontë",
      era: "1847 · 叙事权力与后殖民批评",
      type: "excerpt",
      excerpt:
        "核心批评线索：传统女性主义批评赞美简·爱在桑菲尔德庄园追求人格平等的呼声；后殖民与解构批评（如斯皮瓦克《三个女人的文本和帝国主义批评》）则重新追问：简·爱的自我实现是否以沉默、疯癫化并毁灭来自牙买加的殖民地混血妻子伯莎·梅森为代价？",
      note: "细读题眼：同一文本在不同批评理论视野下会显影出完全不同的裂隙与权力关系，这是《当代西方文艺理论》最核心的方法训练。",
      gutendex: { id: 1260 },
    },
  ];

  // PoetryDB 预设诗人列表（用于英文原诗速览微件）
  const POETRY_PRESET_POETS = [
    { name: "William Shakespeare", label: "莎士比亚 Shakespeare" },
    { name: "William Wordsworth", label: "华兹华斯 Wordsworth" },
    { name: "Percy Bysshe Shelley", label: "雪莱 Shelley" },
    { name: "John Keats", label: "济慈 Keats" },
    { name: "Walt Whitman", label: "惠特曼 Whitman" },
    { name: "Emily Dickinson", label: "狄金森 Dickinson" },
    { name: "William Blake", label: "布莱克 Blake" },
  ];

  const GUTENDEX_PRESETS = [
    { label: "课程精选书单", mode: "curated" },
    { label: "Shakespeare", query: "shakespeare" },
    { label: "Greek Classics", query: "homer sophocles" },
    { label: "19C Realism", query: "tolstoy balzac" },
    { label: "Romanticism", query: "shelley hugo" },
    { label: "Literary Theory", query: "aristotle plato poetics" },
  ];

  const WIKI_PRESETS_BY_COURSE = {
    ancient: ["建安风骨", "杜甫", "苏轼", "李清照", "关汉卿", "红楼梦"],
    modern: ["鲁迅", "文学研究会", "沈从文", "张爱玲", "戴望舒", "艾青"],
    contemporary: ["寻根文学", "朦胧诗", "余华", "王安忆", "茹志鹃"],
    world: ["荷马史诗", "但丁", "莎士比亚", "巴尔扎克", "列夫·托尔斯泰", "弗朗茨·卡夫卡"],
    theory: ["文学理论", "意境", "叙事学", "华尔特·惠特曼"],
    "classical-criticism": ["毛诗序", "文心雕龙", "严羽", "沧浪诗话", "王国维", "人间词话"],
    "western-criticism": ["柏拉图", "亚里士多德", "诗学 (亚里士多德)", "华兹华斯", "康德"],
    "modern-criticism": ["俄国形式主义", "陌生化", "结构主义", "接受美学", "雅克·德里达"],
  };

  const WIKI_AUTHOR_MAP = {
    先秦民歌: "诗经",
    汉代经学诗论: "毛诗序",
    "韩少功 / 余华": "寻根文学",
    "荷马 Homer": "荷马",
    "但丁 Dante Alighieri": "但丁·阿利吉耶里",
    "莎士比亚 William Shakespeare": "威廉·莎士比亚",
    "塞万提斯 Cervantes": "米格尔·德·塞万提斯",
    "莫里哀 Molière": "莫里哀",
    "斯威夫特 / 伏尔泰": "乔纳森·斯威夫特",
    "雪莱 Percy Bysshe Shelley": "珀西·比希·雪莱",
    "巴尔扎克 / 托尔斯泰": "奥诺雷·德·巴尔扎克",
    "卡夫卡 Franz Kafka": "弗朗茨·卡夫卡",
    "泰戈尔 Rabindranath Tagore": "罗宾德拉纳特·泰戈尔",
    "华尔特·惠特曼 Walt Whitman": "华尔特·惠特曼",
    "柏拉图 / 亚里士多德": "亚里士多德",
    "威廉·华兹华斯 William Wordsworth": "威廉·华兹华斯",
    "夏洛蒂·勃朗特 Charlotte Brontë": "夏洛蒂·勃朗特",
  };

  const escapeHtml = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  function readStorageCache(key) {
    if (memoryCache.has(key)) return memoryCache.get(key);
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        memoryCache.set(key, parsed);
        return parsed;
      }
    } catch {}
    return null;
  }

  function writeStorageCache(key, value) {
    memoryCache.set(key, value);
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // ---- PoetryDB API Client ----
  async function fetchPoetryByAuthorTitle(author, title) {
    const cacheKey = `${POETRY_CACHE_PREFIX}${author}::${title}`;
    const cached = readStorageCache(cacheKey);
    if (cached) return cached;

    const url = `https://poetrydb.org/author,title/${encodeURIComponent(author)};${encodeURIComponent(title)}`;
    const data = await fetchJsonWithTimeout(url, 8000);
    if (!Array.isArray(data) || !data.length || data.status === 404) {
      throw new Error(data?.reason || "未检索到该诗歌");
    }
    const poem = data[0];
    writeStorageCache(cacheKey, poem);
    return poem;
  }

  async function fetchPoetryTitlesByAuthor(author) {
    const cacheKey = `${POETRY_CACHE_PREFIX}titles::${author}`;
    const cached = readStorageCache(cacheKey);
    if (cached) return cached;

    const url = `https://poetrydb.org/author/${encodeURIComponent(author)}/title,linecount`;
    const data = await fetchJsonWithTimeout(url, 8000);
    if (!Array.isArray(data) || data.status === 404) {
      throw new Error("未找到诗人作品");
    }
    writeStorageCache(cacheKey, data);
    return data;
  }

  async function searchPoetryByTitle(keyword) {
    const clean = keyword.trim();
    const cacheKey = `${POETRY_CACHE_PREFIX}search::${clean.toLowerCase()}`;
    const cached = readStorageCache(cacheKey);
    if (cached) return cached;

    const url = `https://poetrydb.org/title/${encodeURIComponent(clean)}`;
    const data = await fetchJsonWithTimeout(url, 8000);
    if (!Array.isArray(data) || data.status === 404) {
      return [];
    }
    const sliced = data.slice(0, 12);
    writeStorageCache(cacheKey, sliced);
    return sliced;
  }

  // ---- Gutendex API Client ----
  function buildGutenbergLinks(id, formats = {}) {
    const html =
      formats["text/html"] ||
      formats["text/html; charset=utf-8"] ||
      `https://www.gutenberg.org/ebooks/${id}.html.images`;
    const epub =
      formats["application/epub+zip"] ||
      `https://www.gutenberg.org/ebooks/${id}.epub3.images`;
    const text =
      formats["text/plain; charset=utf-8"] ||
      formats["text/plain; charset=us-ascii"] ||
      `https://www.gutenberg.org/ebooks/${id}.txt.utf-8`;
    return {
      page: `https://www.gutenberg.org/ebooks/${id}`,
      html,
      epub,
      text,
    };
  }

  async function fetchGutendexBook(id) {
    const cacheKey = `${GUTEN_CACHE_PREFIX}book:${id}`;
    const cached = readStorageCache(cacheKey);
    if (cached) return { ...cached, source: "cache" };

    try {
      const data = await fetchJsonWithTimeout(
        `https://gutendex.com/books/${encodeURIComponent(id)}`,
        8500,
      );
      if (data && data.id) {
        writeStorageCache(cacheKey, data);
        return { ...data, source: "live" };
      }
    } catch {}

    const fallback = GUTENDEX_CATALOG[id];
    if (fallback) {
      return {
        id: fallback.id,
        title: fallback.title,
        authors: [{ name: fallback.author }],
        languages: [fallback.lang || "en"],
        subjects: fallback.subjects || [],
        formats: {},
        source: "fallback",
      };
    }
    throw new Error("Gutendex 暂时无响应");
  }

  async function searchGutendexBooks(query) {
    const clean = query.trim();
    const cacheKey = `${GUTEN_CACHE_PREFIX}q:${clean.toLowerCase()}`;
    const cached = readStorageCache(cacheKey);
    if (cached) return { books: cached, source: "cache" };

    const data = await fetchJsonWithTimeout(
      `https://gutendex.com/books?search=${encodeURIComponent(clean)}`,
      10000,
    );
    const results = Array.isArray(data?.results) ? data.results.slice(0, 8) : [];
    writeStorageCache(cacheKey, results);
    return { books: results, source: "live" };
  }

  // ---- Wikipedia API Client（优先走同域 /api/wiki 中转，失败自动重试一次） ----
  async function requestWikiProxyOnce(cleanTitle, safeLang) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    try {
      const proxyRes = await fetch(
        `/api/wiki?title=${encodeURIComponent(cleanTitle)}&lang=${safeLang}`,
        { signal: controller.signal },
      );
      const contentType = proxyRes.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        return { kind: "no-proxy" };
      }
      const payload = await proxyRes.json();
      if (proxyRes.ok && payload?.title) {
        return { kind: "ok", record: { ...payload, via: "proxy" } };
      }
      if (proxyRes.status === 404) {
        return { kind: "not-found" };
      }
      return { kind: "transient-error" };
    } catch {
      return { kind: "transient-error" };
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchWikiSummary(title, lang = "zh") {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) throw new Error("请输入词条名称");
    const safeLang = lang === "en" ? "en" : "zh";
    const cacheKey = `${WIKI_CACHE_PREFIX}${safeLang}:${cleanTitle}`;
    const cached = readStorageCache(cacheKey);
    if (cached) return { ...cached, via: cached.via || "cache" };

    // 1. 优先请求同域 /api/wiki（Vercel 新加坡节点中转，国内免代理直连）
    if (location.protocol !== "file:") {
      let result = await requestWikiProxyOnce(cleanTitle, safeLang);
      if (result.kind === "transient-error") {
        // 首次冷启动或瞬时波动时自动静默重试一次
        result = await requestWikiProxyOnce(cleanTitle, safeLang);
      }
      if (result.kind === "ok") {
        writeStorageCache(cacheKey, result.record);
        return result.record;
      }
      if (result.kind === "not-found") {
        throw new Error("未找到该维基词条，请换个写法试试");
      }
      if (result.kind === "transient-error") {
        throw new Error("百科中转服务刚刚超时，请再点一次重试");
      }
      // 仅当 /api/wiki 返回非 JSON（即纯静态本地预览或 GitHub Pages）时继续尝试直连
    }

    // 2. 降级尝试浏览器直连 Wikipedia REST API（适用于海外或已配置代理环境）
    try {
      const data = await fetchJsonWithTimeout(
        `https://${safeLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`,
        5500,
      );
      if (data?.title) {
        const record = {
          title: data.title,
          description: data.description || "",
          extract: data.extract || "",
          lang: data.lang || safeLang,
          type: data.type || "standard",
          thumbnail: data.thumbnail?.source || "",
          pageUrl: data.content_urls?.desktop?.page || "",
          via: "direct",
        };
        writeStorageCache(cacheKey, record);
        return record;
      }
    } catch (err) {
      if (String(err?.message).includes("HTTP 404")) {
        throw new Error("未找到该维基词条，请换个写法试试");
      }
    }

    throw new Error(
      "当前静态环境无法直连 Wikipedia（部署在 Vercel 的站点将由 /api/wiki 自动中转）。",
    );
  }

  function inferWikiTitle(card) {
    if (card.wiki?.title) return card.wiki.title;
    return WIKI_AUTHOR_MAP[card.author] || card.author;
  }

  function renderWikiCardHtml(entry) {
    const viaLabel =
      entry.via === "proxy"
        ? "经 /api/wiki 中转"
        : entry.via === "direct"
          ? "Wikipedia 直连"
          : "Wikipedia 缓存";
    const thumbHtml = entry.thumbnail
      ? `<img class="wiki-thumb" src="${escapeHtml(entry.thumbnail)}" alt="${escapeHtml(entry.title)}" decoding="async" onerror="this.remove()" />`
      : "";
    return `
      <div class="wiki-card">
        ${thumbHtml}
        <div class="wiki-body">
          <div class="gutenberg-meta-row">
            <span class="api-badge">${escapeHtml(viaLabel)}</span>
            <span>${entry.lang === "en" ? "English Wikipedia" : "维基百科"}</span>
          </div>
          <h5 class="wiki-title">${escapeHtml(entry.title)}</h5>
          ${entry.description ? `<p class="wiki-desc">${escapeHtml(entry.description)}</p>` : ""}
          <p class="wiki-extract">${escapeHtml(entry.extract || "该词条暂无摘要。")}</p>
          ${
            entry.pageUrl
              ? `<p class="wiki-link-row"><a href="${escapeHtml(entry.pageUrl)}" target="_blank" rel="noopener">查看维基完整词条 ↗</a></p>`
              : ""
          }
        </div>
      </div>`;
  }

  // ---- Reading Cards Helpers ----
  function getReadingsForChapter(courseId, chapterIndex) {
    return READING_CARDS.filter(
      (item) =>
        item.courseId === courseId && item.chapterIndex === chapterIndex,
    );
  }

  function renderPoemBlock(lines, meta = "") {
    return `
      <div class="poem-stage">
        ${meta ? `<p class="poem-meta">${escapeHtml(meta)}</p>` : ""}
        <div class="poem-lines" lang="en">
          ${lines
            .map((line, idx) =>
              line === ""
                ? `<div class="poem-stanza-break" aria-hidden="true"></div>`
                : `<div class="poem-line"><span class="poem-ln" aria-hidden="true">${idx + 1}</span><span>${escapeHtml(line)}</span></div>`,
            )
            .join("")}
        </div>
      </div>`;
  }

  function renderGutenbergCardBody(book, localMeta = null) {
    const links = buildGutenbergLinks(book.id, book.formats);
    const authors = (book.authors || [])
      .map((a) => {
        if (!a?.name) return "";
        const span =
          a.birth_year || a.death_year
            ? ` (${a.birth_year ?? "?"}–${a.death_year ?? "?"})`
            : "";
        return `${a.name}${span}`;
      })
      .filter(Boolean)
      .join(" · ");
    const langs = (book.languages || []).join(" / ").toUpperCase() || "EN";
    const subjects = (book.subjects || []).slice(0, 4);
    const downloads =
      typeof book.download_count === "number"
        ? ` · 下载量 ${book.download_count.toLocaleString("zh-CN")}`
        : "";
    const statusLabel =
      book.source === "live" || book.source === "cache"
        ? "Gutendex 实时书目"
        : "本地校验书目";

    return `
      <div class="gutenberg-meta-row">
        <span class="api-badge">${escapeHtml(statusLabel)}</span>
        <span>Gutenberg #${escapeHtml(book.id)} · ${escapeHtml(langs)}${escapeHtml(downloads)}</span>
      </div>
      <h5 class="gutenberg-title" lang="en">${escapeHtml(book.title)}${localMeta?.zhTitle ? ` <span class="gutenberg-zh">· 《${escapeHtml(localMeta.zhTitle)}》</span>` : ""}</h5>
      ${authors ? `<p class="gutenberg-author">${escapeHtml(authors)}</p>` : ""}
      ${localMeta?.note ? `<p class="gutenberg-note">${escapeHtml(localMeta.note)}</p>` : ""}
      ${
        subjects.length
          ? `<ul class="gutenberg-subjects">${subjects
              .map((s) => `<li>${escapeHtml(s)}</li>`)
              .join("")}</ul>`
          : ""
      }
      <div class="gutenberg-links">
        <a href="${escapeHtml(links.html)}" target="_blank" rel="noopener">在线阅读 HTML ↗</a>
        <a href="${escapeHtml(links.epub)}" target="_blank" rel="noopener">下载 EPUB ↗</a>
        <a href="${escapeHtml(links.text)}" target="_blank" rel="noopener">纯文本 TXT ↗</a>
        <a href="${escapeHtml(links.page)}" target="_blank" rel="noopener">Gutenberg 馆藏页 ↗</a>
      </div>`;
  }

  function renderReadingPanelHtml(card) {
    const excerptHtml = card.excerpt
      .split("\n")
      .map((para) =>
        para.trim()
          ? `<p>${escapeHtml(para)}</p>`
          : `<div class="reading-spacer" aria-hidden="true"></div>`,
      )
      .join("");

    const poetryBlock = card.poetryDb
      ? `<div class="reading-api-box" data-poetry-box data-poetry-author="${escapeHtml(card.poetryDb.author)}" data-poetry-title="${escapeHtml(card.poetryDb.title)}">
          <div class="reading-api-head">
            <span>${escapeHtml(card.poetryDb.label)}</span>
            <button type="button" class="inline-action" data-load-poetry>加载英文原诗</button>
          </div>
          <div class="reading-api-body" data-poetry-body></div>
        </div>`
      : "";

    const gutendexMeta = card.gutendex
      ? GUTENDEX_CATALOG[card.gutendex.id] || { id: card.gutendex.id }
      : null;
    const gutendexBlock = gutendexMeta
      ? `<div class="reading-api-box" data-gutendex-box data-gutendex-id="${escapeHtml(gutendexMeta.id)}">
          <div class="reading-api-head">
            <span>公版原著全文接入 · Project Gutenberg / Gutendex</span>
            <button type="button" class="inline-action" data-sync-gutendex>同步 Gutendex 实时信息</button>
          </div>
          <div class="reading-api-body" data-gutendex-body>
            ${renderGutenbergCardBody(
              {
                id: gutendexMeta.id,
                title: gutendexMeta.title || card.title,
                authors: gutendexMeta.author ? [{ name: gutendexMeta.author }] : [],
                languages: [gutendexMeta.lang || "en"],
                subjects: gutendexMeta.subjects || [],
                formats: {},
                source: "fallback",
              },
              gutendexMeta,
            )}
          </div>
        </div>`
      : "";

    const wikiTitle = inferWikiTitle(card);
    const wikiBlock = wikiTitle
      ? `<div class="reading-api-box" data-wiki-box data-wiki-title="${escapeHtml(wikiTitle)}" data-wiki-lang="zh">
          <div class="reading-api-head">
            <span>作家与背景百科 · Wikipedia</span>
            <button type="button" class="inline-action" data-load-wiki>查看「${escapeHtml(wikiTitle)}」百科导读</button>
          </div>
          <div class="reading-api-body" data-wiki-body></div>
        </div>`
      : "";

    return `
      <article class="reading-card" data-reading-card="${escapeHtml(card.id)}">
        <header class="reading-card-head">
          <div>
            <p class="reading-card-era">${escapeHtml(card.era)} · ${escapeHtml(card.author)}</p>
            <h4>${escapeHtml(card.title)}</h4>
          </div>
          <button type="button" class="reading-close" data-close-reading aria-label="收起选读卡">收起</button>
        </header>
        <div class="reading-card-excerpt ${card.type === "poem" ? "is-poem" : ""}">${excerptHtml}</div>
        <p class="reading-card-note">${escapeHtml(card.note)}</p>
        ${wikiBlock}
        ${poetryBlock}
        ${gutendexBlock}
      </article>`;
  }

  function renderReadingSectionHtml(courseId, chapterIndex) {
    const cards = getReadingsForChapter(courseId, chapterIndex);
    if (!cards.length) return "";
    return `
      <div class="reading-drawer" data-reading-drawer>
        <div class="reading-bar">
          <span class="reading-bar-label">作品选读卡</span>
          <div class="reading-chips">
            ${cards
              .map(
                (card) =>
                  `<button type="button" class="reading-chip" data-open-reading="${escapeHtml(card.id)}" aria-expanded="false">${escapeHtml(card.title)}${card.poetryDb ? ' <em class="chip-tag">英诗</em>' : ""}${card.gutendex ? ' <em class="chip-tag">原著</em>' : ""}</button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="reading-slot" data-reading-slot></div>
      </div>`;
  }

  async function openReadingInDrawer(drawer, readingId) {
    const card = READING_CARDS.find((c) => c.id === readingId);
    if (!card || !drawer) return;
    const slot = drawer.querySelector("[data-reading-slot]");
    const chips = [...drawer.querySelectorAll("[data-open-reading]")];
    const targetChip = chips.find((c) => c.dataset.openReading === readingId);
    const alreadyOpen =
      targetChip && targetChip.getAttribute("aria-expanded") === "true";

    chips.forEach((c) => c.setAttribute("aria-expanded", "false"));
    if (alreadyOpen) {
      slot.innerHTML = "";
      return;
    }

    if (targetChip) targetChip.setAttribute("aria-expanded", "true");
    slot.innerHTML = renderReadingPanelHtml(card);

    // 若绑定了 PoetryDB，展开选读卡时自动拉取英文原诗
    const poetryBox = slot.querySelector("[data-poetry-box]");
    if (poetryBox) {
      loadPoetryIntoBox(poetryBox);
    }
  }

  async function loadPoetryIntoBox(box) {
    const author = box.dataset.poetryAuthor;
    const title = box.dataset.poetryTitle;
    const body = box.querySelector("[data-poetry-body]");
    const btn = box.querySelector("[data-load-poetry]");
    if (!author || !title || !body) return;

    if (btn) btn.disabled = true;
    body.innerHTML = `<p class="api-status">正在从 PoetryDB 获取原诗…</p>`;
    try {
      const poem = await fetchPoetryByAuthorTitle(author, title);
      body.innerHTML = renderPoemBlock(
        poem.lines || [],
        `${poem.title} · ${poem.author}（共 ${poem.linecount || poem.lines?.length || 0} 行）`,
      );
      if (btn) {
        btn.textContent = "已加载原文";
      }
    } catch (err) {
      body.innerHTML = `<p class="api-status is-error">英文原诗暂未加载成功（${escapeHtml(err.message)}），可点击右侧按钮重试。</p>`;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "重试加载";
      }
    }
  }

  async function syncGutendexIntoBox(box) {
    const id = Number(box.dataset.gutendexId);
    const body = box.querySelector("[data-gutendex-body]");
    const btn = box.querySelector("[data-sync-gutendex]");
    if (!id || !body) return;

    if (btn) {
      btn.disabled = true;
      btn.textContent = "同步中…";
    }
    try {
      const book = await fetchGutendexBook(id);
      const localMeta = GUTENDEX_CATALOG[id] || null;
      body.innerHTML = renderGutenbergCardBody(book, localMeta);
      if (btn) {
        btn.textContent =
          book.source === "fallback" ? "使用本地校验书目" : "已同步 Gutendex";
      }
    } catch {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "重试同步";
      }
    }
  }

  function bindReadingDrawers(root) {
    if (!root || root.dataset.readingBound === "true") return;
    root.dataset.readingBound = "true";

    root.addEventListener("click", (event) => {
      const openBtn = event.target.closest("[data-open-reading]");
      if (openBtn) {
        const drawer = openBtn.closest("[data-reading-drawer]");
        openReadingInDrawer(drawer, openBtn.dataset.openReading);
        return;
      }

      const closeBtn = event.target.closest("[data-close-reading]");
      if (closeBtn) {
        const drawer = closeBtn.closest("[data-reading-drawer]");
        if (!drawer) return;
        drawer
          .querySelectorAll("[data-open-reading]")
          .forEach((c) => c.setAttribute("aria-expanded", "false"));
        const slot = drawer.querySelector("[data-reading-slot]");
        if (slot) slot.innerHTML = "";
        return;
      }

      const poetryBtn = event.target.closest("[data-load-poetry]");
      if (poetryBtn) {
        const box = poetryBtn.closest("[data-poetry-box]");
        if (box) loadPoetryIntoBox(box);
        return;
      }

      const gutendexBtn = event.target.closest("[data-sync-gutendex]");
      if (gutendexBtn) {
        const box = gutendexBtn.closest("[data-gutendex-box]");
        if (box) syncGutendexIntoBox(box);
        return;
      }

      const wikiBtn = event.target.closest("[data-load-wiki]");
      if (wikiBtn) {
        const box = wikiBtn.closest("[data-wiki-box]");
        if (box) loadWikiIntoBox(box);
      }
    });
  }

  async function loadWikiIntoBox(box) {
    const title = box.dataset.wikiTitle;
    const lang = box.dataset.wikiLang || "zh";
    const body = box.querySelector("[data-wiki-body]");
    const btn = box.querySelector("[data-load-wiki]");
    if (!title || !body) return;

    if (btn) btn.disabled = true;
    body.innerHTML = `<p class="api-status">正在查询「${escapeHtml(title)}」百科导读…</p>`;
    try {
      const entry = await fetchWikiSummary(title, lang);
      body.innerHTML = renderWikiCardHtml(entry);
      if (btn) btn.textContent = "已加载百科";
    } catch (err) {
      body.innerHTML = `<p class="api-status is-error">${escapeHtml(err.message)}</p>`;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "重试百科导读";
      }
    }
  }

  // ---- Interactive PoetryDB Explorer (for world & 204) ----
  function initPoetryExplorer(container) {
    if (!container) return;
    const state = {
      poet: POETRY_PRESET_POETS[2].name, // Shelley default
      titles: [],
      activeTitle: "Ode to the West Wind",
      query: "",
    };

    container.innerHTML = `
      <div class="api-explorer" data-poetry-explorer>
        <p class="api-explorer-intro">接入 <strong>PoetryDB</strong> 公共诗库，支持按文学史常考英美诗人选读完整原诗，或输入英文诗题关键词直接检索。</p>
        <div class="api-controls">
          <div class="year-grid" role="group" aria-label="选择诗人">
            ${POETRY_PRESET_POETS.map(
              (p) =>
                `<button type="button" class="year-chip" data-poet="${escapeHtml(p.name)}" aria-pressed="${p.name === state.poet}">${escapeHtml(p.label)}</button>`,
            ).join("")}
          </div>
          <form class="api-search-form" data-poetry-search-form>
            <label class="sr-only" for="poetry-search-input">搜索英文诗题</label>
            <input id="poetry-search-input" type="search" placeholder="输入英文诗题关键词，如 sonnet / autumn / cloud" data-poetry-search-input />
            <button type="submit" class="batch-toggle">检索诗歌</button>
          </form>
        </div>
        <div class="poetry-workspace">
          <div class="poetry-title-list" data-poetry-list><p class="api-status">正在载入诗目…</p></div>
          <div class="poetry-reader" data-poetry-reader><p class="api-status">选择左侧诗题展开全文。</p></div>
        </div>
      </div>`;

    const listEl = container.querySelector("[data-poetry-list]");
    const readerEl = container.querySelector("[data-poetry-reader]");

    async function loadPoem(author, title) {
      state.activeTitle = title;
      listEl.querySelectorAll("[data-poem-pick]").forEach((btn) => {
        btn.setAttribute(
          "aria-pressed",
          String(btn.dataset.poemTitle === title),
        );
      });
      readerEl.innerHTML = `<p class="api-status">正在读取《${escapeHtml(title)}》…</p>`;
      try {
        const poem = await fetchPoetryByAuthorTitle(author, title);
        readerEl.innerHTML = renderPoemBlock(
          poem.lines || [],
          `${poem.title} · ${poem.author}（${poem.linecount || poem.lines?.length || 0} lines）`,
        );
      } catch (err) {
        readerEl.innerHTML = `<p class="api-status is-error">诗歌读取失败：${escapeHtml(err.message)}</p>`;
      }
    }

    async function loadPoet(poetName) {
      state.poet = poetName;
      container.querySelectorAll("[data-poet]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.poet === poetName));
      });
      listEl.innerHTML = `<p class="api-status">正在获取 ${escapeHtml(poetName)} 诗目…</p>`;
      try {
        const list = await fetchPoetryTitlesByAuthor(poetName);
        // 优先保留行数在 8~80 行内适合课程精读的诗作并限制展示数量
        const sorted = [...list]
          .filter((x) => x.title)
          .sort((a, b) => {
            const la = Number(a.linecount) || 999;
            const lb = Number(b.linecount) || 999;
            const prefA = la >= 8 && la <= 80 ? 0 : 1;
            const prefB = lb >= 8 && lb <= 80 ? 0 : 1;
            return prefA - prefB || la - lb;
          })
          .slice(0, 14);
        state.titles = sorted;
        if (!sorted.length) {
          listEl.innerHTML = `<p class="api-status">暂无可显示诗目。</p>`;
          return;
        }
        const preferred =
          sorted.find((x) => x.title === state.activeTitle) || sorted[0];
        listEl.innerHTML = `<ul class="poetry-picks">${sorted
          .map(
            (item) =>
              `<li><button type="button" class="poetry-pick-btn" data-poem-pick data-poem-author="${escapeHtml(poetName)}" data-poem-title="${escapeHtml(item.title)}" aria-pressed="${item.title === preferred.title}"><span lang="en">${escapeHtml(item.title)}</span><small>${escapeHtml(item.linecount || "?")} 行</small></button></li>`,
          )
          .join("")}</ul>`;
        loadPoem(poetName, preferred.title);
      } catch (err) {
        listEl.innerHTML = `<p class="api-status is-error">诗目获取失败：${escapeHtml(err.message)}</p>`;
      }
    }

    container.addEventListener("click", (event) => {
      const poetBtn = event.target.closest("[data-poet]");
      if (poetBtn) {
        state.activeTitle = "";
        loadPoet(poetBtn.dataset.poet);
        return;
      }
      const pickBtn = event.target.closest("[data-poem-pick]");
      if (pickBtn) {
        loadPoem(pickBtn.dataset.poemAuthor, pickBtn.dataset.poemTitle);
      }
    });

    const form = container.querySelector("[data-poetry-search-form]");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const input = container.querySelector("[data-poetry-search-input]");
      const kw = input.value.trim();
      if (!kw) return;
      container
        .querySelectorAll("[data-poet]")
        .forEach((btn) => btn.setAttribute("aria-pressed", "false"));
      listEl.innerHTML = `<p class="api-status">正在检索 “${escapeHtml(kw)}”…</p>`;
      try {
        const results = await searchPoetryByTitle(kw);
        if (!results.length) {
          listEl.innerHTML = `<p class="api-status">PoetryDB 中未找到标题包含 “${escapeHtml(kw)}” 的英文诗。</p>`;
          readerEl.innerHTML = "";
          return;
        }
        listEl.innerHTML = `<ul class="poetry-picks">${results
          .map(
            (item, idx) =>
              `<li><button type="button" class="poetry-pick-btn" data-poem-pick data-poem-author="${escapeHtml(item.author)}" data-poem-title="${escapeHtml(item.title)}" aria-pressed="${idx === 0}"><span lang="en">${escapeHtml(item.title)}</span><small>${escapeHtml(item.author)} · ${escapeHtml(item.linecount || item.lines?.length || "?")} 行</small></button></li>`,
          )
          .join("")}</ul>`;
        const first = results[0];
        readerEl.innerHTML = renderPoemBlock(
          first.lines || [],
          `${first.title} · ${first.author}（${first.linecount || first.lines?.length || 0} lines）`,
        );
      } catch (err) {
        listEl.innerHTML = `<p class="api-status is-error">检索失败：${escapeHtml(err.message)}</p>`;
      }
    });

    loadPoet(state.poet);
  }

  // ---- Interactive Gutendex Explorer (for world) ----
  function initGutendexExplorer(container) {
    if (!container) return;
    const curatedIds = [6130, 1001, 1524, 996, 2027, 829, 19942, 2678, 14591, 1399, 5200, 1260, 7169];

    container.innerHTML = `
      <div class="api-explorer" data-gutendex-explorer>
        <p class="api-explorer-intro">接入 <strong>Gutendex（古登堡计划 API）</strong>。默认提供《外国文学史》必读书目的已核验直读入口，也可实时搜索公有领域原著的在线 HTML / EPUB / 纯文本链接。</p>
        <div class="api-controls">
          <div class="year-grid" role="group" aria-label="原典书目分类">
            ${GUTENDEX_PRESETS.map(
              (preset, idx) =>
                `<button type="button" class="year-chip" data-guten-preset="${idx}" aria-pressed="${idx === 0}">${escapeHtml(preset.label)}</button>`,
            ).join("")}
          </div>
          <form class="api-search-form" data-guten-search-form>
            <label class="sr-only" for="guten-search-input">搜索古登堡计划原著</label>
            <input id="guten-search-input" type="search" placeholder="输入英文作家或书名，如 Kafka / Jane Austen / Iliad" data-guten-search-input />
            <button type="submit" class="batch-toggle">检索原著</button>
          </form>
        </div>
        <div class="gutenberg-grid" data-guten-grid></div>
      </div>`;

    const gridEl = container.querySelector("[data-guten-grid]");

    function renderCurated() {
      gridEl.innerHTML = curatedIds
        .map((id) => {
          const item = GUTENDEX_CATALOG[id];
          return `<article class="gutenberg-item">${renderGutenbergCardBody(
            {
              id: item.id,
              title: item.title,
              authors: [{ name: `${item.author} (${item.years})` }],
              languages: [item.lang],
              subjects: item.subjects,
              formats: {},
              source: "fallback",
            },
            item,
          )}</article>`;
        })
        .join("");
    }

    async function runSearch(query) {
      gridEl.innerHTML = `<p class="api-status">正在请求 Gutendex 检索 “${escapeHtml(query)}”…</p>`;
      try {
        const { books, source } = await searchGutendexBooks(query);
        if (!books.length) {
          gridEl.innerHTML = `<p class="api-status">未在 Gutendex 检索到与 “${escapeHtml(query)}” 匹配的公版书目。</p>`;
          return;
        }
        gridEl.innerHTML = books
          .map(
            (book) =>
              `<article class="gutenberg-item">${renderGutenbergCardBody(
                { ...book, source },
                GUTENDEX_CATALOG[book.id] || null,
              )}</article>`,
          )
          .join("");
      } catch {
        // 若 Gutendex 公共节点响应超时，提示并支持切回精选书单
        gridEl.innerHTML = `<div class="api-status is-error">Gutendex 公共节点当前响应超时或不可达。你可以先浏览下方本地校验的课程公版书单，或稍后重试。<p style="margin-top:8px"><button type="button" class="inline-action" data-guten-preset="0">显示课程精选书单 →</button></p></div>`;
      }
    }

    container.addEventListener("click", (event) => {
      const presetBtn = event.target.closest("[data-guten-preset]");
      if (!presetBtn) return;
      const idx = Number(presetBtn.dataset.gutenPreset);
      const preset = GUTENDEX_PRESETS[idx];
      if (!preset) return;
      container
        .querySelectorAll("[data-guten-preset]")
        .forEach((btn) =>
          btn.setAttribute("aria-pressed", String(btn === presetBtn)),
        );
      if (preset.mode === "curated") renderCurated();
      else runSearch(preset.query);
    });

    container
      .querySelector("[data-guten-search-form]")
      .addEventListener("submit", (event) => {
        event.preventDefault();
        const kw = container
          .querySelector("[data-guten-search-input]")
          .value.trim();
        if (!kw) return;
        container
          .querySelectorAll("[data-guten-preset]")
          .forEach((btn) => btn.setAttribute("aria-pressed", "false"));
        runSearch(kw);
      });

    renderCurated();
  }

  function initWikiExplorer(container, courseId) {
    if (!container) return;
    const presets = WIKI_PRESETS_BY_COURSE[courseId] || [
      "中国文学",
      "文艺理论",
    ];
    let currentLang = "zh";

    container.innerHTML = `
      <div class="wiki-explorer" data-wiki-explorer>
        <div class="wiki-explorer-head">
          <h3>作家与流派百科导读 · Wikipedia</h3>
          <div class="segmented wiki-lang-toggle" role="group" aria-label="百科语种">
            <button type="button" data-wiki-lang-btn="zh" aria-pressed="true">中文</button>
            <button type="button" data-wiki-lang-btn="en" aria-pressed="false">EN</button>
          </div>
        </div>
        <p class="api-explorer-intro">点击常用作家或流派词条，或输入文学名词实时获取导读摘要与肖像（部署于 Vercel 时通过 <code>/api/wiki</code> 海外节点中转）。</p>
        <div class="api-controls">
          <div class="year-grid" role="group" aria-label="本课常见百科词条">
            ${presets
              .map(
                (term) =>
                  `<button type="button" class="year-chip" data-wiki-preset="${escapeHtml(term)}" aria-pressed="false">${escapeHtml(term)}</button>`,
              )
              .join("")}
          </div>
          <form class="api-search-form" data-wiki-search-form>
            <label class="sr-only" for="wiki-search-input">搜索文学维基百科词条</label>
            <input id="wiki-search-input" type="search" placeholder="输入作家、流派或文论词条，如 王维 / 浪漫主义 / Hamlet" data-wiki-search-input />
            <button type="submit" class="batch-toggle">查阅词条</button>
          </form>
        </div>
        <div class="wiki-result-slot" data-wiki-result-slot></div>
      </div>`;

    const slot = container.querySelector("[data-wiki-result-slot]");

    async function lookup(title) {
      slot.innerHTML = `<p class="api-status">正在查询「${escapeHtml(title)}」…</p>`;
      try {
        const entry = await fetchWikiSummary(title, currentLang);
        slot.innerHTML = renderWikiCardHtml(entry);
      } catch (err) {
        slot.innerHTML = `<p class="api-status is-error">${escapeHtml(err.message)}</p>`;
      }
    }

    container.addEventListener("click", (event) => {
      const langBtn = event.target.closest("[data-wiki-lang-btn]");
      if (langBtn) {
        currentLang = langBtn.dataset.wikiLangBtn;
        container.querySelectorAll("[data-wiki-lang-btn]").forEach((b) => {
          b.setAttribute("aria-pressed", String(b === langBtn));
        });
        return;
      }
      const presetBtn = event.target.closest("[data-wiki-preset]");
      if (presetBtn) {
        container.querySelectorAll("[data-wiki-preset]").forEach((b) => {
          b.setAttribute("aria-pressed", String(b === presetBtn));
        });
        lookup(presetBtn.dataset.wikiPreset);
      }
    });

    container
      .querySelector("[data-wiki-search-form]")
      .addEventListener("submit", (event) => {
        event.preventDefault();
        const kw = container
          .querySelector("[data-wiki-search-input]")
          .value.trim();
        if (!kw) return;
        container
          .querySelectorAll("[data-wiki-preset]")
          .forEach((b) => b.setAttribute("aria-pressed", "false"));
        lookup(kw);
      });
  }

  function initLeornianReadings(routeInfo) {
    const root = document.querySelector("main");
    if (!root) return;
    bindReadingDrawers(root);
    warmWikiProxy();

    const poetryMount = root.querySelector("[data-poetry-explorer-mount]");
    if (poetryMount) initPoetryExplorer(poetryMount);

    const gutenMount = root.querySelector("[data-gutendex-explorer-mount]");
    if (gutenMount) initGutendexExplorer(gutenMount);

    const wikiMount = root.querySelector("[data-wiki-explorer-mount]");
    if (wikiMount) {
      initWikiExplorer(wikiMount, wikiMount.dataset.wikiExplorerMount);
    }
  }

  window.READING_CARDS = READING_CARDS;
  window.getReadingsForChapter = getReadingsForChapter;
  window.renderReadingSectionHtml = renderReadingSectionHtml;
  window.openReadingInDrawer = openReadingInDrawer;
  window.initLeornianReadings = initLeornianReadings;
})();
