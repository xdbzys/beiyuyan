/**
 * 背文雁 —— 义项补全库（纯数据，无依赖）。
 *
 * 背景：部分词条的 summary / examPoint 已列出高考常考义项，但 senses 只覆盖了其中
 * 一两条（如「信」缺诚信 / 信任 / 随意，「治」缺医治 / 训练，「坐」缺坐下 / 座位）。
 * 学生在背诵、专项训练与干扰项里都练不到这些义项，属于「讲了却练不到」的内容缺口。
 *
 * 本文件只做「追加」：按 wordId 挂到词条原有 senses 之后，不改写原词条任何字段；
 * 所有例句均取自习见课内篇目或经典名篇，出处、作者、朝代、语境、翻译、目标字义译齐全，
 * 与 wordBank.js 的字段口径完全一致。合并逻辑在 src/core.js 的 buildIndex 之前完成。
 */

export const sensesExtra = {
  /* ---------------- 被：通「披」 ---------------- */
  bei: [
    {
      id: 'bei-s3',
      gloss: '通「披」，披散、穿在身上',
      modern: '披散 / 披',
      scene: '头发、衣甲等散开或穿在身上；读 pī。',
      usageHint: '「被发」即披散头发，「被甲」即穿甲，高考常作通假设题。',
      examples: [
        {
          text: '屈原至于江滨，被发行吟泽畔，颜色憔悴，形容枯槁。',
          source: '《屈原列传》',
          author: '司马迁',
          era: '西汉',
          context: '屈原被放逐后行吟泽边。',
          translation: '屈原来到江边，披散着头发在水边边走边吟，脸色憔悴，形体面容枯瘦。',
          wordTranslation: '被，通「披」，披散'
        }
      ]
    }
  ],

  /* ---------------- 既：不久（既而） ---------------- */
  ji4: [
    {
      id: 'ji4-s3',
      gloss: '副词，不久（多作「既而」）',
      modern: '不久 / 随后',
      scene: '「既而」用在句首，表示前事过后不久又发生另一件事。',
      usageHint: '「既而」是固定时间副词，不要拆开按「已经」硬译。',
      examples: [
        {
          text: '既而得其尸于井，因而化怒为悲，抢呼欲绝。',
          source: '《促织》',
          author: '蒲松龄',
          era: '清',
          context: '成名夫妻投井后寻找儿子，不久在井中找到尸身。',
          translation: '不久在井里找到了儿子的尸体，于是转怒为悲，呼天抢地几乎昏死过去。',
          wordTranslation: '既而，不久、随后'
        }
      ]
    }
  ],

  /* ---------------- 解：解除、解围 ---------------- */
  jie: [
    {
      id: 'jie-s3',
      gloss: '动词，解除、解围',
      modern: '解除 / 解围',
      scene: '多指解除围困、危机。',
      usageHint: '「解去」即解围撤离，与「剖开」「理解」区分。',
      examples: [
        {
          text: '秦军解去，遂救邯郸，存赵。',
          source: '《史记·魏公子列传》',
          author: '司马迁',
          era: '西汉',
          context: '信陵君窃符救赵，秦军解围退走。',
          translation: '秦军解围离去，（信陵君）于是救了邯郸，保全了赵国。',
          wordTranslation: '解，解除、解围'
        }
      ]
    }
  ],

  /* ---------------- 怜：可惜 ---------------- */
  lian: [
    {
      id: 'lian-s3',
      gloss: '动词，可惜、值得惋惜',
      modern: '可惜 / 令人惋惜',
      scene: '多用于对美好事物被毁的感叹。',
      usageHint: '「可怜」在古诗文中常作「可惜」解，不一定是「值得同情」。',
      examples: [
        {
          text: '戍卒叫，函谷举，楚人一炬，可怜焦土！',
          source: '《阿房宫赋》',
          author: '杜牧',
          era: '唐',
          context: '写阿房宫被项羽焚毁。',
          translation: '戍卒一声呼喊，函谷关被攻下，楚人一把火，可惜（阿房宫）化为焦土！',
          wordTranslation: '可怜，可惜'
        }
      ]
    }
  ],

  /* ---------------- 期：期望；期限 ---------------- */
  qi2: [
    {
      id: 'qi2-s3',
      gloss: '动词，期望、期求',
      modern: '期望 / 期求',
      scene: '后接所期望之物或目标。',
      usageHint: '「不可期」即不能期望，与「约定」义区分。',
      examples: [
        {
          text: '富贵非吾愿，帝乡不可期。',
          source: '《归去来兮辞》',
          author: '陶渊明',
          era: '东晋',
          context: '陶渊明表明归隐心志。',
          translation: '富贵不是我的心愿，仙境不可期求。',
          wordTranslation: '期，期望、期求'
        }
      ]
    },
    {
      id: 'qi2-s4',
      gloss: '名词，期限、约定的时日',
      modern: '期限 / 日期',
      scene: '「失期」「逾期」中的期即期限。',
      usageHint: '「度已失期」的「期」是名词，不是动词「约定」。',
      examples: [
        {
          text: '会天大雨，道不通，度已失期。失期，法皆斩。',
          source: '《陈涉世家》',
          author: '司马迁',
          era: '西汉',
          context: '陈胜、吴广戍边遇雨误期。',
          translation: '恰逢天下大雨，道路不通，估计已经误了期限。误期，按法令都要斩首。',
          wordTranslation: '期，期限'
        }
      ]
    }
  ],

  /* ---------------- 奇：奇特、罕见 ---------------- */
  qi3: [
    {
      id: 'qi3-s3',
      gloss: '形容词，奇特、罕见、精巧',
      modern: '奇特 / 精巧',
      scene: '修饰人或技艺、器物。',
      usageHint: '与「余数（jī）」「意动」两义区分：本义多为形容词。',
      examples: [
        {
          text: '明有奇巧人曰王叔远，能以径寸之木，为宫室、器皿、人物。',
          source: '《核舟记》',
          author: '魏学洢',
          era: '明',
          context: '介绍核雕艺人王叔远。',
          translation: '明朝有个手艺奇妙精巧的人叫王叔远，能用直径一寸的木头雕刻出宫室、器皿、人物。',
          wordTranslation: '奇巧，奇特精巧'
        }
      ]
    }
  ],

  /* ---------------- 请：拜访、谒见 ---------------- */
  qing: [
    {
      id: 'qing-s3',
      gloss: '动词，拜访、谒见',
      modern: '拜访 / 谒见',
      scene: '主动前往问候、求见。',
      usageHint: '「往请」即前往拜访，与「请求」「邀请」区分。',
      examples: [
        {
          text: '公子闻之，往请，欲厚遗之。',
          source: '《史记·魏公子列传》',
          author: '司马迁',
          era: '西汉',
          context: '信陵君听说侯嬴贤能，前往拜访。',
          translation: '公子听说他贤能，就前往拜访，想送给他丰厚的礼物。',
          wordTranslation: '请，拜访、问候'
        }
      ]
    }
  ],

  /* ---------------- 求：请求、索求 ---------------- */
  qiu: [
    {
      id: 'qiu-s3',
      gloss: '动词，请求、索求',
      modern: '请求 / 索求',
      scene: '向对方提出要求。',
      usageHint: '「求璧」即索求玉璧，与「寻找」「探求」区分。',
      examples: [
        {
          text: '秦以城求璧而赵不许，曲在赵。',
          source: '《廉颇蔺相如列传》',
          author: '司马迁',
          era: '西汉',
          context: '蔺相如分析秦赵之争的曲直。',
          translation: '秦国用城池来求取玉璧，如果赵国不答应，理亏就在赵国。',
          wordTranslation: '求，请求、索求'
        }
      ]
    }
  ],

  /* ---------------- 去：除掉 ---------------- */
  qu: [
    {
      id: 'qu-s3',
      gloss: '动词，除掉、去掉',
      modern: '除掉 / 去掉',
      scene: '后接应予清除的对象。',
      usageHint: '「除残去秽」即除掉残暴、清除污秽，与「离开」「距离」区分。',
      examples: [
        {
          text: '当横行天下，为汉家除残去秽。',
          source: '《赤壁之战》',
          author: '司马光',
          era: '北宋',
          context: '周瑜表示愿为汉室扫除奸邪。',
          translation: '应当纵横天下，替汉室除掉残暴、清除污秽。',
          wordTranslation: '去，除掉、去掉'
        }
      ]
    }
  ],

  /* ---------------- 却：推辞、拒绝 ---------------- */
  que: [
    {
      id: 'que-s3',
      gloss: '动词，推辞、拒绝',
      modern: '推辞 / 拒绝',
      scene: '后接人或事物，表示不接受、不接纳。',
      usageHint: '「不却众庶」即不拒绝民众，与「退却」「再」区分。',
      examples: [
        {
          text: '王者不却众庶，故能明其德。',
          source: '《谏逐客书》',
          author: '李斯',
          era: '秦',
          context: '李斯劝秦王不要驱逐客卿。',
          translation: '称王天下的人不拒绝民众，所以能彰明他的德行。',
          wordTranslation: '却，拒绝、推辞'
        }
      ]
    }
  ],

  /* ---------------- 如：像、如同 ---------------- */
  ru: [
    {
      id: 'ru-s3',
      gloss: '动词，像、如同',
      modern: '像 / 如同',
      scene: '比喻或比拟。',
      usageHint: '「如怨如慕」连用四个「如」，都是「像」。',
      examples: [
        {
          text: '如怨如慕，如泣如诉，余音袅袅，不绝如缕。',
          source: '《赤壁赋》',
          author: '苏轼',
          era: '北宋',
          context: '写客人箫声凄婉。',
          translation: '像怨恨又像思慕，像哭泣又像倾诉，余音悠长婉转，像细丝一样连续不断。',
          wordTranslation: '如，像、如同'
        }
      ]
    }
  ],

  /* ---------------- 善：善行、好事 ---------------- */
  shan: [
    {
      id: 'shan-s3',
      gloss: '名词，善行、好事',
      modern: '善行 / 好事',
      scene: '「积善」即积累善行。',
      usageHint: '形容词「好的」活用为名词，指善行、美德。',
      examples: [
        {
          text: '积善成德，而神明自得，圣心备焉。',
          source: '《劝学》',
          author: '荀况',
          era: '先秦',
          context: '荀子论积累善行可成圣心。',
          translation: '积累善行养成高尚品德，精神自然得到提升，圣人的心境也就具备了。',
          wordTranslation: '善，善行、好事'
        }
      ]
    }
  ],

  /* ---------------- 少：不多；一会儿 ---------------- */
  shao: [
    {
      id: 'shao-s3',
      gloss: '形容词，少、不多',
      modern: '少 / 不多',
      scene: '与「多」「众」相对。',
      usageHint: '读 shǎo，与「年轻（shào）」「稍微」区分。',
      examples: [
        {
          text: '夫夷以近，则游者众；险以远，则至者少。',
          source: '《游褒禅山记》',
          author: '王安石',
          era: '北宋',
          context: '王安石论游洞者多寡。',
          translation: '平坦而又近的地方，游览的人就多；险峻而又远的地方，到达的人就少。',
          wordTranslation: '少，少、不多'
        }
      ]
    },
    {
      id: 'shao-s4',
      gloss: '副词，一会儿、不多时（多作「少焉」）',
      modern: '一会儿 / 不多时',
      scene: '「少焉」置于句首，表示过了片刻。',
      usageHint: '「少焉」是时间副词，不要按「少」的数量义理解。',
      examples: [
        {
          text: '少焉，月出于东山之上，徘徊于斗牛之间。',
          source: '《赤壁赋》',
          author: '苏轼',
          era: '北宋',
          context: '写月出之景。',
          translation: '一会儿，月亮从东山上升起，在斗宿和牛宿之间缓缓移动。',
          wordTranslation: '少焉，一会儿'
        }
      ]
    }
  ],

  /* ---------------- 胜：战胜；尽 ---------------- */
  sheng: [
    {
      id: 'sheng-s3',
      gloss: '动词，战胜、取胜',
      modern: '战胜 / 取胜',
      scene: '与「败」相对。',
      usageHint: '「战胜于朝廷」即在国内取胜，与「承受（shēng）」区分。',
      examples: [
        {
          text: '此所谓战胜于朝廷。',
          source: '《邹忌讽齐王纳谏》',
          author: '刘向',
          era: '西汉',
          context: '齐王纳谏后内政修明，不战而屈人之兵。',
          translation: '这就是所说的在朝廷上战胜别国。',
          wordTranslation: '胜，战胜、取胜'
        }
      ]
    },
    {
      id: 'sheng-s4',
      gloss: '动词，尽、完',
      modern: '尽 / 完',
      scene: '「不胜」即不尽、没完没了。',
      usageHint: '「如恐不胜」的「胜」是「尽」，不是「胜利」也不是「承受」。',
      examples: [
        {
          text: '杀人如不能举，刑人如恐不胜。',
          source: '《鸿门宴》',
          author: '司马迁',
          era: '西汉',
          context: '写秦人暴虐，唯恐杀人用刑不尽。',
          translation: '杀人唯恐杀不尽，用刑唯恐用不尽。',
          wordTranslation: '胜，尽、完'
        }
      ]
    }
  ],

  /* ---------------- 是：表判断 ---------------- */
  shi3: [
    {
      id: 'shi3-s3',
      gloss: '动词，表判断，是',
      modern: '是（判断动词）',
      scene: '「是」后接名词性成分作谓语，表判断。',
      usageHint: '先秦「是」多作代词「这」，作判断动词是后起用法，要看句子是否在判断。',
      examples: [
        {
          text: '问今是何世，乃不知有汉，无论魏晋。',
          source: '《桃花源记》',
          author: '陶渊明',
          era: '东晋',
          context: '桃花源中人询问外界朝代。',
          translation: '问现在是什么朝代，竟然不知道有过汉朝，更不必说魏朝和晋朝了。',
          wordTranslation: '是，表判断，是'
        }
      ]
    }
  ],

  /* ---------------- 书：书籍 ---------------- */
  shu: [
    {
      id: 'shu-s3',
      gloss: '名词，书籍、书本',
      modern: '书籍 / 书本',
      scene: '泛指书册。',
      usageHint: '与「书信」「书写」区分：本义即书写，引申为书籍。',
      examples: [
        {
          text: '家贫，无从致书以观，每假借于藏书之家，手自笔录，计日以还。',
          source: '《送东阳马生序》',
          author: '宋濂',
          era: '明',
          context: '宋濂自述幼时借书苦读。',
          translation: '家里贫穷，没有办法买到书来看，常向藏书的人家借，亲手抄录，按约定日期归还。',
          wordTranslation: '书，书籍'
        }
      ]
    }
  ],

  /* ---------------- 属：属于 ---------------- */
  shu3: [
    {
      id: 'shu3-s3',
      gloss: '动词，属于、隶属',
      modern: '属于 / 隶属',
      scene: '「属＋机构 / 类别」。',
      usageHint: '读 shǔ，与「嘱托（zhǔ）」「类」「连接」区分。',
      examples: [
        {
          text: '十三学得琵琶成，名属教坊第一部。',
          source: '《琵琶行》',
          author: '白居易',
          era: '唐',
          context: '琵琶女自述年少时技艺出众。',
          translation: '十三岁就学会了弹琵琶，名字列在教坊第一部里。',
          wordTranslation: '属，属于、隶属'
        }
      ]
    }
  ],

  /* ---------------- 私：私人的、个人的 ---------------- */
  si: [
    {
      id: 'si-s3',
      gloss: '形容词，私人的、个人的',
      modern: '私人的 / 个人的',
      scene: '与「公」「国家」相对。',
      usageHint: '「私仇」即个人恩怨，与「偏爱」「私下」区分。',
      examples: [
        {
          text: '吾所以为此者，以先国家之急而后私仇也。',
          source: '《廉颇蔺相如列传》',
          author: '司马迁',
          era: '西汉',
          context: '蔺相如解释自己避让廉颇的原因。',
          translation: '我这样做的原因，是把国家的急难放在前面，而把个人的恩怨放在后面。',
          wordTranslation: '私，私人的、个人的'
        }
      ]
    }
  ],

  /* ---------------- 素：朴素的、不加装饰的 ---------------- */
  su: [
    {
      id: 'su-s3',
      gloss: '形容词，朴素的、不加装饰的',
      modern: '朴素 / 不加装饰',
      scene: '修饰器物、衣着。',
      usageHint: '「素琴」即不加装饰的琴，与「白绢」「一向」区分。',
      examples: [
        {
          text: '可以调素琴，阅金经。',
          source: '《陋室铭》',
          author: '刘禹锡',
          era: '唐',
          context: '写陋室生活清雅。',
          translation: '可以弹奏不加装饰的琴，阅读珍贵的佛经。',
          wordTranslation: '素，朴素的、不加装饰的'
        }
      ]
    }
  ],

  /* ---------------- 汤：汤药 ---------------- */
  tang: [
    {
      id: 'tang-s3',
      gloss: '名词，汤药',
      modern: '汤药',
      scene: '「汤药」连用指中药煎剂。',
      usageHint: '「侍汤药」即侍奉病人服药，由「热水」引申。',
      examples: [
        {
          text: '臣侍汤药，未曾废离。',
          source: '《陈情表》',
          author: '李密',
          era: '西晋',
          context: '李密陈述侍奉祖母刘氏。',
          translation: '我侍奉（祖母）服用汤药，从来没有停止、离开过。',
          wordTranslation: '汤药，汤药'
        }
      ]
    }
  ],

  /* ---------------- 徒：门徒、同类人 ---------------- */
  tu: [
    {
      id: 'tu-s3',
      gloss: '名词，门徒、同类的人',
      modern: '门徒 / 同类人',
      scene: '「某之徒」即某人的门徒或一类人。',
      usageHint: '「仲尼之徒」即孔子的门徒，与「白白地」「只」区分。',
      examples: [
        {
          text: '仲尼之徒无道桓文之事者，是以后世无传焉。',
          source: '《齐桓晋文之事》',
          author: '孟轲',
          era: '先秦',
          context: '孟子不愿谈论齐桓公、晋文公之事。',
          translation: '孔子的门徒中没有谈论齐桓公、晋文公之事的，所以后世没有流传下来。',
          wordTranslation: '徒，门徒、同类人'
        }
      ]
    }
  ],

  /* ---------------- 亡：灭亡；丢失 ---------------- */
  wang2: [
    {
      id: 'wang2-s3',
      gloss: '动词，灭亡、消亡',
      modern: '灭亡 / 消亡',
      scene: '指国家、政权覆灭。',
      usageHint: '与「逃亡」「通无」区分：国家灭亡义最常考。',
      examples: [
        {
          text: '是故燕虽小国而后亡，斯用兵之效也。',
          source: '《六国论》',
          author: '苏洵',
          era: '北宋',
          context: '苏洵论燕国用兵之效。',
          translation: '因此燕国虽然是小国却最后灭亡，这是用兵的效果啊。',
          wordTranslation: '亡，灭亡'
        }
      ]
    },
    {
      id: 'wang2-s4',
      gloss: '动词，丢失、遗失',
      modern: '丢失 / 遗失',
      scene: '后接丢失之物。',
      usageHint: '「亡矢遗镞」即丢失箭矢，与「灭亡」区分。',
      examples: [
        {
          text: '秦无亡矢遗镞之费，而天下诸侯已困矣。',
          source: '《过秦论》',
          author: '贾谊',
          era: '西汉',
          context: '写秦国未费一兵一矢而诸侯已困。',
          translation: '秦国没有丢失一支箭、一个箭头的耗费，天下诸侯却已经困顿了。',
          wordTranslation: '亡，丢失、遗失'
        }
      ]
    }
  ],

  /* ---------------- 望：盼望；农历十五 ---------------- */
  wang3: [
    {
      id: 'wang3-s3',
      gloss: '动词，盼望、期望',
      modern: '盼望 / 期望',
      scene: '后接所盼望的人或事。',
      usageHint: '「日夜望将军至」即日夜盼望，与「远看」「名望」区分。',
      examples: [
        {
          text: '日夜望将军至，岂敢反乎！',
          source: '《鸿门宴》',
          author: '司马迁',
          era: '西汉',
          context: '项伯为刘邦解释，说他日夜盼望项羽到来。',
          translation: '日夜盼望将军到来，怎么敢反叛呢！',
          wordTranslation: '望，盼望'
        }
      ]
    },
    {
      id: 'wang3-s4',
      gloss: '名词，农历每月十五日',
      modern: '农历十五',
      scene: '「望」「既望」用来记日。',
      usageHint: '「既望」指农历十六日，高考文化常识常考。',
      examples: [
        {
          text: '壬戌之秋，七月既望，苏子与客泛舟游于赤壁之下。',
          source: '《赤壁赋》',
          author: '苏轼',
          era: '北宋',
          context: '交代泛舟赤壁的时间。',
          translation: '壬戌年秋天，七月十六日，我与客人在赤壁之下乘小船游览。',
          wordTranslation: '望，农历十五；既望即十六日'
        }
      ]
    }
  ],

  /* ---------------- 恶：坏的、坏事 ---------------- */
  e: [
    {
      id: 'e-s3',
      gloss: '形容词 / 名词，坏的、坏事',
      modern: '坏的 / 坏事',
      scene: '与「善」「美」相对。',
      usageHint: '读 è，与「厌恶（wù）」「哪里（wū）」区分。',
      examples: [
        {
          text: '君子成人之美，不成人之恶。小人反是。',
          source: '《论语·颜渊》',
          author: '孔子及弟子',
          era: '先秦',
          context: '孔子论君子与小人的待人态度。',
          translation: '君子促成别人的好事，不促成别人的坏事。小人却与此相反。',
          wordTranslation: '恶，坏事、不好的事'
        }
      ]
    }
  ],

  /* ---------------- 微：细小、轻微 ---------------- */
  wei2: [
    {
      id: 'wei2-s3',
      gloss: '形容词，细小、轻微',
      modern: '细小 / 轻微',
      scene: '修饰风、雨、物等。',
      usageHint: '「微风」即轻风，与「如果没有」「含蓄」区分。',
      examples: [
        {
          text: '微风鼓浪，水石相搏，声如洪钟。',
          source: '《石钟山记》',
          author: '苏轼',
          era: '北宋',
          context: '写石钟山下水石相击之声。',
          translation: '微风鼓起波浪，水与石头互相撞击，声音像大钟一样洪亮。',
          wordTranslation: '微，细小、轻微'
        }
      ]
    }
  ],

  /* ---------------- 幸：幸运 ---------------- */
  xing3: [
    {
      id: 'xing3-s3',
      gloss: '形容词，幸运、侥幸',
      modern: '幸运 / 侥幸',
      scene: '与「不幸」相对。',
      usageHint: '「斯役之不幸」即这差事的不幸，与「幸亏」「宠幸」区分。',
      examples: [
        {
          text: '则吾斯役之不幸，未若复吾赋不幸之甚也。',
          source: '《捕蛇者说》',
          author: '柳宗元',
          era: '唐',
          context: '蒋氏比较捕蛇与纳赋之苦。',
          translation: '那么我这差事的不幸，还比不上恢复我的赋税那样不幸得厉害。',
          wordTranslation: '幸，幸运'
        }
      ]
    }
  ],

  /* ---------------- 行：品行；将要 ---------------- */
  xing2: [
    {
      id: 'xing2-s3',
      gloss: '名词，品行、行为',
      modern: '品行 / 行为',
      scene: '指人的德行举止。',
      usageHint: '读 xíng，「行无过」即品行没有过错，与「走」「施行」区分。',
      examples: [
        {
          text: '君子博学而日参省乎己，则知明而行无过矣。',
          source: '《劝学》',
          author: '荀况',
          era: '先秦',
          context: '荀子论学习与自省的作用。',
          translation: '君子广泛学习并且每天检查反省自己，就能智慧明达、行为没有过错了。',
          wordTranslation: '行，品行、行为'
        }
      ]
    },
    {
      id: 'xing2-s4',
      gloss: '副词，将要（多作「行将」）',
      modern: '将要 / 即将',
      scene: '「行将」连用，表示事态即将发生。',
      usageHint: '「行将为人所并」即即将被人吞并。',
      examples: [
        {
          text: '巨是凡人，偏在远郡，行将为人所并，岂足托乎！',
          source: '《赤壁之战》',
          author: '司马光',
          era: '北宋',
          context: '鲁肃劝孙权不要收留刘备。',
          translation: '吴巨是个平庸的人，偏处远郡，即将被人吞并，哪里值得托付呢！',
          wordTranslation: '行将，将要、即将'
        }
      ]
    }
  ],

  /* ---------------- 修：整治、治理 ---------------- */
  xiu: [
    {
      id: 'xiu-s3',
      gloss: '动词，整治、治理',
      modern: '整治 / 治理',
      scene: '多指修明政治、整治武备。',
      usageHint: '「内修政理」即对内修明政治，与「修建」「长高」区分。',
      examples: [
        {
          text: '内修政理；天下有变，则命一上将将荆州之军以向宛、洛。',
          source: '《隆中对》',
          author: '陈寿',
          era: '西晋',
          context: '诸葛亮为刘备谋划立国方略。',
          translation: '对内修明政治；天下形势一旦有变，就派一员上将军率领荆州军队向宛、洛进军。',
          wordTranslation: '修，整治、治理'
        }
      ]
    }
  ],

  /* ---------------- 许：处所、地方 ---------------- */
  xu2: [
    {
      id: 'xu2-s3',
      gloss: '名词，处所、地方（多作「何许」）',
      modern: '处所 / 地方',
      scene: '「何许」即何处、什么地方。',
      usageHint: '「先生不知何许人也」的「许」是处所，不是「答应」。',
      examples: [
        {
          text: '先生不知何许人也，亦不详其姓字。',
          source: '《五柳先生传》',
          author: '陶渊明',
          era: '东晋',
          context: '交代五柳先生的来历。',
          translation: '先生不知道是什么地方的人，也不清楚他的姓名和表字。',
          wordTranslation: '何许，何处、什么地方'
        }
      ]
    }
  ],

  /* ---------------- 要：要挟 ---------------- */
  yao: [
    {
      id: 'yao-s3',
      gloss: '动词，要挟、挟制',
      modern: '要挟 / 挟制',
      scene: '利用对方弱点强迫答应要求。',
      usageHint: '「无可要」即没有可以要挟的，与「邀请」「总之」区分。',
      examples: [
        {
          text: '惟大辟无可要，然犹质其首。',
          source: '《狱中杂记》',
          author: '方苞',
          era: '清',
          context: '揭露狱吏对死刑犯的勒索。',
          translation: '只有死刑犯没有什么可以要挟的，但还要扣押他们的首级（来勒索家属）。',
          wordTranslation: '要，要挟'
        }
      ]
    }
  ],

  /* ---------------- 易：容易；轻视 ---------------- */
  yi5: [
    {
      id: 'yi5-s3',
      gloss: '形容词，容易',
      modern: '容易',
      scene: '与「难」相对。',
      usageHint: '「得之难而失之易」即得到难而失去容易。',
      examples: [
        {
          text: '岂得之难而失之易欤？抑本其成败之迹，而皆自于人欤？',
          source: '《五代史伶官传序》',
          author: '欧阳修',
          era: '北宋',
          context: '欧阳修追问后唐得失的原因。',
          translation: '难道是得到天下艰难而失去天下容易吗？还是推究他成败的迹象，都源于人事呢？',
          wordTranslation: '易，容易'
        }
      ]
    },
    {
      id: 'yi5-s4',
      gloss: '动词，轻视、看不起',
      modern: '轻视 / 看不起',
      scene: '后接人，多含轻慢之意。',
      usageHint: '「素易诸吏」即一向轻视各位官吏，与「交换」「改变」区分。',
      examples: [
        {
          text: '高祖为亭长，素易诸吏。',
          source: '《史记·高祖本纪》',
          author: '司马迁',
          era: '西汉',
          context: '写刘邦任亭长时轻慢官吏。',
          translation: '高祖做亭长时，一向轻视各位官吏。',
          wordTranslation: '易，轻视'
        }
      ]
    }
  ],

  /* ---------------- 阴：阴暗 ---------------- */
  yin2: [
    {
      id: 'yin2-s3',
      gloss: '形容词，阴暗的、阴冷的',
      modern: '阴暗 / 阴冷',
      scene: '修饰天气、云气、风等。',
      usageHint: '「朝晖夕阴」指晴明与阴暗，与「山北水南」「暗中」区分。',
      examples: [
        {
          text: '阴风怒号，浊浪排空。',
          source: '《岳阳楼记》',
          author: '范仲淹',
          era: '北宋',
          context: '写洞庭湖阴雨时的景象。',
          translation: '阴冷的风怒吼着，浑浊的波浪冲向天空。',
          wordTranslation: '阴，阴暗的、阴冷的'
        }
      ]
    }
  ],

  /* ---------------- 知：主持、管理 ---------------- */
  zhi2: [
    {
      id: 'zhi2-s3',
      gloss: '动词，主持、管理',
      modern: '主持 / 管理',
      scene: '指掌管政事。',
      usageHint: '「共知越国之政」即共同管理越国政事，与「知道」「通智」区分。',
      examples: [
        {
          text: '吾与之共知越国之政。',
          source: '《国语·越语上》',
          author: '左丘明',
          era: '先秦',
          context: '越王勾践请大夫种共同治理国政。',
          translation: '我要和他共同管理越国的政事。',
          wordTranslation: '知，主持、管理'
        }
      ]
    }
  ],

  /* ---------------- 质：询问 ---------------- */
  zhi4: [
    {
      id: 'zhi4-s3',
      gloss: '动词，询问、质问',
      modern: '询问 / 质问',
      scene: '「质理」即询问道理。',
      usageHint: '「援疑质理」即提出疑难、询问道理，与「人质」「本质」区分。',
      examples: [
        {
          text: '余立侍左右，援疑质理，俯身倾耳以请。',
          source: '《送东阳马生序》',
          author: '宋濂',
          era: '明',
          context: '宋濂自述向老师求教的情形。',
          translation: '我站着陪侍在老师左右，提出疑难、询问道理，弯下身子侧着耳朵请教。',
          wordTranslation: '质，询问'
        }
      ]
    }
  ],

  /* ---------------- 治：医治；训练、整治 ---------------- */
  zhi5: [
    {
      id: 'zhi5-s3',
      gloss: '动词，医治、治疗',
      modern: '医治 / 治疗',
      scene: '后接疾病。',
      usageHint: '「不治将恐深」即不医治恐怕会加重，与「治理」「太平」区分。',
      examples: [
        {
          text: '君有疾在腠理，不治将恐深。',
          source: '《扁鹊见蔡桓公》',
          author: '韩非',
          era: '先秦',
          context: '扁鹊劝蔡桓公及早治病。',
          translation: '您的病在皮肤纹理之间，不医治恐怕会加深。',
          wordTranslation: '治，医治'
        }
      ]
    },
    {
      id: 'zhi5-s4',
      gloss: '动词，训练、整治（军队）',
      modern: '训练 / 整治',
      scene: '后接军队、器械等。',
      usageHint: '「治水军」即训练水军，与「治理」「惩处」区分。',
      examples: [
        {
          text: '今治水军八十万众，方与将军会猎于吴。',
          source: '《赤壁之战》',
          author: '司马光',
          era: '北宋',
          context: '曹操致书孙权，自称已训练水军。',
          translation: '现在我训练了水军八十万人，正要与将军在吴地会战。',
          wordTranslation: '治，训练、整治'
        }
      ]
    }
  ],

  /* ---------------- 贼：强盗 ---------------- */
  zei: [
    {
      id: 'zei-s3',
      gloss: '名词，强盗、盗贼',
      modern: '强盗 / 盗贼',
      scene: '指抢劫行凶的人。',
      usageHint: '「贼二人得我」即两个强盗抓住了我，与「祸害」「残害」区分。',
      examples: [
        {
          text: '贼二人得我，我幸皆杀之矣。',
          source: '《童区寄传》',
          author: '柳宗元',
          era: '唐',
          context: '区寄被两个强盗劫持后机智脱险。',
          translation: '两个强盗抓住了我，我幸而把他们都杀了。',
          wordTranslation: '贼，强盗'
        }
      ]
    }
  ],

  /* ---------------- 族：家族、宗族 ---------------- */
  zu: [
    {
      id: 'zu-s3',
      gloss: '名词，家族、宗族',
      modern: '家族 / 宗族',
      scene: '指同宗亲属。',
      usageHint: '「亡秦族」即灭掉秦的宗族，与「灭族」「类」区分。',
      examples: [
        {
          text: '山东豪俊遂并起而亡秦族矣。',
          source: '《过秦论》',
          author: '贾谊',
          era: '西汉',
          context: '写陈涉起义后天下响应、秦朝覆灭。',
          translation: '崤山以东的豪杰于是共同起事，灭掉了秦的宗族。',
          wordTranslation: '族，家族、宗族'
        }
      ]
    }
  ],

  /* ---------------- 卒：士兵；死 ---------------- */
  zu2: [
    {
      id: 'zu2-s3',
      gloss: '名词，士兵',
      modern: '士兵',
      scene: '多作「士卒」。',
      usageHint: '与「终于」「通猝」区分：读 zú 时指士兵。',
      examples: [
        {
          text: '旦日飨士卒，为击破沛公军！',
          source: '《鸿门宴》',
          author: '司马迁',
          era: '西汉',
          context: '项羽下令犒劳士兵，准备攻打刘邦。',
          translation: '明天犒劳士兵，替我击破沛公的军队！',
          wordTranslation: '卒，士兵'
        }
      ]
    },
    {
      id: 'zu2-s4',
      gloss: '动词，死',
      modern: '死 / 去世',
      scene: '用于诸侯、士大夫等去世。',
      usageHint: '「刘表卒」即刘表去世，与「士兵」「仓促」区分。',
      examples: [
        {
          text: '初，鲁肃闻刘表卒，言于孙权曰。',
          source: '《赤壁之战》',
          author: '司马光',
          era: '北宋',
          context: '刘表去世，鲁肃向孙权进言。',
          translation: '当初，鲁肃听说刘表去世，就对孙权说。',
          wordTranslation: '卒，死、去世'
        }
      ]
    }
  ],

  /* ---------------- 走：趋向、通向 ---------------- */
  zou: [
    {
      id: 'zou-s2',
      gloss: '动词，趋向、通向',
      modern: '趋向 / 通向',
      scene: '指建筑、道路等延伸的方向。',
      usageHint: '「直走咸阳」即一直通向咸阳，与「跑」「逃跑」区分。',
      examples: [
        {
          text: '骊山北构而西折，直走咸阳。',
          source: '《阿房宫赋》',
          author: '杜牧',
          era: '唐',
          context: '写阿房宫依山而建、绵延通向咸阳。',
          translation: '（阿房宫）从骊山北面建起，向西转折，一直通向咸阳。',
          wordTranslation: '走，趋向、通向'
        }
      ]
    }
  ],

  /* ---------------- 坐：坐下；座位 ---------------- */
  zuo2: [
    {
      id: 'zuo2-s3',
      gloss: '动词，坐下、就座',
      modern: '坐下 / 就座',
      scene: '本义。',
      usageHint: '「东向坐」即面向东坐着，与「因为」「犯罪」区分。',
      examples: [
        {
          text: '项王、项伯东向坐；亚父南向坐。',
          source: '《鸿门宴》',
          author: '司马迁',
          era: '西汉',
          context: '写鸿门宴上的座次。',
          translation: '项羽、项伯面向东坐着；范增面向南坐着。',
          wordTranslation: '坐，坐下'
        }
      ]
    },
    {
      id: 'zuo2-s4',
      gloss: '名词，座位（通「座」）',
      modern: '座位',
      scene: '「坐上」即座位上。',
      usageHint: '「置之坐上」的「坐」通「座」，是名词。',
      examples: [
        {
          text: '项王则受璧，置之坐上。',
          source: '《鸿门宴》',
          author: '司马迁',
          era: '西汉',
          context: '张良代刘邦献璧，项羽接受并放在座位上。',
          translation: '项羽接过玉璧，把它放在座位上。',
          wordTranslation: '坐，通「座」，座位'
        }
      ]
    }
  ],

  /* ---------------- 向：朝向、面向 ---------------- */
  xiang2: [
    {
      id: 'xiang2-s3',
      gloss: '动词，朝向、面向',
      modern: '朝向 / 面向',
      scene: '「东向」「南向」即面向东、南。',
      usageHint: '「东向坐」的「向」是面向，与「从前」「接近」区分。',
      examples: [
        {
          text: '项王、项伯东向坐；亚父南向坐。',
          source: '《鸿门宴》',
          author: '司马迁',
          era: '西汉',
          context: '写鸿门宴上的座次。',
          translation: '项羽、项伯面向东坐着；范增面向南坐着。',
          wordTranslation: '向，面向、朝向'
        }
      ]
    }
  ],

  /* ---------------- 间：离间 ---------------- */
  jian: [
    {
      id: 'jian-s4',
      gloss: '动词，离间（读 jiàn）',
      modern: '离间',
      scene: '指用谗言使人不和。',
      usageHint: '「谗人间之」即谗佞小人离间他们，与「中间」「参与」区分。',
      examples: [
        {
          text: '屈平正道直行，竭忠尽智以事其君，谗人间之，可谓穷矣。',
          source: '《屈原列传》',
          author: '司马迁',
          era: '西汉',
          context: '司马迁评屈原忠而见疑。',
          translation: '屈原行为正直，竭尽忠心智慧来侍奉他的国君，却被谗佞小人离间，可以说处境困窘了。',
          wordTranslation: '间，离间'
        }
      ]
    }
  ],

  /* ---------------- 则：就是、便是 ---------------- */
  ze: [
    {
      id: 'ze-s4',
      gloss: '副词，表判断，就是、便是',
      modern: '就是 / 便是',
      scene: '「此则……」常用于判断句，加强判断语气。',
      usageHint: '「此则岳阳楼之大观也」的「则」是副词「就是」，不是连词「就」。',
      examples: [
        {
          text: '此则岳阳楼之大观也，前人之述备矣。',
          source: '《岳阳楼记》',
          author: '范仲淹',
          era: '北宋',
          context: '总写洞庭湖全景。',
          translation: '这就是岳阳楼的壮丽景象，前人的记述已经很详尽了。',
          wordTranslation: '则，就是、便是'
        }
      ]
    }
  ],

  /* ---------------- 乃：于是、就 ---------------- */
  nai: [
    {
      id: 'nai-s4',
      gloss: '连词，于是、就',
      modern: '于是 / 就',
      scene: '承接前事，引出结果或行动。',
      usageHint: '「乃使蒙恬……」即于是派蒙恬，与「才」「竟然」「你的」区分。',
      examples: [
        {
          text: '乃使蒙恬北筑长城而守藩篱，却匈奴七百余里。',
          source: '《过秦论》',
          author: '贾谊',
          era: '西汉',
          context: '写秦始皇派蒙恬北击匈奴、修筑长城。',
          translation: '于是派蒙恬到北方修筑长城、守卫边疆，击退匈奴七百多里。',
          wordTranslation: '乃，于是、就'
        }
      ]
    }
  ],

  /* ---------------- 也：句末疑问 / 感叹 ---------------- */
  ye: [
    {
      id: 'ye-s3',
      gloss: '句末语气词，表疑问或感叹',
      modern: '呢 / 啊（不译）',
      scene: '用在疑问句或感叹句末，语气比「矣」舒缓。',
      usageHint: '「苛政猛于虎也」的「也」表感叹，翻译时可译「啊」或不译。',
      examples: [
        {
          text: '小子识之，苛政猛于虎也。',
          source: '《礼记·檀弓下》',
          author: '戴圣',
          era: '西汉',
          context: '孔子借妇人哭墓告诫弟子。',
          translation: '弟子们记住，苛酷的统治比老虎还要凶猛啊。',
          wordTranslation: '也，表感叹，可译「啊」'
        }
      ]
    }
  ],

  /* ---------------- 信：诚信；信任；随意 ---------------- */
  xin: [
    {
      id: 'xin-s3',
      gloss: '名词 / 形容词，诚信、守信',
      modern: '诚信 / 守信',
      scene: '指诚实守信的品德。',
      usageHint: '「忠信」即忠诚守信，与「确实」「使者」区分。',
      examples: [
        {
          text: '此四君者，皆明智而忠信，宽厚而爱人，尊贤而重士。',
          source: '《过秦论》',
          author: '贾谊',
          era: '西汉',
          context: '贾谊称赞战国四公子。',
          translation: '这四位公子，都明智而忠诚守信，宽厚而爱护百姓，尊重贤才而看重士人。',
          wordTranslation: '信，诚信、守信'
        }
      ]
    },
    {
      id: 'xin-s4',
      gloss: '动词，相信、信任',
      modern: '相信 / 信任',
      scene: '后接人或事。',
      usageHint: '「亲之信之」即亲近他、信任他，与「诚信」「确实」区分。',
      examples: [
        {
          text: '愿陛下亲之信之，则汉室之隆，可计日而待也。',
          source: '《出师表》',
          author: '诸葛亮',
          era: '三国',
          context: '诸葛亮劝后主亲近贤臣。',
          translation: '希望陛下亲近他们、信任他们，那么汉室的兴盛，就可以计算着日子等待了。',
          wordTranslation: '信，信任'
        }
      ]
    },
    {
      id: 'xin-s5',
      gloss: '副词，随意、任凭',
      modern: '随意 / 任凭',
      scene: '「信手」「信步」即随手、随意走。',
      usageHint: '「信手续续弹」即随手连续弹奏，与「诚信」「书信」区分。',
      examples: [
        {
          text: '低眉信手续续弹，说尽心中无限事。',
          source: '《琵琶行》',
          author: '白居易',
          era: '唐',
          context: '写琵琶女弹奏时的情态。',
          translation: '低着眉随手连续地弹奏，倾诉尽心中无限的心事。',
          wordTranslation: '信手，随手、随意'
        }
      ]
    }
  ],

  /* ---------------- 谢：告诉、劝告 ---------------- */
  xie: [
    {
      id: 'xie-s3',
      gloss: '动词，告诉、劝告',
      modern: '告诉 / 劝告',
      scene: '多用于嘱告后人。',
      usageHint: '「多谢后世人」即多多告诉后世的人，与「道歉」「推辞」「感谢」区分。',
      examples: [
        {
          text: '多谢后世人，戒之慎勿忘。',
          source: '《孔雀东南飞》',
          author: '佚名',
          era: '汉',
          context: '全诗结尾告诫后人。',
          translation: '多多告诉后世的人，要以这件事为鉴戒，千万不要忘记。',
          wordTranslation: '多谢，多多告诉'
        }
      ]
    }
  ],

  /* ---------------- 使：使者 ---------------- */
  shi2: [
    {
      id: 'shi2-s3',
      gloss: '名词，使者',
      modern: '使者',
      scene: '「一介之使」即一个使者。',
      usageHint: '「遣一介之使」的「使」是名词，与「派遣」「假使」区分。',
      examples: [
        {
          text: '大王遣一介之使至赵，赵立奉璧来。',
          source: '《廉颇蔺相如列传》',
          author: '司马迁',
          era: '西汉',
          context: '蔺相如劝秦王派使者赴赵取璧。',
          translation: '大王派一个使者到赵国，赵国会立刻捧着玉璧送来。',
          wordTranslation: '使，使者'
        }
      ]
    }
  ],

  /* ---------------- 类：事例、事物 ---------------- */
  lei: [
    {
      id: 'lei-s3',
      gloss: '名词，事例、事物',
      modern: '事例 / 事物',
      scene: '「举类」即列举事例。',
      usageHint: '「举类迩而见义远」即列举的事例浅近而表达的意义深远，与「种类」「像」区分。',
      examples: [
        {
          text: '其称文小而其指极大，举类迩而见义远。',
          source: '《屈原列传》',
          author: '司马迁',
          era: '西汉',
          context: '司马迁评《离骚》的写作特点。',
          translation: '它的文辞简约而意旨博大，列举的事例浅近而表达的意义深远。',
          wordTranslation: '类，事例、事物'
        }
      ]
    }
  ]
};
