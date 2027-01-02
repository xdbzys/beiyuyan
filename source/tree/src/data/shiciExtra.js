// 背文雁 —— 高中文言文「120 必考实词」补充库（纯数据，无依赖）
// 字段口径与 wordBank.js 一致：id/char/pinyin/category/pos/summary/examPoint/senses[]/gaokaoHints[]，
// 确有词类活用 / 古今异义时补 flexUsage / ancientModern，否则不写。
// 本文件仅承载实词；虚词库仍在 wordBank.js。

export const shiciExtra = [
  {
    id: 'bi', char: '鄙', pinyin: 'bǐ', category: '实词', pos: '名词/形容词/动词',
    summary: '边邑、边远地方；浅陋、见识短；轻视、看不起。',
    examPoint: '考点：① 名词，边邑、边远之地（「蜀之鄙」）；② 形容词，浅陋、目光短浅（「肉食者鄙」）；③ 动词，轻视（「孔子鄙其小器」）；④ 意动用法「以……为鄙」，把边远之地当作边邑（「越国以鄙远」）。高考常考「鄙」的形容词义与意动。',
    senses: [
      { id: 'bi-s1', gloss: '名词，边邑、边远的地方', modern: '边远地区 / 边邑', scene: '指远离国都的边地。', usageHint: '「鄙」本义为边邑，引申为边远。', examples: [
        { text: '蜀之鄙有二僧，其一贫，其一富。', source: '《为学》', author: '彭端淑', era: '清', context: '以蜀地边远二僧作比。', translation: '四川的边远地区有两个和尚，其中一个贫穷，一个富有。', wordTranslation: '鄙，边远的地方' },
        { text: '越国以鄙远，君知其难也。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '烛之武论晋灭郑后必欲西扩。', translation: '越过晋国把远方的郑国当作边邑，您知道那是很难的。', wordTranslation: '鄙，把……当作边邑（意动）' }
      ] },
      { id: 'bi-s2', gloss: '形容词，浅陋、见识短浅', modern: '浅陋 / 见识短', scene: '多形容人的见识、地位。', usageHint: '「肉食者鄙」指居高位者目光短浅。', examples: [
        { text: '肉食者鄙，未能远谋。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '曹刿论当权者目光短浅。', translation: '当权的人目光短浅，不能深谋远虑。', wordTranslation: '鄙，浅陋、见识短' },
        { text: '先帝不以臣卑鄙，猥自枉屈。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮自谦出身低微。', translation: '先帝不因为我身份低微、见识短浅，委屈地降低身份。', wordTranslation: '鄙，见识短浅（卑鄙=身份低微、见识短浅）' }
      ] },
      { id: 'bi-s3', gloss: '动词，轻视、看不起', modern: '轻视 / 看不起', scene: '后接人作宾语。', usageHint: '「鄙」作谓语带宾语多为「轻视」。', examples: [
        { text: '孔子鄙其小器。', source: '《训俭示康》', author: '司马光', era: '北宋', context: '孔子评管仲器量狭小。', translation: '孔子轻视他器量狭小。', wordTranslation: '鄙，轻视' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「越国以鄙远」的「鄙」为意动，译「把……当作边邑」，是翻译题高频采分点。', ref: '高考·文言实词' }
    ],
    flexUsage: { has: true, items: [
      { type: '意动用法', text: '越国以鄙远。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', explanation: '「鄙」名词意动，把远方的郑国当作边邑。' }
    ] },
    ancientModern: { has: true, items: [
      { ancient: '卑鄙：身份低微、见识短浅', modern: '卑鄙：品行恶劣', text: '先帝不以臣卑鄙。', source: '《出师表》', author: '诸葛亮', explanation: '古今异义，今指品德恶劣，古为中性自谦。' }
    ] }
  },

  {
    id: 'bing2', char: '病', pinyin: 'bìng', category: '实词', pos: '名词/动词/形容词',
    summary: '疾病；患病；困苦、疲惫；担心、责备；重。',
    examPoint: '考点：① 名词，疾病（「君之病在肌肤」）；② 动词，患病；③ 形容词，困苦不堪（「久已病矣」）；④ 动词，担心、忧虑（「君子病无能焉」）；⑤ 形容词，疲惫（「今日病矣」）。高考重「困苦」「担心」两个引申义。',
    senses: [
      { id: 'bing2-s1', gloss: '名词，疾病；动词，患病', modern: '病 / 生病', scene: '本义。', usageHint: '「病」与「疾」义近，「病」多指重病。', examples: [
        { text: '君之病在肌肤，不治将益深。', source: '《扁鹊见蔡桓公》', author: '韩非', era: '先秦', context: '扁鹊屡劝桓公治病。', translation: '您的病在肌肤里，不治将会更加严重。', wordTranslation: '病，疾病' },
        { text: '相如每朝时，常称病。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如避让廉颇。', translation: '蔺相如每逢上朝时，常常声称有病。', wordTranslation: '病，生病' }
      ] },
      { id: 'bing2-s2', gloss: '形容词，困苦不堪；疲惫', modern: '困苦 / 疲惫', scene: '形容处境或身体状态。', usageHint: '「久已病矣」指困苦到极点。', examples: [
        { text: '向吾不为斯役，则久已病矣。', source: '《捕蛇者说》', author: '柳宗元', era: '唐', context: '蒋氏自述捕蛇虽险却免于困苦。', translation: '从前我要是不干这差事，早就困苦不堪了。', wordTranslation: '病，困苦不堪' },
        { text: '今日病矣，予助苗长矣。', source: '《孟子·公孙丑上》', author: '孟轲', era: '先秦', context: '揠苗助长寓言。', translation: '今天我累坏了，我帮助禾苗长高了。', wordTranslation: '病，疲惫' }
      ] },
      { id: 'bing2-s3', gloss: '动词，担心、忧虑；责备', modern: '担心 / 责备', scene: '后接所忧之事。', usageHint: '「病无能」即担心没有才能。', examples: [
        { text: '君子病无能焉，不病人之不己知也。', source: '《论语·卫灵公》', author: '孔子及弟子', era: '先秦', context: '孔子论君子当自责。', translation: '君子只担心自己没有才能，不担心别人不了解自己。', wordTranslation: '病，担心' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「病」由「疾病」引申为「困苦」「担心」，翻译时须据语境选义，不可一律译「生病」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'cha', char: '察', pinyin: 'chá', category: '实词', pos: '动词',
    summary: '观察、仔细看；明察、考察；推举、选拔。',
    examPoint: '考点：① 动词，观察、看（「俯察品类之盛」）；② 动词，考察、明察（「察邻国之政」）；③ 动词，推举、选拔（「察臣孝廉」，汉代察举制）。高考重「考察」与「推举」两义。',
    senses: [
      { id: 'cha-s1', gloss: '动词，观察、仔细看', modern: '观察 / 看', scene: '后接所看之物。', usageHint: '「察」本义为细看。', examples: [
        { text: '仰观宇宙之大，俯察品类之盛。', source: '《兰亭集序》', author: '王羲之', era: '东晋', context: '兰亭集会极目游观。', translation: '抬头观望宇宙的广大，低头细看万物的繁盛。', wordTranslation: '察，观察' }
      ] },
      { id: 'cha-s2', gloss: '动词，考察、明察', modern: '考察 / 明察', scene: '后接政事、情理。', usageHint: '「察邻国之政」即考察邻国政事。', examples: [
        { text: '察邻国之政，无如寡人之用心者。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '梁惠王自夸治国用心。', translation: '考察邻国的政事，没有像我这样尽心的。', wordTranslation: '察，考察' }
      ] },
      { id: 'cha-s3', gloss: '动词，推举、选拔', modern: '推举 / 选拔', scene: '汉代察举制用语。', usageHint: '「察臣孝廉」即推举我为孝廉。', examples: [
        { text: '前太守臣逵察臣孝廉，后刺史臣荣举臣秀才。', source: '《陈情表》', author: '李密', era: '西晋', context: '李密陈说曾被举荐。', translation: '先前太守逵推举我为孝廉，后来刺史荣又推举我为秀才。', wordTranslation: '察，推举（与「举」互文）' }
      ] }
    ],
    gaokaoHints: [
      { type: '文言文资料', text: '「察」在汉代指「察举」，与「举」同义连用，翻译为「推举、选拔」。', ref: '《陈情表》注' }
    ]
  },

  {
    id: 'chao', char: '朝', pinyin: 'zhāo / cháo', category: '实词', pos: '名词/动词',
    summary: '早晨（zhāo）；朝见、朝拜；朝廷。',
    examPoint: '考点：① 名词，早晨（读 zhāo，「朝服衣冠」）；② 动词，朝见、朝拜（「相如每朝时」）；③ 名词，朝廷（「入朝见威王」）。「朝」为多音多义字，须据义定音。',
    senses: [
      { id: 'chao-s1', gloss: '名词，早晨（zhāo）', modern: '早晨', scene: '表时间。', usageHint: '读 zhāo。', examples: [
        { text: '朝服衣冠，窥镜，谓其妻曰……', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '邹忌晨起照镜。', translation: '早晨穿好衣服戴上帽子，照着镜子，对他的妻子说……', wordTranslation: '朝，早晨' }
      ] },
      { id: 'chao-s2', gloss: '动词，朝见、朝拜', modern: '朝见 / 朝拜', scene: '臣下见君或诸侯相见。', usageHint: '读 cháo。', examples: [
        { text: '相如每朝时，常称病，不欲与廉颇争列。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如避让廉颇。', translation: '蔺相如每逢上朝时，常常声称有病，不愿与廉颇争位次。', wordTranslation: '朝，上朝、朝见' }
      ] },
      { id: 'chao-s3', gloss: '名词，朝廷', modern: '朝廷', scene: '指君主听政之处。', usageHint: '读 cháo。', examples: [
        { text: '于是入朝见威王。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '邹忌入朝进谏。', translation: '于是（邹忌）进入朝廷拜见齐威王。', wordTranslation: '朝，朝廷' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「朝」多音多义：zhāo 早晨、cháo 朝见/朝廷，文言翻译与断句常借读音辨义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ceng', char: '曾', pinyin: 'céng / zēng', category: '实词', pos: '副词',
    summary: '曾经（céng）；竟然、竟（céng）；通「增」，增加（zēng）。',
    examPoint: '考点：① 副词，曾经（「人道寄奴曾住」）；② 副词，竟然、竟（「曾不若孀妻弱子」）；③ 通「增」，增加（「曾益其所不能」）。「曾不」连用表「竟不」，是高频易错。',
    senses: [
      { id: 'ceng-s1', gloss: '副词，曾经', modern: '曾经', scene: '表过去的经历。', usageHint: '读 céng。', examples: [
        { text: '斜阳草树，寻常巷陌，人道寄奴曾住。', source: '《永遇乐·京口北固亭怀古》', author: '辛弃疾', era: '南宋', context: '怀古凭吊刘裕旧居。', translation: '斜阳照着草木，普通的街巷，人们说刘裕曾在这里住过。', wordTranslation: '曾，曾经' }
      ] },
      { id: 'ceng-s2', gloss: '副词，竟然、竟', modern: '竟然 / 竟', scene: '加强语气，多与「不」连用。', usageHint: '「曾不」=竟不。', examples: [
        { text: '以君之力，曾不能损魁父之丘。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '家人质疑愚公之力。', translation: '凭您的力量，竟不能削平魁父这座小山。', wordTranslation: '曾，竟、竟然' },
        { text: '曾不若孀妻弱子。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '智叟讥笑愚公。', translation: '竟比不上寡妇和小孩。', wordTranslation: '曾，竟' }
      ] },
      { id: 'ceng-s3', gloss: '通「增」，增加（zēng）', modern: '增加', scene: '通假用法。', usageHint: '「曾益」即「增益」。', examples: [
        { text: '所以动心忍性，曾益其所不能。', source: '《生于忧患，死于安乐》', author: '孟轲', era: '先秦', context: '论磨难使人增长才干。', translation: '用来使他的心惊动，使他的性格坚忍，增加他所不具备的才能。', wordTranslation: '曾，通「增」，增加' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「曾不」是固定搭配，译「竟然不」，常出现在翻译题中，易误译为「曾经不」。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '曾：通「增」，增加', modern: '曾：曾经', text: '曾益其所不能。', source: '《生于忧患，死于安乐》', author: '孟轲', explanation: '通假字，「曾」通「增」。' }
    ] }
  },

  {
    id: 'cheng', char: '乘', pinyin: 'chéng / shèng', category: '实词', pos: '动词/量词',
    summary: '乘坐、登上；趁着、凭借；量词，兵车（shèng）。',
    examPoint: '考点：① 动词，登上（「乘彼垝垣」）；② 动词，趁着、凭借（「因利乘便」）；③ 量词，古代四马一车为一乘（「万乘之势」）。「乘」读 shèng 作量词是易错点。',
    senses: [
      { id: 'cheng-s1', gloss: '动词，登上、乘坐', modern: '登上 / 乘坐', scene: '后接处所或车船。', usageHint: '读 chéng。', examples: [
        { text: '乘彼垝垣，以望复关。', source: '《氓》', author: '佚名', era: '先秦', context: '女子登墙远望恋人。', translation: '登上那堵残破的墙，来遥望复关。', wordTranslation: '乘，登上' }
      ] },
      { id: 'cheng-s2', gloss: '动词，趁着、凭借', modern: '趁着 / 凭借', scene: '后接时机、形势。', usageHint: '读 chéng。', examples: [
        { text: '因利乘便，宰割天下，分裂山河。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '写秦借势吞并天下。', translation: '趁着有利的形势，宰割天下，分裂山河。', wordTranslation: '乘，趁着' }
      ] },
      { id: 'cheng-s3', gloss: '量词，兵车（四马一车）', modern: '辆（兵车）', scene: '计兵车单位。', usageHint: '读 shèng。', examples: [
        { text: '然秦以区区之地，致万乘之势。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '写秦由小到大。', translation: '然而秦国凭借狭小的地盘，达到兵车万乘的国势。', wordTranslation: '乘，兵车（一乘四马）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「乘」作量词读 shèng，「万乘」指天子之兵车，是文言常识高频考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'cheng2', char: '诚', pinyin: 'chéng', category: '实词', pos: '副词/连词/名词',
    summary: '确实、的确；如果、果真；诚心。',
    examPoint: '考点：① 副词，确实、的确（「臣诚知不如徐公美」）；② 连词，如果、果真（「诚如是」）；③ 名词，诚心（「帝感其诚」）。「诚」作连词表假设是虚化用法。',
    senses: [
      { id: 'cheng2-s1', gloss: '副词，确实、的确', modern: '确实 / 的确', scene: '修饰谓语，表肯定。', usageHint: '常与「知」「恐」连用。', examples: [
        { text: '臣诚知不如徐公美。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '邹忌自省。', translation: '我确实知道自己不如徐公美。', wordTranslation: '诚，确实' },
        { text: '臣诚恐见欺于王而负赵。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如虑秦欺诈。', translation: '我确实担心被大王欺骗而辜负赵国。', wordTranslation: '诚，确实' }
      ] },
      { id: 'cheng2-s2', gloss: '连词，如果、果真', modern: '如果 / 果真', scene: '表假设。', usageHint: '「诚如是」即如果这样。', examples: [
        { text: '诚如是，则霸业可成，汉室可兴矣。', source: '《隆中对》', author: '陈寿', era: '西晋', context: '诸葛亮论兴复汉室之策。', translation: '果真这样，那么霸业可以成功，汉室可以复兴了。', wordTranslation: '诚，果真、如果' }
      ] },
      { id: 'cheng2-s3', gloss: '名词，诚心', modern: '诚心', scene: '作宾语。', usageHint: '「感其诚」即被他的诚心感动。', examples: [
        { text: '帝感其诚，命夸娥氏二子负二山。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '天帝被愚公感动。', translation: '天帝被他的诚心感动，命令夸娥氏的两个儿子背走了两座山。', wordTranslation: '诚，诚心' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「诚」表假设（如果、果真）与表肯定（确实）是两大高频用法，须据句意判别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'chu', char: '除', pinyin: 'chú', category: '实词', pos: '名词/动词',
    summary: '台阶；清除、去掉；授官、任命。',
    examPoint: '考点：① 名词，台阶（「扶辇下除」）；② 动词，清除、除掉（「攘除奸凶」）；③ 动词，授官、任命（「除臣洗马」）。「除」表授官是官职变动高频词。',
    senses: [
      { id: 'chu-s1', gloss: '名词，台阶', modern: '台阶', scene: '本义。', usageHint: '「下除」即走下台阶。', examples: [
        { text: '扶辇下除，触柱折辕。', source: '《苏武传》', author: '班固', era: '东汉', context: '写苏武被扣时的一次意外。', translation: '扶着皇帝的车下台阶，撞到柱子折断了车辕。', wordTranslation: '除，台阶' }
      ] },
      { id: 'chu-s2', gloss: '动词，清除、去掉', modern: '清除 / 除掉', scene: '后接所除之物。', usageHint: '「攘除」同义连用。', examples: [
        { text: '攘除奸凶，兴复汉室。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮表北伐之志。', translation: '铲除奸邪凶恶之人，复兴汉室。', wordTranslation: '除，清除、铲除' }
      ] },
      { id: 'chu-s3', gloss: '动词，授官、任命', modern: '任命 / 授职', scene: '官职变动用语。', usageHint: '「除臣洗马」即任命我为洗马。', examples: [
        { text: '寻蒙国恩，除臣洗马。', source: '《陈情表》', author: '李密', era: '西晋', context: '李密陈说受朝廷任命。', translation: '不久又蒙受国家恩命，任命我为太子洗马。', wordTranslation: '除，授官、任命' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「除」表授官（任命）属官职变动词，与「拜/授/迁/徙/擢/黜」同类，是文言常识高频点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ci', char: '辞', pinyin: 'cí', category: '实词', pos: '名词/动词',
    summary: '言辞、文辞；推辞、拒绝；告别；借口。',
    examPoint: '考点：① 名词，言辞、文辞（「奉辞伐罪」）；② 动词，推辞、拒绝（「卮酒安足辞」）；③ 动词，告别（「未辞也」）；④ 名词，借口（「何患无辞」）。「辞」的多义须据搭配判定。',
    senses: [
      { id: 'ci-s1', gloss: '名词，言辞、文辞；命令', modern: '言辞 / 文辞', scene: '指言语文字。', usageHint: '「奉辞」即奉命令。', examples: [
        { text: '近者奉辞伐罪，旌麾南指。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '曹操致孙权书自陈出兵。', translation: '近来我奉朝廷命令讨伐有罪之人，军旗向南一指。', wordTranslation: '辞，命令、言辞' }
      ] },
      { id: 'ci-s2', gloss: '动词，推辞、拒绝', modern: '推辞 / 拒绝', scene: '后接所辞之事。', usageHint: '「不辞」即不推辞。', examples: [
        { text: '臣死且不避，卮酒安足辞！', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '樊哙豪饮。', translation: '我连死都不躲避，一杯酒哪里值得推辞！', wordTranslation: '辞，推辞' }
      ] },
      { id: 'ci-s3', gloss: '动词，告别', modern: '告别 / 辞别', scene: '辞别某人。', usageHint: '「未辞」即没有告辞。', examples: [
        { text: '今者出，未辞也，为之奈何？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦欲离席。', translation: '现在出来，没有告辞，这该怎么办？', wordTranslation: '辞，告辞' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「辞」的「推辞」义在翻译题中高频，须与「言辞」「告别」区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'cong', char: '从', pinyin: 'cóng / zòng', category: '实词', pos: '动词/介词/名词',
    summary: '跟随、随从；听从、顺从；由、自（介词）；堂房亲属。',
    examPoint: '考点：① 动词，跟随（「从百余骑」为使动「使……跟从」）；② 动词，听从（「从其计」）；③ 介词，由、自（「从此道」）；④ 名词，堂房亲属（「从弟」）。「从」的使动用法是易错点。',
    senses: [
      { id: 'cong-s1', gloss: '动词，跟随；使……跟从（使动）', modern: '跟随 / 带领', scene: '后接人或随从。', usageHint: '「从百余骑」是使动，带领百余骑。', examples: [
        { text: '沛公旦日从百余骑来见项王。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦赴鸿门谢罪。', translation: '沛公第二天带领一百多人马来拜见项王。', wordTranslation: '从，使……跟从，带领' }
      ] },
      { id: 'cong-s2', gloss: '动词，听从、顺从', modern: '听从', scene: '后接计策、意见。', usageHint: '「从其计」即听从他的计策。', examples: [
        { text: '臣从其计，大王亦幸赦臣。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如述完璧归赵经过。', translation: '我听从了他的计策，大王也侥幸宽恕了我。', wordTranslation: '从，听从' }
      ] },
      { id: 'cong-s3', gloss: '介词，由、自', modern: '由 / 从', scene: '引出起点。', usageHint: '「从此道」即由这条路。', examples: [
        { text: '从此道至吾军，不过二十里耳。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦问归路远近。', translation: '由这条路到我们军营，不过二十里罢了。', wordTranslation: '从，由' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「从百余骑」的「从」是使动用法（使……跟从），译「带领」，是翻译题采分点。', ref: '高考·文言实词' }
    ],
    flexUsage: { has: true, items: [
      { type: '使动用法', text: '沛公旦日从百余骑来见项王。', source: '《鸿门宴》', author: '司马迁', era: '西汉', explanation: '「从」使动，使百余骑跟从，即带领。' }
    ] }
  },

  {
    id: 'dai', char: '殆', pinyin: 'dài', category: '实词', pos: '副词/形容词',
    summary: '大概、恐怕；危险；几乎、将近。',
    examPoint: '考点：① 副词，大概、恐怕（「殆与余同」）；② 形容词，危险（「百战不殆」）；③ 副词，几乎、将近（「殆尽」）。「殆」表推测与「几乎」是高频。',
    senses: [
      { id: 'dai-s1', gloss: '副词，大概、恐怕', modern: '大概 / 恐怕', scene: '表推测。', usageHint: '常与「与……同」连用。', examples: [
        { text: '郦元之所见闻，殆与余同。', source: '《石钟山记》', author: '苏轼', era: '北宋', context: '苏轼考证石钟山得名。', translation: '郦道元所见到听到的，大概和我相同。', wordTranslation: '殆，大概' }
      ] },
      { id: 'dai-s2', gloss: '形容词，危险', modern: '危险', scene: '形容处境。', usageHint: '「百战不殆」即百战而不危险。', examples: [
        { text: '知彼知己，百战不殆。', source: '《孙子·谋攻》', author: '孙武', era: '先秦', context: '论知己知彼。', translation: '了解敌人也了解自己，百战都不会有危险。', wordTranslation: '殆，危险' }
      ] },
      { id: 'dai-s3', gloss: '副词，几乎、将近', modern: '几乎 / 将近', scene: '表接近某程度。', usageHint: '「殆尽」即几乎全尽。', examples: [
        { text: '且燕赵处秦革灭殆尽之际。', source: '《六国论》', author: '苏洵', era: '北宋', context: '论六国覆亡之势。', translation: '况且燕赵处在秦国把其他国家几乎消灭干净的时候。', wordTranslation: '殆，几乎' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「殆」有「危险」「大概」「几乎」三义，须据语境与搭配辨别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'dang', char: '当', pinyin: 'dāng / dàng', category: '实词', pos: '动词/副词',
    summary: '抵挡、抵御；掌管、担任；应当；判罪；恰当（dàng）。',
    examPoint: '考点：① 动词，抵挡（「当项王」）；② 动词，担任、掌管（「当侍东宫」）；③ 副词，应当（「当奖率三军」）；④ 动词，判罪、判处（「当死」）；⑤ 形容词，恰当（dàng）。「当」表判罪是易错点。',
    senses: [
      { id: 'dang-s1', gloss: '动词，抵挡、抵御', modern: '抵挡', scene: '后接对手。', usageHint: '读 dāng。', examples: [
        { text: '料大王士卒足以当项王乎？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良问刘邦能否敌项羽。', translation: '估计大王的军队足以抵挡项王吗？', wordTranslation: '当，抵挡' }
      ] },
      { id: 'dang-s2', gloss: '副词，应当；动词，担任', modern: '应当 / 担任', scene: '表理应或任职。', usageHint: '「当侍东宫」即担任太子侍从。', examples: [
        { text: '当奖率三军，北定中原。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮表北伐之志。', translation: '应当勉励率领全军，北上平定中原。', wordTranslation: '当，应当' },
        { text: '今当远离，临表涕零。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮将出征。', translation: '现在将要远离（陛下），面对这篇表章泪流满面。', wordTranslation: '当，将要、应当' }
      ] },
      { id: 'dang-s3', gloss: '动词，判罪、判处', modern: '判罪 / 判处', scene: '司法用语。', usageHint: '「当死」即判处死罪。', examples: [
        { text: '汉使张胜谋杀单于近臣，当死。', source: '《苏武传》', author: '班固', era: '东汉', context: '张胜谋反事发。', translation: '汉朝使者张胜谋杀单于的近臣，被判处死罪。', wordTranslation: '当，判处' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「当」表「判罪、判处」是法律语境专用义，翻译为「判处（……罪）」，易误译为「应当」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'du', char: '度', pinyin: 'dù / duó', category: '实词', pos: '名词/动词',
    summary: '尺度、标准；制度、法度；估计、揣度（duó）；量长短（duó）。',
    examPoint: '考点：① 名词，尺码、标准（「宁信度」）；② 动词，估计、揣度（读 duó，「度我至军中」）；③ 动词，量长短（「度长絜大」）。「度」作动词读 duó 是高频易错。',
    senses: [
      { id: 'du-s1', gloss: '名词，尺度、标准', modern: '尺码 / 标准', scene: '计量用语。', usageHint: '读 dù。', examples: [
        { text: '宁信度，无自信也。', source: '《郑人买履》', author: '韩非', era: '先秦', context: '郑人买鞋宁信尺码不信脚。', translation: '宁可相信尺码，也不相信自己的脚。', wordTranslation: '度，尺码' }
      ] },
      { id: 'du-s2', gloss: '动词，估计、揣度（duó）', modern: '估计 / 揣度', scene: '表推测。', usageHint: '读 duó。', examples: [
        { text: '度我至军中，公乃入。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良嘱咐刘邦。', translation: '估计我回到军营，您再进去。', wordTranslation: '度，估计' },
        { text: '相如度秦王虽斋，决负约不偿城。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如揣度秦王。', translation: '蔺相如估计秦王虽然斋戒，也一定会违背约定不给城池。', wordTranslation: '度，估计' }
      ] },
      { id: 'du-s3', gloss: '动词，量长短（duó）', modern: '量 / 比量', scene: '后接长短大小。', usageHint: '读 duó。', examples: [
        { text: '试使山东之国与陈涉度长絜大，比权量力。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '比较六国与陈涉的力量。', translation: '假使让崤山以东的国家与陈涉比量长短大小，比较权势力量。', wordTranslation: '度，量（长短）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「度」作动词读 duó，表「估计、揣度」，与名词「尺度」（dù）须区分读音与词性。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'fei', char: '非', pinyin: 'fēi', category: '实词', pos: '动词/副词',
    summary: '不是、不对；责怪、非难；不（副词）。',
    examPoint: '考点：① 动词，不是（「非我也，兵也」）；② 动词，责怪、非难（「非我也」的另一用法需据语境）；③ 副词，不（「臂非加长也」）。「非」表否定判断是判断句高频。',
    senses: [
      { id: 'fei-s1', gloss: '动词，不是（表否定判断）', modern: '不是', scene: '判断句否定式。', usageHint: '常与「也」呼应。', examples: [
        { text: '非我也，兵也。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '孟子论归罪于兵器之谬。', translation: '不是我（杀人），是兵器（杀的）。', wordTranslation: '非，不是' }
      ] },
      { id: 'fei-s2', gloss: '形容词/动词，错、不对；责怪', modern: '错 / 责怪', scene: '表是非或非难。', usageHint: '「昨非」即昨天错了。', examples: [
        { text: '实迷途其未远，觉今是而昨非。', source: '《归去来兮辞》', author: '陶渊明', era: '东晋', context: '陶渊明悔悟归隐。', translation: '确实走入迷途还不算远，已觉悟到今天是对的而昨天是错的。', wordTranslation: '非，错、不对' }
      ] },
      { id: 'fei-s3', gloss: '副词，不', modern: '不', scene: '修饰形容词/动词。', usageHint: '「非加长」即不加长。', examples: [
        { text: '登高而招，臂非加长也，而见者远。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论善假于物。', translation: '登上高处招手，手臂并没有加长，可是远处的人也能看见。', wordTranslation: '非，不' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「非」表否定判断（不是）是判断句的否定形式，翻译题常考。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'fu', char: '复', pinyin: 'fù', category: '实词', pos: '动词/副词',
    summary: '恢复；又、再；回答、禀报；返回。',
    examPoint: '考点：① 动词，恢复（「恢复」）；② 副词，又、再（「不敢复有株治」）；③ 动词，禀报、回答（「有复于王者」）；④ 动词，返回（「南征而不复」）。「复」作副词「再」是高频。',
    senses: [
      { id: 'fu-s1', gloss: '副词，又、再', modern: '又 / 再', scene: '表重复。', usageHint: '修饰动词。', examples: [
        { text: '不敢复有株治。', source: '《五人墓碑记》', author: '张溥', era: '明', context: '写阉党不敢再株连治罪。', translation: '不敢再有株连治罪的事。', wordTranslation: '复，再' }
      ] },
      { id: 'fu-s2', gloss: '动词，禀报、回答', modern: '禀报 / 回答', scene: '下对上陈说。', usageHint: '「复于王」即向王禀报。', examples: [
        { text: '有复于王者曰：「吾力足以举百钧……」', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '孟子设喻。', translation: '有人向大王禀报说：「我的力气足以举起百钧……」', wordTranslation: '复，禀报' }
      ] },
      { id: 'fu-s3', gloss: '动词，返回；恢复', modern: '返回 / 恢复', scene: '表回到原处或原状。', usageHint: '「不复」即不返回。', examples: [
        { text: '昭王南征而不复，寡人是问。', source: '《齐桓公伐楚》', author: '左丘明', era: '先秦', context: '齐桓公责楚。', translation: '周昭王南征而没有返回，我要追究这件事。', wordTranslation: '复，返回' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「复」作副词「再、又」与动词「返回、禀报」须据词性区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'fu2', char: '负', pinyin: 'fù', category: '实词', pos: '动词',
    summary: '背负；依仗、凭借；违背、辜负；失败。',
    examPoint: '考点：① 动词，背负（「负戴于道路」）；② 动词，依仗、凭借（「负其强」）；③ 动词，违背、辜负（「负约」「负赵」）；④ 动词，失败（「胜负之数」）。「负」的「依仗」「辜负」两义高频。',
    senses: [
      { id: 'fu2-s1', gloss: '动词，背负', modern: '背 / 背负', scene: '本义。', usageHint: '「负戴」即背驮头顶。', examples: [
        { text: '颁白者不负戴于道路矣。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '孟子描绘王道之世。', translation: '头发花白的老人就不会在路上背着或顶着东西了。', wordTranslation: '负，背负' }
      ] },
      { id: 'fu2-s2', gloss: '动词，依仗、凭借', modern: '依仗 / 凭借', scene: '后接优势。', usageHint: '「负其强」即依仗其强大。', examples: [
        { text: '秦贪，负其强，以空言求璧。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如论秦求璧。', translation: '秦国贪婪，依仗它的强大，用空话来求取和氏璧。', wordTranslation: '负，依仗' }
      ] },
      { id: 'fu2-s3', gloss: '动词，违背、辜负', modern: '违背 / 辜负', scene: '后接约定、恩义。', usageHint: '「负约」即违背约定。', examples: [
        { text: '相如度秦王虽斋，决负约不偿城。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如料秦失信。', translation: '蔺相如估计秦王虽然斋戒，也一定会违背约定不给城池。', wordTranslation: '负，违背' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「负」的「依仗」义（负其强）与「辜负」义（负赵）是高频考点，须据宾语判别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'gai', char: '盖', pinyin: 'gài / hé', category: '实词', pos: '名词/副词/连词',
    summary: '车盖、伞盖；大概（推测）；因为（表原因）；遮盖、超过。',
    examPoint: '考点：① 名词，车盖（「大如车盖」）；② 副词，大概（「盖余所至」）；③ 连词，因为（「盖失强援」）。「盖」位于句首多表推测或原因，是虚化高频。',
    senses: [
      { id: 'gai-s1', gloss: '名词，车盖、伞盖', modern: '车盖', scene: '本义，器物。', usageHint: '「车盖」即车篷。', examples: [
        { text: '日初出大如车盖，及日中则如盘盂。', source: '《两小儿辩日》', author: '列御寇', era: '先秦', context: '两小儿辩日之远近。', translation: '太阳刚出来时大得像车盖，到了中午就像盘子碗口那样小。', wordTranslation: '盖，车盖' }
      ] },
      { id: 'gai-s2', gloss: '副词，大概（表推测）', modern: '大概', scene: '句首表推测。', usageHint: '「盖」后多为判断。', examples: [
        { text: '盖余所至，比好游者尚不能十一。', source: '《游褒禅山记》', author: '王安石', era: '北宋', context: '王安石记游洞之憾。', translation: '大概我所到达的地方，比起那些喜欢游览的人来还不到十分之一。', wordTranslation: '盖，大概' }
      ] },
      { id: 'gai-s3', gloss: '连词，因为（表原因）', modern: '因为', scene: '句首引出原因。', usageHint: '「盖失强援」即因为失去强援。', examples: [
        { text: '盖失强援，不能独完。', source: '《六国论》', author: '苏洵', era: '北宋', context: '论六国灭亡原因。', translation: '因为失去了强大的援助，不能单独保全。', wordTranslation: '盖，因为' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「盖」句首表推测（大概）或原因（因为），是文言虚化高频，须据上下文判断。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'gu2', char: '顾', pinyin: 'gù', category: '实词', pos: '动词/副词',
    summary: '回头看；看望、拜访；顾念、考虑；只是、不过（副词）；难道、反而。',
    examPoint: '考点：① 动词，回头看（「顾野有麦场」）；② 动词，拜访（「三顾臣于草庐」）；③ 副词，只是、不过（「顾吾念之」）；④ 副词，难道、反而（「顾不如」）。「顾」作转折副词是高频。',
    senses: [
      { id: 'gu2-s1', gloss: '动词，回头看', modern: '回头看', scene: '本义。', usageHint: '「顾野」即回头看田野。', examples: [
        { text: '顾野有麦场，场主积薪其中。', source: '《狼》', author: '蒲松龄', era: '清', context: '屠户遇狼。', translation: '回头看见田野里有一个打麦场，场主人把柴草堆在里面。', wordTranslation: '顾，回头看' }
      ] },
      { id: 'gu2-s2', gloss: '动词，看望、拜访', modern: '拜访', scene: '后接人。', usageHint: '「三顾」即三次拜访。', examples: [
        { text: '先帝不以臣卑鄙，猥自枉屈，三顾臣于草庐之中。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮感念刘备知遇。', translation: '先帝不因为我身份低微，委屈地降低身份，三次到草庐来拜访我。', wordTranslation: '顾，拜访' }
      ] },
      { id: 'gu2-s3', gloss: '副词，只是、不过；难道', modern: '只是 / 难道', scene: '表轻微转折或反问。', usageHint: '「顾吾念之」即只是我想到。', examples: [
        { text: '顾吾念之，强秦之所以不敢加兵于赵者，徒以吾两人在也。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如论将相和不敌秦。', translation: '只是我考虑到，强大的秦国之所以不敢对赵国用兵，只因为有我们两人在。', wordTranslation: '顾，只是' },
        { text: '人之立志，顾不如蜀鄙之僧哉？', source: '《为学》', author: '彭端淑', era: '清', context: '反问立志之重要。', translation: '人们立志，难道还不如四川边远地区的那个和尚吗？', wordTranslation: '顾，难道、反而' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「顾」作副词表「只是、不过」或反问「难道」，是文言高频虚化用法。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'gu3', char: '固', pinyin: 'gù', category: '实词', pos: '形容词/动词/副词',
    summary: '坚固；使……巩固；本来；坚决、一定；固执。',
    examPoint: '考点：① 形容词，坚固（「固国」之固为使动）；② 动词使动，使……巩固（「固国不以山溪之险」）；③ 副词，本来（「固先乎吾」）；④ 副词，坚决（「固请」）；⑤ 形容词，固执（「汝心之固」）。「固」的使动与「本来」义高频。',
    senses: [
      { id: 'gu3-s1', gloss: '动词使动，使……巩固；形容词，坚固', modern: '巩固 / 坚固', scene: '用于国防、根基。', usageHint: '「固国」即使国家巩固。', examples: [
        { text: '固国不以山溪之险，威天下不以兵革之利。', source: '《得道多助，失道寡助》', author: '孟轲', era: '先秦', context: '孟子论得道之要。', translation: '巩固国防不能靠山河的险要，威慑天下不能靠武器的锐利。', wordTranslation: '固，使……巩固（使动）' }
      ] },
      { id: 'gu3-s2', gloss: '副词，本来', modern: '本来', scene: '表原本如此。', usageHint: '「固先乎吾」即本来就早于我。', examples: [
        { text: '生乎吾前，其闻道也固先乎吾，吾从而师之。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论从师标准。', translation: '出生在我之前的人，他懂得道理本来就早于我，我跟从他以他为师。', wordTranslation: '固，本来' }
      ] },
      { id: 'gu3-s3', gloss: '形容词，固执；副词，坚决', modern: '固执 / 坚决', scene: '形容心性执拗或态度坚决。', usageHint: '「固请」即坚决请求。', examples: [
        { text: '汝心之固，固不可彻。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '智叟讥愚公之愚。', translation: '你思想顽固，顽固到了不能通达事理的地步。', wordTranslation: '固，固执、顽固' },
        { text: '秦王恐其破璧，乃辞谢，固请。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '秦王怕蔺相如摔璧。', translation: '秦王怕他撞碎和氏璧，就婉言道歉，坚决请求（他不要这样做）。', wordTranslation: '固，坚决' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「固国不以山溪之险」的「固」是使动（使……巩固），是翻译题采分点。', ref: '高考·文言实词' }
    ],
    flexUsage: { has: true, items: [
      { type: '使动用法', text: '固国不以山溪之险。', source: '《得道多助，失道寡助》', author: '孟轲', era: '先秦', explanation: '「固」形容词使动，使国家巩固。' }
    ] }
  },

  {
    id: 'gui', char: '归', pinyin: 'guī', category: '实词', pos: '动词',
    summary: '返回；女子出嫁；归附；归还。',
    examPoint: '考点：① 动词，返回（「归去来兮」）；② 动词，女子出嫁（「吾妻来归」）；③ 动词，归附（「咸归附之」）；④ 动词，归还（「完璧归赵」）。「归」表「女子出嫁」是易错义。',
    senses: [
      { id: 'gui-s1', gloss: '动词，返回', modern: '回去 / 返回', scene: '本义。', usageHint: '「归去」即回去。', examples: [
        { text: '归去来兮，田园将芜胡不归？', source: '《归去来兮辞》', author: '陶渊明', era: '东晋', context: '陶渊明辞官归田。', translation: '回去吧，田园快要荒芜了，为什么还不回去？', wordTranslation: '归，回去' }
      ] },
      { id: 'gui-s2', gloss: '动词，女子出嫁', modern: '出嫁', scene: '古称女子嫁人为归。', usageHint: '「来归」即嫁到我家。', examples: [
        { text: '后五年，吾妻来归。', source: '《项脊轩志》', author: '归有光', era: '明', context: '归有光忆妻。', translation: '过了五年，我的妻子嫁到我家来。', wordTranslation: '归，女子出嫁' }
      ] },
      { id: 'gui-s3', gloss: '动词，归附；归还', modern: '归附 / 归还', scene: '表归向或归还。', usageHint: '「完璧归赵」即把璧归还赵国。', examples: [
        { text: '城不入，臣请完璧归赵。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如誓保和氏璧。', translation: '城池如果得不到，我请求把和氏璧完好地归还赵国。', wordTranslation: '归，归还' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「归」表「女子出嫁」是古义，今义已不用，属高频古今异义考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'guo', char: '国', pinyin: 'guó', category: '实词', pos: '名词',
    summary: '国家；国都、京城；诸侯国、封地。',
    examPoint: '考点：① 名词，国家（「固国」）；② 名词，国都、京城（「去国怀乡」）；③ 名词，诸侯国（「六国破灭」）。「国」在先秦多指诸侯国或国都。',
    senses: [
      { id: 'guo-s1', gloss: '名词，国都、京城', modern: '国都 / 京城', scene: '指都城。', usageHint: '「去国」即离开国都。', examples: [
        { text: '登斯楼也，则有去国怀乡，忧谗畏讥。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '写迁客骚人登楼之情。', translation: '登上这座楼，就会产生离开国都、怀念家乡，担心谗言、害怕讥讽的心情。', wordTranslation: '国，国都' }
      ] },
      { id: 'guo-s2', gloss: '名词，诸侯国；国家', modern: '国家 / 诸侯国', scene: '指邦国。', usageHint: '「六国」即六个诸侯国。', examples: [
        { text: '六国破灭，非兵不利，战不善，弊在赂秦。', source: '《六国论》', author: '苏洵', era: '北宋', context: '苏洵论六国灭亡之因。', translation: '六国灭亡，不是武器不锋利，仗打得不好，弊端在于贿赂秦国。', wordTranslation: '国，诸侯国' }
      ] }
    ],
    gaokaoHints: [
      { type: '文言文资料', text: '「国」在先秦多指诸侯国，亦可指国都；「去国怀乡」的「国」为京城。', ref: '《岳阳楼记》注' }
    ]
  },

  {
    id: 'guo2', char: '过', pinyin: 'guò', category: '实词', pos: '动词/名词',
    summary: '经过；超过；过错；责备；拜访。',
    examPoint: '考点：① 动词，经过（「宫车过也」）；② 动词，超过（「不过二十里」）；③ 名词/动词，过错、犯错（「人恒过」）；④ 动词，责备（「督过之」）。「过」表「责备」是易错义。',
    senses: [
      { id: 'guo2-s1', gloss: '动词，经过；超过', modern: '经过 / 超过', scene: '表空间或数量的越过。', usageHint: '「不过」即不超过。', examples: [
        { text: '雷霆乍惊，宫车过也。', source: '《阿房宫赋》', author: '杜牧', era: '唐', context: '写阿房宫车马之盛。', translation: '像雷霆突然震响，是宫车经过的声音。', wordTranslation: '过，经过' },
        { text: '从此道至吾军，不过二十里耳。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦问归路。', translation: '由这条路到我们军营，不超过二十里罢了。', wordTranslation: '过，超过' }
      ] },
      { id: 'guo2-s2', gloss: '名词/动词，过错、犯错', modern: '过错 / 犯错', scene: '表过失。', usageHint: '「人恒过」即人常犯错。', examples: [
        { text: '人恒过，然后能改。', source: '《生于忧患，死于安乐》', author: '孟轲', era: '先秦', context: '论困境促人自省。', translation: '人常常犯错误，然后才能改正。', wordTranslation: '过，犯错' }
      ] },
      { id: 'guo2-s3', gloss: '动词，责备', modern: '责备 / 责怪', scene: '后接人。', usageHint: '「督过」即责备。', examples: [
        { text: '闻大王有意督过之，脱身独去。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦借口离席。', translation: '听说大王有意责备他，就抽身独自离开了。', wordTranslation: '过，责备' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「过」表「责备」是古义，须与「经过、过错」区分，翻译题易误判。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'hen', char: '恨', pinyin: 'hèn', category: '实词', pos: '名词/动词',
    summary: '遗憾；怨恨。',
    examPoint: '考点：① 名词/动词，遗憾（「痛恨于桓灵」）；② 动词，怨恨（「公子恨之」）。「恨」古义多为「遗憾」，今义为「仇恨」，是高频古今异义。',
    senses: [
      { id: 'hen-s1', gloss: '名词/动词，遗憾', modern: '遗憾', scene: '表未遂心愿的惋惜。', usageHint: '「痛恨」=痛心遗憾，非仇恨。', examples: [
        { text: '未尝不叹息痛恨于桓、灵也。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮论后汉倾颓之由。', translation: '没有一次不对桓帝、灵帝时的情形叹息、痛心、遗憾。', wordTranslation: '恨，遗憾' },
        { text: '天长地久有时尽，此恨绵绵无绝期。', source: '《长恨歌》', author: '白居易', era: '唐', context: '写唐玄宗与杨贵妃生死之憾。', translation: '天地虽长久也有尽头，这遗憾却绵延不断没有尽期。', wordTranslation: '恨，遗憾' }
      ] },
      { id: 'hen-s2', gloss: '动词，怨恨', modern: '怨恨', scene: '后接所怨之人。', usageHint: '「恨之」即怨恨他。', examples: [
        { text: '然公子遇臣厚，公子往而臣不送，以是知公子恨之复返也。', source: '《信陵君窃符救赵》', author: '司马迁', era: '西汉', context: '侯生解释自己失礼之由。', translation: '然而公子待我优厚，公子前往而我却不送行，因此我知道公子会怨恨我而返回。', wordTranslation: '恨，怨恨' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「恨」古义为「遗憾」（痛恨=痛心遗憾），今义为「仇恨」，是古今异义高频词。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '恨：遗憾', modern: '恨：仇恨', text: '未尝不叹息痛恨于桓、灵也。', source: '《出师表》', author: '诸葛亮', explanation: '「痛恨」古为痛心遗憾，非仇恨。' }
    ] }
  },

  {
    id: 'hu2', char: '胡', pinyin: 'hú', category: '实词', pos: '名词/代词',
    summary: '古代北方民族；为什么（疑问代词）；凭什么。',
    examPoint: '考点：① 名词，古代北方民族（「胡人」）；② 疑问代词，为什么（「胡不见我于王」）；③ 疑问代词，凭什么（「胡以相恤」）。「胡」作疑问代词是高频。',
    senses: [
      { id: 'hu2-s1', gloss: '疑问代词，为什么、怎么', modern: '为什么 / 怎么', scene: '表疑问。', usageHint: '「胡不见」即为什么不引见。', examples: [
        { text: '胡不见我于王？', source: '《公输》', author: '墨翟', era: '先秦', context: '墨子请公输盘引见楚王。', translation: '为什么不把我引见给楚王呢？', wordTranslation: '胡，为什么' }
      ] },
      { id: 'hu2-s2', gloss: '名词，古代北方民族', modern: '胡人', scene: '指北方游牧民族。', usageHint: '「胡人」即北方民族。', examples: [
        { text: '胡人不敢南下而牧马，士不敢弯弓而报怨。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '写秦始皇威震匈奴。', translation: '胡人不敢南下放牧马匹，勇士不敢拉弓射箭来报仇。', wordTranslation: '胡，胡人（北方民族）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「胡」作疑问代词表「为什么」，与「何」「奚」同类，是文言疑问词高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'huan', char: '患', pinyin: 'huàn', category: '实词', pos: '名词/动词',
    summary: '祸患、灾难；担忧、忧虑；患病。',
    examPoint: '考点：① 名词，祸患、灾难（「祸患常积于忽微」）；② 动词，担忧、忧虑（「不患寡而患不均」）；③ 动词，患病。高考重「担忧」义。',
    senses: [
      { id: 'huan-s1', gloss: '动词，担忧、忧虑', modern: '担忧 / 忧虑', scene: '后接所忧之事。', usageHint: '「患不均」即担忧不均。', examples: [
        { text: '不患寡而患不均，不患贫而患不安。', source: '《季氏将伐颛臾》', author: '孔子及弟子', era: '先秦', context: '孔子论治国之要。', translation: '不担忧人口少而担忧分配不均，不担忧贫穷而担忧不安定。', wordTranslation: '患，担忧' },
        { text: '欲勿予，即患秦兵之来。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '赵王犹豫是否给秦璧。', translation: '想不给，又担心秦国的军队来攻打。', wordTranslation: '患，担忧' }
      ] },
      { id: 'huan-s2', gloss: '名词，祸患、灾难', modern: '祸患 / 灾难', scene: '表灾祸。', usageHint: '「祸患」同义连用。', examples: [
        { text: '夫祸患常积于忽微，而智勇多困于所溺。', source: '《伶官传序》', author: '欧阳修', era: '北宋', context: '欧阳修论祸患之由。', translation: '祸患常常是从细微的事情积累起来的，而智勇之人往往被自己所溺爱的事物困住。', wordTranslation: '患，祸患' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「患」作动词「担忧」与名词「祸患」须据词性区分，是高频一词多义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'huo', char: '或', pinyin: 'huò', category: '实词', pos: '代词/副词/连词',
    summary: '有的人、有的；或许、也许；或者。',
    examPoint: '考点：① 代词，有的人/有的（「或百步而后止」）；② 副词，或许、也许（「或异二者之为」）；③ 连词，或者。高考重「有的人」与「或许」。',
    senses: [
      { id: 'huo-s1', gloss: '代词，有的人、有的', modern: '有的人 / 有的', scene: '指代部分人或事物。', usageHint: '「或……或……」表并列。', examples: [
        { text: '或百步而后止，或五十步而后止。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '孟子以战喻政。', translation: '有的人跑了一百步才停下，有的人跑了五十步就停下。', wordTranslation: '或，有的人' },
        { text: '或师焉，或不焉。', source: '《师说》', author: '韩愈', era: '唐', context: '批评时人从师之偏。', translation: '有的（指句读）向老师学习，有的（指惑）却不向老师学习。', wordTranslation: '或，有的' }
      ] },
      { id: 'huo-s2', gloss: '副词，或许、也许', modern: '或许 / 也许', scene: '表推测。', usageHint: '「或异」即或许不同。', examples: [
        { text: '予尝求古仁人之心，或异二者之为。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '范仲淹探求古仁人之心。', translation: '我曾经探求古时品德高尚的人的思想感情，或许不同于以上两种表现。', wordTranslation: '或，或许' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「或」作无定代词「有的人」在先秦两汉高频，与「或许」副词义须据语境区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ji', char: '疾', pinyin: 'jí', category: '实词', pos: '名词/形容词/动词',
    summary: '疾病；快、急速；强、大；痛恨、痛心。',
    examPoint: '考点：① 名词，疾病（「君有疾」）；② 形容词，快、急速（「疾风」）；③ 形容词，强、大（「声非加疾」）；④ 动词，痛恨、痛心（「疾王听之不聪」）。「疾」表「痛恨」是高频易错。',
    senses: [
      { id: 'ji-s1', gloss: '名词，疾病', modern: '疾病', scene: '本义，多指小病。', usageHint: '「疾」与「病」义近。', examples: [
        { text: '君有疾在腠理，不治将恐深。', source: '《扁鹊见蔡桓公》', author: '韩非', era: '先秦', context: '扁鹊初见桓公。', translation: '您皮肤纹理间有小病，不治恐怕会加重。', wordTranslation: '疾，疾病' }
      ] },
      { id: 'ji-s2', gloss: '形容词，快、急速；强、大', modern: '快 / 强', scene: '形容速度或强度。', usageHint: '「声非加疾」即声音没有加强。', examples: [
        { text: '顺风而呼，声非加疾也，而闻者彰。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论善假于物。', translation: '顺着风呼喊，声音并没有加大，可是听的人却听得清楚。', wordTranslation: '疾，强、大' }
      ] },
      { id: 'ji-s3', gloss: '动词，痛恨、痛心', modern: '痛恨 / 痛心', scene: '后接所痛心之事。', usageHint: '「疾王听之不聪」即痛心楚王听信谗言。', examples: [
        { text: '屈平疾王听之不聪也，谗谄之蔽明也。', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '屈原痛心楚王昏聩。', translation: '屈原痛心楚王听信谗言不能明辨，谄媚之徒蒙蔽了君王。', wordTranslation: '疾，痛心、痛恨' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「疾」表「痛恨、痛心」是高频引申义，须与「疾病」「快速」区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ji2', char: '及', pinyin: 'jí', category: '实词', pos: '动词/连词/介词',
    summary: '到、至；赶上、比得上；等到；和、以及。',
    examPoint: '考点：① 动词，到、至（「及郡下」）；② 动词，比得上（「何能及君」）；③ 介词/连词，等到（「及至始皇」）；④ 连词，和（「以及」）。「及」表「比得上」与「等到」是高频。',
    senses: [
      { id: 'ji2-s1', gloss: '动词，到、至', modern: '到 / 到达', scene: '表到达某处。', usageHint: '「及郡下」即到了郡城。', examples: [
        { text: '及郡下，诣太守，说如此。', source: '《桃花源记》', author: '陶渊明', era: '东晋', context: '渔人出桃花源后报官。', translation: '到了郡城，拜见太守，报告了这些情况。', wordTranslation: '及，到' }
      ] },
      { id: 'ji2-s2', gloss: '动词，比得上、赶得上', modern: '比得上', scene: '表比较。', usageHint: '「何能及君」即怎能比得上您。', examples: [
        { text: '君美甚，徐公何能及君也！', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '邹忌妻夸赞丈夫。', translation: '您美极了，徐公怎么能比得上您呢！', wordTranslation: '及，比得上' }
      ] },
      { id: 'ji2-s3', gloss: '介词/连词，等到；和', modern: '等到 / 和', scene: '引出时间或并列对象。', usageHint: '「及至」即等到。', examples: [
        { text: '及至始皇，奋六世之余烈，振长策而御宇内。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '写秦始皇统一天下。', translation: '等到秦始皇，他发扬六代遗留下的功业，挥舞长鞭来驾驭天下。', wordTranslation: '及，等到' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「及」的「比得上」义（何能及君）与「等到」义（及至）是高频考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ji3', char: '即', pinyin: 'jí', category: '实词', pos: '动词/副词/连词',
    summary: '靠近、接近；就、立即；即使；就是。',
    examPoint: '考点：① 动词，靠近（「来即我谋」）；② 副词，就、立即（「即入见」）；③ 连词，即使（「即捕得」）；④ 动词，就是（「即今之……者也」）。「即」表「即使」与判断「就是」是高频。',
    senses: [
      { id: 'ji3-s1', gloss: '动词，靠近、接近', modern: '靠近', scene: '本义。', usageHint: '「即我谋」即靠近我商量。', examples: [
        { text: '匪来贸丝，来即我谋。', source: '《氓》', author: '佚名', era: '先秦', context: '男子借贸丝接近女子。', translation: '并不是来买丝，是来接近我商量婚事。', wordTranslation: '即，靠近' }
      ] },
      { id: 'ji3-s2', gloss: '副词，就、立即', modern: '就 / 立即', scene: '表时间紧接。', usageHint: '「即入」即立刻进入。', examples: [
        { text: '项伯即入见沛公。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯夜访刘邦。', translation: '项伯就立刻进去会见沛公。', wordTranslation: '即，立即' }
      ] },
      { id: 'ji3-s3', gloss: '连词，即使；动词，就是', modern: '即使 / 就是', scene: '表让步或判断。', usageHint: '「即今之……者也」即「就是现在……的人」。', examples: [
        { text: '即今之傫然在墓者也。', source: '《五人墓碑记》', author: '张溥', era: '明', context: '指认五人墓中人。', translation: '就是现在一起埋在墓中的这五个人。', wordTranslation: '即，就是' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「即」可表「即使」（让步）与「就是」（判断），须据句意判别，翻译常考。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ji4', char: '既', pinyin: 'jì', category: '实词', pos: '副词/连词',
    summary: '已经；既然；不久。',
    examPoint: '考点：① 副词，已经（「既克」）；② 连词，既然（「既来之」）；③ 副词，不久（「既而」）。「既」表「已经」与「既然」是高频。',
    senses: [
      { id: 'ji4-s1', gloss: '副词，已经', modern: '已经', scene: '表动作完成。', usageHint: '「既克」即已经战胜。', examples: [
        { text: '既克，公问其故。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '长勺之战后鲁庄公问胜因。', translation: '战胜以后，鲁庄公问他取胜的原因。', wordTranslation: '既，已经' }
      ] },
      { id: 'ji4-s2', gloss: '连词，既然', modern: '既然', scene: '表推论前提。', usageHint: '「既来之，则安之」。', examples: [
        { text: '既来之，则安之。', source: '《季氏将伐颛臾》', author: '孔子及弟子', era: '先秦', context: '孔子论招抚远人。', translation: '既然使他们来了，就要使他们安定下来。', wordTranslation: '既，既然' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「既」表「已经」（时间）与「既然」（推论）是两大高频用法。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'jia', char: '假', pinyin: 'jiǎ / jià', category: '实词', pos: '动词',
    summary: '借；凭借、借助；假装。',
    examPoint: '考点：① 动词，借（「以书假余」）；② 动词，凭借、借助（「假舆马者」）；③ 动词，假装（「假寐」）。「假」表「借助」是高频。',
    senses: [
      { id: 'jia-s1', gloss: '动词，借助、凭借', modern: '借助 / 凭借', scene: '后接工具、条件。', usageHint: '「假舆马」即借助车马。', examples: [
        { text: '假舆马者，非利足也，而致千里。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论善假于物。', translation: '借助车马的人，并不是脚走得快，却能到达千里之外。', wordTranslation: '假，借助' }
      ] },
      { id: 'jia-s2', gloss: '动词，借', modern: '借', scene: '表借入借出。', usageHint: '「假余」即借给我。', examples: [
        { text: '以是人多以书假余，余因得遍观群书。', source: '《送东阳马生序》', author: '宋濂', era: '明', context: '宋濂自述求学之艰。', translation: '因此人们大多愿意把书借给我，我于是能够广泛地阅读各种书籍。', wordTranslation: '假，借' }
      ] },
      { id: 'jia-s3', gloss: '动词，假装', modern: '假装', scene: '后接行为。', usageHint: '「假寐」即假装睡觉。', examples: [
        { text: '乃悟前狼假寐，盖以诱敌。', source: '《狼》', author: '蒲松龄', era: '清', context: '屠户识破狼的诡计。', translation: '才明白前面那只狼假装睡觉，原来是用来诱骗敌方的。', wordTranslation: '假，假装' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「假」表「借助」（假舆马）是《劝学》名句高频考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'jian', char: '间', pinyin: 'jiān / jiàn', category: '实词', pos: '名词/动词/副词',
    summary: '中间、期间；参与（jiàn）；间或、私下（jiàn）；离间。',
    examPoint: '考点：① 名词，中间、期间（「危难之间」）；② 动词，参与（读 jiàn，「又何间焉」）；③ 副词，间或、断断续续（「间或」）；④ 动词，离间。多音多义，须据义定音。',
    senses: [
      { id: 'jian-s1', gloss: '名词，中间、期间', modern: '中间 / 期间', scene: '表时间或空间之中。', usageHint: '读 jiān。', examples: [
        { text: '奉命于危难之间。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮自述受命之时。', translation: '在危难关头接受使命。', wordTranslation: '间，期间' }
      ] },
      { id: 'jian-s2', gloss: '动词，参与（jiàn）', modern: '参与', scene: '表介入。', usageHint: '读 jiàn。', examples: [
        { text: '肉食者谋之，又何间焉？', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '乡人劝阻曹刿。', translation: '当权的人自会谋划这件事，你又何必参与呢？', wordTranslation: '间，参与' }
      ] },
      { id: 'jian-s3', gloss: '副词，间或、断断续续（jiàn）', modern: '间或 / 夹杂', scene: '表夹杂出现。', usageHint: '读 jiàn。', examples: [
        { text: '中间力拉崩倒之声。', source: '《口技》', author: '林嗣环', era: '清', context: '写口技摹火灾之声。', translation: '中间夹杂着劈里啪啦房屋倒塌的声音。', wordTranslation: '间，夹杂' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「间」多音多义：jiān 中间/期间，jiàn 参与/夹杂/离间，读音辨义是高频考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'jian2', char: '见', pinyin: 'jiàn / xiàn', category: '实词', pos: '动词/介词',
    summary: '看见；拜见；被（表被动）；通「现」，显现。',
    examPoint: '考点：① 动词，看见（「见贤思齐」）；② 动词，拜见（「曹刿请见」）；③ 介词，被（「徒见欺」，表被动）；④ 通「现」，显现（「匕首见」）。「见」表被动与通「现」是高频。',
    senses: [
      { id: 'jian2-s1', gloss: '动词，看见；拜见', modern: '看见 / 拜见', scene: '本义。', usageHint: '「请见」即请求拜见。', examples: [
        { text: '曹刿请见。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '曹刿求见鲁庄公。', translation: '曹刿请求拜见（鲁庄公）。', wordTranslation: '见，拜见' }
      ] },
      { id: 'jian2-s2', gloss: '介词，被（表被动）', modern: '被', scene: '「见+动词」表被动。', usageHint: '「见欺」即被欺骗。', examples: [
        { text: '秦城恐不可得，徒见欺。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如虑秦欺诈。', translation: '秦国的城池恐怕得不到，白白地被欺骗。', wordTranslation: '见，被' }
      ] },
      { id: 'jian2-s3', gloss: '通「现」，显现（xiàn）', modern: '显现', scene: '通假用法。', usageHint: '「匕首见」即匕首显露。', examples: [
        { text: '轲既取图奉之，发图，图穷而匕首见。', source: '《荆轲刺秦王》', author: '刘向', era: '西汉', context: '荆轲献图刺秦王。', translation: '荆轲取出地图献上，展开地图，地图展到最后匕首露了出来。', wordTranslation: '见，通「现」，显露' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「见」表被动（见欺）与通「现」（匕首见）都是高频，须据读音与语境判别。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '见：通「现」，显现', modern: '见：看见', text: '图穷而匕首见。', source: '《荆轲刺秦王》', author: '刘向', explanation: '通假字，「见」通「现」。' }
    ] }
  },

  {
    id: 'jie', char: '解', pinyin: 'jiě', category: '实词', pos: '动词',
    summary: '剖开、解开；理解、解答；解围。',
    examPoint: '考点：① 动词，剖开、解开（「解牛」）；② 动词，理解、解答（「解惑」「终不解」）；③ 动词，解围。高考重「理解/解答」义。',
    senses: [
      { id: 'jie-s1', gloss: '动词，剖开、解开', modern: '剖开 / 解开', scene: '本义。', usageHint: '「解牛」即剖牛。', examples: [
        { text: '庖丁为文惠君解牛。', source: '《庖丁解牛》', author: '庄周', era: '先秦', context: '庖丁解牛技艺高超。', translation: '厨师给文惠君宰牛。', wordTranslation: '解，剖开' }
      ] },
      { id: 'jie-s2', gloss: '动词，理解、解答', modern: '理解 / 解答', scene: '表释疑。', usageHint: '「解惑」即解答疑惑。', examples: [
        { text: '师者，所以传道受业解惑也。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论师之职责。', translation: '老师，是用来传授道理、教授学业、解答疑惑的人。', wordTranslation: '解，解答' },
        { text: '惑而不从师，其为惑也，终不解矣。', source: '《师说》', author: '韩愈', era: '唐', context: '论不从师之弊。', translation: '有了疑惑却不向老师请教，那些疑惑就始终不能解决了。', wordTranslation: '解，解决、理解' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「解」的「理解、解答」义在《师说》名句中高频出现。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'jiu', char: '就', pinyin: 'jiù', category: '实词', pos: '动词',
    summary: '接近、趋向；完成、成功；赴任。',
    examPoint: '考点：① 动词，接近、趋向（「金就砺」）；② 动词，完成、成功（「事不就」）；③ 动词，赴任（「不就职」）。「就」表「接近」与「完成」是高频。',
    senses: [
      { id: 'jiu-s1', gloss: '动词，接近、趋向', modern: '接近', scene: '本义。', usageHint: '「就砺」即靠近磨刀石。', examples: [
        { text: '故木受绳则直，金就砺则利。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论学习之效。', translation: '所以木材经墨线量过就笔直，金属刀剑在磨刀石上磨过就锋利。', wordTranslation: '就，接近、靠近' }
      ] },
      { id: 'jiu-s2', gloss: '动词，完成、成功', modern: '完成 / 成功', scene: '表事成。', usageHint: '「事不就」即事情不成功。', examples: [
        { text: '轲自知事不就，倚柱而笑。', source: '《荆轲刺秦王》', author: '刘向', era: '西汉', context: '荆轲刺秦失败。', translation: '荆轲自己知道事情不能成功了，靠着柱子大笑。', wordTranslation: '就，成功' }
      ] },
      { id: 'jiu-s3', gloss: '动词，赴任', modern: '赴任 / 就职', scene: '官职用语。', usageHint: '「不就职」即不去赴任。', examples: [
        { text: '臣具以表闻，辞不就职。', source: '《陈情表》', author: '李密', era: '西晋', context: '李密辞官养祖母。', translation: '我把这些情况详细地上表奏闻，推辞不去赴任。', wordTranslation: '就，赴任' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「就」表「接近」（就砺）与「完成」（事不就）是高频一词多义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'jue', char: '绝', pinyin: 'jué', category: '实词', pos: '动词/形容词/副词',
    summary: '断绝；横渡、穿越；极高的、极远的；极、非常。',
    examPoint: '考点：① 动词，断绝（「绝」）；② 动词，横渡（「绝江河」）；③ 形容词，极高的/与世隔绝的（「绝境」）；④ 副词，极、非常（「妙绝」）。「绝」表「横渡」是高频易错。',
    senses: [
      { id: 'jue-s1', gloss: '动词，横渡、穿越', modern: '横渡 / 穿越', scene: '表越过。', usageHint: '「绝江河」即横渡江河。', examples: [
        { text: '假舟楫者，非能水也，而绝江河。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论善假于物。', translation: '借助船只的人，并不是会游泳，却能横渡江河。', wordTranslation: '绝，横渡' }
      ] },
      { id: 'jue-s2', gloss: '形容词，与世隔绝的；极高的', modern: '隔绝 / 极高', scene: '形容境地。', usageHint: '「绝境」即与世隔绝之地。', examples: [
        { text: '率妻子邑人来此绝境，不复出焉。', source: '《桃花源记》', author: '陶渊明', era: '东晋', context: '桃花源中人避乱。', translation: '带领妻子儿女和乡邻来到这与世隔绝的地方，不再出去。', wordTranslation: '绝，与世隔绝' }
      ] },
      { id: 'jue-s3', gloss: '副词，极、非常；动词，断绝', modern: '极 / 断绝', scene: '表程度或断开。', usageHint: '「妙绝」即好到极点。', examples: [
        { text: '以为妙绝。', source: '《口技》', author: '林嗣环', era: '清', context: '赞口技之妙。', translation: '认为妙到了极点。', wordTranslation: '绝，极' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「绝」表「横渡」（绝江河）是《劝学》高频考点，易误译为「断绝」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'kan', char: '堪', pinyin: 'kān', category: '实词', pos: '动词',
    summary: '能够、可以；忍受、承受。',
    examPoint: '考点：① 动词，能够、可以（「不堪吏人妇」）；② 动词，忍受、承受（「更那堪」）。「堪」表「能忍受」是高频。',
    senses: [
      { id: 'kan-s1', gloss: '动词，能够、可以', modern: '能够 / 可以', scene: '多用于否定「不堪」。', usageHint: '「不堪」即不能胜任。', examples: [
        { text: '妾不堪驱使，徒留无所施。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘兰芝自请遣归。', translation: '我不能胜任婆婆的使唤，白白留下来也没有什么用。', wordTranslation: '堪，能够、胜任' }
      ] },
      { id: 'kan-s2', gloss: '动词，忍受、承受', modern: '忍受', scene: '表承受痛苦。', usageHint: '「那堪」即怎能忍受。', examples: [
        { text: '多情自古伤离别，更那堪冷落清秋节！', source: '《雨霖铃》', author: '柳永', era: '北宋', context: '写离愁别绪。', translation: '自古以来多情的人就为离别伤感，更怎能忍受在这冷落凄清的深秋时节！', wordTranslation: '堪，忍受' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「堪」多用于「不堪」「那堪」，译「不能承受/怎能忍受」，是高频实词。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ke', char: '克', pinyin: 'kè', category: '实词', pos: '动词',
    summary: '战胜、攻下；能够；克制。',
    examPoint: '考点：① 动词，战胜、攻下（「既克」）；② 动词，能够（「克谐」）；③ 动词，克制（「克己」）。「克」表「能够」与「战胜」是高频。',
    senses: [
      { id: 'ke-s1', gloss: '动词，战胜、攻下', modern: '战胜 / 攻下', scene: '军事用语。', usageHint: '「既克」即已经战胜。', examples: [
        { text: '既克，公问其故。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '长勺之战后论胜因。', translation: '战胜齐军以后，鲁庄公询问取胜的原因。', wordTranslation: '克，战胜' }
      ] },
      { id: 'ke-s2', gloss: '动词，能够；克制', modern: '能够 / 克制', scene: '表能力或自控。', usageHint: '「克己复礼」即约束自己。', examples: [
        { text: '克己复礼为仁。', source: '《论语·颜渊》', author: '孔子及弟子', era: '先秦', context: '孔子论仁。', translation: '约束自己，使言行归于礼，就是仁。', wordTranslation: '克，克制' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「克」表「能够」（克谐）与「战胜」（既克）是高频，须据语境判别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'lei', char: '类', pinyin: 'lèi', category: '实词', pos: '名词/动词',
    summary: '种类；像、类似；事例。',
    examPoint: '考点：① 名词，种类（「之类」）；② 动词，像、类似（「类兰若」）；③ 名词，事例（「举类迩」）。「类」表「像」是高频。',
    senses: [
      { id: 'lei-s1', gloss: '动词，像、类似', modern: '像 / 类似', scene: '表相似。', usageHint: '「类兰若」即像寺庙。', examples: [
        { text: '中绘殿阁，类兰若。', source: '《促织》', author: '蒲松龄', era: '清', context: '描写促织笼中景。', translation: '中间画着殿阁，像寺院一样。', wordTranslation: '类，像' }
      ] },
      { id: 'lei-s2', gloss: '名词，种类', modern: '种类', scene: '表类别。', usageHint: '「之类」即这一类。', examples: [
        { text: '王之不王，非挟太山以超北海之类也。', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '孟子论不为与不能之别。', translation: '大王不能行王道，不是属于挟着泰山跨越北海这一类的事。', wordTranslation: '类，种类' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「类」作动词「像」在文言中常见，翻译为「像……一样」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'lian', char: '怜', pinyin: 'lián', category: '实词', pos: '动词',
    summary: '怜爱、疼爱；怜悯、同情；可惜。',
    examPoint: '考点：① 动词，怜爱（「可怜体无比」）；② 动词，怜悯（「怜而王我」）；③ 「可怜」多义：可爱、可惜。古今异义高频。',
    senses: [
      { id: 'lian-s1', gloss: '动词，怜爱、疼爱', modern: '怜爱 / 可爱', scene: '表喜爱。', usageHint: '「可怜」古义可指「可爱」。', examples: [
        { text: '东家有贤女，自名秦罗敷，可怜体无比。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '媒人夸赞东家女。', translation: '东边人家有个贤惠的女子，名叫秦罗敷，可爱的体态无人能比。', wordTranslation: '可怜，可爱' }
      ] },
      { id: 'lian-s2', gloss: '动词，怜悯、同情', modern: '怜悯', scene: '表同情。', usageHint: '「怜而王我」即怜悯我而拥戴我为王。', examples: [
        { text: '纵江东父兄怜而王我，我何面目见之？', source: '《项羽之死》', author: '司马迁', era: '西汉', context: '项羽乌江自刎前。', translation: '即使江东父老怜悯我而拥戴我为王，我有什么脸面去见他们？', wordTranslation: '怜，怜悯' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「可怜」古今异义：古可指「可爱」「可惜」，今指「值得怜悯」。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '可怜：可爱 / 可惜', modern: '可怜：值得怜悯', text: '可怜体无比。', source: '《孔雀东南飞》', author: '佚名', explanation: '古今异义，「可怜」古为「可爱」。' }
    ] }
  },

  {
    id: 'mi', char: '弥', pinyin: 'mí', category: '实词', pos: '副词/形容词',
    summary: '更加；满、遍；填补。',
    examPoint: '考点：① 副词，更加、越发（「奉之弥繁」）；② 形容词，满、遍（「弥天」）。「弥」表「更加」是高频。',
    senses: [
      { id: 'mi-s1', gloss: '副词，更加、越发', modern: '更加', scene: '表程度加深。', usageHint: '「弥繁」即更加频繁。', examples: [
        { text: '奉之弥繁，侵之愈急。', source: '《六国论》', author: '苏洵', era: '北宋', context: '论赂秦之害。', translation: '送给秦国的越多，秦国侵略得就越急。', wordTranslation: '弥，更加' }
      ] },
      { id: 'mi-s2', gloss: '形容词，满、遍', modern: '满 / 遍', scene: '表充满。', usageHint: '「弥天」即满天。', examples: [
        { text: '弥天大罪，何所逃之？', source: '《汉书》', author: '班固', era: '东汉', context: '形容罪大。', translation: '满天的大罪，还能逃到哪里去呢？', wordTranslation: '弥，满' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「弥」表「更加」在《六国论》名句中高频，译「越……越……」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'mo', char: '莫', pinyin: 'mò / mù', category: '实词', pos: '代词/副词',
    summary: '没有谁、没有什么；不要、不；大约。',
    examPoint: '考点：① 代词，没有谁/没有哪一样（「莫不私王」）；② 副词，不要、不（「莫说」）；③ 副词，大约（「莫非」）。「莫」作无定代词是高频。',
    senses: [
      { id: 'mo-s1', gloss: '代词，没有谁、没有哪一样', modern: '没有谁 / 没有不', scene: '表周遍否定。', usageHint: '「莫不」即没有一个不。', examples: [
        { text: '宫妇左右莫不私王，朝廷之臣莫不畏王。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '邹忌论齐王受蒙蔽。', translation: '宫中的妃子和近臣没有谁不偏爱大王，朝廷的大臣没有谁不畏惧大王。', wordTranslation: '莫，没有谁' }
      ] },
      { id: 'mo-s2', gloss: '副词，不要、不', modern: '不要', scene: '表禁止或否定。', usageHint: '「莫说」即不要说。', examples: [
        { text: '莫说相公痴，更有痴似相公者。', source: '《湖心亭看雪》', author: '张岱', era: '明', context: '写雪夜游湖之痴。', translation: '不要说相公您痴，还有比相公更痴的人呢。', wordTranslation: '莫，不要' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「莫」作无定代词「没有谁」是先秦高频，与副词「不要」须区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'nei', char: '内', pinyin: 'nèi / nà', category: '实词', pos: '名词/动词',
    summary: '内部、里面；内心；通「纳」，接纳。',
    examPoint: '考点：① 名词，内部、对内（「内立法度」）；② 名词，内心；③ 通「纳」，接纳、让……进入（「毋内诸侯」）。「内」通「纳」是高频通假。',
    senses: [
      { id: 'nei-s1', gloss: '名词，内部、里面', modern: '内部 / 对内', scene: '表方位。', usageHint: '「内立法度」即对内建立法度。', examples: [
        { text: '内立法度，务耕织，修守战之具。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '写秦孝公图强。', translation: '对内建立法规制度，致力于耕作纺织，修造防守作战的器械。', wordTranslation: '内，对内' }
      ] },
      { id: 'nei-s2', gloss: '通「纳」，接纳、让……进入', modern: '接纳 / 放进', scene: '通假用法。', usageHint: '「毋内诸侯」即不要让诸侯进来。', examples: [
        { text: '距关，毋内诸侯，秦地可尽王也。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦入关后欲据守。', translation: '把守住函谷关，不要让诸侯进来，秦国的土地就可以全部占有称王了。', wordTranslation: '内，通「纳」，让……进入' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「内」通「纳」表「接纳、让进入」，是高频通假，须据语境识别。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '内：通「纳」，接纳', modern: '内：里面', text: '毋内诸侯。', source: '《鸿门宴》', author: '司马迁', explanation: '通假字，「内」通「纳」。' }
    ] }
  },

  {
    id: 'qi2', char: '期', pinyin: 'qī / jī', category: '实词', pos: '名词/动词',
    summary: '期限、约定；约定、约会；一周年（jī）；期望。',
    examPoint: '考点：① 名词/动词，约定（「与友期行」）；② 名词，一周年（读 jī，「期年」）；③ 动词，期望（「期乎千里」）。「期年」读 jī 是易错点。',
    senses: [
      { id: 'qi2-s1', gloss: '动词，约定、约会', modern: '约定', scene: '表相约。', usageHint: '「期行」即约定同行。', examples: [
        { text: '陈太丘与友期行，期日中。', source: '《陈太丘与友期行》', author: '刘义庆', era: '南朝', context: '陈太丘与友相约出行。', translation: '陈太丘和朋友相约同行，约定的时间是正午。', wordTranslation: '期，约定' }
      ] },
      { id: 'qi2-s2', gloss: '名词，一周年（jī）', modern: '一周年', scene: '表满一年。', usageHint: '读 jī。', examples: [
        { text: '期年之后，虽欲言，无可进者。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '齐王纳谏一年后。', translation: '满一年之后，即使有人想进言，也没有什么可说的了。', wordTranslation: '期年，满一年' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「期年」读 jī，指满一年，是多音字高频考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'qi3', char: '奇', pinyin: 'qí / jī', category: '实词', pos: '形容词/名词/动词',
    summary: '奇特、罕见；余数（jī）；认为……奇特（意动）。',
    examPoint: '考点：① 形容词，奇特、罕见（「奇」）；② 名词，零数、余数（读 jī，「有奇」）；③ 意动，认为……奇特（「奇其才」）。「有奇」读 jī 是易错点。',
    senses: [
      { id: 'qi3-s1', gloss: '名词，零数、余数（jī）', modern: '余数', scene: '表整数后的零头。', usageHint: '读 jī。', examples: [
        { text: '舟首尾长约八分有奇。', source: '《核舟记》', author: '魏学洢', era: '明', context: '写核舟长度。', translation: '船从头到尾长约八分多一点。', wordTranslation: '有奇，有零数（jī）' }
      ] },
      { id: 'qi3-s2', gloss: '动词意动，认为……奇特', modern: '认为……奇特', scene: '表赏识。', usageHint: '「奇其才」即认为其才奇特。', examples: [
        { text: '大将军邓骘奇其才，累召不应。', source: '《张衡传》', author: '范晔', era: '南朝', context: '张衡才高被赏识。', translation: '大将军邓骘认为他的才能奇特，屡次召请他，他都不去。', wordTranslation: '奇，认为……奇特（意动）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「有奇」读 jī 表零数，「奇其才」为意动，二者是高频考点。', ref: '高考·文言实词' }
    ],
    flexUsage: { has: true, items: [
      { type: '意动用法', text: '大将军邓骘奇其才。', source: '《张衡传》', author: '范晔', era: '南朝', explanation: '「奇」形容词意动，认为……奇特。' }
    ] }
  },

  {
    id: 'qian', char: '迁', pinyin: 'qiān', category: '实词', pos: '动词',
    summary: '迁移；调动官职（升迁/贬谪）；放逐；改变。',
    examPoint: '考点：① 动词，迁移（「迁」）；② 动词，调动官职（「左迁」贬官、「再迁」升迁）；③ 动词，放逐（「迁之」）。「迁」的官职变动义是高频。',
    senses: [
      { id: 'qian-s1', gloss: '动词，迁移', modern: '迁移', scene: '本义。', usageHint: '「迁」指搬迁。', examples: [
        { text: '战、守、迁皆不及施。', source: '《指南录后序》', author: '文天祥', era: '南宋', context: '文天祥出使元营前记都城危急。', translation: '作战、防守、迁移（迁都）都来不及实施。', wordTranslation: '迁，迁移' }
      ] },
      { id: 'qian-s2', gloss: '动词，调动官职；放逐', modern: '贬官 / 升迁 / 放逐', scene: '官职变动用语。', usageHint: '「左迁」为贬官，「再迁」为升迁。', examples: [
        { text: '予左迁九江郡司马。', source: '《琵琶行》', author: '白居易', era: '唐', context: '白居易被贬。', translation: '我被贬为九江郡司马。', wordTranslation: '左迁，贬官' }
      ] },
      { id: 'qian-s3', gloss: '动词，放逐、流放', modern: '放逐', scene: '表贬逐。', usageHint: '「迁之」即放逐他。', examples: [
        { text: '顷襄王怒而迁之。', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '屈原被放逐。', translation: '顷襄王发怒，就放逐了屈原。', wordTranslation: '迁，放逐' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「迁」表官职变动：「左迁」贬官、「右迁/再迁」升迁，是文言常识高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'qing', char: '请', pinyin: 'qǐng', category: '实词', pos: '动词',
    summary: '请求；请允许我；邀请；谒见。',
    examPoint: '考点：① 动词，请求（「请见」）；② 动词，请允许我（「请以剑舞」）；③ 动词，邀请；④ 动词，谒见。高考重「请允许我」这一敬辞用法。',
    senses: [
      { id: 'qing-s1', gloss: '动词，请允许我', modern: '请允许我', scene: '敬辞，表自请。', usageHint: '「请以剑舞」即请允许我舞剑。', examples: [
        { text: '军中无以为乐，请以剑舞。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项庄舞剑欲刺刘邦。', translation: '军营中没有什么可用来娱乐的，请允许我舞剑。', wordTranslation: '请，请允许我' }
      ] },
      { id: 'qing-s2', gloss: '动词，请求；邀请', modern: '请求 / 邀请', scene: '表求请。', usageHint: '「请见」即请求拜见。', examples: [
        { text: '曹刿请见。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '曹刿求见鲁庄公。', translation: '曹刿请求拜见（鲁庄公）。', wordTranslation: '请，请求' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「请」在「请以剑舞」中为敬辞「请允许我」，是翻译易错点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'qiong', char: '穷', pinyin: 'qióng', category: '实词', pos: '形容词/动词',
    summary: '穷尽；困厄、不得志；走到尽头；穷究。',
    examPoint: '考点：① 形容词，困厄、不得志（「穷则独善其身」）；② 动词，穷尽、走到尽头（「穷山之高」）；③ 动词，穷究。高考重「困厄」与「穷尽」。',
    senses: [
      { id: 'qiong-s1', gloss: '形容词，困厄、不得志', modern: '困厄 / 不得志', scene: '与「达」相对。', usageHint: '「穷」古义多指不得志，非贫穷。', examples: [
        { text: '穷则独善其身，达则兼善天下。', source: '《孟子·尽心上》', author: '孟轲', era: '先秦', context: '论士人出处。', translation: '不得志时就修养自身，得志时就使天下都得到好处。', wordTranslation: '穷，不得志' }
      ] },
      { id: 'qiong-s2', gloss: '动词，穷尽；走到尽头', modern: '穷尽 / 走到尽头', scene: '表尽。', usageHint: '「穷山之高」即走到山的最高处。', examples: [
        { text: '穷山之高而止。', source: '《始得西山宴游记》', author: '柳宗元', era: '唐', context: '柳宗元游西山。', translation: '一直走到山的最高处才停下来。', wordTranslation: '穷，走到尽头' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「穷」古义多指「不得志、困厄」，与今义「贫穷」不同，属古今异义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'qiu', char: '求', pinyin: 'qiú', category: '实词', pos: '动词',
    summary: '寻找；请求；探求；谋求。',
    examPoint: '考点：① 动词，寻找（「求剑」）；② 动词，探求（「求古仁人之心」）；③ 动词，谋求（「不求闻达」）。「求」多义须据宾语判别。',
    senses: [
      { id: 'qiu-s1', gloss: '动词，寻找', modern: '寻找', scene: '表寻求。', usageHint: '「求剑」即找剑。', examples: [
        { text: '求剑若此，不亦惑乎？', source: '《刻舟求剑》', author: '吕不韦', era: '先秦', context: '讥刻舟求剑之愚。', translation: '像这样找剑，不也是很糊涂吗？', wordTranslation: '求，寻找' }
      ] },
      { id: 'qiu-s2', gloss: '动词，探求；谋求', modern: '探求 / 谋求', scene: '表追求。', usageHint: '「求古仁人之心」即探求古仁人之心。', examples: [
        { text: '予尝求古仁人之心，或异二者之为。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '范仲淹探求古仁人之心。', translation: '我曾经探求古时品德高尚的人的思想感情，或许不同于以上两种表现。', wordTranslation: '求，探求' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「求」的「寻找」「探求」「谋求」三义须据宾语与语境判别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'qu', char: '去', pinyin: 'qù', category: '实词', pos: '动词',
    summary: '离开；距离；除掉；前往。',
    examPoint: '考点：① 动词，离开（「去国怀乡」）；② 动词，距离（「去南海」）；③ 动词，除掉（「去秽」）。「去」古义为「离开」，今义为「前往」，是高频古今异义。',
    senses: [
      { id: 'qu-s1', gloss: '动词，离开', modern: '离开', scene: '古义。', usageHint: '「去国」即离开国都。', examples: [
        { text: '登斯楼也，则有去国怀乡，忧谗畏讥。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '写迁客登楼之情。', translation: '登上这座楼，就会产生离开国都、怀念家乡，担心谗言、害怕讥讽的心情。', wordTranslation: '去，离开' }
      ] },
      { id: 'qu-s2', gloss: '动词，距离', modern: '距离', scene: '表相距。', usageHint: '「去南海」即距离南海。', examples: [
        { text: '西蜀之去南海，不知几千里也。', source: '《为学》', author: '彭端淑', era: '清', context: '论蜀僧南海之行。', translation: '四川距离南海，不知道有几千里远。', wordTranslation: '去，距离' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「去」古义为「离开」，今义为「前往」，方向相反，是古今异义高频词。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '去：离开', modern: '去：前往', text: '去国怀乡。', source: '《岳阳楼记》', author: '范仲淹', explanation: '古今异义，「去」古为离开。' }
    ] }
  },

  {
    id: 'quan', char: '劝', pinyin: 'quàn', category: '实词', pos: '动词',
    summary: '鼓励、勉励；劝说。',
    examPoint: '考点：① 动词，鼓励、勉励（「不加劝」）；② 动词，劝说（「劝权」）。「劝」古义多偏「勉励」，今义偏「劝说」，属古今异义。',
    senses: [
      { id: 'quan-s1', gloss: '动词，鼓励、勉励', modern: '勉励', scene: '古义。', usageHint: '「不加劝」即不更加努力。', examples: [
        { text: '且举世誉之而不加劝，举世非之而不加沮。', source: '《逍遥游》', author: '庄周', era: '先秦', context: '论宋荣子境界。', translation: '世上所有人都赞誉他，他也不会因此更加努力；世上所有人都非议他，他也不会因此更加沮丧。', wordTranslation: '劝，勉励、努力' }
      ] },
      { id: 'quan-s2', gloss: '动词，劝说', modern: '劝说', scene: '今义常用。', usageHint: '「劝权」即劝说孙权。', examples: [
        { text: '时周瑜受使至番阳，肃劝权召瑜还。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '鲁肃劝孙权召回周瑜。', translation: '当时周瑜奉命到番阳，鲁肃劝孙权把周瑜召回来。', wordTranslation: '劝，劝说' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「劝」古义偏「勉励」，今义偏「劝说」，属古今异义，须辨语境。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'que', char: '却', pinyin: 'què', category: '实词', pos: '动词/副词',
    summary: '退、使退却；推辞、拒绝；再、回头。',
    examPoint: '考点：① 动词使动，使……退却（「连却之」）；② 动词，推辞、拒绝（「却之」）；③ 副词，再、回头（「却话」）。「却」的使动用法是高频。',
    senses: [
      { id: 'que-s1', gloss: '动词使动，使……退却', modern: '击退 / 使……退', scene: '军事用语。', usageHint: '「连却之」即接连击退他们。', examples: [
        { text: '后秦击赵者再，李牧连却之。', source: '《六国论》', author: '苏洵', era: '北宋', context: '论赵之抗秦。', translation: '后来秦国两次攻打赵国，李牧接连击退了秦军。', wordTranslation: '却，使……退却（使动）' }
      ] },
      { id: 'que-s2', gloss: '副词，再、回头', modern: '再 / 回头', scene: '表动作重复或回顾。', usageHint: '「却话」即回头再说。', examples: [
        { text: '何当共剪西窗烛，却话巴山夜雨时。', source: '《夜雨寄北》', author: '李商隐', era: '唐', context: '悬想重逢之景。', translation: '什么时候才能一起在西窗下剪烛夜谈，回头再说说巴山夜雨时的情景呢。', wordTranslation: '却，再、回头' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「却」作使动「使……退却」在《六国论》中出现，是翻译采分点。', ref: '高考·文言实词' }
    ],
    flexUsage: { has: true, items: [
      { type: '使动用法', text: '李牧连却之。', source: '《六国论》', author: '苏洵', era: '北宋', explanation: '「却」使动，使秦军退却。' }
    ] }
  },

  {
    id: 'ru', char: '如', pinyin: 'rú', category: '实词', pos: '动词/连词',
    summary: '到……去；像；比得上；如果、至于。',
    examPoint: '考点：① 动词，到……去（「如厕」）；② 动词，像（「如」）；③ 动词，比得上（「不如」）；④ 连词，如果、至于（「如其」）。「如」表「到……去」是高频。',
    senses: [
      { id: 'ru-s1', gloss: '动词，到……去、往', modern: '到……去', scene: '后接处所。', usageHint: '「如厕」即上厕所。', examples: [
        { text: '坐须臾，沛公起如厕。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦借如厕离席。', translation: '坐了一会儿，沛公起身去上厕所。', wordTranslation: '如，到……去' }
      ] },
      { id: 'ru-s2', gloss: '动词，比得上；连词，如果', modern: '比得上 / 如果', scene: '表比较或假设。', usageHint: '「不如」即比不上。', examples: [
        { text: '沛公默然，曰：「固不如也。」', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦自认不敌项羽。', translation: '沛公沉默不语，说：「本来就比不上他啊。」', wordTranslation: '如，比得上' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「如」表「到……去」（如厕）是高频实词义，易误译为「像」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shan', char: '善', pinyin: 'shàn', category: '实词', pos: '形容词/动词',
    summary: '好的、善良；擅长；友好、亲善；认为……好。',
    examPoint: '考点：① 形容词，好、善良（「王曰：善」）；② 动词，擅长（「善口技」）；③ 动词，与……交好（「素善留侯」）；④ 意动，认为……好。高考重「擅长」与「交好」。',
    senses: [
      { id: 'shan-s1', gloss: '动词，擅长', modern: '擅长', scene: '后接技艺。', usageHint: '「善口技」即擅长口技。', examples: [
        { text: '京中有善口技者。', source: '《口技》', author: '林嗣环', era: '清', context: '介绍口技表演者。', translation: '京城里有一个擅长口技的人。', wordTranslation: '善，擅长' }
      ] },
      { id: 'shan-s2', gloss: '动词，与……交好', modern: '与……友好', scene: '后接人。', usageHint: '「素善」即一向交好。', examples: [
        { text: '楚左尹项伯者，项羽季父也，素善留侯张良。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯与张良交好。', translation: '楚国的左尹项伯，是项羽的叔父，一向与留侯张良交好。', wordTranslation: '善，与……交好' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「善」作动词「擅长」「与……交好」是高频，翻译不可一律译「善良」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shao', char: '少', pinyin: 'shǎo / shào', category: '实词', pos: '形容词/副词',
    summary: '少；年轻（shào）；稍微；一会儿。',
    examPoint: '考点：① 形容词，少；② 形容词，年轻（读 shào，「少时」）；③ 副词，稍微（「少舒」）。「少」表「稍微」与「年轻」是高频。',
    senses: [
      { id: 'shao-s1', gloss: '形容词，年轻（shào）', modern: '年轻', scene: '表年纪小。', usageHint: '读 shào。', examples: [
        { text: '陈涉少时，尝与人佣耕。', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '介绍陈涉早年。', translation: '陈涉年轻的时候，曾经同别人一起被雇佣耕地。', wordTranslation: '少，年轻' }
      ] },
      { id: 'shao-s2', gloss: '副词，稍微', modern: '稍微', scene: '表程度轻。', usageHint: '「少舒」即稍微放松。', examples: [
        { text: '宾客意少舒，稍稍正坐。', source: '《口技》', author: '林嗣环', era: '清', context: '写听众神情稍缓。', translation: '客人们的心情稍微放松了些，渐渐坐正了身子。', wordTranslation: '少，稍微' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「少」读 shào 表年轻、读 shǎo 表少量/稍微，多音多义是高频考点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'she', char: '涉', pinyin: 'shè', category: '实词', pos: '动词',
    summary: '渡水；经历；涉足、散步。',
    examPoint: '考点：① 动词，渡水（「涉江」）；② 动词，经历（「涉险」）；③ 动词，涉足、散步（「日涉」）。「涉」本义渡水，引申为经历。',
    senses: [
      { id: 'she-s1', gloss: '动词，渡水', modern: '渡（水）', scene: '本义。', usageHint: '「涉江」即渡江。', examples: [
        { text: '楚人有涉江者，其剑自舟中坠于水。', source: '《刻舟求剑》', author: '吕不韦', era: '先秦', context: '刻舟求剑寓言。', translation: '楚国有个渡江的人，他的剑从船上掉进水里。', wordTranslation: '涉，渡' }
      ] },
      { id: 'she-s2', gloss: '动词，涉足、散步', modern: '涉足 / 散步', scene: '引申义。', usageHint: '「日涉」即每天散步。', examples: [
        { text: '园日涉以成趣，门虽设而常关。', source: '《归去来兮辞》', author: '陶渊明', era: '东晋', context: '写归隐田园之乐。', translation: '每天到园中散步自成乐趣，园门虽然设置着却常常关闭。', wordTranslation: '涉，散步、涉足' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「涉」由「渡水」引申为「经历、涉足」，翻译须据语境。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'sheng', char: '胜', pinyin: 'shèng / shēng', category: '实词', pos: '动词/形容词',
    summary: '战胜；超过；优美的；尽（shēng）；承受（shēng）。',
    examPoint: '考点：① 动词，战胜（「胜负」）；② 动词，承受、禁得起（读 shēng，「不胜杯杓」）；③ 动词，尽（读 shēng，「不胜」）；④ 形容词，优美的（「胜状」）。「胜」读 shēng 表「承受/尽」是高频易错。',
    senses: [
      { id: 'sheng-s1', gloss: '动词，承受、禁得起（shēng）', modern: '承受', scene: '读 shēng。', usageHint: '「不胜杯杓」即承受不了酒力。', examples: [
        { text: '沛公不胜杯杓，不能辞。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦借酒醉离席。', translation: '沛公承受不了酒力，不能亲自告辞。', wordTranslation: '胜，承受（shēng）' }
      ] },
      { id: 'sheng-s2', gloss: '形容词，优美的；动词，超过', modern: '优美的 / 超过', scene: '表美好或超出。', usageHint: '「胜状」即美景。', examples: [
        { text: '予观夫巴陵胜状，在洞庭一湖。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '总写岳阳楼胜景。', translation: '我看那巴陵郡的美好景色，全在洞庭湖上。', wordTranslation: '胜，优美的' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「胜」读 shēng 表「承受、尽」（不胜杯杓、不胜枚举），读 shèng 表「战胜/优美」，多音多义高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shi', char: '识', pinyin: 'shí / zhì', category: '实词', pos: '动词',
    summary: '知道、认识；通「志」，记住（zhì）。',
    examPoint: '考点：① 动词，知道、认识（「不识有诸」）；② 通「志」，记住（读 zhì，「默而识之」）。「识」通「志」是高频通假。',
    senses: [
      { id: 'shi-s1', gloss: '动词，知道、认识', modern: '知道 / 认识', scene: '本义。', usageHint: '「不识」即不知道。', examples: [
        { text: '不识有诸？', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '齐宣王问孟子。', translation: '不知道有这件事吗？', wordTranslation: '识，知道' }
      ] },
      { id: 'shi-s2', gloss: '通「志」，记住（zhì）', modern: '记住', scene: '通假用法。', usageHint: '读 zhì。', examples: [
        { text: '默而识之，学而不厌，诲人不倦。', source: '《论语·述而》', author: '孔子及弟子', era: '先秦', context: '孔子自述治学。', translation: '默默地记住（所学的知识），学习不觉得满足，教导别人不知疲倦。', wordTranslation: '识，通「志」，记住' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「识」通「志」表「记住」，读 zhì，是高频通假字。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '识：通「志」，记住', modern: '识：认识', text: '默而识之。', source: '《论语·述而》', author: '孔子及弟子', explanation: '通假字，「识」通「志」。' }
    ] }
  },

  {
    id: 'shi2', char: '使', pinyin: 'shǐ', category: '实词', pos: '动词/名词/连词',
    summary: '派遣；让、使；使者；假使。',
    examPoint: '考点：① 动词，派遣（「使屈原」）；② 动词，让、使（「使归赵」）；③ 名词，使者；④ 连词，假使（「使六国」）。「使」表「假使」是高频。',
    senses: [
      { id: 'shi2-s1', gloss: '动词，派遣；让、使', modern: '派遣 / 让', scene: '表支使。', usageHint: '「使归赵」即让他回赵国。', examples: [
        { text: '怀王使屈原造为宪令。', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '楚怀王命屈原立法。', translation: '楚怀王让屈原制定国家法令。', wordTranslation: '使，派遣、让' }
      ] },
      { id: 'shi2-s2', gloss: '连词，假使', modern: '假使 / 如果', scene: '表假设。', usageHint: '「使六国各爱其人」即假使六国各自爱护百姓。', examples: [
        { text: '使六国各爱其人，则足以拒秦。', source: '《阿房宫赋》', author: '杜牧', era: '唐', context: '论六国自保之道。', translation: '假使六国各自爱护自己的百姓，就足以抵抗秦国。', wordTranslation: '使，假使' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「使」作连词「假使」与动词「派遣/让」须区分，翻译常考。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shi3', char: '是', pinyin: 'shì', category: '实词', pos: '代词/形容词/动词',
    summary: '这；对的、正确；表判断（是）。',
    examPoint: '考点：① 代词，这（「是寡人之过」）；② 形容词，对的、正确（「今是而昨非」）；③ 动词，表判断（后起义）。先秦「是」多作指示代词，是高频易错。',
    senses: [
      { id: 'shi3-s1', gloss: '代词，这、此', modern: '这', scene: '先秦高频。', usageHint: '「是寡人之过」即这是我的过错。', examples: [
        { text: '是寡人之过也。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '郑文公向烛之武认错。', translation: '这是我的过错。', wordTranslation: '是，这（指示代词）' }
      ] },
      { id: 'shi3-s2', gloss: '形容词，对的、正确', modern: '对 / 正确', scene: '与「非」相对。', usageHint: '「今是而昨非」即今天对而昨天错。', examples: [
        { text: '实迷途其未远，觉今是而昨非。', source: '《归去来兮辞》', author: '陶渊明', era: '东晋', context: '陶渊明悔悟归隐。', translation: '确实走入迷途还不算远，已觉悟到今天是对的而昨天是错的。', wordTranslation: '是，对、正确' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '先秦「是」多作指示代词「这」，非判断词「是」，是文言高频易错点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shi4', char: '适', pinyin: 'shì / dí', category: '实词', pos: '动词/副词',
    summary: '到、往；出嫁；恰好；适合。',
    examPoint: '考点：① 动词，到、往（「适临汝」）；② 动词，女子出嫁（「始适」）；③ 副词，恰好、刚才（「适得」）。「适」表「到」与「出嫁」是高频。',
    senses: [
      { id: 'shi4-s1', gloss: '动词，到、往', modern: '到……去', scene: '后接处所。', usageHint: '「适临汝」即到临汝去。', examples: [
        { text: '余自齐安舟行适临汝。', source: '《石钟山记》', author: '苏轼', era: '北宋', context: '苏轼赴临汝途中游石钟山。', translation: '我从齐安坐船到临汝去。', wordTranslation: '适，到……去' }
      ] },
      { id: 'shi4-s2', gloss: '动词，女子出嫁', modern: '出嫁', scene: '古称女子嫁人为适。', usageHint: '「始适」即刚出嫁。', examples: [
        { text: '贫贱有此女，始适还家门。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘母劝子另娶。', translation: '贫贱人家有这样一个女儿，刚出嫁不久就被休回娘家。', wordTranslation: '适，出嫁' }
      ] },
      { id: 'shi4-s3', gloss: '副词，恰好、刚才', modern: '恰好 / 刚才', scene: '表时间巧合。', usageHint: '「适得」即刚才收到。', examples: [
        { text: '适得府君书，明日来迎汝。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘母转告太守提亲。', translation: '刚才收到太守的信，明天就来迎娶你。', wordTranslation: '适，刚才' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「适」表「到……去」与「女子出嫁」是古义，与今义「适合」不同，属高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shu', char: '书', pinyin: 'shū', category: '实词', pos: '名词/动词',
    summary: '书信；书写；书籍；字条。',
    examPoint: '考点：① 名词，书信（「家书」）；② 动词，书写（「丹书帛」）；③ 名词，字条、文书（「鱼腹中书」）。「书」表「书信」是高频。',
    senses: [
      { id: 'shu-s1', gloss: '名词，书信', modern: '书信 / 信', scene: '表信件。', usageHint: '「家书」即家信。', examples: [
        { text: '烽火连三月，家书抵万金。', source: '《春望》', author: '杜甫', era: '唐', context: '战乱中盼家信。', translation: '战火接连几个月不断，一封家信抵得上万两黄金。', wordTranslation: '书，书信' }
      ] },
      { id: 'shu-s2', gloss: '动词，书写；名词，字条', modern: '写 / 字条', scene: '表书写。', usageHint: '「丹书帛」即用朱砂写在绸上。', examples: [
        { text: '乃丹书帛曰「陈胜王」，置人所罾鱼腹中。', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '陈胜吴广起义前的谋划。', translation: '就用朱砂在绸子上写下「陈胜王」，放到别人捕的鱼的肚子里。', wordTranslation: '书，写' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「书」在文言中常指「书信」或「写」，与今义「书籍」需据语境区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shu2', char: '孰', pinyin: 'shú', category: '实词', pos: '代词/副词',
    summary: '谁、什么；通「熟」，仔细、成熟。',
    examPoint: '考点：① 代词，谁、哪一个（「孰能无惑」）；② 通「熟」，仔细（「孰计议之」）。「孰」作疑问代词是高频。',
    senses: [
      { id: 'shu2-s1', gloss: '代词，谁、哪一个', modern: '谁', scene: '表疑问。', usageHint: '「孰能无惑」即谁能没有疑惑。', examples: [
        { text: '人非生而知之者，孰能无惑？', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论从师之必要。', translation: '人不是生下来就懂得道理的，谁能没有疑惑？', wordTranslation: '孰，谁' }
      ] },
      { id: 'shu2-s2', gloss: '通「熟」，仔细', modern: '仔细 / 周详', scene: '通假用法。', usageHint: '「孰计议之」即仔细商议。', examples: [
        { text: '唯大王与群臣孰计议之。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如请赵王慎重。', translation: '希望大王和群臣仔细商议这件事。', wordTranslation: '孰，通「熟」，仔细' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「孰」通「熟」表「仔细」是通假高频，读 shú。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '孰：通「熟」，仔细', modern: '孰：谁', text: '孰计议之。', source: '《廉颇蔺相如列传》', author: '司马迁', explanation: '通假字，「孰」通「熟」。' }
    ] }
  },

  {
    id: 'shu3', char: '属', pinyin: 'shǔ / zhǔ', category: '实词', pos: '动词/名词',
    summary: '属于、隶属；类；连接；通「嘱」，嘱托（zhǔ）。',
    examPoint: '考点：① 名词，类（「忠之属」）；② 动词，连接；③ 通「嘱」，嘱托（读 zhǔ，「属予作文」）。「属」通「嘱」是高频通假。',
    senses: [
      { id: 'shu3-s1', gloss: '名词，类、等辈', modern: '类 / 等', scene: '表类别。', usageHint: '「之属」即这一类。', examples: [
        { text: '忠之属也，可以一战。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '曹刿论战之条件。', translation: '这是尽了本职的一类事情，可以凭借这个条件打一仗。', wordTranslation: '属，类' }
      ] },
      { id: 'shu3-s2', gloss: '通「嘱」，嘱托（zhǔ）', modern: '嘱托', scene: '通假用法。', usageHint: '读 zhǔ。', examples: [
        { text: '属予作文以记之。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '滕子京嘱托作记。', translation: '嘱托我写一篇文章来记述这件事。', wordTranslation: '属，通「嘱」，嘱托' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「属」通「嘱」表「嘱托」，读 zhǔ，是高频通假字。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '属：通「嘱」，嘱托', modern: '属：属于', text: '属予作文以记之。', source: '《岳阳楼记》', author: '范仲淹', explanation: '通假字，「属」通「嘱」。' }
    ] }
  },

  {
    id: 'shu4', char: '数', pinyin: 'shù / shǔ / shuò', category: '实词', pos: '名词/动词/副词',
    summary: '数目；计算、列举（shǔ）；命运；屡次（shuò）。',
    examPoint: '考点：① 名词，数目；② 动词，计算、数说（读 shǔ）；③ 名词，命运、天数；④ 副词，屡次（读 shuò，「数目项王」）。「数」多音多义高频。',
    senses: [
      { id: 'shu4-s1', gloss: '动词，计算（shǔ）', modern: '计算 / 数说', scene: '表计数。', usageHint: '读 shǔ。', examples: [
        { text: '蒙冲斗舰乃以千数。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '写曹操水军之盛。', translation: '战船竟以千来计算。', wordTranslation: '数，计算（shǔ）' }
      ] },
      { id: 'shu4-s2', gloss: '副词，屡次（shuò）', modern: '屡次 / 多次', scene: '读 shuò。', usageHint: '「数目项王」即屡次向项王使眼色。', examples: [
        { text: '范增数目项王，举所佩玉玦以示之者三。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增示意项羽杀刘邦。', translation: '范增屡次向项王使眼色，多次举起佩带的玉玦示意项王。', wordTranslation: '数，屡次（shuò）' }
      ] },
      { id: 'shu4-s3', gloss: '名词，命运、天数', modern: '命运 / 天数', scene: '表气数。', usageHint: '「胜负之数」即胜败的命运。', examples: [
        { text: '则胜负之数，存亡之理，当与秦相较，或未易量。', source: '《六国论》', author: '苏洵', era: '北宋', context: '论六国若合力或可不亡。', translation: '那么胜败的命运，存亡的道理，要是与秦国相比较，或许还不容易衡量。', wordTranslation: '数，命运' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「数」多音：shù 数目/命运、shǔ 计算、shuò 屡次，读音辨义是高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shuai', char: '率', pinyin: 'shuài / lǜ', category: '实词', pos: '动词/副词',
    summary: '率领；一概、全都；概率（lǜ）。',
    examPoint: '考点：① 动词，率领（「率妻子」）；② 副词，一概、全都（「率赂秦」）。「率」表「全都」是高频。',
    senses: [
      { id: 'shuai-s1', gloss: '动词，率领', modern: '率领', scene: '表带领。', usageHint: '「率妻子」即带领妻儿。', examples: [
        { text: '率妻子邑人来此绝境，不复出焉。', source: '《桃花源记》', author: '陶渊明', era: '东晋', context: '桃花源中人避乱。', translation: '带领妻子儿女和乡邻来到这与世隔绝的地方，不再出去。', wordTranslation: '率，率领' }
      ] },
      { id: 'shuai-s2', gloss: '副词，一概、全都', modern: '全都 / 一概', scene: '表总括。', usageHint: '「率赂秦」即全都贿赂秦国。', examples: [
        { text: '六国互丧，率赂秦耶？', source: '《六国论》', author: '苏洵', era: '北宋', context: '设问六国灭亡之因。', translation: '六国相继灭亡，都是因为贿赂秦国吗？', wordTranslation: '率，全都' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「率」作副词「全都」在《六国论》中出现，易误译为「率领」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'shuo', char: '说', pinyin: 'shuō / shuì / yuè', category: '实词', pos: '动词',
    summary: '讲述；劝说（shuì）；通「悦」（yuè）。',
    examPoint: '考点：① 动词，讲述（「说尽」）；② 动词，劝说、游说（读 shuì）；③ 通「悦」，高兴（读 yuè）。「说」多音多义高频。',
    senses: [
      { id: 'shuo-s1', gloss: '动词，讲述、说明', modern: '讲述 / 说明', scene: '本义。', usageHint: '读 shuō。', examples: [
        { text: '低眉信手续续弹，说尽心中无限事。', source: '《琵琶行》', author: '白居易', era: '唐', context: '写琵琶女弹奏。', translation: '低着头随手连续弹奏，说尽了心中无限的心事。', wordTranslation: '说，讲述' }
      ] },
      { id: 'shuo-s2', gloss: '通「悦」，高兴（yuè）', modern: '高兴', scene: '通假用法。', usageHint: '读 yuè。', examples: [
        { text: '秦伯说，与郑人盟。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '烛之武说退秦师。', translation: '秦伯很高兴，与郑国签订了盟约。', wordTranslation: '说，通「悦」，高兴' }
      ] },
      { id: 'shuo-s3', gloss: '动词，劝说、游说（shuì）', modern: '劝说', scene: '读 shuì。', usageHint: '「说项羽」即劝说项羽。', examples: [
        { text: '范增说项羽曰：「沛公居山东时，贪于财货……」', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增劝项羽除刘邦。', translation: '范增劝说项羽道：「沛公在崤山以东时，贪恋财物……」', wordTranslation: '说，劝说（shuì）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「说」通「悦」读 yuè、作「劝说」读 shuì，多音多义是高频考点。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '说：通「悦」，高兴', modern: '说：说话', text: '秦伯说。', source: '《烛之武退秦师》', author: '左丘明', explanation: '通假字，「说」通「悦」。' }
    ] }
  },

  {
    id: 'si', char: '私', pinyin: 'sī', category: '实词', pos: '形容词/动词/副词',
    summary: '私人的；偏爱；私下。',
    examPoint: '考点：① 动词，偏爱（「私我也」）；② 副词，私下（「私见」）；③ 名词，私交（「有私」）。「私」表「偏爱」是高频。',
    senses: [
      { id: 'si-s1', gloss: '动词，偏爱', modern: '偏爱', scene: '表偏袒。', usageHint: '「私我」即偏爱我。', examples: [
        { text: '吾妻之美我者，私我也。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '邹忌自省受蒙蔽之由。', translation: '我的妻子认为我美，是偏爱我。', wordTranslation: '私，偏爱' }
      ] },
      { id: 'si-s2', gloss: '副词，私下', modern: '私下', scene: '表秘密。', usageHint: '「私见」即私下会见。', examples: [
        { text: '项伯乃夜驰之沛公军，私见张良，具告以事。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯夜访张良。', translation: '项伯于是连夜骑马到沛公军营，私下会见张良，把事情全都告诉了他。', wordTranslation: '私，私下' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「私」作动词「偏爱」在《邹忌讽齐王纳谏》中高频，翻译为「偏爱」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'su', char: '素', pinyin: 'sù', category: '实词', pos: '名词/形容词/副词',
    summary: '白绢；白色的；一向、素来；朴素。',
    examPoint: '考点：① 副词，一向、素来（「素善」）；② 名词，白绢（「织素」）；③ 形容词，白色的（「素湍」）。「素」表「一向」是高频。',
    senses: [
      { id: 'su-s1', gloss: '副词，一向、素来', modern: '一向 / 素来', scene: '表一贯。', usageHint: '「素善」即一向交好。', examples: [
        { text: '楚左尹项伯者，项羽季父也，素善留侯张良。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯与张良交好。', translation: '楚国的左尹项伯，是项羽的叔父，一向与留侯张良交好。', wordTranslation: '素，一向' }
      ] },
      { id: 'su-s2', gloss: '名词，白绢；形容词，白色的', modern: '白绢 / 白色', scene: '本义。', usageHint: '「织素」即织白绢。', examples: [
        { text: '十三能织素，十四学裁衣。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘兰芝自述才艺。', translation: '十三岁能织白绢，十四岁学会裁衣。', wordTranslation: '素，白绢' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「素」作副词「一向」在《鸿门宴》中高频，翻译为「向来、平素」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'tang', char: '汤', pinyin: 'tāng / shāng', category: '实词', pos: '名词',
    summary: '热水；汤药；水势浩大（shāng）。',
    examPoint: '考点：① 名词，热水（「持汤沃灌」）；② 名词，汤药（「汤药」）；③ 形容词，水势浩大（读 shāng，「汤汤」）。「汤」古义为「热水」是高频古今异义。',
    senses: [
      { id: 'tang-s1', gloss: '名词，热水', modern: '热水', scene: '古义。', usageHint: '「持汤沃灌」即拿热水浇洗。', examples: [
        { text: '媵人持汤沃灌，以衾拥覆，久而乃和。', source: '《送东阳马生序》', author: '宋濂', era: '明', context: '宋濂自述求学苦寒。', translation: '服侍的人拿来热水给我浇洗，用被子裹着盖好，很久才暖和过来。', wordTranslation: '汤，热水' }
      ] },
      { id: 'tang-s2', gloss: '形容词，水势浩大（shāng）', modern: '水势浩大', scene: '读 shāng。', usageHint: '「汤汤」即水势浩大。', examples: [
        { text: '浩浩汤汤，横无际涯。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '写洞庭湖浩渺。', translation: '水势浩浩荡荡，宽阔无边。', wordTranslation: '汤汤，水势浩大（shāng）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「汤」古义为「热水」，「汤汤」读 shāng 表水势浩大，是古今异义与多音高频。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '汤：热水', modern: '汤：菜汤', text: '持汤沃灌。', source: '《送东阳马生序》', author: '宋濂', explanation: '古今异义，「汤」古为热水。' }
    ] }
  },

  {
    id: 'ti', char: '涕', pinyin: 'tì', category: '实词', pos: '名词',
    summary: '眼泪；鼻涕。',
    examPoint: '考点：① 名词，眼泪（「涕零」）；② 名词，鼻涕。古义多指「眼泪」，今义多指「鼻涕」，是古今异义。',
    senses: [
      { id: 'ti-s1', gloss: '名词，眼泪', modern: '眼泪', scene: '古义。', usageHint: '「涕零」即落泪。', examples: [
        { text: '今当远离，临表涕零，不知所言。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮临行上表。', translation: '现在即将远离，面对这篇表章泪流满面，不知说了些什么。', wordTranslation: '涕，眼泪' },
        { text: '士皆垂泪涕泣。', source: '《荆轲刺秦王》', author: '刘向', era: '西汉', context: '易水送别。', translation: '众人都流着眼泪哭泣。', wordTranslation: '涕，眼泪' }
      ] },
      { id: 'ti-s2', gloss: '名词，鼻涕', modern: '鼻涕', scene: '今义常用。', usageHint: '「涕泗」指眼泪和鼻涕。', examples: [
        { text: '寤寐无为，涕泗滂沱。', source: '《诗经·陈风·泽陂》', author: '佚名', era: '先秦', context: '写思慕之深切。', translation: '睡醒之后无所事事，眼泪鼻涕如雨滂沱。', wordTranslation: '涕，眼泪（泗为鼻涕）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「涕」古义为「眼泪」，今义为「鼻涕」，是古今异义高频词。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '涕：眼泪', modern: '涕：鼻涕', text: '临表涕零。', source: '《出师表》', author: '诸葛亮', explanation: '古今异义，「涕」古为眼泪。' }
    ] }
  },

  {
    id: 'tu', char: '徒', pinyin: 'tú', category: '实词', pos: '名词/副词',
    summary: '门徒、同类人；徒刑；白白地；只、仅仅。',
    examPoint: '考点：① 副词，只、仅仅（「徒以吾两人在」）；② 副词，白白地（「徒见欺」）；③ 名词，一类人（「迁徙之徒」）。「徒」表「只」与「白白」是高频。',
    senses: [
      { id: 'tu-s1', gloss: '副词，只、仅仅', modern: '只 / 仅仅', scene: '表限定。', usageHint: '「徒以」即只因为。', examples: [
        { text: '顾吾念之，强秦之所以不敢加兵于赵者，徒以吾两人在也。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如论将相和。', translation: '只是我考虑到，强大的秦国之所以不敢对赵国用兵，只因为有我们两人在。', wordTranslation: '徒，只' }
      ] },
      { id: 'tu-s2', gloss: '副词，白白地', modern: '白白地', scene: '表徒劳。', usageHint: '「徒见欺」即白白被欺骗。', examples: [
        { text: '秦城恐不可得，徒见欺。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如虑秦欺诈。', translation: '秦国的城池恐怕得不到，白白地被欺骗。', wordTranslation: '徒，白白地' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「徒」作副词表「只」或「白白地」，是文言高频虚化用法。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'wang2', char: '亡', pinyin: 'wáng / wú', category: '实词', pos: '动词',
    summary: '逃亡；灭亡；丢失；通「无」（wú）。',
    examPoint: '考点：① 动词，逃亡（「亡亦死」）；② 动词，灭亡；③ 动词，丢失（「亡羊」）；④ 通「无」，没有（读 wú，「亡以应」）。「亡」通「无」是高频通假。',
    senses: [
      { id: 'wang2-s1', gloss: '动词，逃亡', modern: '逃亡', scene: '本义。', usageHint: '「亡亦死」即逃跑也是死。', examples: [
        { text: '今亡亦死，举大计亦死，等死，死国可乎？', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '陈胜吴广谋划起义。', translation: '现在逃跑也是死，起义也是死，同样是死，为国事而死可以吗？', wordTranslation: '亡，逃亡' }
      ] },
      { id: 'wang2-s2', gloss: '通「无」，没有（wú）', modern: '没有', scene: '通假用法。', usageHint: '读 wú。', examples: [
        { text: '河曲智叟亡以应。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '智叟被愚公驳倒。', translation: '河曲智叟没有话来回答。', wordTranslation: '亡，通「无」，没有' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「亡」通「无」表「没有」，读 wú，是高频通假字；「亡」本义为逃亡、灭亡。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '亡：通「无」，没有', modern: '亡：死亡/灭亡', text: '亡以应。', source: '《愚公移山》', author: '列御寇', explanation: '通假字，「亡」通「无」。' }
    ] }
  },

  {
    id: 'wang3', char: '望', pinyin: 'wàng', category: '实词', pos: '动词/名词',
    summary: '远看、观察；盼望；名望；农历十五。',
    examPoint: '考点：① 动词，远看、观察（「望其气」）；② 动词，盼望（「望将军至」）；③ 名词，名望（「德隆望尊」）。「望」表「名望」是高频。',
    senses: [
      { id: 'wang3-s1', gloss: '动词，远看、观察', modern: '远看 / 观察', scene: '本义。', usageHint: '「望其气」即观察云气。', examples: [
        { text: '吾令人望其气，皆为龙虎，成五采，此天子气也。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增劝项羽除刘邦。', translation: '我派人观察他那边的云气，都是龙虎的形状，呈现五彩，这是天子的云气啊。', wordTranslation: '望，观察' }
      ] },
      { id: 'wang3-s2', gloss: '名词，名望', modern: '名望', scene: '表声望。', usageHint: '「德隆望尊」即德高望重。', examples: [
        { text: '先达德隆望尊，门人弟子填其室。', source: '《送东阳马生序》', author: '宋濂', era: '明', context: '写乡贤德高望重。', translation: '那位有德行有学问的前辈德高望重，门人弟子挤满了他的屋子。', wordTranslation: '望，名望' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「望」由「远看」引申为「盼望」「名望」，须据语境选义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'e', char: '恶', pinyin: 'è / wù / wū', category: '实词', pos: '形容词/动词/代词',
    summary: '坏的；厌恶（wù）；哪里、怎么（wū）。',
    examPoint: '考点：① 动词，厌恶（读 wù）；② 代词，哪里、怎么（读 wū，「彼恶知之」）；③ 形容词，坏的。多音多义高频。',
    senses: [
      { id: 'e-s1', gloss: '动词，厌恶（wù）', modern: '厌恶', scene: '读 wù。', usageHint: '「所恶」即所厌恶的。', examples: [
        { text: '所恶有甚于死者，故患有所不辟也。', source: '《鱼我所欲也》', author: '孟轲', era: '先秦', context: '孟子论舍生取义。', translation: '所厌恶的还有超过死亡的，所以有的祸患我不躲避。', wordTranslation: '恶，厌恶（wù）' }
      ] },
      { id: 'e-s2', gloss: '代词，哪里、怎么（wū）', modern: '哪里 / 怎么', scene: '读 wū。', usageHint: '「恶知」即怎么知道。', examples: [
        { text: '彼恶知之？', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '孟子论王道。', translation: '他哪里知道呢？', wordTranslation: '恶，怎么（wū）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「恶」读 wù 表厌恶、读 wū 表「怎么/哪里」、读 è 表坏的，多音多义高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'wei2', char: '微', pinyin: 'wēi', category: '实词', pos: '形容词/副词',
    summary: '细小；隐蔽、含蓄；如果没有；低微。',
    examPoint: '考点：① 副词，如果没有（「微斯人」）；② 形容词，含蓄（「其辞微」）；③ 形容词，低微（「微贱」）。「微」表「如果没有」是高频。',
    senses: [
      { id: 'wei2-s1', gloss: '副词，如果没有', modern: '如果没有', scene: '表假设否定。', usageHint: '「微斯人」即如果没有这种人。', examples: [
        { text: '微斯人，吾谁与归？', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '范仲淹感慨古仁人。', translation: '如果没有这种人，我同谁一道呢？', wordTranslation: '微，如果没有' }
      ] },
      { id: 'wei2-s2', gloss: '形容词，含蓄；低微', modern: '含蓄 / 低微', scene: '形容言辞或身份。', usageHint: '「其辞微」即言辞含蓄。', examples: [
        { text: '其文约，其辞微，其志洁，其行廉。', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '司马迁评屈原。', translation: '他的文笔简约，他的言辞含蓄，他的志趣高洁，他的品行端正。', wordTranslation: '微，含蓄' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「微」作副词表「如果没有」是高频虚化用法，翻译为「如果没有」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xi', char: '悉', pinyin: 'xī', category: '实词', pos: '副词/动词',
    summary: '全都；详尽知道。',
    examPoint: '考点：① 副词，全都（「悉以咨之」）；② 动词，详尽地知道（「悉意」）。「悉」表「全都」是高频。',
    senses: [
      { id: 'xi-s1', gloss: '副词，全都', modern: '全都', scene: '表总括。', usageHint: '「悉以咨之」即都拿来询问他们。', examples: [
        { text: '愚以为营中之事，悉以咨之，必能使行阵和睦。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮荐贤。', translation: '我认为军营中的事情，都拿来询问他们，一定能使军队团结和睦。', wordTranslation: '悉，全都' }
      ] },
      { id: 'xi-s2', gloss: '动词，详尽地知道', modern: '详尽知道', scene: '表尽知。', usageHint: '「悉意」即尽意。', examples: [
        { text: '书不能悉意，略陈固陋。', source: '《报任安书》', author: '司马迁', era: '西汉', context: '司马迁述作书之意。', translation: '书信不能详尽地表达心意，只是粗略地陈述浅陋之见。', wordTranslation: '悉，详尽' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「悉」作副词「全都」在《出师表》中高频，与「咸」「皆」同类。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xiang', char: '相', pinyin: 'xiāng / xiàng', category: '实词', pos: '副词/动词/名词',
    summary: '互相；察看（xiàng）；辅佐；宰相（xiàng）。',
    examPoint: '考点：① 副词，互相（「相与」）；② 动词，察看、相貌（读 xiàng）；③ 动词，辅佐；④ 名词，宰相。多音多义高频。',
    senses: [
      { id: 'xiang-s1', gloss: '副词，互相', modern: '互相', scene: '读 xiāng。', usageHint: '「相与」即互相交往。', examples: [
        { text: '卒相与欢，为刎颈之交。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '廉颇负荆请罪。', translation: '终于互相和好，成为誓同生死的朋友。', wordTranslation: '相，互相' }
      ] },
      { id: 'xiang-s2', gloss: '动词，察看；名词，相貌（xiàng）', modern: '察看 / 相貌', scene: '读 xiàng。', usageHint: '「薄禄相」即福薄的相貌。', examples: [
        { text: '儿已薄禄相，幸复得此妇。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '焦母论儿子。', translation: '儿子已经是福薄的相貌，幸而又娶到这个媳妇。', wordTranslation: '相，相貌（xiàng）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「相」读 xiāng 表互相、读 xiàng 表察看/相貌/宰相，多音多义高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xie', char: '谢', pinyin: 'xiè', category: '实词', pos: '动词',
    summary: '道歉、谢罪；推辞；感谢；告诉。',
    examPoint: '考点：① 动词，道歉、谢罪（「谢项王」）；② 动词，推辞（「谢媒人」）；③ 动词，感谢（「拜谢」）。「谢」表「道歉」是高频易错。',
    senses: [
      { id: 'xie-s1', gloss: '动词，道歉、谢罪', modern: '道歉 / 谢罪', scene: '古义高频。', usageHint: '「谢项王」即向项王谢罪。', examples: [
        { text: '旦日不可不蚤自来谢项王。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯劝刘邦赴鸿门谢罪。', translation: '明天不可不早些亲自来向项王谢罪。', wordTranslation: '谢，道歉、谢罪' }
      ] },
      { id: 'xie-s2', gloss: '动词，推辞；感谢', modern: '推辞 / 感谢', scene: '表拒绝或致谢。', usageHint: '「谢媒人」即谢绝媒人。', examples: [
        { text: '阿母谢媒人：「女子先有誓，老姥岂敢言！」', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘母谢绝媒人。', translation: '母亲谢绝媒人说：「女儿先前有过誓愿，我老太婆怎敢多说！」', wordTranslation: '谢，推辞、谢绝' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「谢」在文言中常表「道歉、谢罪」或「推辞」，与今义「感谢」不同，属高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xin', char: '信', pinyin: 'xìn / shēn', category: '实词', pos: '名词/副词/动词',
    summary: '诚信；确实；书信、使者；信任；通「伸」（shēn）。',
    examPoint: '考点：① 副词，确实（「信可乐也」）；② 名词，使者、媒人（「断来信」）；③ 动词，信任。多义须据语境。',
    senses: [
      { id: 'xin-s1', gloss: '副词，确实', modern: '确实 / 实在', scene: '表肯定。', usageHint: '「信可」即实在可以。', examples: [
        { text: '信可乐也。', source: '《兰亭集序》', author: '王羲之', era: '东晋', context: '兰亭集会之乐。', translation: '实在是可以快乐的。', wordTranslation: '信，确实' }
      ] },
      { id: 'xin-s2', gloss: '名词，使者、媒人', modern: '使者', scene: '表传信之人。', usageHint: '「断来信」即回绝来做媒的使者。', examples: [
        { text: '自可断来信，徐徐更谓之。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘母劝女回绝媒人。', translation: '你可以回绝来做媒的使者，慢慢地再讲这件事。', wordTranslation: '信，使者（媒人）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「信」作副词「确实」与名词「使者」是古义，须与今义「信任/书信」区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xing', char: '兴', pinyin: 'xīng / xìng', category: '实词', pos: '动词/名词',
    summary: '兴起、兴办；发动；兴致（xìng）。',
    examPoint: '考点：① 动词，兴起、复兴（「兴复汉室」）；② 动词，发动；③ 名词，兴致（读 xìng）。「兴」多音多义。',
    senses: [
      { id: 'xing-s1', gloss: '动词，兴起、复兴', modern: '兴起 / 复兴', scene: '表振起。', usageHint: '「兴复」即复兴。', examples: [
        { text: '庶竭驽钝，攘除奸凶，兴复汉室。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮表北伐之志。', translation: '希望竭尽我平庸的才能，铲除奸邪凶恶之人，复兴汉室。', wordTranslation: '兴，复兴' }
      ] },
      { id: 'xing-s2', gloss: '名词，兴致（xìng）', modern: '兴致', scene: '读 xìng。', usageHint: '「兴尽」即兴致尽了。', examples: [
        { text: '兴尽晚回舟，误入藕花深处。', source: '《如梦令》', author: '李清照', era: '宋', context: '写游湖晚归。', translation: '兴致尽了才在傍晚划船回去，却误入荷花深处。', wordTranslation: '兴，兴致（xìng）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「兴」读 xīng 表兴起、读 xìng 表兴致，多音多义高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xing2', char: '行', pinyin: 'xíng / háng', category: '实词', pos: '动词/名词',
    summary: '走、施行；品行；队伍（háng）；将要。',
    examPoint: '考点：① 动词，走、施行（「三人行」）；② 名词，队伍（读 háng，「皆次当行」）；③ 副词，将要（「行将」）。「行」多音多义高频。',
    senses: [
      { id: 'xing2-s1', gloss: '动词，走、施行', modern: '走 / 施行', scene: '本义。', usageHint: '「三人行」即三人同行。', examples: [
        { text: '三人行，必有我师焉。', source: '《论语·述而》', author: '孔子及弟子', era: '先秦', context: '孔子论学无常师。', translation: '三个人一同走路，其中必定有可以做我老师的人。', wordTranslation: '行，走' }
      ] },
      { id: 'xing2-s2', gloss: '名词，队伍（háng）', modern: '队伍 / 行列', scene: '读 háng。', usageHint: '「皆次当行」即都编在戍边队伍中。', examples: [
        { text: '陈涉、吴广皆次当行，为屯长。', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '陈胜吴广被征戍边。', translation: '陈涉、吴广都被编入戍边的队伍，担任小头目。', wordTranslation: '行，队伍（háng）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「行」读 xíng 表行走、读 háng 表行列队伍，多音多义高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xing3', char: '幸', pinyin: 'xìng', category: '实词', pos: '形容词/副词/动词',
    summary: '幸运；幸亏；宠幸；希望（敬辞）。',
    examPoint: '考点：① 副词，幸亏、幸而（「幸赦臣」）；② 动词，宠幸（「无所幸」）；③ 敬辞，希望（「幸可」）。「幸」表「宠幸」是高频。',
    senses: [
      { id: 'xing3-s1', gloss: '副词，幸亏；敬辞，希望', modern: '幸亏 / 希望', scene: '表侥幸或敬求。', usageHint: '「幸赦臣」即幸亏宽恕我。', examples: [
        { text: '臣从其计，大王亦幸赦臣。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如述完璧归赵。', translation: '我听从了他的计策，大王也幸亏宽恕了我。', wordTranslation: '幸，幸亏' }
      ] },
      { id: 'xing3-s2', gloss: '动词，宠幸', modern: '宠幸', scene: '表帝王宠爱。', usageHint: '「无所幸」即没有宠幸谁。', examples: [
        { text: '沛公居山东时，贪于财货，好美姬。今入关，财物无所取，妇女无所幸。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增论刘邦志不在小。', translation: '沛公在崤山以东时，贪恋财物，喜爱美女。如今入关，财物一点也不取，妇女一个也不宠幸。', wordTranslation: '幸，宠幸' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「幸」表「宠幸」与「幸亏/希望」是高频多义，须据语境判别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xiu', char: '修', pinyin: 'xiū', category: '实词', pos: '动词/形容词',
    summary: '修建；修养；长、高；修理、编纂。',
    examPoint: '考点：① 动词，修建（「重修」）；② 形容词，长、高（「修八尺」）；③ 动词，修理、整治（「修守战之具」）。「修」表「长/高」是高频。',
    senses: [
      { id: 'xiu-s1', gloss: '动词，修建；修理', modern: '修建 / 修理', scene: '表营建。', usageHint: '「重修」即重新修建。', examples: [
        { text: '庆历四年春，滕子京谪守巴陵郡。越明年，政通人和，百废具兴，乃重修岳阳楼。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '记重修岳阳楼之由。', translation: '庆历四年春天，滕子京被贬为巴陵郡太守。到了第二年，政事顺利，百姓和乐，各种荒废的事业都兴办起来，于是重新修建岳阳楼。', wordTranslation: '修，修建' }
      ] },
      { id: 'xiu-s2', gloss: '形容词，长、高', modern: '长 / 高', scene: '表身高或长度。', usageHint: '「修八尺」即身高八尺。', examples: [
        { text: '邹忌修八尺有余，而形貌昳丽。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '先秦', context: '介绍邹忌形貌。', translation: '邹忌身高八尺多，容貌光艳美丽。', wordTranslation: '修，长、高' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「修」表「长、高」在《邹忌讽齐王纳谏》中高频，与「修建」义须区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xu', char: '徐', pinyin: 'xú', category: '实词', pos: '副词/形容词',
    summary: '慢慢地；舒缓。',
    examPoint: '考点：① 副词，慢慢地（「清风徐来」）；② 形容词，舒缓。高考重「慢慢地」这一副词义。',
    senses: [
      { id: 'xu-s1', gloss: '副词，慢慢地、缓缓地', modern: '慢慢地 / 缓缓', scene: '表速度缓慢、动作从容。', usageHint: '「徐来」即慢慢吹来；「徐而察之」即慢慢地观察。', examples: [
        { text: '清风徐来，水波不兴。', source: '《赤壁赋》', author: '苏轼', era: '北宋', context: '写秋夜泛舟之景。', translation: '清风缓缓吹来，水面波澜不起。', wordTranslation: '徐，慢慢地' },
        { text: '徐而察之，则山下皆石穴罅。', source: '《石钟山记》', author: '苏轼', era: '北宋', context: '苏轼考察石钟山得名。', translation: '慢慢地观察它，原来山下都是石头的洞穴和裂缝。', wordTranslation: '徐，慢慢地' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「徐」作副词表「慢慢地」，在《赤壁赋》《石钟山记》中高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xu2', char: '许', pinyin: 'xǔ', category: '实词', pos: '动词/数词',
    summary: '答应、允许；左右、约；处所。',
    examPoint: '考点：① 动词，答应、允许（「宁许」）；② 数词，左右、约（「百许头」）；③ 名词，处所（「何许人」）。「许」表约数「左右」是高频。',
    senses: [
      { id: 'xu2-s1', gloss: '动词，答应、允许', modern: '答应 / 允许', scene: '表允诺。', usageHint: '「宁许」即宁可答应。', examples: [
        { text: '均之二策，宁许以负秦曲。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如论给璧之策。', translation: '权衡这两个计策，宁可答应给秦国璧，让秦国承担理亏的责任。', wordTranslation: '许，答应' }
      ] },
      { id: 'xu2-s2', gloss: '数词，左右、约', modern: '左右 / 约', scene: '表约数。', usageHint: '「百许头」即约一百条。', examples: [
        { text: '潭中鱼可百许头，皆若空游无所依。', source: '《小石潭记》', author: '柳宗元', era: '唐', context: '写小石潭清澈。', translation: '潭中的鱼大约有一百来条，都好像在空中游动，什么依托也没有。', wordTranslation: '许，左右、约' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「许」表约数「左右」与动词「答应」是高频多义，须据语境判别。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'yang', char: '阳', pinyin: 'yáng', category: '实词', pos: '名词/副词',
    summary: '山的南面、水的北面；明亮；表面上（通「佯」）。',
    examPoint: '考点：① 名词，山的南面/水的北面（「泰山之阳」）；② 副词，表面上（「阳应」）；③ 通「佯」，假装。',
    senses: [
      { id: 'yang-s1', gloss: '名词，山的南面、水的北面', modern: '山南 / 水北', scene: '古地理方位。', usageHint: '「泰山之阳」即泰山南面。', examples: [
        { text: '泰山之阳，汶水西流；其阴，济水东流。', source: '《登泰山记》', author: '姚鼐', era: '清', context: '写泰山南北水系。', translation: '泰山的南面，汶水向西流；它的北面，济水向东流。', wordTranslation: '阳，山的南面' }
      ] },
      { id: 'yang-s2', gloss: '副词，表面上（通「佯」）', modern: '表面上 / 假装', scene: '通假用法。', usageHint: '「阳应」即表面上答应。', examples: [
        { text: '皆阳应曰：「诺。」', source: '《记王忠肃公翱事》', author: '崔铣', era: '明', context: '写众人表面应承。', translation: '都表面上答应说：「好。」', wordTranslation: '阳，通「佯」，表面上' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「阳」指山南水北，「阴」指山北水南，是古地理常识高频；「阳」通「佯」表假装。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'yao', char: '要', pinyin: 'yāo / yào', category: '实词', pos: '动词/形容词',
    summary: '邀请（通「邀」）；要挟；总结；重要。',
    examPoint: '考点：① 动词，邀请（通「邀」，读 yāo，「要项伯」）；② 动词，要挟；③ 副词，总之（「要之」）。「要」通「邀」是高频。',
    senses: [
      { id: 'yao-s1', gloss: '动词，邀请（通「邀」）', modern: '邀请', scene: '通假用法。', usageHint: '读 yāo。', examples: [
        { text: '张良出，要项伯。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良邀请项伯。', translation: '张良出去，邀请项伯。', wordTranslation: '要，通「邀」，邀请' }
      ] },
      { id: 'yao-s2', gloss: '副词，总之；形容词，重要', modern: '总之 / 重要', scene: '表概括或要紧。', usageHint: '「要之」即总之。', examples: [
        { text: '要之死日，然后是非乃定。', source: '《报任安书》', author: '司马迁', era: '西汉', context: '司马迁论是非待后世定。', translation: '总之，到死的那一天，是非才能有定论。', wordTranslation: '要之，总之' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「要」通「邀」表「邀请」，读 yāo，是高频通假字。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '要：通「邀」，邀请', modern: '要：需要/重要', text: '张良出，要项伯。', source: '《鸿门宴》', author: '司马迁', explanation: '通假字，「要」通「邀」。' }
    ] }
  },

  {
    id: 'yi2', char: '宜', pinyin: 'yí', category: '实词', pos: '形容词/副词',
    summary: '适宜；应当；当然。',
    examPoint: '考点：① 副词，应当（「宜在今日」）；② 形容词，适宜；③ 副词，当然（「宜乎」）。「宜」表「应当」是高频。',
    senses: [
      { id: 'yi2-s1', gloss: '副词，应当', modern: '应当 / 应该', scene: '表理应。', usageHint: '「宜在今日」即应当在今天。', examples: [
        { text: '将军禽操，宜在今日。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '周瑜论破曹时机。', translation: '将军擒获曹操，应当就在今天。', wordTranslation: '宜，应当' }
      ] },
      { id: 'yi2-s2', gloss: '副词，当然（宜乎）', modern: '当然', scene: '表理所当然。', usageHint: '「宜乎众矣」即当然人很多了。', examples: [
        { text: '牡丹之爱，宜乎众矣。', source: '《爱莲说》', author: '周敦颐', era: '北宋', context: '感叹爱牡丹者众。', translation: '对于牡丹的喜爱，当然人很多了。', wordTranslation: '宜乎，当然' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「宜」表「应当」在《赤壁之战》《出师表》中高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'yi3', char: '遗', pinyin: 'yí / wèi', category: '实词', pos: '动词',
    summary: '遗失、遗漏；遗留；赠送、给予（wèi）。',
    examPoint: '考点：① 动词，遗漏（「大遗」）；② 动词，丢失；③ 动词，留给、赠送（读 wèi，「以遗陛下」）。「遗」读 wèi 表「给予」是高频。',
    senses: [
      { id: 'yi3-s1', gloss: '动词，遗漏', modern: '遗漏', scene: '表疏漏。', usageHint: '「大遗」即大的方面遗漏。', examples: [
        { text: '句读之不知，惑之不解，或师焉，或不焉，小学而大遗。', source: '《师说》', author: '韩愈', era: '唐', context: '批评时人从师之偏。', translation: '不懂得断句，不能解决疑惑，有的向老师学，有的不向老师学，小的方面学了大的方面却丢弃了。', wordTranslation: '遗，遗漏、丢弃' }
      ] },
      { id: 'yi3-s2', gloss: '动词，给予、留给（wèi）', modern: '给予 / 留给', scene: '读 wèi。', usageHint: '「以遗陛下」即留给陛下。', examples: [
        { text: '是以先帝简拔以遗陛下。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮荐贤。', translation: '因此先帝选拔他们来留给陛下。', wordTranslation: '遗，留给（wèi）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「遗」读 wèi 表「给予、赠送」，与读 yí 表「遗失、遗留」须区分，多音多义高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'yi4', char: '贻', pinyin: 'yí', category: '实词', pos: '动词',
    summary: '赠送；遗留。',
    examPoint: '考点：① 动词，赠送（「贻余核舟」）；② 动词，遗留（「贻笑大方」）。「贻」与「遗」音近义通，须辨形。',
    senses: [
      { id: 'yi4-s1', gloss: '动词，赠送', modern: '赠送', scene: '表赠予。', usageHint: '「贻余」即赠送给我。', examples: [
        { text: '尝贻余核舟一，盖大苏泛赤壁云。', source: '《核舟记》', author: '魏学洢', era: '明', context: '介绍核舟由来。', translation: '（他）曾经赠送给我一只桃核雕成的船，刻的是苏轼游赤壁的情景。', wordTranslation: '贻，赠送' }
      ] },
      { id: 'yi4-s2', gloss: '动词，遗留', modern: '遗留', scene: '表留下。', usageHint: '「贻」与「遗」义通。', examples: [
        { text: '有典有则，贻厥子孙。', source: '《尚书·五子之歌》', author: '佚名', era: '先秦', context: '称颂先王留下典章制度。', translation: '有典章有法则，遗留给他的子孙。', wordTranslation: '贻，遗留' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「贻」表「赠送、遗留」，与「遗」形近义通，须辨形。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'yi5', char: '易', pinyin: 'yì', category: '实词', pos: '动词/形容词',
    summary: '交换；改变；容易；轻视。',
    examPoint: '考点：① 动词，交换（「易璧」）；② 动词，替代、改变（「以乱易整」）；③ 形容词，容易。高考重「交换」与「替代」。',
    senses: [
      { id: 'yi5-s1', gloss: '动词，交换', modern: '交换', scene: '表互换。', usageHint: '「易璧」即交换和氏璧。', examples: [
        { text: '愿以十五城请易璧。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '秦王提出以城换璧。', translation: '愿意用十五座城池请求交换和氏璧。', wordTranslation: '易，交换' }
      ] },
      { id: 'yi5-s2', gloss: '动词，替代、改变', modern: '替代 / 改变', scene: '表取代。', usageHint: '「以乱易整」即用散乱代替整齐。', examples: [
        { text: '因人之力而敝之，不仁；失其所与，不知；以乱易整，不武。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '晋文公论不攻秦。', translation: '借助别人的力量又反过来损害他，是不仁；失去自己的同盟者，是不明智；用散乱代替整齐，是不武。', wordTranslation: '易，替代' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「易」表「交换」「替代」是古义高频，与今义「容易」须区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'yin2', char: '阴', pinyin: 'yīn', category: '实词', pos: '名词/副词',
    summary: '山的北面、水的南面；阴暗；暗中。',
    examPoint: '考点：① 名词，山的北面/水的南面（「其阴」）；② 副词，暗中（「阴知」）；③ 形容词，阴暗。',
    senses: [
      { id: 'yin2-s1', gloss: '名词，山的北面、水的南面', modern: '山北 / 水南', scene: '古地理方位。', usageHint: '「其阴」即它的北面。', examples: [
        { text: '泰山之阳，汶水西流；其阴，济水东流。', source: '《登泰山记》', author: '姚鼐', era: '清', context: '写泰山南北水系。', translation: '泰山的南面，汶水向西流；它的北面，济水向东流。', wordTranslation: '阴，山的北面' }
      ] },
      { id: 'yin2-s2', gloss: '副词，暗中', modern: '暗中', scene: '表秘密。', usageHint: '「阴知」即暗中查知。', examples: [
        { text: '阴知奸党名姓，一时收禽。', source: '《张衡传》', author: '范晔', era: '南朝', context: '张衡任河间相整肃法纪。', translation: '暗中查知奸党的姓名，一下子全部抓获。', wordTranslation: '阴，暗中' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「阴」指山北水南，与「阳」相对，是古地理常识高频；「阴」亦表「暗中」。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'you', char: '右', pinyin: 'yòu', category: '实词', pos: '名词/动词',
    summary: '右边；上位（古人尚右）；尊重。',
    examPoint: '考点：① 名词，上位（古人以右为尊，「位在廉颇之右」）；② 名词，右边；③ 动词，尊重。高考重「右」表尊位。',
    senses: [
      { id: 'you-s1', gloss: '名词，上位（尊位）', modern: '上位 / 尊位', scene: '古人尚右。', usageHint: '「在廉颇之右」即位次在廉颇之上。', examples: [
        { text: '以相如功大，拜为上卿，位在廉颇之右。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如位高于廉颇。', translation: '因为蔺相如功劳大，任命他做上卿，位次在廉颇之上。', wordTranslation: '右，上位' }
      ] },
      { id: 'you-s2', gloss: '名词，右边', modern: '右边', scene: '表方位。', usageHint: '与「左」相对。', examples: [
        { text: '左牵黄，右擎苍，锦帽貂裘，千骑卷平冈。', source: '《江城子·密州出猎》', author: '苏轼', era: '北宋', context: '写出猎的豪迈场面。', translation: '左手牵着黄犬，右臂托着苍鹰，戴着锦帽穿着貂裘，千骑奔驰席卷平冈。', wordTranslation: '右，右边' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '古人以右为尊，「位在……之右」即位次在其上，是文言常识高频。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zai', char: '再', pinyin: 'zài', category: '实词', pos: '数词/副词',
    summary: '两次；第二次。',
    examPoint: '考点：① 数词，两次（「击赵者再」）；② 副词，第二次（「再而衰」）。古义「再」为「两次/第二次」，今义为「又一次」，是高频古今异义。',
    senses: [
      { id: 'zai-s1', gloss: '数词，两次', modern: '两次', scene: '古义。', usageHint: '「者再」即两次。', examples: [
        { text: '后秦击赵者再，李牧连却之。', source: '《六国论》', author: '苏洵', era: '北宋', context: '论赵之抗秦。', translation: '后来秦国两次攻打赵国，李牧接连击退了秦军。', wordTranslation: '再，两次' }
      ] },
      { id: 'zai-s2', gloss: '副词，第二次', modern: '第二次', scene: '古义。', usageHint: '「再而衰」即第二次击鼓士气就衰减。', examples: [
        { text: '一鼓作气，再而衰，三而竭。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '曹刿论士气。', translation: '第一次击鼓振作士气，第二次击鼓士气就衰减，第三次击鼓士气就枯竭了。', wordTranslation: '再，第二次' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「再」古义为「两次/第二次」，今义为「又一次」，是古今异义高频词。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '再：两次 / 第二次', modern: '再：又一次', text: '后秦击赵者再。', source: '《六国论》', author: '苏洵', explanation: '古今异义，「再」古为两次。' }
    ] }
  },

  {
    id: 'zao', char: '造', pinyin: 'zào', category: '实词', pos: '动词',
    summary: '到、往；制造、建造；制定。',
    examPoint: '考点：① 动词，到、往（「径造庐」）；② 动词，建造、制造；③ 动词，制定。高考重「到、往」这一古义。',
    senses: [
      { id: 'zao-s1', gloss: '动词，到、往', modern: '到……去', scene: '古义。', usageHint: '「径造庐」即径直到其家。', examples: [
        { text: '径造庐访成，视成所蓄。', source: '《促织》', author: '蒲松龄', era: '清', context: '成名因促织得祸。', translation: '径直到成名家里拜访他，看他所养的促织。', wordTranslation: '造，到……去' }
      ] },
      { id: 'zao-s2', gloss: '动词，建造、制造', modern: '建造 / 制造', scene: '今义常用。', usageHint: '「造玉清宫」即建造玉清宫。', examples: [
        { text: '因造玉清宫，伐山取材。', source: '《雁荡山》', author: '沈括', era: '北宋', context: '写雁荡山开采。', translation: '于是建造玉清宫，砍伐山上的树木取材。', wordTranslation: '造，建造' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「造」古义可表「到、往」（径造庐），与今义「制造」须区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zhi2', char: '知', pinyin: 'zhī / zhì', category: '实词', pos: '动词/名词',
    summary: '知道、懂得；主持；通「智」（zhì）。',
    examPoint: '考点：① 动词，知道、懂得（「生而知之」）；② 动词，主持（「共知越国之政」）；③ 通「智」，智慧（读 zhì）。「知」通「智」是高频通假。',
    senses: [
      { id: 'zhi2-s1', gloss: '动词，知道、懂得', modern: '知道 / 懂得', scene: '本义。', usageHint: '「生而知之」即生来就懂得道理。', examples: [
        { text: '人非生而知之者，孰能无惑？', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论从师之必要。', translation: '人不是生下来就懂得道理的，谁能没有疑惑？', wordTranslation: '知，懂得' }
      ] },
      { id: 'zhi2-s2', gloss: '通「智」，智慧（zhì）', modern: '智慧', scene: '通假用法。', usageHint: '读 zhì。', examples: [
        { text: '君子博学而日参省乎己，则知明而行无过矣。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论学习之效。', translation: '君子广泛地学习并且每天检验反省自己，那么就会智慧明达而行为没有过错了。', wordTranslation: '知，通「智」，智慧' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「知」通「智」表「智慧」，读 zhì，是高频通假字。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '知：通「智」，智慧', modern: '知：知道', text: '则知明而行无过矣。', source: '《劝学》', author: '荀况', explanation: '通假字，「知」通「智」。' }
    ] }
  },

  {
    id: 'zhi3', char: '致', pinyin: 'zhì', category: '实词', pos: '动词/名词',
    summary: '达到；招致、招纳；情趣；送达。',
    examPoint: '考点：① 动词，达到（「致千里」）；② 动词，招纳、招致（「致天下之士」）；③ 名词，情趣（「其致一也」）。「致」表「招纳」与「情趣」是高频。',
    senses: [
      { id: 'zhi3-s1', gloss: '动词，达到', modern: '达到', scene: '表抵达。', usageHint: '「致千里」即到达千里。', examples: [
        { text: '假舆马者，非利足也，而致千里。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论善假于物。', translation: '借助车马的人，并不是脚走得快，却能到达千里之外。', wordTranslation: '致，到达' }
      ] },
      { id: 'zhi3-s2', gloss: '动词，招纳、招致', modern: '招纳 / 招致', scene: '表罗致。', usageHint: '「致天下之士」即招纳天下之士。', examples: [
        { text: '不爱珍器重宝肥饶之地，以致天下之士。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '写六国合纵抗秦。', translation: '不吝惜珍贵的器物、贵重的宝贝、肥沃富饶的土地，来招纳天下的贤士。', wordTranslation: '致，招纳' }
      ] },
      { id: 'zhi3-s3', gloss: '名词，情趣', modern: '情趣', scene: '表情致。', usageHint: '「其致一也」即其情致是一样的。', examples: [
        { text: '虽世殊事异，所以兴怀，其致一也。', source: '《兰亭集序》', author: '王羲之', era: '东晋', context: '王羲之论人生感慨。', translation: '虽然时代不同、世事各异，但人们兴发感慨的原因，那情致是一样的。', wordTranslation: '致，情趣、情致' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「致」的「招纳」「情趣」义是高频引申义，须据语境选义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zhi4', char: '质', pinyin: 'zhì', category: '实词', pos: '名词/动词',
    summary: '人质；抵押；本质；询问。',
    examPoint: '考点：① 名词，人质（「质于齐」）；② 动词，抵押；③ 名词，本质；④ 动词，询问。高考重「人质」义。',
    senses: [
      { id: 'zhi4-s1', gloss: '名词，人质；动词，做人质', modern: '人质 / 抵押', scene: '表质押。', usageHint: '「质于齐」即到齐国做人质。', examples: [
        { text: '于是为长安君约车百乘，质于齐。', source: '《触龙说赵太后》', author: '刘向', era: '先秦', context: '触龙劝赵太后送长安君为质。', translation: '于是为长安君准备了一百辆车子，送他到齐国做人质。', wordTranslation: '质，做人质' }
      ] },
      { id: 'zhi4-s2', gloss: '名词，本质、质朴', modern: '本质 / 质朴', scene: '表质地本性。', usageHint: '「文质」相对，质指内在质朴。', examples: [
        { text: '质胜文则野，文胜质则史。文质彬彬，然后君子。', source: '《论语·雍也》', author: '孔子及弟子', era: '先秦', context: '孔子论文与质的关系。', translation: '质朴胜过文采就显得粗野，文采胜过质朴就显得虚浮。文采和质朴配合适当，这才是君子。', wordTranslation: '质，质朴、本质' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「质」表「人质/抵押」是古义高频，与今义「质量/本质」须区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zhi5', char: '治', pinyin: 'zhì', category: '实词', pos: '动词/形容词',
    summary: '治理；医治；训练；惩处；太平。',
    examPoint: '考点：① 动词，治理（「治水军」）；② 动词，惩处（「治臣之罪」）；③ 形容词，太平（「垂拱而治」）。高考重「惩处」与「太平」义。',
    senses: [
      { id: 'zhi5-s1', gloss: '动词，惩处；治理', modern: '惩处 / 治理', scene: '表处置。', usageHint: '「治臣之罪」即惩处我的罪过。', examples: [
        { text: '愿陛下托臣以讨贼兴复之效，不效则治臣之罪。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮立军令状。', translation: '希望陛下把讨伐奸贼、复兴汉室的任务交给我，没有成效就惩处我的罪过。', wordTranslation: '治，惩处' }
      ] },
      { id: 'zhi5-s2', gloss: '形容词，太平', modern: '太平 / 安定', scene: '表治理得好。', usageHint: '「垂拱而治」即垂衣拱手而天下太平。', examples: [
        { text: '文武并用，垂拱而治。', source: '《谏太宗十思疏》', author: '魏徵', era: '唐', context: '魏徵论治国之道。', translation: '文臣武将都得到任用，君主垂衣拱手就能使天下太平。', wordTranslation: '治，太平' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「治」表「惩处」与「太平」是高频引申义，翻译须据语境。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zhu', char: '诸', pinyin: 'zhū', category: '实词', pos: '兼词/形容词',
    summary: '之于、之乎（兼词）；众、各。',
    examPoint: '考点：① 兼词，相当于「之于」（「投诸渤海」）；② 兼词，相当于「之乎」（「有诸」）；③ 形容词，众、各（「诸君」）。「诸」作兼词是高频。',
    senses: [
      { id: 'zhu-s1', gloss: '兼词，之于', modern: '之于', scene: '用于句中。', usageHint: '「投诸渤海」即投之于渤海。', examples: [
        { text: '投诸渤海之尾，隐土之北。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '愚公议移山。', translation: '把它们扔到渤海的边上、隐土的北面。', wordTranslation: '诸，之于（兼词）' }
      ] },
      { id: 'zhu-s2', gloss: '兼词，之乎；形容词，众', modern: '之乎 / 众', scene: '用于句末或表多。', usageHint: '「有诸」即有这样的事吗。', examples: [
        { text: '不识有诸？', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '齐宣王问孟子。', translation: '不知道有这件事吗？', wordTranslation: '诸，之乎（兼词）' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「诸」作兼词可等于「之于」或「之乎」，是文言高频语法点。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zei', char: '贼', pinyin: 'zéi', category: '实词', pos: '名词/动词',
    summary: '强盗；祸害；残害。',
    examPoint: '考点：① 名词，强盗；② 名词，祸害（「大贼」）；③ 动词，残害（「相贼」）。「贼」表「祸害/残害」是高频。',
    senses: [
      { id: 'zei-s1', gloss: '名词，祸害', modern: '祸害', scene: '表危害。', usageHint: '「大贼」即大祸害。', examples: [
        { text: '淫侈之俗日日以长，是天下之大贼也。', source: '《论积贮疏》', author: '贾谊', era: '西汉', context: '贾谊论奢侈之害。', translation: '奢侈浪费的风气一天天滋长，这是天下的大祸害。', wordTranslation: '贼，祸害' }
      ] },
      { id: 'zei-s2', gloss: '动词，残害', modern: '残害', scene: '表伤害。', usageHint: '「相贼」即互相残害。', examples: [
        { text: '二人相憎，而欲相贼也。', source: '《韩非子》', author: '韩非', era: '先秦', context: '论人与人相害。', translation: '两个人互相憎恨，就想互相残害。', wordTranslation: '贼，残害' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「贼」古义偏「害/祸害」，与今义「盗贼」不同，属古今异义。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zu', char: '族', pinyin: 'zú', category: '实词', pos: '名词/动词',
    summary: '家族；类；灭族。',
    examPoint: '考点：① 名词，家族；② 名词，类（「士大夫之族」）；③ 动词，灭族（「族秦」）。「族」名词作动词「灭族」是高频活用。',
    senses: [
      { id: 'zu-s1', gloss: '动词，灭族', modern: '灭族', scene: '名词作动词。', usageHint: '「族秦」即灭掉秦国宗族。', examples: [
        { text: '族秦者秦也，非天下也。', source: '《阿房宫赋》', author: '杜牧', era: '唐', context: '论秦自取灭亡。', translation: '灭掉秦国的是秦国自己，不是天下的人。', wordTranslation: '族，灭族（名词作动词）' }
      ] },
      { id: 'zu-s2', gloss: '名词，类', modern: '类 / 等', scene: '表类别。', usageHint: '「之族」即这一类。', examples: [
        { text: '士大夫之族，曰师曰弟子云者，则群聚而笑之。', source: '《师说》', author: '韩愈', era: '唐', context: '批评士大夫耻于从师。', translation: '士大夫这一类人，一提到「老师」「弟子」这样的称呼，就聚在一起讥笑他。', wordTranslation: '族，类' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「族秦者秦也」的「族」是名词作动词「灭族」，是词类活用高频考点。', ref: '高考·文言实词' }
    ],
    flexUsage: { has: true, items: [
      { type: '名词作动词', text: '族秦者秦也。', source: '《阿房宫赋》', author: '杜牧', era: '唐', explanation: '「族」名词作动词，灭族、消灭。' }
    ] }
  },

  {
    id: 'zu2', char: '卒', pinyin: 'zú / cù', category: '实词', pos: '名词/动词/副词',
    summary: '士兵；死；终于；通「猝」，仓促（cù）。',
    examPoint: '考点：① 名词，士兵（「疲弊之卒」）；② 副词，终于（「卒相与欢」）；③ 通「猝」，仓促（读 cù）。「卒」通「猝」是高频。',
    senses: [
      { id: 'zu2-s1', gloss: '副词，终于', modern: '终于', scene: '表最终。', usageHint: '「卒相与欢」即终于互相和好。', examples: [
        { text: '卒相与欢，为刎颈之交。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '廉颇负荆请罪。', translation: '终于互相和好，成为誓同生死的朋友。', wordTranslation: '卒，终于' }
      ] },
      { id: 'zu2-s2', gloss: '通「猝」，仓促（cù）', modern: '仓促', scene: '通假用法。', usageHint: '读 cù。', examples: [
        { text: '五万兵难卒合，已选三万人。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '周瑜论兵力集结。', translation: '五万军队难以仓促集合，已经挑选了三万人。', wordTranslation: '卒，通「猝」，仓促' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「卒」通「猝」表「仓促」读 cù，是高频通假；亦作「终于」与「士兵」。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '卒：通「猝」，仓促', modern: '卒：士兵/死', text: '五万兵难卒合。', source: '《赤壁之战》', author: '司马光', explanation: '通假字，「卒」通「猝」。' }
    ] }
  },

  {
    id: 'zou', char: '走', pinyin: 'zǒu', category: '实词', pos: '动词',
    summary: '跑、逃跑；趋向。',
    examPoint: '考点：① 动词，跑、逃跑（「弃甲曳兵而走」）；② 动词，趋向。古义「走」为「跑」，今义为「行走」，是高频古今异义。',
    senses: [
      { id: 'zou-s1', gloss: '动词，跑、逃跑', modern: '跑 / 逃跑', scene: '古义。', usageHint: '「曳兵而走」是拖着兵器逃跑，「逾墙走」是翻墙逃跑。', examples: [
        { text: '填然鼓之，兵刃既接，弃甲曳兵而走。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '孟子以战喻政。', translation: '咚咚地击鼓进军，兵器刀锋已经相交，就抛弃铠甲、拖着兵器逃跑。', wordTranslation: '走，跑、逃跑' },
        { text: '老翁逾墙走，老妇出门看。', source: '《石壕吏》', author: '杜甫', era: '唐', context: '写差役夜捉人。', translation: '老翁翻墙逃跑，老妇出门察看。', wordTranslation: '走，逃跑' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「走」古义为「跑、逃跑」，今义为「行走」，是古今异义高频词。', ref: '高考·文言实词' }
    ],
    ancientModern: { has: true, items: [
      { ancient: '走：跑 / 逃跑', modern: '走：行走', text: '弃甲曳兵而走。', source: '《寡人之于国也》', author: '孟轲', explanation: '古今异义，「走」古为跑。' }
    ] }
  },

  {
    id: 'zuo', char: '左', pinyin: 'zuǒ', category: '实词', pos: '名词/动词',
    summary: '左边；下位（古人尚右）；贬官（左迁）。',
    examPoint: '考点：① 名词，左边（「左右」）；② 名词，下位（古人以左为卑）；③ 动词，贬官（「左迁」）。高考重「左迁」贬官义。',
    senses: [
      { id: 'zuo-s1', gloss: '名词，左边', modern: '左边', scene: '表方位。', usageHint: '「左右」即身边侍从。', examples: [
        { text: '然视其左右，来而记之者已少。', source: '《游褒禅山记》', author: '王安石', era: '北宋', context: '写游洞所见。', translation: '然而看看那左右的石壁，来到并且题字记游的人已经很少了。', wordTranslation: '左右，左边（身边）' }
      ] },
      { id: 'zuo-s2', gloss: '动词，贬官（左迁）', modern: '贬官', scene: '官职用语。', usageHint: '「左迁」即降职。', examples: [
        { text: '予左迁九江郡司马。', source: '《琵琶行》', author: '白居易', era: '唐', context: '白居易被贬。', translation: '我被贬为九江郡司马。', wordTranslation: '左迁，贬官' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '古人以右为尊、左为卑，「左迁」即贬官，是官职变动高频词。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'zuo2', char: '坐', pinyin: 'zuò', category: '实词', pos: '动词/名词/介词',
    summary: '坐下；座位（通「座」）；犯罪、因……获罪；因为。',
    examPoint: '考点：① 动词，犯罪、获罪（「坐盗」）；② 介词，因为（「坐爱」）；③ 通「座」，座位（「置之坐上」）。「坐」表「犯罪」与「因为」是高频。',
    senses: [
      { id: 'zuo2-s1', gloss: '动词，犯罪、因……获罪', modern: '犯罪 / 获罪', scene: '法律用语。', usageHint: '「坐盗」即犯了偷盗罪。', examples: [
        { text: '王曰：「何坐？」曰：「坐盗。」', source: '《晏子使楚》', author: '刘向', era: '先秦', context: '楚王刁难晏子。', translation: '楚王问：「犯了什么罪？」（回答）说：「犯了偷盗罪。」', wordTranslation: '坐，犯罪' }
      ] },
      { id: 'zuo2-s2', gloss: '介词，因为', modern: '因为', scene: '表原因。', usageHint: '「坐爱」即因为喜爱。', examples: [
        { text: '停车坐爱枫林晚，霜叶红于二月花。', source: '《山行》', author: '杜牧', era: '唐', context: '写秋山枫叶之美。', translation: '停下车来是因为喜爱这深秋枫林的晚景，经霜的枫叶比二月的春花还要红。', wordTranslation: '坐，因为' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「坐」表「犯罪/获罪」与介词「因为」是古义高频，须与今义「坐下」区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'xiang2', char: '向', pinyin: 'xiàng', category: '实词', pos: '副词/动词',
    summary: '从前、先前；接近；朝向。',
    examPoint: '考点：① 副词，从前、先前（「向吾不为斯役」）；② 动词，接近（「向昏黑」）；③ 动词，朝向。高考重「从前」义。',
    senses: [
      { id: 'xiang2-s1', gloss: '副词，从前、先前', modern: '从前 / 先前', scene: '表过去。', usageHint: '「向吾」即从前我。', examples: [
        { text: '向吾不为斯役，则久已病矣。', source: '《捕蛇者说》', author: '柳宗元', era: '唐', context: '蒋氏自述捕蛇虽险却免于困苦。', translation: '从前我要是不干这差事，早就困苦不堪了。', wordTranslation: '向，从前' }
      ] },
      { id: 'xiang2-s2', gloss: '动词，接近', modern: '接近', scene: '表临近。', usageHint: '「向昏黑」即接近天黑。', examples: [
        { text: '俄顷风定云墨色，秋天漠漠向昏黑。', source: '《茅屋为秋风所破歌》', author: '杜甫', era: '唐', context: '写秋夜屋破之景。', translation: '一会儿风停了，云变成墨色，秋日的天空阴沉迷蒙，渐渐接近天黑。', wordTranslation: '向，接近' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「向」作副词表「从前」是古义高频，与今义「方向/朝向」须区分。', ref: '高考·文言实词' }
    ]
  },

  {
    id: 'ye2', char: '业', pinyin: 'yè', category: '实词', pos: '名词/副词',
    summary: '事业、学业；已经。',
    examPoint: '考点：① 名词，事业、学业（「业精于勤」）；② 副词，已经（「若业为吾所有」）。「业」表「已经」是高频。',
    senses: [
      { id: 'ye2-s1', gloss: '名词，事业、学业', modern: '事业 / 学业', scene: '表所从事之事。', usageHint: '「业精」即学业精进。', examples: [
        { text: '业精于勤，荒于嬉；行成于思，毁于随。', source: '《进学解》', author: '韩愈', era: '唐', context: '韩愈论治学。', translation: '学业靠勤奋才能精进，因嬉戏而荒废；德行靠思考才能形成，因随波逐流而毁坏。', wordTranslation: '业，学业' }
      ] },
      { id: 'ye2-s2', gloss: '副词，已经', modern: '已经', scene: '表完成。', usageHint: '「业为」即已经成了。', examples: [
        { text: '若业为吾所有，必高束焉，庋藏焉。', source: '《黄生借书说》', author: '袁枚', era: '清', context: '论借书与藏书之别。', translation: '如果已经被我所有，就一定把它捆起来放在高处，收藏起来。', wordTranslation: '业，已经' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「业」作副词表「已经」是古义高频，须与今义「事业」区分。', ref: '高考·文言实词' }
    ]
  }
];
