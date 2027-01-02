// 背文雁 —— 高中文言文实词虚词考点库（纯数据，无依赖、无应用逻辑）
//
// 考据口径：所有 examples[].text 逐字取自高中统编教材篇目、高考真题篇目与古诗文网/古文岛等站点正文，
// 出处、作者/典籍、朝代、全句翻译、该句目标字现代义译、语境说明均随句给出。
// 规模目标：实词库 120 个必考实词 + 虚词库 18 个必考虚词（共 138 词），全部以高考为目标。
//
// 新 schema（相对旧版）：
//   word: { id, char, pinyin, category('实词'|'虚词'), pos(词性), summary, examPoint(详细考点),
//           senses[], gaokaoHints[](高考/文言/试题提示), flexUsage?, ancientModern?, relatedPatterns? }
//   说明：
//   - pos：该字主要词性（名词/动词/形容词/副词/代词/介词/连词/助词/兼词/语气词…），用于词库按词性分组。
//   - examPoint：详细考点——本字在句中常作什么成分、什么词性、高频义项、易错点、高考怎么考。
//   - gaokaoHints：依据高考资料/文言文资料/高考试题，说明「为什么是这个义译」，帮助考点记忆。
//   - 如果一个词没有特殊用法（词类活用/古今异义），flexUsage / ancientModern 一律不写，节省空间。
//   - 每个义项 senses 可多于 3 条；每条例句须带出处、作者、朝代、语境、全句翻译、目标字现代义译。

import { shiciExtra } from './shiciExtra.js';

export const words = [
  /* ===================== 虚词库：18 个必考虚词 ===================== */
  {
    id: 'zhi', char: '之', pinyin: 'zhī', category: '虚词', pos: '代词/助词/动词',
    summary: '文言最高频虚词。核心用法：结构助词「的」、主谓间取消句子独立性（不译）、代词（代人/事/物）、宾语前置标志（不译）、动词「到……去」。',
    examPoint: '考点：① 结构助词「的」用于定语与中心语之间；② 主谓之间取消独立性，不译（前后是「主+谓」而非「修饰语+名词」）；③ 代词作宾语，译时要补出指代对象；④ 宾语前置标志（「句读之不知」）；⑤ 偶尔实化为动词「到……去」。高考翻译常考补出指代与判读「不译」两项。',
    senses: [
      { id: 'zhi-s1', gloss: '结构助词，相当于「的」，连接定语与中心语', modern: '的',
        scene: '名词性偏正结构里，前项修饰后项；译时把「之」换成「的」。',
        usageHint: '与 S3 区分：S1 前后是「修饰语+名词」，S3 前后是「主语+谓语」。',
        examples: [
          { text: '古之学者必有师。', source: '《师说》', author: '韩愈', era: '唐', context: '开篇立论：自古以来求学的人一定有老师。', translation: '古代求学的人必定有老师。', wordTranslation: '的，连接定语「古」与中心语「学者」' },
          { text: '是寡人之过也。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '郑文公向烛之武认错。', translation: '这是我的过错。', wordTranslation: '的，连接领属定语「寡人」与「过」' },
          { text: '此则岳阳楼之大观也。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '总写巴陵胜状。', translation: '这就是岳阳楼的壮丽景象。', wordTranslation: '的，连接定语「岳阳楼」与中心语「大观」' }
        ] },
      { id: 'zhi-s2', gloss: '代词，代人、代物、代事，多作宾语', modern: '他 / 她 / 它 / 这件事',
        scene: '动词或介词之后，指代上文已出现的人、物或事件。',
        usageHint: '高考翻译题常考「补出指代对象」，如「公从之」要译成「听从了他（的建议）」。',
        examples: [
          { text: '公从之。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '郑文公采纳佚之狐建议。', translation: '郑文公听从了他（佚之狐的建议）。', wordTranslation: '他 / 这件事，代佚之狐的建议' },
          { text: '爱其子，择师而教之。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈批评人们疼爱孩子却自己耻于从师。', translation: '（人们）疼爱自己的孩子，选择老师来教他。', wordTranslation: '他，代前文的「其子」' },
          { text: '项王则受璧，置之坐上。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良代刘邦献白璧。', translation: '项王接受了白璧，把它放在座位上。', wordTranslation: '它，代白璧' }
        ] },
      { id: 'zhi-s3', gloss: '结构助词，用在主谓之间，取消句子独立性，不译', modern: '不译（把主谓结构变成短语）',
        scene: '一个本可独立的「主语+谓语」被当作句子的主语、宾语或状语使用时，中间加「之」。',
        usageHint: '识别口诀：「之」后若是动词/形容词且能还原成主谓句，多半是取消独立性，不是「的」。',
        examples: [
          { text: '臣之壮也，犹不如人；今老矣，无能为也已。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '烛之武推辞出使。', translation: '我壮年的时候，尚且不如别人；现在老了，不能干什么了。', wordTranslation: '不译，用在主谓「臣壮」之间，取消独立性作时间状语' },
          { text: '行李之往来，共其乏困，君亦无所害。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '烛之武劝秦伯留郑作东道主。', translation: '出使的人来来往往，（郑国）供给他们缺少的东西，对您也没有什么害处。', wordTranslation: '不译，用在主谓「行李往来」之间，取消独立性' },
          { text: '邻之厚，君之薄也。', source: '《烛之武退秦师》', author: '左丘明', era: '先秦', context: '烛之武指出灭郑只会使晋强秦弱。', translation: '邻国（晋国）势力雄厚了，就是您秦国势力削弱了。', wordTranslation: '不译，两处「之」都用在主谓之间' }
        ] },
      { id: 'zhi-s4', gloss: '宾语前置的标志，不译', modern: '不译（宾语前置标志）',
        scene: '否定句/疑问句代词宾语前置，或「唯……是……」结构中，动词与宾语之间加「之」。',
        usageHint: '「句读之不知，惑之不解」「唯利是图」中「之」是提宾标志，还原即「不知句读」。',
        examples: [
          { text: '句读之不知，惑之不解，或师焉，或不焉。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈批评时人不知从师，小的方面学了大的却放弃。', translation: '不懂得断句，不能解决疑惑，有的向老师学，有的不向老师学。', wordTranslation: '不译，宾语前置标志（不知句读 / 不解惑）' },
          { text: '宋何罪之有？', source: '《公输》', author: '墨翟', era: '先秦', context: '墨子责问楚王攻宋的理由。', translation: '宋国有什么罪过呢？', wordTranslation: '不译，宾语前置标志（有何罪）' }
        ] },
      { id: 'zhi-s5', gloss: '动词，到……去、往', modern: '到 / 往',
        scene: '后接处所，作谓语，是虚词实化，备考按一词多义记。',
        usageHint: '与助词/代词用法区分：S5 后接地点名词且作谓语。',
        examples: [
          { text: '项伯乃夜驰之沛公军，私见张良，具告以事。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯连夜赶往刘邦军营告知项羽将袭。', translation: '项伯就连夜骑马跑到沛公的军营，私下会见张良，把事情全都告诉了他。', wordTranslation: '到……去，后接处所「沛公军」作谓语' },
          { text: '至之市，而忘操之。', source: '《郑人买履》', author: '韩非', era: '先秦', context: '郑人去买鞋，到了集市却忘了带尺码。', translation: '到了集市，却忘了带量好的尺码。', wordTranslation: '到……去，「之市」即到集市' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '《考试大纲》将「之」列为 18 个常见文言虚词之首，考查频率最高，重点在「的 / 不译 / 代词」三用的判别。', ref: '高考语文考试大纲·文言虚词' },
      { type: '高考试题', text: '全国卷翻译题常出现「之」作代词需补出指代（如「从之」「置之」），或主谓之间不译。', ref: '历年全国卷真题' }
    ],
    relatedPatterns: ['judgment', 'obj-front', 'attrib-post']
  },

  {
    id: 'qi', char: '其', pinyin: 'qí', category: '虚词', pos: '代词/副词/助词',
    summary: '主要作代词（他的/他们的、那、其中），也作语气副词表推测、反问、祈使、期望；可作指示代词「那、那些」。',
    examPoint: '考点：① 第三人称代词领属「他的/它的」；② 指示代词「那/那些/其中的」；③ 语气副词（表推测「大概」、反问「难道」、祈使「可要」），不充当成分；④ 一般不作第二人称「你的」（由「乃」承担）。高考多选其后接名词还是位于句首谓语前判断词性。',
    senses: [
      { id: 'qi-s1', gloss: '人称代词，他（们）的、它（们）的，作领属定语', modern: '他的 / 他们的 / 它的',
        scene: '名词前表示领属；必须先回指上文的先行词。',
        usageHint: '注意「其」一般不作第二人称「你的」；「尔其无忘乃父之志」里「你的」由「乃」承担。',
        examples: [
          { text: '爱其子，择师而教之。', source: '《师说》', author: '韩愈', era: '唐', context: '世人疼爱子女、为子女择师。', translation: '（人们）疼爱自己的孩子，选择老师来教他。', wordTranslation: '自己的 / 他的，指前文「人」的孩子' },
          { text: '吾令人望其气，皆为龙虎，成五采，此天子气也。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增以望气之说劝项羽除刘邦。', translation: '我派人观望他那边的云气，都是龙虎的形状，呈五彩，这是天子的云气啊。', wordTranslation: '他的，指刘邦（驻地）' }
        ] },
      { id: 'qi-s2', gloss: '指示代词，那、那些、其中的', modern: '那 / 那些 / 其中',
        scene: '指代远指或范围中的一部分；「其中的」常用于数词前。',
        usageHint: '「其中的」常出现在分数/部分前，如「以其智乱其中的」。',
        examples: [
          { text: '其人视端容寂，若听茶声然。', source: '《核舟记》', author: '魏学洢', era: '明', context: '写核舟上两个舟子的神态。', translation: '那个人眼睛正视、神色平静，好像在听茶水烧开的声音。', wordTranslation: '那，远指代词' },
          { text: '少时，一狼径去，其一犬坐于前。', source: '《狼》', author: '蒲松龄', era: '清', context: '屠户遇两狼，一狼假装睡觉。', translation: '一会儿，一只狼径直走开，其中一只像狗一样坐在前面。', wordTranslation: '其中的，指代两狼中的一只' }
        ] },
      { id: 'qi-s3', gloss: '语气副词，表推测「大概」、反问「难道」、祈使「可要」', modern: '大概 / 难道 / 可要、一定',
        scene: '句首或谓语前，不充当句子成分；结合句末语气词判断：配「乎」多推测，配「也欤」多反问。',
        usageHint: '语气副词要据语境与句末语气词判定，不能只看位置。',
        examples: [
          { text: '圣人之所以为圣，愚人之所以为愚，其皆出于此乎？', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈探讨圣愚差别的根源。', translation: '圣人成为圣人、愚人成为愚人的原因，大概都出于这里吧？', wordTranslation: '大概，表推测，配「乎」' },
          { text: '其孰能讥之乎？', source: '《游褒禅山记》', author: '王安石', era: '北宋', context: '王安石感慨尽志而无悔。', translation: '难道谁还能讥笑他吗？', wordTranslation: '难道，表反问，配「乎」' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「其」作语气副词时绝不作句子成分，是高频考点；区分「其+名词」(代词)与「其+动词/句首」(副词)是解题关键。', ref: '高考语文·文言虚词辨析' },
      { type: '文言文资料', text: '《古文观止》中「其」用于主语前的推测/反问极为常见，备考应积累典型句。', ref: '《古文观止》' }
    ]
  },

  {
    id: 'er', char: '而', pinyin: 'ér', category: '虚词', pos: '连词/代词',
    summary: '最常用连词：表并列、递进、承接、转折、修饰（偏正）、因果、假设；偶作代词「你（们）」。',
    examPoint: '考点：① 并列（又/并且，可不译）；② 承接（就/然后，时间先后）；③ 转折（却/但是）；④ 修饰（地，连接状中）；⑤ 因果（因而）；⑥ 假设（如果）。判定看前后分句逻辑关系是高考常考。代词语气「你」仅见于「而翁」。',
    senses: [
      { id: 'er-s1', gloss: '连词，表并列或递进', modern: '又 / 并且 / 而且',
        scene: '连接两个地位相当的词、短语或分句，可译可不译。',
        usageHint: '并列关系前后可互换位置而不改变基本语义。',
        examples: [
          { text: '蟹六跪而二螯。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子以蟹反衬积善成德需专一。', translation: '螃蟹有六条腿和两个钳子。', wordTranslation: '而，并列连词，连接「六跪」与「二螯」' },
          { text: '剑阁峥嵘而崔嵬。', source: '《蜀道难》', author: '李白', era: '唐', context: '极写剑阁高险。', translation: '剑阁高峻而又陡峭。', wordTranslation: '而，递进/并列，又、而且' }
        ] },
      { id: 'er-s2', gloss: '连词，表转折', modern: '却 / 但是',
        scene: '前后语义相对或相反。',
        usageHint: '转折是高考最高频考法，注意与承接区分。',
        examples: [
          { text: '青，取之于蓝，而青于蓝。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论学习使人超越本性。', translation: '靛青，从蓝草中提取，却比蓝草颜色更深。', wordTranslation: '却，表转折' },
          { text: '冰，水为之，而寒于水。', source: '《劝学》', author: '荀况', era: '先秦', context: '同上。', translation: '冰，是水凝结成的，却比水更冷。', wordTranslation: '却，表转折' }
        ] },
      { id: 'er-s3', gloss: '连词，表修饰（状中）', modern: '地 / 着（不译）',
        scene: '前为动词/形容词作状语，后为谓语动词，表动作的方式、状态。',
        usageHint: '修饰关系「而」前不能独立成句，常译作「地」或不译。',
        examples: [
          { text: '吾尝跂而望矣，不如登高之博见也。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论善假于物。', translation: '我曾经踮起脚后跟眺望，却不如登上高处看得广阔。', wordTranslation: '而，连接「跂」与「望」，表修饰（踮着脚望）' },
          { text: '顺风而呼，声非加疾也，而闻者彰。', source: '《劝学》', author: '荀况', era: '先秦', context: '同上。', translation: '顺着风呼喊，声音并没有加大，而听的人却听得清楚。', wordTranslation: '地，修饰「呼」的方式' }
        ] },
      { id: 'er-s4', gloss: '连词，表承接', modern: '就 / 然后 / 接着',
        scene: '前后动作有先后或事理相承。',
        usageHint: '承接强调时间/事理顺序，与转折相反。',
        examples: [
          { text: '置之地，拔剑撞而破之。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦脱身后张良献玉斗，范增撞碎。', translation: '把它放在地上，拔出剑砍碎了它。', wordTranslation: '然后，表承接' }
        ] },
      { id: 'er-s5', gloss: '代词，你（们）、你的', modern: '你 / 你们',
        scene: '仅用于少数固定说法，作主语或定语。',
        usageHint: '代词用法罕见，集中在「而翁」「而父」等。',
        examples: [
          { text: '而翁归，自与汝复算耳。', source: '《促织》', author: '蒲松龄', era: '清', context: '成名妻惧责子。', translation: '你父亲回来，自然要跟你再算账的。', wordTranslation: '你，代「你的（父亲）」' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「而」的六类连词用法中，转折、修饰、承接为高频；判定口诀：能换位置是并列，前后相反是转折，前状后是修饰。', ref: '高考·文言虚词' },
      { type: '高考试题', text: '断句题常借「而」的承接/修饰关系切分句子；翻译题考转折「却」。', ref: '全国卷文言文阅读' }
    ]
  },

  {
    id: 'yi', char: '以', pinyin: 'yǐ', category: '虚词', pos: '介词/连词/动词',
    summary: '介词（凭/用/把/因/在）、连词（而，表因果/承接/修饰）、动词「认为/用」。用法极多，是 18 虚词里最灵活之一。',
    examPoint: '考点：① 介词「以+名词」：凭、用、把、因、在、率领；② 连词「以」连接两动词/分句：同「而」（表承接/修饰/因果）；③ 与「为」组成「为……所……」被动时「以」另用；④「可以」古今异义（可+以，能凭）；⑤ 动词「认为」。高考抓「以」后是否带宾语判定介词/连词。',
    senses: [
      { id: 'yi-s1', gloss: '介词，凭、用、拿、把', modern: '凭 / 用 / 拿 / 把',
        scene: '引出动作凭借的工具、方式、对象，宾语多为名词。',
        usageHint: '介词「以」后必有名词/代词作宾语，可提宾为「以……」。',
        examples: [
          { text: '愿以十五城请易璧。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '秦王诈以城换璧。', translation: '愿意用十五座城来请求交换和氏璧。', wordTranslation: '用，引出交换的代价' },
          { text: '秦亦不以城予赵，赵亦终不予秦璧。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '双方都不兑现。', translation: '秦国也不把城给赵国，赵国也始终不给秦国和氏璧。', wordTranslation: '把，引出处置对象' }
        ] },
      { id: 'yi-s2', gloss: '连词，表承接、修饰、因果，相当于「而」', modern: '而 / 来 / 因而',
        scene: '连接两个动词性成分，前后有先后、方式或因果关系。',
        usageHint: '连词「以」后无名词宾语，而是动词短语。',
        examples: [
          { text: '樊哙侧其盾以撞，卫士仆地。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '樊哙闯帐护沛公。', translation: '樊哙侧过他的盾牌来撞击，卫兵倒在地上。', wordTranslation: '来，连接「侧其盾」与「撞」，表修饰/承接' },
          { text: '恐托付不效，以伤先帝之明。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮表北伐决心。', translation: '担心托付的任务不能奏效，因而损伤先帝的明察。', wordTranslation: '因而，表因果' }
        ] },
      { id: 'yi-s3', gloss: '介词，因、由于', modern: '因为 / 由于',
        scene: '引出原因。',
        usageHint: '「以」表原因常与结果句搭配。',
        examples: [
          { text: '不以物喜，不以己悲。', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '范仲淹写古仁人之心。', translation: '不因为外物（好坏）而喜悦，不因为自己（得失）而悲戚。', wordTranslation: '因为，引出原因' }
        ] },
      { id: 'yi-s4', gloss: '动词，认为；用', modern: '认为 / 使用',
        scene: '作谓语，较罕见。',
        usageHint: '「以……为……」结构中「以」为动词「把……当作」。',
        examples: [
          { text: '皆以美于徐公。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '西汉', context: '妻妾客皆谓邹忌比徐公美。', translation: '（他们）都认为（我）比徐公美。', wordTranslation: '认为' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「以」后带名词宾语为介词，后接动词短语为连词；「可以」古义是「可以（之）凭」，不可混同今义「能够」。', ref: '高考·文言虚词' },
      { type: '文言文资料', text: '《古文观止》中「以」介词用法占绝大多数，连词用法多同「而」。', ref: '《古文观止》' }
    ]
  },

  {
    id: 'yu', char: '于', pinyin: 'yú', category: '虚词', pos: '介词',
    summary: '介词：在、到、向、从、对、对于、比（表比较）、被（表被动）。引出处所、对象、比较、被动。',
    examPoint: '考点：① 引处所（在/到/从）、对象（向/对/对于）；② 表比较「比」（「胜于」=比……强）；③ 表被动「被」（「受制于人」）；④ 与「是」组成宾语前置「于是」=在这时/对此。高考常考比较与被动两种。',
    senses: [
      { id: 'yu-s1', gloss: '介词，在、到、从', modern: '在 / 到 / 从',
        scene: '引出动作发生的处所或时间。',
        usageHint: '处所介词最常见，译时据动词定「在/到/从」。',
        examples: [
          { text: '乃设九宾于廷，引赵使者蔺相如。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '秦王设九宾之礼接见相如。', translation: '于是在朝堂上设置九宾的礼仪，接引赵国使者蔺相如。', wordTranslation: '在，引出处所「廷」' },
          { text: '箕畚运于渤海之尾。', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '愚公移山运土石。', translation: '用箕畚运到渤海的边上。', wordTranslation: '到，引出方向' }
        ] },
      { id: 'yu-s2', gloss: '介词，表比较，比', modern: '比',
        scene: '用于形容词比较句，「A 于 B」=A 比 B。',
        usageHint: '比较句「于」必在形容词后，引比较对象。',
        examples: [
          { text: '青，取之于蓝，而青于蓝。', source: '《劝学》', author: '荀况', era: '先秦', context: '论学习超越本性。', translation: '靛青从蓝草提取，却比蓝草更青。', wordTranslation: '比，表比较（青于蓝=比蓝草青）' },
          { text: '师不必贤于弟子。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论闻道先后。', translation: '老师不一定比弟子贤能。', wordTranslation: '比，表比较' }
        ] },
      { id: 'yu-s3', gloss: '介词，表被动，被', modern: '被',
        scene: '用于被动句，引进行为主动者。',
        usageHint: '「于」表被动时谓语动词是及物动词，后接施事。',
        examples: [
          { text: '不拘于时，学于余。', source: '《师说》', author: '韩愈', era: '唐', context: '李蟠不被时俗拘束，向我求学。', translation: '不被时俗拘束，向我学习。', wordTranslation: '被，表被动（不拘于时）；向，引对象（学于余）' },
          { text: '臣诚恐见欺于王而负赵。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '蔺相如惧被欺负赵。', translation: '我实在怕被大王欺骗因而辜负了赵国。', wordTranslation: '被，与「见」构成「见……于」被动' }
        ] },
      { id: 'yu-s4', gloss: '介词，对、对于、向', modern: '对 / 对于 / 向',
        scene: '引出动作涉及的对象。',
        usageHint: '对象介词据动词定「对/向/给」。',
        examples: [
          { text: '于其身也，则耻师焉。', source: '《师说》', author: '韩愈', era: '唐', context: '世人于己则耻于从师。', translation: '对于他自己，却以从师为耻。', wordTranslation: '对于，引出对待对象' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「于」表比较（形容词后）与表被动（及物动词后）是高考两高频点；判断看其后接的是比较基准还是施事者。', ref: '高考·文言虚词' },
      { type: '高考试题', text: '翻译题中「于」译错多因混淆比较与被动，需结合句式判定。', ref: '全国卷真题' }
    ]
  },

  {
    id: 'wei', char: '为', pinyin: 'wéi / wèi', category: '虚词', pos: '介词/动词/语气词',
    summary: '动词（做/成为/治理/认为）、介词（替/给/被/因为）、语气词（表反问/感叹，读 wéi）。与「所」构成「为……所……」被动式。',
    examPoint: '考点：① 动词「做/成为/是」（wéi）；② 介词「替/给/被/因为」（wèi）；③「为……所……」固定被动式；④ 句末语气词表反问/感叹。读音与词性对应：作动词、语气词读 wéi，作介词多读 wèi。高考重点在「为……所……」被动与介词「替/被」判别。',
    senses: [
      { id: 'wei-s1', gloss: '动词，做、成为、当作、是', modern: '做 / 成为 / 是',
        scene: '作谓语，后接名词或名词性短语。',
        usageHint: '动词「为」后接名词，读 wéi。',
        examples: [
          { text: '冰，水为之，而寒于水。', source: '《劝学》', author: '荀况', era: '先秦', context: '论积学成德。', translation: '冰，是水凝结成的，却比水更冷。', wordTranslation: '成为，作谓语' },
          { text: '为天下理财，不为征利。', source: '《答司马谏议书》', author: '王安石', era: '北宋', context: '王安石驳司马光。', translation: '替天下治理财政，不是设法谋利。', wordTranslation: '做/治理' }
        ] },
      { id: 'wei-s2', gloss: '介词，替、给、为了', modern: '替 / 给 / 为了',
        scene: '引出动作的受益者或目的，读 wèi。',
        usageHint: '介词「为」后接人/事作宾语，译「替/给/为了」。',
        examples: [
          { text: '为长安君计短也。', source: '《触龙说赵太后》', author: '刘向', era: '西汉', context: '触龙讽太后爱子之计。', translation: '（这）是为长安君打算得太短浅了。', wordTranslation: '替 / 为了，引出受益对象' },
          { text: '不足为外人道也。', source: '《桃花源记》', author: '陶渊明', era: '东晋', context: '村人嘱渔人勿外传。', translation: '不值得向外面的人说啊。', wordTranslation: '向 / 给，引出对象' }
        ] },
      { id: 'wei-s3', gloss: '介词，表被动，被（常"为……所……"连用）', modern: '被',
        scene: '引进行为主动者，常与「所」构成固定被动式。',
        usageHint: '「为+施事+所+动词」是文言最典型的被动结构之一。',
        examples: [
          { text: '为仲卿母所遣。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘兰芝被焦母休弃。', translation: '被仲卿的母亲休弃。', wordTranslation: '被，与「所」构成被动' },
          { text: '身死人手，为天下笑者，何也？', source: '《过秦论》', author: '贾谊', era: '西汉', context: '贾谊论秦亡。', translation: '自己死在别人手里，被天下人耻笑，为什么呢？', wordTranslation: '被，表被动' }
        ] },
      { id: 'wei-s4', gloss: '句末语气词，表反问或感叹', modern: '呢 / 啊（不译）',
        scene: '用于疑问句或感叹句末，读 wéi。',
        usageHint: '语气词「为」多在句末，与介词用法读音不同。',
        examples: [
          { text: '何辞为？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '樊哙劝沛公速走，不必告辞。', translation: '（还要）告辞干什么呢？', wordTranslation: '呢，句末语气词，表反问' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「为……所……」是文言四大被动标志之一（与「于/见/被」并列），全国卷几乎年年涉及；介词「为」读 wèi，动词/语气词读 wéi。', ref: '高考·文言句式与虚词' },
      { type: '高考试题', text: '翻译题遇到「为……所……」须译出被动；断句题据「所」后动词判定结构。', ref: '历年全国卷' }
    ]
  },

  {
    id: 'ze', char: '则', pinyin: 'zé', category: '虚词', pos: '连词/副词',
    summary: '连词（就/那么/如果/却）、副词（就/已经）。表顺承、条件、假设、转折、发现。',
    examPoint: '考点：① 顺承「就/于是」；② 条件/假设「那么/如果……就」；③ 转折「却」（与「而」同）；④ 发现「原来已经」（「既来之，则安之」）；⑤ 副词「就」。高考重顺承与转折的判别。',
    senses: [
      { id: 'ze-s1', gloss: '连词，表顺承，就、于是', modern: '就 / 于是',
        scene: '前后分句事理相承。',
        usageHint: '顺承是最常见用法。',
        examples: [
          { text: '项王曰：「壮士！赐之卮酒。」则与斗卮酒。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '樊哙闯帐，项羽赐酒。', translation: '项王说：「壮士！赏他一杯酒。」（手下）就给了（他）一大杯酒。', wordTranslation: '就，表顺承' }
        ] },
      { id: 'ze-s2', gloss: '连词，表转折，却', modern: '却 / 可是',
        scene: '前后语义相反。',
        usageHint: '转折用法同「而」。',
        examples: [
          { text: '爱其子，择师而教之；于其身也，则耻师焉。', source: '《师说》', author: '韩愈', era: '唐', context: '世人爱子择师，于己耻师。', translation: '疼爱自己的孩子，选择老师教他；对于自己，却以从师为耻。', wordTranslation: '却，表转折' }
        ] },
      { id: 'ze-s3', gloss: '连词，表假设/条件，如果……就、那么', modern: '如果 / 那么',
        scene: '前分句提出条件。',
        usageHint: '假设句「则」多在后分句。',
        examples: [
          { text: '学而不思则罔，思而不学则殆。', source: '《论语·为政》', author: '孔丘', era: '先秦', context: '孔子论学与思必须结合。', translation: '只学习却不思考就会迷惑而无所得，只思考却不学习就会疑惑。', wordTranslation: '就、那么，表条件结果' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「则」作连词时顺承与转折需据上下文；「则」在假设/条件句译「那么/如果……就」。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'zhe', char: '者', pinyin: 'zhě', category: '虚词', pos: '助词',
    summary: '助词：附在词/短语后构成「者」字结构（……的人/事/物）；表提顿；数词后表种类；时间词后表「……的时候」。',
    examPoint: '考点：①「者」字结构作主语/宾语，译「……的人/事/物」；② 表判断句提顿（「陈胜者，阳城人也」）；③ 时间词后「……的时候」；④ 数词后表种类/方面。高考重点在「者」字结构的翻译与判断句停顿。',
    senses: [
      { id: 'zhe-s1', gloss: '助词，附在词/短语后，构成"者"字结构', modern: '……的人 / 事 / 物',
        scene: '与动词/形容词/名词短语结合，使之为名词性。',
        usageHint: '「者」字结构在句中作主语/宾语，译时补出中心语。',
        examples: [
          { text: '逝者如斯夫，不舍昼夜。', source: '《论语》', author: '孔丘', era: '先秦', context: '孔子临川叹时光。', translation: '逝去的（时光）像这样啊，日夜不停。', wordTranslation: '……的（事物），指逝去的流水/时光' },
          { text: '此数者用兵之患也。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '诸葛亮论用兵禁忌。', translation: '这几样是用兵的祸患啊。', wordTranslation: '……的（方面），数词后表种类' }
        ] },
      { id: 'zhe-s2', gloss: '助词，表提顿（判断句、时间后）', modern: '不译 / ……的时候',
        scene: '判断句主语后提顿；时间词后表时点。',
        usageHint: '判断句「……者，……也」中「者」提顿主语。',
        examples: [
          { text: '陈胜者，阳城人也。', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '史公开篇介绍陈胜籍贯。', translation: '陈胜，是阳城人。', wordTranslation: '提顿主语，不译' },
          { text: '今者项庄拔剑舞，其意常在沛公也。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯示警张良。', translation: '现在项庄拔剑起舞，他的用意总是在沛公身上。', wordTranslation: '……的时候，时间词后' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「者」字结构是文言名词化标志，翻译须补出「的人/事/物」；判断句「者……也」为高频句式。', ref: '高考·文言句式' }
    ]
  },

  {
    id: 'ye', char: '也', pinyin: 'yě', category: '虚词', pos: '语气词',
    summary: '句末语气词：表判断、陈述、疑问、感叹、祈使；句中表提顿。文言最常用语气词。',
    examPoint: '考点：① 句末表判断/肯定（「……也」）；② 与「者」配合成判断句；③ 表疑问（「何……也」）；④ 句中提顿舒缓语气。高考重在判断句与提顿的识别，翻译多不译。',
    senses: [
      { id: 'ye-s1', gloss: '句末语气词，表判断/肯定', modern: '不译（表判断）',
        scene: '判断句末，与「者」呼应或不呼应。',
        usageHint: '「……也」收尾多为判断句，译时不保留。',
        examples: [
          { text: '城北徐公，齐国之美丽者也。', source: '《邹忌讽齐王纳谏》', author: '刘向', era: '西汉', context: '邹忌自叹不如徐公。', translation: '城北的徐公，是齐国的美男子。', wordTranslation: '表判断，不译' },
          { text: '斯亦伐根以求木茂，塞源而欲流长者也。', source: '《谏太宗十思疏》', author: '魏徵', era: '唐', context: '魏徵谏太宗。', translation: '这也（如同）是砍断根却要求树木茂盛、堵住源头却要水流长远啊。', wordTranslation: '表判断，不译' }
        ] },
      { id: 'ye-s2', gloss: '句中语气词，表提顿', modern: '不译（表提顿）',
        scene: '主语、时间词后停顿舒缓。',
        usageHint: '句中「也」不表语气终结，仅提顿。',
        examples: [
          { text: '师道之不传也久矣！欲人之无惑也难矣！', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈叹从师之道失传。', translation: '从师的风尚不流传（已经）很久了！想要人没有疑惑（也）难啊！', wordTranslation: '提顿主语「师道之不传」「欲人之无惑」，不译' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「也」在判断句末不译；句中提顿是舒缓语气，翻译省略。断句题常以「也」为句末标志。', ref: '高考·文言句式与虚词' }
    ]
  },

  {
    id: 'hu', char: '乎', pinyin: 'hū', category: '虚词', pos: '介词/语气词',
    summary: '介词（于，引出处所/对象/比较）、语气词（吗/呢/吧/啊，表疑问/反问/感叹）、形容词词尾（……的样子）。',
    examPoint: '考点：① 介词同「于」（在/比/向）；② 句末语气词表疑问（吗/呢）、反问（吗/呢）、感叹（啊）；③ 形容词尾「……的样子」（「巍巍乎」）；④「乎」在句中同「于」引出比较（「异乎三子者之撰」）。高考重疑问/反问语气与介词「于」的判别。',
    senses: [
      { id: 'hu-s1', gloss: '句末语气词，表疑问或反问', modern: '吗 / 呢',
        scene: '疑问句、反问句末。',
        usageHint: '「不亦……乎」「何……乎」为典型反问。',
        examples: [
          { text: '学而时习之，不亦说乎？', source: '《论语》', author: '孔丘', era: '先秦', context: '孔子论学。', translation: '学了并且按时温习它，不也是高兴的事吗？', wordTranslation: '吗，表反问' },
          { text: '壮士！能复饮乎？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项羽赞樊哙壮士，问能否再饮。', translation: '壮士！能再喝吗？', wordTranslation: '吗，表疑问' }
        ] },
      { id: 'hu-s2', gloss: '介词，同"于"，在、比、向', modern: '在 / 比 / 向',
        scene: '引出处所、对象、比较，作用同「于」。',
        usageHint: '句中「乎」多介词，同「于」。',
        examples: [
          { text: '生乎吾前，其闻道也固先乎吾。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论从师不论年齿。', translation: '出生在我之前的，他懂得道理本来比我早。', wordTranslation: '在（乎吾前）；比（乎吾），同「于」表比较' },
          { text: '叫嚣乎东西，隳突乎南北。', source: '《捕蛇者说》', author: '柳宗元', era: '唐', context: '写悍吏骚扰。', translation: '在东西南北各处叫嚷，横冲直撞。', wordTranslation: '在，同「于」引处所' }
        ] },
      { id: 'hu-s3', gloss: '形容词词尾，……的样子', modern: '……的样子',
        scene: '附形容词后。',
        usageHint: '词尾「乎」译「……的样子」。',
        examples: [
          { text: '浩浩乎如冯虚御风，而不知其所止。', source: '《赤壁赋》', author: '苏轼', era: '北宋', context: '苏轼写泛舟江上。', translation: '浩荡的样子像凌空驾风，不知道它要停在哪里。', wordTranslation: '……的样子，形容词尾' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「乎」作介词同「于」，作语气词表疑问/反问；「不亦……乎」「何……乎」为高频反问格式。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'nai', char: '乃', pinyin: 'nǎi', category: '虚词', pos: '副词/连词/代词',
    summary: '副词（才/竟/却/就）、连词（于是/至于）、代词（你的）。',
    examPoint: '考点：① 副词「才」（事理顺承）；② 副词「竟/却」（出人意料）；③ 副词「就/于是」；④ 代词「你的」（「乃父」）；⑤ 判断「是/本来是」。高考重「才」与「竟」的语境判别，及「乃」表第二人称。',
    senses: [
      { id: 'nai-s1', gloss: '副词，才', modern: '才',
        scene: '表示事情发生得晚或条件具备后出现。',
        usageHint: '「乃」表「才」强调时间/条件。',
        examples: [
          { text: '度我至军中，公乃入。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良嘱沛公待其入军再进。', translation: '估计我到了军营中，您才进去。', wordTranslation: '才，表时间条件' },
          { text: '断其喉，尽其肉，乃去。', source: '《黔之驴》', author: '柳宗元', era: '唐', context: '虎终杀驴。', translation: '咬断它的喉咙，吃尽它的肉，才离开。', wordTranslation: '才' }
        ] },
      { id: 'nai-s2', gloss: '副词，竟、却、反而', modern: '竟 / 却',
        scene: '表示出乎意料。',
        usageHint: '「乃」表转折出乎意料，译「竟/却」。',
        examples: [
          { text: '今其智乃反不能及。', source: '《师说》', author: '韩愈', era: '唐', context: '士大夫智力反不及巫医乐师。', translation: '现在他们的智慧竟反而不能赶上（这些人）。', wordTranslation: '竟 / 却，表出乎意料' }
        ] },
      { id: 'nai-s3', gloss: '代词，你的、你们的', modern: '你的 / 你们的',
        scene: '作定语，第二人称。',
        usageHint: '「乃父」「乃翁」即「你的父亲」。',
        examples: [
          { text: '尔其无忘乃父之志！', source: '《伶官传序》', author: '欧阳修', era: '北宋', context: '欧阳修诫后唐庄宗。', translation: '你一定不要忘记你父亲的遗志！', wordTranslation: '你的，第二人称定语' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「乃」表第二人称（乃父/乃翁）与副词「才/竟」需据位置（名词前为代词，动词前为副词）判定。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'qie', char: '且', pinyin: 'qiě', category: '虚词', pos: '连词/副词',
    summary: '连词（而且/并且/尚且/一边…一边）、副词（将要/暂且/将近）。',
    examPoint: '考点：① 连词递进「而且/并且」；② 连词让步「尚且」（「臣死且不避」）；③ 副词「将要/暂且/将近」。高考重「尚且」让步与副词「将要」的判别。',
    senses: [
      { id: 'qie-s1', gloss: '连词，表递进，而且/并且', modern: '而且 / 并且',
        scene: '连接递进关系分句。',
        usageHint: '递进「且」前后语义更进一层。',
        examples: [
          { text: '且将军大势可以拒操者，长江也。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '鲁肃说孙权。', translation: '而且将军用来抵抗曹操的最大优势，是长江。', wordTranslation: '而且，表递进' }
        ] },
      { id: 'qie-s2', gloss: '连词，表让步，尚且', modern: '尚且',
        scene: '「且」在让步分句，后常接「况」。',
        usageHint: '「……且……，况……」=……尚且……，何况……。',
        examples: [
          { text: '臣死且不避，卮酒安足辞！', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '樊哙以死护主，卮酒何足惧。', translation: '我死尚且不怕，一杯酒哪里值得推辞！', wordTranslation: '尚且，表让步' }
        ] },
      { id: 'qie-s3', gloss: '副词，将要、暂且、将近', modern: '将要 / 暂且 / 将近',
        scene: '修饰动词，表时态或情态。',
        usageHint: '副词「且」在动词前，译「将要/暂且」。',
        examples: [
          { text: '不出，火且尽。', source: '《游褒禅山记》', author: '王安石', era: '北宋', context: '同游者欲出，王安石言火将熄。', translation: '不出去（的话），火将要烧完了。', wordTranslation: '将要，表将来' },
          { text: '存者且偷生，死者长已矣。', source: '《石壕吏》', author: '杜甫', era: '唐', context: '老妇诉战乱惨状。', translation: '活着的暂且苟且偷生，死了的就永远完了。', wordTranslation: '暂且' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「且」作连词（而且/尚且）与副词（将要/暂且）依其后接词性判定；「尚且……况」为高频让步格式。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'ruo', char: '若', pinyin: 'ruò', category: '虚词', pos: '代词/连词/动词',
    summary: '代词（你/你们/像）、连词（如果/像）、动词（像/及/比得上）。',
    examPoint: '考点：① 第二人称代词「你/你们」；② 动词「像/比得上」（「若属」=你们这些）；③ 连词「如果/假如」；④「若夫」发端词「至于」。高考重「若」作代词「你」与动词「像」的判别。',
    senses: [
      { id: 'ruo-s1', gloss: '代词，你、你们', modern: '你 / 你们',
        scene: '第二人称，作主语或定语。',
        usageHint: '「若」作代词多在句首或名词前。',
        examples: [
          { text: '若入前为寿，寿毕，请以剑舞。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项庄受命舞剑助势。', translation: '你进去上前敬酒，敬酒完毕，请求舞剑。', wordTranslation: '你，第二人称' },
          { text: '若属皆且为所虏！', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '樊哙怒斥沛公左右。', translation: '你们这些人都将要被他俘虏！', wordTranslation: '你们，复数第二人称' }
        ] },
      { id: 'ruo-s2', gloss: '动词，像、比得上', modern: '像 / 比得上',
        scene: '作谓语。',
        usageHint: '动词「若」后接名词，译「像/如」。',
        examples: [
          { text: '海内存知己，天涯若比邻。', source: '《送杜少府之任蜀州》', author: '王勃', era: '唐', context: '慰勉友人。', translation: '四海之内有知己，天涯也像近邻。', wordTranslation: '像，动词' }
        ] },
      { id: 'ruo-s3', gloss: '连词，如果、假如', modern: '如果 / 假如',
        scene: '表假设。',
        usageHint: '假设「若」在句首。',
        examples: [
          { text: '若能以吴、越之众与中国抗衡，不如早与之绝。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '诸葛亮说孙权。', translation: '如果能凭吴越的兵力与中原对抗，不如及早同他断绝关系。', wordTranslation: '如果，表假设' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「若」在名词前多作代词「你/像」；句首多作连词「如果」；「若夫」为发端词表「至于」。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'suo', char: '所', pinyin: 'suǒ', category: '虚词', pos: '助词/名词',
    summary: '助词：与动词构成「所」字结构（所……的）；与「以/为/从」构成「所以/所为/所从」；与「为」构成被动「为……所……」。',
    examPoint: '考点：①「所+动」=所……的人/事/物（名词性）；②「所以」=……的原因 / 用来……的方法；③「为……所……」被动；④「所」字结构作定语（「所+动+者/之+名」）。高考重点在「所以」双义（原因/凭借）与「所」字结构翻译。',
    senses: [
      { id: 'suo-s1', gloss: '助词，与动词构成"所"字结构', modern: '所……的（人/事/物）',
        scene: '「所+动词」名词化，在句中作主/宾/定。',
        usageHint: '「所」字结构译时补出中心语。',
        examples: [
          { text: '恩所加则思无因喜以谬赏。', source: '《谏太宗十思疏》', author: '魏徵', era: '唐', context: '魏徵谏赏罚得当。', translation: '施加恩惠（的时候），就想着不要因为偏爱而错误地奖赏。', wordTranslation: '所加（的恩惠），「所+动」名词化' },
          { text: '道之所存，师之所存也。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论从师在道。', translation: '道理存在的地方，就是老师存在的地方。', wordTranslation: '所存（存在的地方）' }
        ] },
      { id: 'suo-s2', gloss: '所以：……的原因 / 用来……的', modern: '……的原因 / 用来……的方法',
        scene: '「所以」表原因或表凭借，语境定。',
        usageHint: '「所以」在因果句表原因，在目的/凭借句表手段，译法不同。',
        examples: [
          { text: '所以遣将守关者，备他盗之出入与非常也。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '沛公解释守关。', translation: '（我）派遣将领把守函谷关的原因，是防备其他盗贼的出入和意外的变故。', wordTranslation: '……的原因，表原因' },
          { text: '师者，所以传道受业解惑也。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈给老师下定义。', translation: '老师，是用来传授道理、教授学业、解答疑惑的人。', wordTranslation: '用来……的，表凭借/手段' }
        ] },
      { id: 'suo-s3', gloss: '与"为"构成被动：为……所……', modern: '被',
        scene: '固定被动结构。',
        usageHint: '「为+施事+所+动」是典型被动。',
        examples: [
          { text: '嬴闻如姬父为人所杀。', source: '《信陵君窃符救赵》', author: '司马迁', era: '西汉', context: '如姬父被仇人杀。', translation: '我听说如姬的父亲被人杀害。', wordTranslation: '被，与「为」构成被动' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「所以」有「原因」与「凭借」两义，须据句式判定；「所」字结构翻译须补中心语；「为……所……」被动年年考。', ref: '高考·文言虚词与句式' },
      { type: '高考试题', text: '翻译题中「所以」误译是常见失分点，需先看上下文是因果还是目的/凭借。', ref: '全国卷真题' }
    ]
  },

  {
    id: 'yin', char: '因', pinyin: 'yīn', category: '虚词', pos: '介词/动词/连词',
    summary: '介词（趁/通过/依据）、动词（沿袭/依靠）、连词（于是/就）。',
    examPoint: '考点：① 介词「趁（机）」「通过」「依据」「由于」；② 动词「沿袭/依靠/顺着」；③ 连词「于是/就」。高考重介词「趁/依」与动词「沿袭」的判别（介词后接名词，动词后接名词作谓语亦通，需看语境）。',
    senses: [
      { id: 'yin-s1', gloss: '介词，趁、借着、通过', modern: '趁 / 通过 / 借着',
        scene: '引出时机或媒介。',
        usageHint: '「因」表时机多译「趁（机）」。',
        examples: [
          { text: '因击沛公于坐，杀之。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增命项庄借舞剑刺沛公。', translation: '趁机在座位上击杀沛公，杀了他。', wordTranslation: '趁机 / 趁着，引时机' },
          { text: '因宾客至蔺相如门谢罪。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '廉颇负荆请罪。', translation: '通过宾客（引导）到蔺相如门前谢罪。', wordTranslation: '通过 / 经由，引媒介' }
        ] },
      { id: 'yin-s2', gloss: '动词，沿袭、依靠、顺着', modern: '沿袭 / 依靠',
        scene: '作谓语。',
        usageHint: '动词「因」后名词作宾语，译「沿袭/依凭」。',
        examples: [
          { text: '因遗策，南取汉中。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '秦惠文等沿袭前代策略。', translation: '沿袭（前代）遗留下的策略，向南夺取汉中。', wordTranslation: '沿袭，动词' }
        ] },
      { id: 'yin-s3', gloss: '连词，于是、就', modern: '于是 / 就',
        scene: '连接顺承。',
        usageHint: '连词「因」表顺承。',
        examples: [
          { text: '项王即日因留沛公与饮。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项羽当日留沛公共饮。', translation: '项王当天就留下沛公和他一起喝酒。', wordTranslation: '就 / 于是，表顺承' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「因」介词（趁/通过/依据）与动词（沿袭/依靠）须据其后成分与语境判定；「因击」「因宾客」为经典用例。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'yu2', char: '与', pinyin: 'yǔ / yù', category: '虚词', pos: '介词/连词/动词',
    summary: '介词（同/跟/给）、连词（和/同）、动词（给/参与/赞许/结交）。',
    examPoint: '考点：① 介词「跟/同/给」（读 yǔ，引出对象）；② 连词「和」（连接并列）；③ 动词「给/参与/结交/赞许」（读 yǔ/yù）；④「与」在疑问句末同「欤」表疑问。高考重介词/连词/动词三性的判别（后接代词/名词且非并列多为介词或动词）。',
    senses: [
      { id: 'yu2-s1', gloss: '介词，同、跟、给', modern: '同 / 跟 / 给',
        scene: '引出动作对象，读 yǔ。',
        usageHint: '介词「与」后多为人称代词/名词。',
        examples: [
          { text: '微斯人，吾谁与归？', source: '《岳阳楼记》', author: '范仲淹', era: '北宋', context: '范仲淹叹同道难觅。', translation: '如果没有这种人，我同谁一道呢？', wordTranslation: '同 / 跟，引出对象' },
          { text: '欲呼张良与俱去。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项伯欲救张良同走。', translation: '想叫张良同（他）一起离开。', wordTranslation: '同，引共同对象' }
        ] },
      { id: 'yu2-s2', gloss: '连词，和、同', modern: '和 / 同',
        scene: '连接并列成分。',
        usageHint: '连词「与」前后可互换。',
        examples: [
          { text: '彼与彼年相若也，道相似也。', source: '《师说》', author: '韩愈', era: '唐', context: '韩愈论士大夫耻师。', translation: '他和他年龄差不多，懂得的道理也相似。', wordTranslation: '和，并列连词' }
        ] },
      { id: 'yu2-s3', gloss: '动词，给、参与、结交、赞许', modern: '给 / 参与 / 赞许',
        scene: '作谓语。',
        usageHint: '动词「与」后接宾语，译「给/参与/赞同」。',
        examples: [
          { text: '蹇叔之子与师。', source: '《殽之战》', author: '左丘明', era: '先秦', context: '蹇叔之子参与出征。', translation: '蹇叔的儿子参与军队（出征）。', wordTranslation: '参与，动词' },
          { text: '朝过夕改，君子与之。', source: '《汉书》', author: '班固', era: '东汉', context: '赞许改过。', translation: '早晨有过错晚上就改，君子赞许他。', wordTranslation: '赞许，动词' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「与」介词（跟/给）、连词（和）、动词（参与/赞许）三性判别：后接代词且非并列多介词；前后并列多连词；作谓语带宾多动词。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'yan', char: '焉', pinyin: 'yān', category: '虚词', pos: '兼词/代词/语气词',
    summary: '兼词（于之=在那里/从这里）、代词（之，他/事）、语气词（了/啊）、疑问代词（哪里/怎么）。用法灵活。',
    examPoint: '考点：① 兼词「于之/于是」=在这里/从这里/对他；② 代词「之」；③ 句末语气词（了/啊，表陈述/疑问）；④ 疑问代词「哪里/怎么」。高考重兼词「于之」与句末语气词的判别（句末多为语气词，句中多为兼词/代词）。',
    senses: [
      { id: 'yan-s1', gloss: '兼词，于之（在这里/向他/从中）', modern: '在这里 / 对他 / 从中',
        scene: '「焉」=「于+之」，兼介词与代词。',
        usageHint: '兼词「焉」多在动词后，译「在这里/向他」。',
        examples: [
          { text: '三人行，必有我师焉。', source: '《论语》', author: '孔丘', era: '先秦', context: '孔子论好学。', translation: '几个人同行，其中必定有可以做我老师的人。', wordTranslation: '于之=在其中，兼词' },
          { text: '积土成山，风雨兴焉。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论积累。', translation: '堆积泥土成为高山，风雨就从这里兴起。', wordTranslation: '于此=从这里，兼词' }
        ] },
      { id: 'yan-s2', gloss: '句末语气词，了/啊（表陈述、疑问）', modern: '了 / 啊（不译）',
        scene: '句末舒缓语气。',
        usageHint: '句末「焉」多语气词，不译或译「了/啊」。',
        examples: [
          { text: '至丹以荆卿为计，始速祸焉。', source: '《六国论》', author: '苏洵', era: '北宋', context: '苏洵论燕用荆轲加速灭亡。', translation: '等到燕太子丹用荆轲（刺秦）作为计策，才招致祸患。', wordTranslation: '了，句末语气词' },
          { text: '微波入焉，涵澹澎湃而为此也。', source: '《石钟山记》', author: '苏轼', era: '北宋', context: '苏轼考石钟山命名。', translation: '微波进入里面，水波荡漾汹涌而形成这种声音啊。', wordTranslation: '啊，句末语气词' }
        ] },
      { id: 'yan-s3', gloss: '疑问代词，哪里、怎么', modern: '哪里 / 怎么',
        scene: '表反问或疑问。',
        usageHint: '疑问「焉」在动词前，译「哪里/怎么」。',
        examples: [
          { text: '且焉置土石？', source: '《愚公移山》', author: '列御寇', era: '先秦', context: '智叟问愚公。', translation: '况且把土石放到哪里呢？', wordTranslation: '哪里，疑问代词' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「焉」兼词「于之」是高考独特考点（「风雨兴焉」=从这里）；句末多为语气词不译；疑问代词「哪里/怎么」少见但需会。', ref: '高考·文言虚词' }
    ]
  },

  {
    id: 'he', char: '何', pinyin: 'hé', category: '虚词', pos: '代词/副词/疑问词',
    summary: '疑问代词（什么/哪里/为什么）、副词（怎么/多么）、复合词（奈何/何如/何以）。',
    examPoint: '考点：① 疑问代词「什么/哪里/为什么」（作宾前置于动前）；② 副词「怎么/多么」；③ 固定结构——不拆开「奈何/何如/如何/若何」(怎么办/怎么样)、拆开插入「如……何/奈……何/若……何」(把……怎么样)、「何以」(凭什么)、「何乃」(怎能)。高考重「何」作宾语前置（「何厌之有」）与固定搭配，尤其要辨清「如……何」省略号不能丢。',
    senses: [
      { id: 'he-s1', gloss: '疑问代词，什么、哪里、为什么', modern: '什么 / 哪里 / 为什么',
        scene: '作宾语常前置；作定语译「什么」。',
        usageHint: '「何」作宾多前置（「何操」=操何）；「何+名词」译「什么」。',
        examples: [
          { text: '大王来何操？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良问沛公带何礼。', translation: '大王来的时候带了什么（礼物）？', wordTranslation: '什么，疑问代词作宾语前置（操何）' },
          { text: '何者？严大国之威以修敬也。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '相如解释为何缓步。', translation: '为什么（这样）？是尊重大国的威严来表示敬意啊。', wordTranslation: '为什么，疑问代词' }
        ] },
      { id: 'he-s2', gloss: '副词，怎么、多么', modern: '怎么 / 多么',
        scene: '修饰动词/形容词。',
        usageHint: '副词「何」译「怎么/多么」。',
        examples: [
          { text: '水何澹澹，山岛竦峙。', source: '《观沧海》', author: '曹操', era: '东汉', context: '写沧海壮阔。', translation: '海水多么浩荡，山岛高高地挺立。', wordTranslation: '多么，表程度' }
        ] },
      { id: 'he-s3', gloss: '固定结构：奈何/何如/何以', modern: '怎么办 / 怎么样 / 凭什么',
        scene: '「奈何」怎么办；「何如」怎么样；「何以」凭什么/怎么。',
        usageHint: '固定结构须整体翻译。',
        examples: [
          { text: '为之奈何？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '沛公问张良如何应对。', translation: '对这件事怎么办？', wordTranslation: '奈何=怎么办' },
          { text: '何不以锯中截而入？', source: '《执竿入城》', author: '邯郸淳', era: '三国', context: '讥执竿者愚。', translation: '为什么不用锯从中间截断再进去？', wordTranslation: '何以=为什么/凭什么' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「何」作宾语前置（「何操」「何厌之有」）、固定结构「奈何/何如/何以/何乃」为高考高频；拆开式「如……何/奈……何/若……何」(把……怎么样) 与不拆开「奈何/何如」(怎么办/怎么样) 必须辨清，省略号丢失会变成另一句式；断句与翻译都考。', ref: '高考·文言虚词与句式' }
    ]
  },

  /* ===================== 实词库：高考 120 个必考实词 ===================== */
  {
    id: 'ai', char: '爱', pinyin: 'ài', category: '实词', pos: '动词',
    summary: '本义「喜爱」，引申「爱护、爱惜、吝惜、舍不得」，又作「爱慕、贪图」。',
    examPoint: '考点：① 喜爱（风雨、子女）；② 爱护/爱惜（民、士）；③ 吝惜、舍不得（「不爱珍器重宝」）。高考常考「爱」译「吝惜/舍不得」这一义项，易与「喜爱」混淆。',
    senses: [
      { id: 'ai-s1', gloss: '喜爱、喜欢', modern: '喜爱',
        scene: '对人、物、事的正面情感。',
        usageHint: '最常见义，译「喜欢/喜爱」。',
        examples: [
          { text: '爱其子，择师而教之。', source: '《师说》', author: '韩愈', era: '唐', context: '世人爱子择师。', translation: '（人们）喜爱自己的孩子，选老师教他。', wordTranslation: '喜爱' }
        ] },
      { id: 'ai-s2', gloss: '吝惜、舍不得', modern: '吝惜 / 舍不得',
        scene: '用于财物、代价，表不肯付出。',
        usageHint: '译本义「吝惜」时多带宾语（珍宝/土地）。',
        examples: [
          { text: '不爱珍器重宝肥饶之地，以致天下之士。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '秦不惜重宝招揽人才。', translation: '不吝惜珍贵的器物、贵重的宝物、肥沃的土地，来招致天下的贤士。', wordTranslation: '吝惜、舍不得' },
          { text: '齐国虽褊小，吾何爱一牛？', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '齐宣王以羊易牛，孟子问其不忍。', translation: '齐国虽然狭小，我难道会吝惜一头牛？', wordTranslation: '吝惜、舍不得' }
        ] },
      { id: 'ai-s3', gloss: '爱护、爱惜', modern: '爱护 / 爱惜',
        scene: '对民、士、生命。',
        usageHint: '译「爱护/爱惜」。',
        examples: [
          { text: '使六国各爱其人，则足以拒秦。', source: '《阿房宫赋》', author: '杜牧', era: '唐', context: '杜牧论六国自护其民。', translation: '假使六国各自爱护他们的百姓，就足以抵抗秦国。', wordTranslation: '爱护' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「爱」的「吝惜/舍不得」义是高频考点，如「不爱珍器重宝」，不可误译为「喜爱」。', ref: '高考·文言实词' }
    ],
    relatedPatterns: ['obj-front']
  },
  {
    id: 'an', char: '安', pinyin: 'ān', category: '实词', pos: '形容词/动词/疑问代词',
    summary: '安稳、安全、安定；安放、安置；疑问代词「怎么、哪里」。',
    examPoint: '考点：① 形容词「安稳/安全/安定」；② 动词「安放、使安定（安之）」；③ 疑问代词「怎么/哪里」（「安能」「安在」）；④ 习惯「安于」。高考重疑问代词「怎么/哪里」与形容词的判别。',
    senses: [
      { id: 'an-s1', gloss: '形容词，安稳、安全、安定', modern: '安稳 / 安全',
        scene: '修饰状态。',
        examples: [
          { text: '风雨不动安如山。', source: '《茅屋为秋风所破歌》', author: '杜甫', era: '唐', context: '杜甫愿广厦安天下寒士。', translation: '风雨吹不动，安稳得像山一样。', wordTranslation: '安稳' }
        ] },
      { id: 'an-s2', gloss: '疑问代词，怎么、哪里', modern: '怎么 / 哪里',
        scene: '动词前，表反问。',
        usageHint: '疑问「安」在动词前，译「怎么/哪里」。',
        examples: [
          { text: '安能摧眉折腰事权贵，使我不得开心颜！', source: '《梦游天姥吟留别》', author: '李白', era: '唐', context: '李白傲视权贵。', translation: '怎么能低头弯腰侍奉权贵，使我不能开心舒颜！', wordTranslation: '怎么' },
          { text: '沛公安在？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '项羽问沛公所在。', translation: '沛公在哪里？', wordTranslation: '哪里' }
        ] },
      { id: 'an-s3', gloss: '动词，安放、安置、使安定', modern: '安放 / 使安定',
        scene: '带宾语。',
        examples: [
          { text: '离山十里有王平安营。', source: '《赤壁之战》', author: '司马光', era: '北宋', context: '曹操扎营。', translation: '离山十里地有王平驻扎营寨。', wordTranslation: '安置、驻扎' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「安」作疑问代词（安能/安在）是高频；形容词「安稳」与动词「安放」依其后成分判定。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'bei', char: '被', pinyin: 'bèi / pī', category: '实词', pos: '动词/介词/名词',
    summary: '本义「被子」；动词「覆盖、蒙受、遭受」；介词表被动（读 pī，同「披」）。',
    examPoint: '考点：① 名词「被子」；② 动词「蒙受/遭受」（「被谤/被辱」）；③ 介词表被动（读 pī，通「披」，如「被坚执锐」「忠而被谤」）。高考重被动用法与动词「遭受」的判别。',
    senses: [
      { id: 'bei-s1', gloss: '动词，蒙受、遭受', modern: '遭受 / 蒙受',
        scene: '带不利宾语。',
        usageHint: '「被+贬义名词」多译「遭受」。',
        examples: [
          { text: '信而见疑，忠而被谤，能无怨乎？', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '司马迁叹屈原忠信见疑。', translation: '诚实却被怀疑，忠心却遭诽谤，能没有怨愤吗？', wordTranslation: '遭受，被动' },
          { text: '世之有饥穰，天之行也，禹、汤被之矣。', source: '《论积贮疏》', author: '贾谊', era: '西汉', context: '贾谊论饥荒常事。', translation: '世上有饥有丰，是自然的运行，禹、汤也遭受过（灾荒）。', wordTranslation: '遭受' }
        ] },
      { id: 'bei-s2', gloss: '介词，表被动（通"披"，读 pī）', modern: '被',
        scene: '引进行为主动者。',
        usageHint: '「被」在及物动词前表被动，读 pī。',
        examples: [
          { text: '项王身亦被十余创。', source: '《史记·项羽本纪》', author: '司马迁', era: '西汉', context: '项羽垓下被创。', translation: '项王身上也被刺了十多处创伤。', wordTranslation: '被，表被动' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「被」作介词表被动（常读 pī）与动词「遭受」是高考点；与「见/于/为所」并列四大被动标志。', ref: '高考·文言句式' }
    ]
  },
  {
    id: 'bing', char: '兵', pinyin: 'bīng', category: '实词', pos: '名词',
    summary: '兵器、士兵、军队、战争、军事。',
    examPoint: '考点：① 兵器（「兵刃既接」）；② 士兵/军队（「兵革」「举兵」）；③ 战争/军事（「兵者诡道」）。高考常考「兵」指「兵器」还是「军队」需据语境。',
    senses: [
      { id: 'bing-s1', gloss: '兵器、武器', modern: '兵器 / 武器',
        scene: '具体器物。',
        usageHint: '「兵」单用或「兵刃/兵革」多指兵器。',
        examples: [
          { text: '兵刃既接，弃甲曳兵而走。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '梁惠王叹民逃。', translation: '兵器已经接触（交战），（士兵）丢下铠甲拖着兵器逃跑。', wordTranslation: '兵器' },
          { text: '收天下之兵，聚之咸阳。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '秦收天下兵器铸金人。', translation: '收缴天下的兵器，聚集到咸阳。', wordTranslation: '兵器' }
        ] },
      { id: 'bing-s2', gloss: '士兵、军队', modern: '士兵 / 军队',
        scene: '泛指武装力量。',
        usageHint: '「举兵/起兵/兵革非不坚利」多指军队/军事。',
        examples: [
          { text: '赵亦盛设兵以待秦，秦不敢动。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '赵设兵备秦。', translation: '赵国也大规模部署军队来等待秦国，秦国不敢妄动。', wordTranslation: '军队' }
        ] },
      { id: 'bing-s3', gloss: '战争、军事', modern: '战争 / 军事',
        scene: '抽象。',
        examples: [
          { text: '兵者，国之大事。', source: '《孙子兵法》', author: '孙武', era: '先秦', context: '兵书开篇。', translation: '军事，是国家的重大事务。', wordTranslation: '军事 / 战争' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「兵」三义（兵器/军队/战争）需据搭配判定：「兵刃、收兵」指兵器，「举兵、设兵」指军队，「兵法、兵事」指军事。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'dao', char: '道', pinyin: 'dào', category: '实词', pos: '名词/动词',
    summary: '道路；途径、方法、道理；学说、道义；说、讲；取道。',
    examPoint: '考点：① 名词「道路/方法/道理/学说」；② 动词「说/讲述」（「不足为外人道」）；③ 动词「取道」（「道海安」）。高考重名词「道理/学说」与动词「说/取道」的判别。',
    senses: [
      { id: 'dao-s1', gloss: '名词，道理、方法、学说', modern: '道理 / 方法 / 学说',
        scene: '抽象义。',
        usageHint: '「师道/大道/治国之道」译道理/学说。',
        examples: [
          { text: '师者，所以传道受业解惑也。', source: '《师说》', author: '韩愈', era: '唐', context: '师之职责。', translation: '老师，是用来传授道理、教授学业、解答疑惑的人。', wordTranslation: '道理 / 学说' },
          { text: '道之所存，师之所存也。', source: '《师说》', author: '韩愈', era: '唐', context: '从师在道。', translation: '道理存在的地方，就是老师存在的地方。', wordTranslation: '道理' }
        ] },
      { id: 'dao-s2', gloss: '动词，说、讲', modern: '说 / 讲',
        scene: '带宾语。',
        usageHint: '动词「道」后接言语内容。',
        examples: [
          { text: '此中人语云：「不足为外人道也。」', source: '《桃花源记》', author: '陶渊明', era: '东晋', context: '村人嘱勿外传。', translation: '这里面的人告诉（他）说：「不值得对外面的人说啊。」', wordTranslation: '说、讲' }
        ] },
      { id: 'dao-s3', gloss: '动词，取道、经过', modern: '取道 / 经过',
        scene: '带处所。',
        examples: [
          { text: '从郦山下，道芷阳间行。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '沛公从小路逃归。', translation: '从郦山下来，取道芷阳从小路走。', wordTranslation: '取道、经过' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「道」名词（道理/学说/方法）与动词（说/取道）高频；「不足为外人道」的「说」是常考义。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'de', char: '得', pinyin: 'dé', category: '实词', pos: '动词',
    summary: '得到、获得；能够；得意；通「德」；得当。',
    examPoint: '考点：① 得到/获得；② 能/能够（「不得」）；③ 得当/合适（「此言得之」）；④ 通「德」感恩。高考重「得」译「能/能够」与「得到」的判别，及「得无（毋/微）……乎/耶/欤」表推测——句末疑问语气词可换，译法不变。',
    senses: [
      { id: 'de-s1', gloss: '得到、获得', modern: '得到 / 获得',
        scene: '带宾语。',
        examples: [
          { text: '古人之观于天地、山川、草木、虫鱼、鸟兽，往往有得。', source: '《游褒禅山记》', author: '王安石', era: '北宋', context: '王安石论游有所获。', translation: '古人观察天地山川草木虫鱼鸟兽，往往有收获。', wordTranslation: '收获 / 心得' }
        ] },
      { id: 'de-s2', gloss: '能、能够', modern: '能 / 能够',
        scene: '助动词，后接动词。',
        usageHint: '「不得/得无」中「得」为能愿；「得无」后接疑问语气词（乎/耶/欤/邪）构成固定句式，不必拘泥「乎」字。',
        examples: [
          { text: '君不如肉袒伏斧质请罪，则幸得脱矣。', source: '《廉颇蔺相如列传》', author: '司马迁', era: '西汉', context: '缪贤献策。', translation: '您不如赤膊伏在斧质上请罪，或许侥幸能够免祸。', wordTranslation: '能够' },
          { text: '得无教我猎虫所耶？', source: '《促织》', author: '蒲松龄', era: '清', context: '成名疑村巫暗示。', translation: '该不会是告诉我捉蟋蟀的地方吧？', wordTranslation: '得无=该不会（表推测）' }
        ] },
      { id: 'de-s3', gloss: '得当、合适', modern: '得当 / 对',
        scene: '表评价。',
        examples: [
          { text: '此言得之。', source: '《六国论》', author: '苏洵', era: '北宋', context: '苏洵评赂秦。', translation: '这句话说对了（说得恰当）。', wordTranslation: '得当、对' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「得」助动词「能/能够」与「得无」（该不会/莫非/能不）是高考高频；「得无」句末可接乎/耶/欤/邪等疑问语气词，如「得无教我猎虫所耶」；「此言得之」译「说得对」。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'gu', char: '故', pinyin: 'gù', category: '实词', pos: '名词/连词/副词/形容词',
    summary: '原因、旧、老交情；所以（连词）；故意；本来。',
    examPoint: '考点：① 名词「原因/旧交」；② 连词「所以」（表因果）；③ 副词「故意/本来」；④ 形容词「旧/老」。高考重连词「所以」与副词「故意/本来」的判别。',
    senses: [
      { id: 'gu-s1', gloss: '连词，所以、因此', modern: '所以 / 因此',
        scene: '表因果。',
        usageHint: '「故」在句首或分句间表结果。',
        examples: [
          { text: '故木受绳则直，金就砺则利。', source: '《劝学》', author: '荀况', era: '先秦', context: '荀子论后天学习。', translation: '所以木材用墨线量过就直，金属刀剑放到磨刀石上就锋利。', wordTranslation: '所以，表因果' }
        ] },
      { id: 'gu-s2', gloss: '副词，故意、本来', modern: '故意 / 本来',
        scene: '修饰动词/形容词。',
        examples: [
          { text: '广故数言欲亡，忿恚尉。', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '吴广故意激尉。', translation: '吴广故意屡次说要逃跑，使尉恼怒。', wordTranslation: '故意' }
        ] },
      { id: 'gu-s3', gloss: '名词，原因、旧交', modern: '原因 / 老交情',
        scene: '作宾语。',
        examples: [
          { text: '既克，公问其故。', source: '《曹刿论战》', author: '左丘明', era: '先秦', context: '鲁庄公问取胜原因。', translation: '打败齐军后，鲁庄公问取胜的原因。', wordTranslation: '原因' },
          { text: '君安与项伯有故？', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '张良问沛公与项伯关系。', translation: '您怎么和项伯有老交情？', wordTranslation: '旧交、老交情' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「故」连词「所以」与副词「故意/本来」须据位置（句首多为所以，动词前多为故意/本来）判定。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'ju', char: '举', pinyin: 'jǔ', category: '实词', pos: '动词',
    summary: '举起、抬起；发动（举兵）；推荐、选拔；全（举国）；攻取。',
    examPoint: '考点：① 举起/抬起；② 推荐/选拔（「举孝廉」）；③ 发动（「举兵」）；④ 全、尽（「举国/举世」）；⑤ 攻取（「西举巴蜀」）。高考重「全/尽」与「推荐」两义。',
    senses: [
      { id: 'ju-s1', gloss: '举起、抬起', modern: '举起 / 抬起',
        scene: '具体动作。',
        examples: [
          { text: '举所佩玉玦以示之者三。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '范增举玦示项羽。', translation: '举起所佩带的玉玦来示意项羽多次。', wordTranslation: '举起' }
        ] },
      { id: 'ju-s2', gloss: '推荐、选拔', modern: '推荐 / 选拔',
        scene: '人才。',
        usageHint: '「举孝廉/举贤」译推荐/举荐。',
        examples: [
          { text: '永元中，举孝廉不行。', source: '《张衡传》', author: '范晔', era: '南朝宋', context: '张衡被举孝廉未赴。', translation: '永元年间，被推荐为孝廉（却）没有去。', wordTranslation: '推荐、举荐' }
        ] },
      { id: 'ju-s3', gloss: '全、尽（形容词/副词）', modern: '全 / 都',
        scene: '范围。',
        usageHint: '「举国/举世/举家」译全部。',
        examples: [
          { text: '举世混浊而我独清。', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '屈原叹世俗。', translation: '全世界都混浊只有我清白。', wordTranslation: '全、都' },
          { text: '举疾首蹙额而相告。', source: '《庄暴见孟子》', author: '孟轲', era: '先秦', context: '写百姓苦乐。', translation: '全都头疼皱眉地互相诉说。', wordTranslation: '都' }
        ] },
      { id: 'ju-s4', gloss: '发动、兴起；攻取', modern: '发动 / 攻取',
        scene: '军事。',
        examples: [
          { text: '今亡亦死，举大计亦死。', source: '《陈涉世家》', author: '司马迁', era: '西汉', context: '陈胜吴广谋起义。', translation: '现在逃跑也是死，发动大事也是死。', wordTranslation: '发动、举行' }
        ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「举」的「全/尽」（举世/举国）与「推荐」（举孝廉）是高考两高频义，须据宾语判定。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'wang', char: '王', pinyin: 'wáng / wàng', category: '实词', pos: '名词/动词',
    summary: '帝王、国王（名词，wáng）；称王、统治（动词，wàng）。',
    examPoint: '考点：① 名词「君王/国王」（wáng）；② 动词「称王/统治天下」（wàng，名词作动词）。高考重读音与词性：后带宾语「天下/诸侯」多作动词「称王」。',
    senses: [
      { id: 'wang-s1', gloss: '名词，君王、国王', modern: '君王 / 国王',
        scene: '作主语/宾语。',
        examples: [
          { text: '王好战，请以战喻。', source: '《寡人之于国也》', author: '孟轲', era: '先秦', context: '孟子对梁惠王。', translation: '大王喜欢打仗，请让我用打仗来比喻。', wordTranslation: '君王' }
        ] },
      { id: 'wang-s2', gloss: '动词，称王、统治（读 wàng）', modern: '称王 / 统治',
        scene: '名词活用作动词，带宾语。',
        usageHint: '「王天下」即统治天下，读 wàng。',
        examples: [
          { text: '沛公欲王关中，使子婴为相。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '沛公欲据关中称王。', translation: '沛公想在关中称王，让子婴做丞相。', wordTranslation: '称王、统治（名词动用）' }
        ] }
    ],
    flexUsage: { has: true, types: ['名词活用作动词'], items: [
      { type: '名词作动词', text: '沛公欲王关中。', source: '《鸿门宴》', explanation: '「王」本为名词君王，此处带宾语「关中」活用作动词「称王/统治」，读 wàng。这是高考「名词作动词」典型例句。' }
    ] },
    gaokaoHints: [
      { type: '高考资料', text: '「王」读 wàng 作动词「称王」是名词活用的高频考点；判定看是否带宾语（王关中=统治关中）。', ref: '高考·词类活用' }
    ]
  },

  {
    id: 'bei2', char: '倍', pinyin: 'bèi', category: '实词', pos: '动词',
    summary: '通「背」，背叛、违背；又表倍数「一倍」。',
    examPoint: '考点：① 通「背」表背叛（「不敢倍德」）；② 表倍数（「百倍」）。高考重通假与倍数两义，翻译需据语境。',
    senses: [
      { id: 'bei2-s1', gloss: '通「背」，背叛、违背', modern: '背叛 / 违背', scene: '用于恩德、盟誓语境。', usageHint: '「倍德」即背弃恩德。', examples: [
        { text: '愿伯具言臣之不敢倍德也。', source: '《鸿门宴》', author: '司马迁', era: '西汉', context: '刘邦托项伯向项羽表忠心。', translation: '希望您（项伯）详细说明我不敢背叛（项王的）恩德。', wordTranslation: '倍，通「背」，背叛、违背' },
        { text: '倍道而妄行，则天不能使之吉。', source: '《荀子·天论》', author: '荀况', era: '先秦', context: '荀子论违背规律则无吉。', translation: '违背规律而胡乱行动，那么天也不能让他吉利。', wordTranslation: '倍，通「背」，违背' },
        { text: '兵法右倍山陵，前左水泽。', source: '《史记·淮阴侯列传》', author: '司马迁', era: '西汉', context: '兵法讲究背靠山陵。', translation: '兵法上右翼要背靠山陵。', wordTranslation: '倍，通「背」，背靠' }
      ] },
      { id: 'bei2-s2', gloss: '倍数，一倍', modern: '倍 / 一倍', scene: '表数量成倍增加。', usageHint: '数词前表倍数。', examples: [
        { text: '较秦之所得，与战胜而得者，其实百倍。', source: '《六国论》', author: '苏洵', era: '北宋', context: '苏洵论赂秦得不偿失。', translation: '比较秦国受贿所得，与战胜所得，其实多到百倍。', wordTranslation: '倍，倍数' },
        { text: '尝以十倍之地，百万之众，叩关而攻秦。', source: '《过秦论》', author: '贾谊', era: '西汉', context: '诸侯以倍数之地攻秦。', translation: '曾经凭着十倍的土地、百万的军队，叩关攻打秦国。', wordTranslation: '倍，倍数' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「倍」通「背」表背叛是常考通假；「百倍/十倍」表倍数是数量义，二者须区辨。', ref: '高考·文言实词' }
    ]
  },
  {
    id: 'ben', char: '本', pinyin: 'běn', category: '实词', pos: '名词/副词/动词',
    summary: '草木的根；根本、本源；本来；推究。',
    examPoint: '考点：① 名词，根本/本源（「固其根本」「人之本也」）；② 副词，本来、原来（「本图宦达」「臣本布衣」）；③ 动词，推究、考察（「抑本其成败之迹」）。高考重「根本」与「本来」；「本」作动词「推究」是易错点。',
    senses: [
      { id: 'ben-s1', gloss: '名词，根本、本源、根基', modern: '根本 / 根基', scene: '用于树木、国家、道理之基。', usageHint: '「本」指事物赖以存在的根基。', examples: [
        { text: '臣闻求木之长者，必固其根本。', source: '《谏太宗十思疏》', author: '魏徵', era: '唐', context: '魏徵以树木喻治国。', translation: '我听说想要树木长得高，必须稳固它的根。', wordTranslation: '本，根本、根基' },
        { text: '盖亦反其本矣！', source: '《齐桓晋文之事》', author: '孟轲', era: '先秦', context: '孟子劝齐宣王回到根本。', translation: '（您）也该返回到根本（仁政）上来吧！', wordTranslation: '本，根本、本源' },
        { text: '父母者，人之本也。', source: '《屈原列传》', author: '司马迁', era: '西汉', context: '论孝道为立身之本。', translation: '父母，是做人的根本。', wordTranslation: '本，根本' }
      ] },
      { id: 'ben-s2', gloss: '副词，本来、原来', modern: '本来 / 原来', scene: '修饰动词，表原先的状况或意图。', usageHint: '「本」作状语，后接动词。', examples: [
        { text: '本图宦达，不矜名节。', source: '《陈情表》', author: '李密', era: '西晋', context: '李密陈情本意。', translation: '本来图谋官运亨通，并不自夸名节。', wordTranslation: '本，本来、原来' },
        { text: '臣本布衣，躬耕于南阳。', source: '《出师表》', author: '诸葛亮', era: '三国', context: '诸葛亮自述出身。', translation: '我本来是平民，在南阳亲自耕种。', wordTranslation: '本，本来' },
        { text: '本自无教训，兼愧贵家子。', source: '《孔雀东南飞》', author: '佚名', era: '汉', context: '刘兰芝自谦。', translation: '我本来就没有受过好的教养，又惭愧配不上你家的公子。', wordTranslation: '本，本来' }
      ] },
      { id: 'ben-s3', gloss: '动词，推究、考察', modern: '推究 / 考察', scene: '后接事理、原委作宾语。', usageHint: '「本」作谓语带宾语时多译「推究」。', examples: [
        { text: '抑本其成败之迹，而皆自于人欤？', source: '《伶官传序》', author: '欧阳修', era: '北宋', context: '欧阳修探究后唐兴亡的原因。', translation: '还是推究他成功与失败的事迹，都出自人为呢？', wordTranslation: '本，推究、考察' }
      ] }
    ],
    gaokaoHints: [
      { type: '高考资料', text: '「本」在「本图宦达」「臣本布衣」中作副词「本来」，在「固其根本」中作名词「根基」，是高频一词多义。', ref: '高考·文言实词' },
      { type: '文言文资料', text: '「本」作动词「推究」仅见于《伶官传序》「抑本其成败之迹」，属易错义项。', ref: '《古文观止》' }
    ]
  }
].concat(shiciExtra);

/* ===================== 特殊句式（8 类） ===================== */
export const syntaxPatterns = [
  {
    id: 'judgment', name: '判断句', category: '基本句式',
    definition: '以名词或名词性短语作谓语对主语进行判断，常用「……者，……也」「……，……也」「……者，……」「乃/即/皆/本/诚/非」等。',
    markers: ['者……也', '……也', '乃', '即', '皆', '本', '诚', '非（表否定判断）'],
    rules: [
      '「者」提顿主语，「也」收束判断，可单用其一或并用。',
      '副词「乃/即/皆/本/诚」加强判断语气；「非」表否定判断。',
      '「为/是」有时也表判断，但「是」在先秦多作代词。'
    ],
    examples: [
      { text: '城北徐公，齐国之美丽者也。', source: '《邹忌讽齐王纳谏》', translation: '城北的徐公，是齐国的美男子。', analysis: '「……者，……也」典型判断句，译「是」。' },
      { text: '项燕为楚将。', source: '《陈涉世家》', translation: '项燕是楚国的将领。', analysis: '「为」表判断，译「是」。' },
      { text: '此则岳阳楼之大观也。', source: '《岳阳楼记》', translation: '这就是岳阳楼的雄伟景象。', analysis: '「则……也」表判断。' },
      { text: '楚左尹项伯者，项羽季父也。', source: '《鸿门宴》', translation: '楚国的左尹项伯，是项羽的叔父。', analysis: '「……者，……也」完整式，者提顿、也收束。' },
      { text: '此非所以跨海内、制诸侯之术也。', source: '《谏逐客书》', translation: '这不是用来统一天下、制服诸侯的方法。', analysis: '「非……也」否定判断，兼「所以」表「用来……的」。' },
      { text: '刘备天下枭雄。', source: '《赤壁之战》', translation: '刘备是天下的枭雄。', analysis: '无标志词的判断句，靠名词性谓语直接判断。' }
    ],
    examTips: '全国卷翻译/断句常考判断句标志词；「非」表否定判断易漏译，无标志判断句要看谓语是否为名词性成分。'
  },
  {
    id: 'passive', name: '被动句', category: '基本句式',
    definition: '主语是动作的承受者，用「于/见/为……所……/被」等标志表示。',
    markers: ['于', '见（……于）', '为……所……', '被'],
    rules: [
      '「于」引进行为主动者（「受制于人」）。',
      '「见+动词」表被动，常加「于」引出主动者（「见欺于王」）。',
      '「为+施事+所+动」是最典型固定式。'
    ],
    examples: [
      { text: '身死人手，为天下笑者，何也？', source: '《过秦论》', translation: '（秦王）死在别人手里，被天下人耻笑，为什么呢？', analysis: '「为……（所）……」被动，译「被天下人耻笑」。' },
      { text: '臣诚恐见欺于王而负赵。', source: '《廉颇蔺相如列传》', translation: '我实在怕被大王欺骗而辜负赵国。', analysis: '「见……于」被动式。' },
      { text: '不拘于时，学于余。', source: '《师说》', translation: '不受时俗限制，向我学习。', analysis: '「于」表被动（不拘于时）与引对象（学于余）并存。' },
      { text: '信而见疑，忠而被谤。', source: '《屈原列传》', translation: '诚信却被怀疑，忠贞却被诽谤。', analysis: '「见」「被」直接表被动，是最简式。' },
      { text: '为国者无使为积威之所劫哉！', source: '《六国论》', translation: '治理国家的人不要被别人积久的威势所胁迫啊！', analysis: '「为……之所……」被动式的扩展格式。' },
      { text: '戍卒叫，函谷举。', source: '《阿房宫赋》', translation: '戍边的士卒一声呼喊，函谷关就被攻破了。', analysis: '「举」=被攻占，无标志词的意念被动句。' }
    ],
    examTips: '「为……所……」「见……于」是高考四大被动标志之二，年年涉及；无标志的意念被动句要靠语境判断。'
  },
  {
    id: 'omission', name: '省略句', category: '基本句式',
    definition: '文言文常省略主语、宾语、介词宾语或谓语，翻译时要补出。',
    markers: ['承前省主', '蒙后省主', '省略宾语', '省略介词「于/以」'],
    rules: [
      '对话/叙述中主语多承前或蒙后省略。',
      '动词后宾语常省（「敢以（之）烦执事」）。',
      '处所/工具介词「于/以」常省（「沛公军（于）霸上」）。'
    ],
    examples: [
      { text: '沛公军霸上，未得与项羽相见。', source: '《鸿门宴》', translation: '沛公驻军在霸上，还没能和项羽相见。', analysis: '「军」后省略介词「于」，即「军于霸上」。' },
      { text: '竖子不足与谋。', source: '《鸿门宴》', translation: '这小子不值得和他共谋大事。', analysis: '「与」后省略宾语「之」（代沛公）。' },
      { text: '永州之野产异蛇，黑质而白章。', source: '《捕蛇者说》', translation: '永州的野外出产一种奇特的蛇，（它）黑色的底子上有白色的花纹。', analysis: '承前省略主语「蛇」，翻译须补出。' },
      { text: '军中无以为乐，请以剑舞。', source: '《鸿门宴》', translation: '军营中没有什么可用来娱乐的，请让我舞剑（助兴）。', analysis: '「以剑舞」后省略谓语「为乐」。' },
      { text: '又试之鸡。', source: '《促织》', translation: '又用鸡来试它。', analysis: '「试之」后省略介词「以」，即「试之以鸡」。' }
    ],
    examTips: '翻译题要求补全省略成分并在译文加括号，漏补主谓宾或介词都会扣分；判断省略要看前后句的主语链。'
  },
  {
    id: 'obj-front', name: '宾语前置', category: '倒装句',
    definition: '疑问句/否定句中代词宾语前置，或「之/是」提宾，或「唯……是……」结构。',
    markers: ['何……之有', '不（弗）……之/是', '唯……是……', '句读之不知'],
    rules: [
      '否定句代词宾语前置（「古之人不余欺也」=不欺余）。',
      '疑问句代词宾语前置（「大王来何操？」=操何）。',
      '「之/是」为提宾标志（「唯利是图」=图利）。'
    ],
    examples: [
      { text: '句读之不知，惑之不解。', source: '《师说》', translation: '不懂得断句，不能解决疑惑。', analysis: '「之」提宾标志，即「不知句读」。' },
      { text: '何厌之有？', source: '《烛之武退秦师》', translation: '有什么满足的呢？', analysis: '「何……之有」=有何厌，疑问代词前置。' },
      { text: '古之人不余欺也。', source: '《石钟山记》', translation: '古代的人没有欺骗我啊。', analysis: '否定句代词「余」前置，即「不欺余」。' },
      { text: '大王来何操？', source: '《鸿门宴》', translation: '大王来时带了什么（礼物）？', analysis: '疑问代词「何」作宾语前置，即「操何」。' },
      { text: '唯命是从。', source: '《左传·宣公十二年》', translation: '只听从（您的）命令。', analysis: '「唯……是……」提宾固定式，即「唯从命」。' }
    ],
    examTips: '宾语前置是倒装句最高频考点，断句与翻译都考，须还原语序；「之/是」只是提宾标志，不译。'
  },
  {
    id: 'attrib-post', name: '定语后置', category: '倒装句',
    definition: '定语置于中心语之后，常用「之……者」「之……然」格式。',
    markers: ['中心语+之+定语+者', '之……然'],
    rules: [
      '「……之……者」为典型标志（「石之铿然有声者」）。',
      '翻译时定语提前。'
    ],
    examples: [
      { text: '石之铿然有声者，所在皆是也。', source: '《石钟山记》', translation: '发出铿然声响的石头，到处都是。', analysis: '定语「铿然有声」后置，即「铿然有声之石」。' },
      { text: '人马烧溺死者甚众。', source: '《赤壁之战》', translation: '被烧死、淹死的人马很多。', analysis: '定语「烧溺死」后置。' },
      { text: '蚓无爪牙之利，筋骨之强。', source: '《劝学》', translation: '蚯蚓没有锋利的爪牙、强健的筋骨。', analysis: '「之」后置定语，「利」「强」修饰爪牙、筋骨。' },
      { text: '马之千里者，一食或尽粟一石。', source: '《马说》', translation: '日行千里的马，一顿有时能吃完一石粮食。', analysis: '「之……者」式，即「千里之马」。' },
      { text: '居庙堂之高则忧其民。', source: '《岳阳楼记》', translation: '处在高高的朝廷上，就为百姓担忧。', analysis: '「之+形容词」后置，即「居高庙堂」。' }
    ],
    examTips: '定语后置标志「之……者」是高考常考倒装格式；「之」只起提顿作用，不译成「的」。'
  },
  {
    id: 'adverbial-post', name: '状语后置（介词结构后置）', category: '倒装句',
    definition: '介词结构（于/以+宾语）作状语置于动词后，翻译时提到动词前。',
    markers: ['动词+于/以+宾语'],
    rules: [
      '「于+处所/对象」后置（「青于蓝」=比蓝青）。',
      '「以+工具/方式」后置（「饰以篆文」=以篆文饰）。'
    ],
    examples: [
      { text: '青，取之于蓝，而青于蓝。', source: '《劝学》', translation: '靛青从蓝草中提取，却比蓝草更青。', analysis: '「于蓝」后置，译「从蓝草中取得」「比蓝草青」。' },
      { text: '饰以篆文山龟鸟兽之形。', source: '《张衡传》', translation: '用篆文、山龟、鸟兽的图案装饰。', analysis: '「以……形」后置，译「用……的形状装饰」。' },
      { text: '得双石于潭上。', source: '《石钟山记》', translation: '在潭上找到两块石头。', analysis: '「于潭上」后置，译「于潭上得双石」。' },
      { text: '虽董之以严刑，振之以威怒。', source: '《谏太宗十思疏》', translation: '即使用严酷的刑罚督责他们，用威怒震慑他们。', analysis: '「以严刑」「以威怒」后置，译时提到动词前。' },
      { text: '月出于东山之上，徘徊于斗牛之间。', source: '《赤壁赋》', translation: '月亮从东山上升起，在斗宿和牛宿之间徘徊。', analysis: '两处「于……」均后置，表处所。' }
    ],
    examTips: '状语后置（介词结构后置）每年必考，翻译须调整语序；「于」可译「在/从/比/被/向」，要按语境定。'
  },
  {
    id: 'subject-post', name: '主谓倒装', category: '倒装句',
    definition: '为了强调谓语，主语倒装在谓语之后，多见于感叹、疑问。',
    markers: ['谓语+主语'],
    rules: [
      '感叹句主谓倒装（「甚矣，汝之不惠！」）。',
      '疑问句偶见（「谁与，哭者？」）。'
    ],
    examples: [
      { text: '甚矣，汝之不惠！', source: '《愚公移山》', translation: '你太不聪明了！', analysis: '谓语「甚矣」前置，即「汝之不惠甚矣」。' },
      { text: '贤哉，回也！', source: '《论语·雍也》', translation: '颜回多么贤德啊！', analysis: '谓语「贤哉」前置，即「回也贤哉」，感叹中强调谓语。' },
      { text: '大哉，尧之为君！', source: '《孟子·滕文公上》', translation: '尧作为君主真伟大啊！', analysis: '谓语「大哉」前置，即「尧之为君大哉」。' },
      { text: '谁与，哭者？', source: '《礼记·檀弓》', translation: '哭的人是谁呀？', analysis: '疑问句主谓倒装，即「哭者谁与」。' }
    ],
    examTips: '主谓倒装相对少见，但属高考倒装句四类之一；多在感叹句中出现，翻译时把谓语还原到主语之后。'
  },
  {
    id: 'interrogative', name: '疑问句与反问句', category: '基本句式',
    definition: '用疑问代词（谁 / 孰 / 何 / 安 / 焉 / 胡 / 奚 / 曷）或疑问语气词（乎 / 哉 / 耶 / 与 / 邪）发问；反问句形式是疑问、语义为肯定或否定，不要求回答。',
    markers: ['谁 / 孰 / 何 / 安 / 焉', '胡 / 奚 / 曷', '乎 / 哉 / 耶 / 与 / 邪', '岂……哉', '不亦……乎'],
    rules: [
      '疑问代词作宾语要前置（「大王来何操」＝操何）；作状语译「怎么 / 为什么」。',
      '疑问语气词「乎 / 哉 / 耶 / 与 / 邪」译「吗 / 呢 / 吧」，按语气轻重选。',
      '反问句用疑问形式表肯定或否定，翻译要译成陈述句并保留语气（「岂……哉」＝难道……吗）。'
    ],
    examples: [
      { text: '人非生而知之者，孰能无惑？', source: '《师说》', translation: '人不是生下来就懂得道理的，谁能没有疑惑？', analysis: '「孰」作主语，疑问代词；句末「？」提示反问。' },
      { text: '君安与项伯有故？', source: '《鸿门宴》', translation: '您怎么和项伯有旧交情？', analysis: '「安」作状语，译「怎么」。' },
      { text: '王曰：「何以知之？」', source: '《廉颇蔺相如列传》', translation: '赵王说：「凭什么知道他能胜任？」', analysis: '疑问代词「何」作介词「以」的宾语前置。' },
      { text: '汝识之乎？', source: '《石钟山记》', translation: '你记得这件事吗？', analysis: '「乎」表一般疑问，译「吗」。' },
      { text: '岂若吾乡邻之旦旦有是哉！', source: '《捕蛇者说》', translation: '哪里像我的乡邻那样天天有这种危险呢！', analysis: '「岂……哉」反问，形式疑问、语义肯定。' }
    ],
    examTips: '翻译题若漏译「难道 / 怎么 / 哪里」等反问语气，会按语气分扣分；疑问代词作宾语必须先还原语序再译。'
  },
  {
    id: 'fixed', name: '固定句式', category: '固定句式',
    definition: '文言中格式固定、译法固定的结构，高考翻译几乎年年出现。按功能分五组：疑问反问、揣测判断、比较选择、假设推论、指代与判断。记熟格式即可直接套译。',
    markers: ['不亦……乎', '如……何 / 奈……何', '何……之有', '孰与', '无乃……乎（与/欤/耶）', '得无……乎（与/欤/邪/耶）', '所以', '无以', '之谓也', '唯……是……'],
    rules: [
      '先认格式再定译法：同一格式无论填什么词，译法基本不变（「无乃……乎」永远译「恐怕……吧」）。',
      '格式里的虚词常不译（「之」「是」只是提宾标志），不要把标志词硬译成实义。',
      '按功能归类记忆：疑问反问一组、揣测一组、比较一组、推论一组、指代判断一组，比逐条死记快。',
      '句末疑问语气词常可替换而译法不变：揣测结构「得无 / 无乃」后接「乎 / 与（欤）/ 耶 / 邪」都构成固定句式，如「得无教我猎虫所耶」「无乃尔是过与」；关键在「得无 / 无乃」本身，不必拘泥末字是不是「乎」。',
      '省略号不能丢：「如……何 / 奈……何 / 若……何」中间要夹进名词或代词，译「把 / 对……怎么样」（「如太行、王屋何」）；不拆开的「奈何 / 如何 / 若何 / 何如」才译「怎么办 / 怎么样」。省略号一丢就变成另一个句式，切不可混。'
    ],
    examples: [
      { text: '为之奈何？', source: '《鸿门宴》', translation: '对这件事怎么办呢？', analysis: '「奈何」=怎么办。' },
      { text: '不亦说乎？', source: '《论语·学而》', translation: '不也很愉快吗？', analysis: '「不亦……乎」=不也……吗。' },
      { text: '日食饮得无衰乎？', source: '《触龙说赵太后》', translation: '每天的饮食该不会减少吧？', analysis: '「得无……乎」=该不会/恐怕；句末「乎」可换「耶 / 欤 / 邪」，译法不变，如「得无教我猎虫所耶」同属此式。' }
    ],
    /* 固定结构速查：group 分组 → 页面按组渲染，form 是格式，meaning 是定译 */
    structures: [
      { group: '疑问反问', form: '不亦……乎', meaning: '不也……吗', example: '学而时习之，不亦说乎？', source: '《论语·学而》', translation: '学习后按时温习，不也很愉快吗？' },
      { group: '疑问反问', form: '何以……为 / 何……为', meaning: '还要……干什么；为什么……呢', example: '是社稷之臣也，何以伐为？', source: '《论语·季氏将伐颛臾》', translation: '这是鲁国的附属国，为什么要讨伐它呢？' },
      { group: '疑问反问', form: '何……之有', meaning: '有什么……呢', example: '夫晋，何厌之有？', source: '《烛之武退秦师》', translation: '晋国有什么满足的呢？' },
      { group: '疑问反问', form: '如……何 / 奈……何 / 若……何（拆开，中间插名词代词）', meaning: '把……怎么样；对（拿）……怎么办', example: '如太行、王屋何？', source: '《愚公移山》', translation: '把太行、王屋两座山怎么办呢？' },
      { group: '疑问反问', form: '何如 / 如何 / 若何 / 奈何（不拆开）', meaning: '怎么样；怎么办', example: '今日之事何如？', source: '《鸿门宴》', translation: '今天的事怎么样？' },
      { group: '疑问反问', form: '其……乎 / 欤 / 耶', meaning: '大概……吧；难道……吗', example: '其皆出于此乎？', source: '《师说》', translation: '大概都出于这个原因吧？' },
      { group: '疑问反问', form: '岂……哉 / 岂……乎 / 岂……耶', meaning: '难道……吗；哪里……呢', example: '岂若吾乡邻之旦旦有是哉！', source: '《捕蛇者说》', translation: '哪里像我的乡邻那样天天有这种危险呢！' },
      { group: '疑问反问', form: '安……哉 / 安……乎 / 安……耶', meaning: '哪里 / 怎么……呢', example: '安能摧眉折腰事权贵？', source: '《梦游天姥吟留别》', translation: '怎么能低头弯腰侍奉权贵？' },
      { group: '疑问反问', form: '何遽……乎', meaning: '怎么……呢；难道……吗', example: '此何遽不为福乎？', source: '《塞翁失马》', translation: '这怎么就不能成为福气呢？' },
      { group: '揣测判断', form: '无乃……乎 / 与（欤）/ 耶', meaning: '恐怕……吧；莫不是……吧', example: '师劳力竭，远主备之，无乃不可乎？', source: '《烛之武退秦师》', translation: '军队疲劳力量耗尽，远方的主人又有了防备，恐怕不行吧？' },
      { group: '揣测判断', form: '得无（毋/微/非）……乎 / 与（欤）/ 邪 / 耶', meaning: '该不会……吧；莫非……吧；能不……吗', example: '日食饮得无衰乎？', source: '《触龙说赵太后》', translation: '每天的饮食该不会减少吧？' },
      { group: '比较选择', form: '孰与', meaning: '与……相比，哪个更……', example: '我孰与城北徐公美？', source: '《邹忌讽齐王纳谏》', translation: '我与城北徐公比，谁更美？' },
      { group: '比较选择', form: '与……孰', meaning: '与……相比，谁……', example: '吾与徐公孰美？', source: '《邹忌讽齐王纳谏》', translation: '我与徐公比，谁更美？' },
      { group: '比较选择', form: '孰若', meaning: '哪里比得上', example: '与其杀是僮，孰若卖之？', source: '《童区寄传》', translation: '与其杀了这个孩子，哪里比得上卖掉他？' },
      { group: '比较选择', form: '与其……孰若……', meaning: '与其……哪里比得上……', example: '与其有誉于前，孰若无毁于其后？', source: '《送李愿归盘谷序》', translation: '与其在前受人赞誉，哪里比得上在后不遭诋毁？' },
      { group: '比较选择', form: '非……则……', meaning: '不是……就是……', example: '非死则徙尔。', source: '《捕蛇者说》', translation: '不是死了就是搬走了。' },
      { group: '比较选择', form: '……莫如……', meaning: '没有比……更好的', example: '一年之计，莫如树谷。', source: '《管子·权修》', translation: '一年的打算，没有比种粮食更好的。' },
      { group: '假设推论', form: '然则', meaning: '既然这样，那么', example: '然则何时而乐耶？', source: '《岳阳楼记》', translation: '既然这样，那么什么时候才快乐呢？' },
      { group: '假设推论', form: '虽然', meaning: '虽然如此', example: '虽然，犹有未树也。', source: '《逍遥游》', translation: '虽然这样，还是有没能树立起来的东西。' },
      { group: '假设推论', form: '然而', meaning: '这样却', example: '然而不王者，未之有也。', source: '《寡人之于国也》', translation: '这样却不能称王的，从来没有过。' },
      { group: '假设推论', form: '是以 / 是故', meaning: '因此', example: '是以区区不能废远。', source: '《陈情表》', translation: '因此我不能废止侍养祖母而远离。' },
      { group: '假设推论', form: '于是', meaning: '在这时；对此', example: '于是宾客无不变色离席。', source: '《口技》', translation: '在这时宾客们没有一个不变了脸色离开座位。' },
      { group: '假设推论', form: '然后', meaning: '这样以后', example: '然后知生于忧患而死于安乐也。', source: '《生于忧患，死于安乐》', translation: '这样以后才知道忧患使人生存、安乐使人衰亡。' },
      { group: '假设推论', form: '若夫 / 至若', meaning: '至于；像那', example: '若夫霪雨霏霏，连月不开。', source: '《岳阳楼记》', translation: '像那连绵的雨纷纷而下，接连几个月不放晴。' },
      { group: '假设推论', form: '且夫', meaning: '再说；况且（用于句首另起一层）', example: '且夫水之积也不厚，则其负大舟也无力。', source: '《逍遥游》', translation: '再说水积得不深，那么它负载大船就没有力量。' },
      { group: '假设推论', form: '已而', meaning: '不久；随后', example: '已而夕阳在山，人影散乱。', source: '《醉翁亭记》', translation: '不久夕阳落到山上，人的影子散乱交错。' },
      { group: '假设推论', form: '既而', meaning: '不久；随后', example: '既而得其尸于井，因而化怒为悲。', source: '《促织》', translation: '不久在井里找到了儿子的尸体，于是转怒为悲。' },
      { group: '假设推论', form: '俄而', meaning: '一会儿；不久', example: '俄而雪骤，公欣然曰。', source: '《世说新语·咏雪》', translation: '一会儿雪下得紧了，谢太傅高兴地说。' },
      { group: '假设推论', form: '未几', meaning: '不久', example: '未几，夫齁声起，妇拍儿亦渐拍渐止。', source: '《口技》', translation: '不久，丈夫的鼾声响起来，妇人拍孩子也渐渐拍着拍着停了。' },
      { group: '假设推论', form: '无何', meaning: '不久', example: '无何，宰以卓异闻。', source: '《促织》', translation: '不久，县令因才能卓异而闻名。' },
      { group: '假设推论', form: '比及', meaning: '等到', example: '比及三年，可使有勇，且知方也。', source: '《论语·先进》', translation: '等到三年，可以使百姓有勇气，而且懂得道义。' },
      { group: '假设推论', form: '至于', meaning: '说到；讲到', example: '至于斟酌损益，进尽忠言，则攸之、祎、允之任也。', source: '《出师表》', translation: '至于斟酌利弊、毫无保留地进献忠言，那是郭攸之、费祎、董允的责任。' },
      { group: '假设推论', form: '庶几', meaning: '差不多；或许（表推测或希望）', example: '王之好乐甚，则齐国其庶几乎。', source: '《庄暴见孟子》', translation: '大王如果非常爱好音乐，那么齐国大概就治理得差不多了吧。' },
      { group: '假设推论', form: '而已', meaning: '罢了', example: '我决起而飞，枪榆枋而止，时则不至，而控于地而已矣。', source: '《逍遥游》', translation: '我快速飞起，碰到榆树檀树就停下，有时飞不到，落在地上罢了。' },
      { group: '指代与判断', form: '所以', meaning: '用来……的；……的原因', example: '师者，所以传道受业解惑也。', source: '《师说》', translation: '老师，是用来传授道理、教授学业、解答疑难的人。' },
      { group: '指代与判断', form: '所以……者', meaning: '……的原因', example: '所以遣将守关者，备他盗之出入与非常也。', source: '《鸿门宴》', translation: '派遣将领把守函谷关的原因，是防备其他盗贼进入和意外变故。' },
      { group: '指代与判断', form: '有以', meaning: '有用来……的（办法）', example: '臣乃得有以报太子。', source: '《荆轲刺秦王》', translation: '我才能够有用来报答太子的办法。' },
      { group: '指代与判断', form: '无以', meaning: '没有用来……的（办法）', example: '故不积跬步，无以至千里。', source: '《劝学》', translation: '所以不积累半步，就没有用来到达千里的办法。' },
      { group: '指代与判断', form: '之谓也', meaning: '说的就是……', example: '其李将军之谓也？', source: '《史记·李将军列传》', translation: '大概说的就是李将军吧？' },
      { group: '指代与判断', form: '唯……是…… / 唯……之……', meaning: '只……（提宾）', example: '唯余马首是瞻。', source: '《左传·襄公十四年》', translation: '只看我的马头（行动）。' },
      { group: '指代与判断', form: '可以', meaning: '可以凭借（古义＝可＋以）', example: '可以一战。', source: '《曹刿论战》', translation: '可以凭借（这个条件）打一仗。' },
      { group: '指代与判断', form: '以为', meaning: '把……当作；认为', example: '輮以为轮。', source: '《劝学》', translation: '把（木材）烤弯做成车轮。' },
      { group: '指代与判断', form: '有所 / 无所', meaning: '有……的（东西 / 地方）；没有……的', example: '有所广益。', source: '《出师表》', translation: '有启发帮助的地方。' }
    ],
    examTips: '固定句式是翻译题的「送分点」：认出格式就能定译法。最易错的是把提宾标志「之 / 是」译成实义，以及把「所以」一律译成「所以」。另注意「得无 / 无乃」的句末疑问语气词（乎 / 与 / 欤 / 耶 / 邪）可替换，认准前半才是关键。'
  }
];


/* ===================== 语料来源 ===================== */
export const sources = [
  { title: '《师说》', note: '韩愈，唐。论从师之道，实词虚词密集。', url: 'https://baike.baidu.com/item/师说' },
  { title: '《鸿门宴》', note: '司马迁《史记》，西汉。楚汉对峙，人物对话多虚词。', url: 'https://baike.baidu.com/item/鸿门宴' },
  { title: '《烛之武退秦师》', note: '《左传》，先秦。外交辞令典范。', url: 'https://baike.baidu.com/item/烛之武退秦师' },
  { title: '《劝学》', note: '荀况，先秦。论学习，比喻与虚词密集。', url: 'https://baike.baidu.com/item/劝学' },
  { title: '《过秦论》', note: '贾谊，西汉。论秦兴亡。', url: 'https://baike.baidu.com/item/过秦论' },
  { title: '《廉颇蔺相如列传》', note: '司马迁《史记》，西汉。', url: 'https://baike.baidu.com/item/廉颇蔺相如列传' },
  { title: '《岳阳楼记》', note: '范仲淹，北宋。', url: 'https://baike.baidu.com/item/岳阳楼记' },
  { title: '《赤壁之战》', note: '司马光《资治通鉴》，北宋。', url: 'https://baike.baidu.com/item/赤壁之战' },
  { title: '《游褒禅山记》', note: '王安石，北宋。', url: 'https://baike.baidu.com/item/游褒禅山记' },
  { title: '《六国论》', note: '苏洵，北宋。', url: 'https://baike.baidu.com/item/六国论' },
  { title: '《陈涉世家》', note: '司马迁《史记》，西汉。', url: 'https://baike.baidu.com/item/陈涉世家' },
  { title: '《孔雀东南飞》', note: '汉乐府。', url: 'https://baike.baidu.com/item/孔雀东南飞' },
  { title: '《桃花源记》', note: '陶渊明，东晋。', url: 'https://baike.baidu.com/item/桃花源记' },
  { title: '《石钟山记》', note: '苏轼，北宋。', url: 'https://baike.baidu.com/item/石钟山记' },
  { title: '《屈原列传》', note: '司马迁《史记》，西汉。', url: 'https://baike.baidu.com/item/屈原列传' },
  { title: '《谏太宗十思疏》', note: '魏徵，唐。', url: 'https://baike.baidu.com/item/谏太宗十思疏' },
  { title: '《寡人之于国也》', note: '《孟子》，先秦。', url: 'https://baike.baidu.com/item/寡人之于国也' },
  { title: '《齐桓晋文之事》', note: '《孟子》，先秦。', url: 'https://baike.baidu.com/item/齐桓晋文之事' },
  { title: '《曹刿论战》', note: '《左传》，先秦。', url: 'https://baike.baidu.com/item/曹刿论战' },
  { title: '《梦游天姥吟留别》', note: '李白，唐。', url: 'https://baike.baidu.com/item/梦游天姥吟留别' }
];

