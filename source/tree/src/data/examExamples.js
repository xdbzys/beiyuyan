/**
 * 高考文言文真题语境句（高考真题例句库）。
 *
 * 只收高考文言文阅读原文中语义明确、且能对上本库某一义项的句子：
 * - text 为真题原文（2021 戴胄一段原文无标点，按通行断句补足标点）；
 * - source 记年份与卷别，便于回查；
 * - senseId 必为本库已有义项，wordTranslation 写该字在此句中的义译。
 * 语料取自历年高考全国卷 / 新课标卷文言文阅读原文（2018—2024），
 * 目的：背诵出题时多选真题例句，直接练高考卷面上的原句。
 */
export const examExamples = [
  { id: 'gk2018-a1', wordId: 'wei', senseId: 'wei-s3', text: '父为郭汜所害。', source: '2018·全国卷', wordTranslation: '表被动，被（郭汜）杀害' },
  { id: 'gk2018-a2', wordId: 'wei', senseId: 'wei-s1', text: '世有名德，为西州豪族。', source: '2018·全国卷', wordTranslation: '是，成为西州豪族' },
  { id: 'gk2018-a3', wordId: 'ju', senseId: 'ju-s2', text: '郡举上计吏，州辟别驾。', source: '2018·全国卷', wordTranslation: '推荐、选拔（为）上计吏' },
  { id: 'gk2018-a4', wordId: 'xu2', senseId: 'xu2-s1', text: '魏明帝许焉，曹爽辅政，引为司马。', source: '2018·全国卷', wordTranslation: '答应、允许（了他）' },
  { id: 'gk2018-a5', wordId: 'huan', senseId: 'huan-s2', text: '县多奸滑，积为人患。', source: '2018·全国卷', wordTranslation: '祸患、祸害' },
  { id: 'gk2018-a6', wordId: 'xi', senseId: 'xi-s1', text: '涣以方略讨击，悉诛之。', source: '2018·全国卷', wordTranslation: '全都（杀掉）' },
  { id: 'gk2018-a7', wordId: 'yu', senseId: 'yu-s1', text: '境内清夷，商人露宿于道。', source: '2018·全国卷', wordTranslation: '在（道路上）' },
  { id: 'gk2018-a8', wordId: 'qian', senseId: 'qian-s2', text: '在温三年，迁兖州刺史。', source: '2018·全国卷', wordTranslation: '调动官职，升任兖州刺史' },
  { id: 'gk2018-a9', wordId: 'cong', senseId: 'cong-s1', text: '永元十五年，从驾南巡，还为洛阳令。', source: '2018·全国卷', wordTranslation: '跟随（皇帝车驾）' },
  { id: 'gk2018-a10', wordId: 'jian2', senseId: 'jian2-s2', text: '自王君在事，不见侵枉，故来报恩。', source: '2018·全国卷', wordTranslation: '表被动，被（侵扰冤枉）' },
  { id: 'gk2018-a11', wordId: 'chu', senseId: 'chu-s3', text: '除户部郎中、京西转运副使。', source: '2018·全国卷', wordTranslation: '授官、任命（为户部郎中）' },
  { id: 'gk2020-a1', wordId: 'qing', senseId: 'qing-s2', text: '轼恐不见容，请外，拜龙图阁学士、知杭州。', source: '2020·全国卷', wordTranslation: '请求（外调）' },
  { id: 'gk2020-a2', wordId: 'xu', senseId: 'xu-s1', text: '提举官惊曰：“公姑徐之。”', source: '2020·全国卷', wordTranslation: '慢慢地、缓一缓' },
  { id: 'gk2020-a3', wordId: 'zhi', senseId: 'zhi-s2', text: '未几，朝廷知法害民，罢之。', source: '2020·全国卷', wordTranslation: '代词，指这项法令' },
  { id: 'gk2018-a12', wordId: 'yi', senseId: 'yi-s4', text: '京师称叹，以为涣有神算。', source: '2018·全国卷', wordTranslation: '认为（王涣有神算）' },
  { id: 'gk2018-a13', wordId: 'wei', senseId: 'wei-s2', text: '帝为举哀，谥曰贞，赐茔田百亩。', source: '2018·全国卷', wordTranslation: '替（他）举哀' },
  { id: 'gk2018-a14', wordId: 'yi', senseId: 'yi-s1', text: '由是一切以宽处之。', source: '2018·全国卷', wordTranslation: '用、拿（宽和的办法）' },
  { id: 'gk2021-a1', wordId: 'zhi', senseId: 'zhi-s2', text: '上欲杀之，胄奏据法应流。', source: '2021·全国卷', wordTranslation: '代词，指这个假冒资荫的人' },
  { id: 'gk2021-a2', wordId: 'suo', senseId: 'suo-s2', text: '法者，国家所以布大信于天下也。', source: '2021·全国卷', wordTranslation: '用来……的凭借' },
  { id: 'gk2021-a3', wordId: 'er', senseId: 'er-s2', text: '卿欲守法，而使朕失信乎？', source: '2021·全国卷', wordTranslation: '表转折，却' },

  /* 2024·新课标Ⅰ卷《资治通鉴·汉纪》李陵一段 */
  { id: 'gk2024-a1', wordId: 'wei', senseId: 'wei-s1', text: '李广有孙陵，为侍中，善骑射。', source: '2024·新课标Ⅰ卷', wordTranslation: '是、担任（侍中）' },
  { id: 'gk2024-a2', wordId: 'xu2', senseId: 'xu2-s1', text: '上壮而许之。', source: '2024·新课标Ⅰ卷', wordTranslation: '答应、准许了（他）' },
  { id: 'gk2024-a3', wordId: 'yu2', senseId: 'yu2-s1', text: '陵至浚稽山，与单于相值，骑可三万围陵军。', source: '2024·新课标Ⅰ卷', wordTranslation: '同、跟（单于相遇）' },
  { id: 'gk2024-a4', wordId: 'zhi', senseId: 'zhi-s3', text: '彼之不死，宜欲得当以报汉也。', source: '2024·新课标Ⅰ卷', wordTranslation: '不译，用在主谓「彼不死」之间，取消独立性' },
  { id: 'gk2024-a5', wordId: 'yi2', senseId: 'yi2-s1', text: '彼之不死，宜欲得当以报汉也。', source: '2024·新课标Ⅰ卷', wordTranslation: '应当（是想找机会报答汉朝）' },
  { id: 'gk2024-a6', wordId: 'yin', senseId: 'yin-s3', text: '敖军无功还，因曰：“捕得生口，言李陵教单于为兵以备汉军。”', source: '2024·新课标Ⅰ卷', wordTranslation: '于是、就（说）' },
  { id: 'gk2024-a7', wordId: 'xi', senseId: 'xi-s1', text: '单于以女妻陵，立为右校王，与卫律皆贵用事。', source: '2024·新课标Ⅰ卷', wordTranslation: '全都（受到重用）' },
  { id: 'gk2024-a8', wordId: 'nai', senseId: 'nai-s1', text: '陵居外，有大事乃入议。', source: '2024·新课标Ⅰ卷', wordTranslation: '才（入帐商议）' },

  /* 2021·新高考Ⅰ卷《通鉴纪事本末·贞观君臣论治》 */
  { id: 'gk2021b-a1', wordId: 'suo', senseId: 'suo-s2', text: '朕为天子，所以养百姓也，岂可劳百姓以养己之宗族乎！', source: '2021·新高考Ⅰ卷', wordTranslation: '用来……的（是用来养育百姓的）' },
  { id: 'gk2021b-a2', wordId: 'an', senseId: 'an-s2', text: '使民衣食有余，则自不为盗，安用重法邪！', source: '2021·新高考Ⅰ卷', wordTranslation: '怎么（还用得着严刑峻法）' },
  { id: 'gk2021b-a3', wordId: 'dang', senseId: 'dang-s2', text: '朕当去奢省费，轻徭薄赋，选用廉吏。', source: '2021·新高考Ⅰ卷', wordTranslation: '应当（去除奢侈、节省开支）' },
  { id: 'gk2021b-a4', wordId: 'huo', senseId: 'huo-s1', text: '上与群臣论止盗。或请重法以禁之。', source: '2021·新高考Ⅰ卷', wordTranslation: '有的人（请求用重法）' },
  { id: 'gk2021b-a5', wordId: 'mo', senseId: 'mo-s1', text: '群臣恐惧，唯知禀受奉行而已，莫之敢违。', source: '2021·新高考Ⅰ卷', wordTranslation: '没有谁（敢违背）' },
  { id: 'gk2021b-a6', wordId: 'zhi', senseId: 'zhi-s2', text: '群臣恐惧，唯知禀受奉行而已，莫之敢违。', source: '2021·新高考Ⅰ卷', wordTranslation: '代指（诏令），宾语前置，即「莫敢违之」' },
  { id: 'gk2021b-a7', wordId: 'cheng2', senseId: 'cheng2-s2', text: '陛下诚能谨择群臣而分任以事，高拱穆清而考其成败。', source: '2021·新高考Ⅰ卷', wordTranslation: '如果、果真（能谨慎挑选群臣）' },
  { id: 'gk2021b-a8', wordId: 'shi2', senseId: 'shi2-s2', text: '以一人之智决天下之务，借使得失相半，乖谬已多。', source: '2021·新高考Ⅰ卷', wordTranslation: '假使（得失各半）' },
  { id: 'gk2021b-a9', wordId: 'he', senseId: 'he-s1', text: '高拱穆清而考其成败，以施刑赏，何忧不治！', source: '2021·新高考Ⅰ卷', wordTranslation: '什么（还忧虑什么治理不好）' },
  { id: 'gk2021b-a10', wordId: 'gu', senseId: 'gu-s1', text: '民之所以为盗者，由赋繁役重，官吏贪求，饥寒切身，故不暇顾廉耻耳。', source: '2021·新高考Ⅰ卷', wordTranslation: '所以、因此（顾不上廉耻）' },
  { id: 'gk2021b-a11', wordId: 'yan', senseId: 'yan-s1', text: '自是数年之后，海内升平，路不拾遗，外户不闭，商旅野宿焉。', source: '2021·新高考Ⅰ卷', wordTranslation: '兼词「于此」，在这里（野外露宿）' },
  { id: 'gk2021b-a12', wordId: 'yi', senseId: 'yi-s1', text: '上闻景州录事参军张玄素名，召见，问以政道。', source: '2021·新高考Ⅰ卷', wordTranslation: '用、拿（治国之道询问他）' },
  { id: 'gk2021b-a13', wordId: 'qi', senseId: 'qi-s1', text: '高拱穆清而考其成败，何忧不治！', source: '2021·新高考Ⅰ卷', wordTranslation: '他们的（成败）' },

  /* 2023·新课标Ⅰ卷《韩非子·难一》/《孔丛子》 */
  { id: 'gk2023a-a1', wordId: 'zhe', senseId: 'zhe-s1', text: '吾群臣无有不骄侮之意者，唯赫子不失君臣之礼，是以先之。', source: '2023·新课标Ⅰ卷', wordTranslation: '……的人（没有不骄慢轻侮之意的）' },
  { id: 'gk2023a-a2', wordId: 'zhi', senseId: 'zhi-s1', text: '唯赫子不失君臣之礼，是以先之。', source: '2023·新课标Ⅰ卷', wordTranslation: '的（君臣之间的礼节）' },
  { id: 'gk2023a-a3', wordId: 'yu', senseId: 'yu-s1', text: '好事而穿凿者，必言经以自辅，援圣以自贤，欲以取信于群愚。', source: '2023·新课标Ⅰ卷', wordTranslation: '在、向（向愚众取得信任）' },
  { id: 'gk2023a-a4', wordId: 'qing', senseId: 'qing-s1', text: '请略说一隅，而君子审其信否焉。', source: '2023·新课标Ⅰ卷', wordTranslation: '请允许我（略说一个方面）' },
  { id: 'gk2023a-a5', wordId: 'ruo', senseId: 'ruo-s2', text: '若诸子之书，其义皆然。', source: '2023·新课标Ⅰ卷', wordTranslation: '像（诸子百家的书）' },
  { id: 'gk2023a-a6', wordId: 'ye', senseId: 'ye-s1', text: '欲以取信于群愚而度其说也。', source: '2023·新课标Ⅰ卷', wordTranslation: '句末语气词，表陈述，不译' },

  /* 2023·新课标Ⅱ卷《百战奇法》淝水之战 */
  { id: 'gk2023b-a1', wordId: 'er', senseId: 'er-s2', text: '君远涉吾境，而临水为阵，是不欲速战。', source: '2023·新课标Ⅱ卷', wordTranslation: '表转折，却（靠着水列阵）' },
  { id: 'gk2023b-a2', wordId: 'shao', senseId: 'shao-s2', text: '请君少却，令将士得周旋，仆与诸君缓辔而观之。', source: '2023·新课标Ⅱ卷', wordTranslation: '稍微（后退一点）' },
  { id: 'gk2023b-a3', wordId: 'que', senseId: 'que-s1', text: '请君少却，令将士得周旋。', source: '2023·新课标Ⅱ卷', wordTranslation: '退却、后退（使军队稍退）' },
  { id: 'gk2023b-a4', wordId: 'hu', senseId: 'hu-s1', text: '仆与诸君缓辔而观之，不亦乐乎！', source: '2023·新课标Ⅱ卷', wordTranslation: '吗，表反问（不也很快乐吗）' },
  { id: 'gk2023b-a5', wordId: 'shi3', senseId: 'shi3-s1', text: '君远涉吾境，而临水为阵，是不欲速战。', source: '2023·新课标Ⅱ卷', wordTranslation: '这（这是不想速战）' },

  /* 2023·全国乙卷《韩非子·十过》重耳过曹 */
  { id: 'gk2023c-a1', wordId: 'wang2', senseId: 'wang2-s1', text: '今穷而出亡过于曹，曹遇之无礼。', source: '2023·全国乙卷', wordTranslation: '逃亡、流亡（出逃经过曹国）' },
  { id: 'gk2023c-a2', wordId: 'guo2', senseId: 'guo2-s1', text: '今穷而出亡过于曹，曹遇之无礼。', source: '2023·全国乙卷', wordTranslation: '经过（曹国）' },
  { id: 'gk2023c-a3', wordId: 'zhi', senseId: 'zhi-s2', text: '曹遇之无礼，此若反国，必诛无礼。', source: '2023·全国乙卷', wordTranslation: '他，代晋公子重耳' },
  { id: 'gk2023c-a4', wordId: 'ruo', senseId: 'ruo-s3', text: '此若反国，必诛无礼，则曹其首也。', source: '2023·全国乙卷', wordTranslation: '如果（将来返回晋国）' },
  { id: 'gk2023c-a5', wordId: 'ze', senseId: 'ze-s1', text: '此若反国，必诛无礼，则曹其首也。', source: '2023·全国乙卷', wordTranslation: '那么、就（曹国首当其冲）' },
  { id: 'gk2023c-a6', wordId: 'zai', senseId: 'zai-s1', text: '公子见使者，再拜，受其餐而辞其璧。', source: '2023·全国乙卷', wordTranslation: '两次（拜了两拜）', comp: '状语' },
  { id: 'gk2023c-a7', wordId: 'ci', senseId: 'ci-s2', text: '公子见使者，再拜，受其餐而辞其璧。', source: '2023·全国乙卷', wordTranslation: '推辞、辞谢（退还玉璧）' }
];
