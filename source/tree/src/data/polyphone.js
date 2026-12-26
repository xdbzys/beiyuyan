/**
 * 高考考点内的多音字读音表（与词库 138 词逐字对应）。
 *
 * 只收「文言文中因义不同而读音不同」的读音，不收现代汉语才产生的音变；
 * 每个读音都给出「这个读音对应什么义译」与一个课本/真题例证，
 * 供词条卡、闪卡、解析区标注，避免学生只记字形不辨音义。
 *
 * 结构：{ 字: { readings: [{ py, meaning, eg }] } }
 */
export const polyphones = {
  为: {
    readings: [
      { py: 'wéi', meaning: '做、成为、是；当作（动词）', eg: '“为国以礼” / “为天下笑”' },
      { py: 'wèi', meaning: '替、给、为了；表被动（介词）', eg: '“为君翻作琵琶行” / “为……所……”' }
    ]
  },
  与: {
    readings: [
      { py: 'yǔ', meaning: '和、同；给予；结交、赞许', eg: '“与嬴而不助五国也”' },
      { py: 'yù', meaning: '参与、参加', eg: '“蹇叔之子与师”' }
    ]
  },
  被: {
    readings: [
      { py: 'bèi', meaning: '遭受；表被动', eg: '“信而见疑，忠而被谤”' },
      { py: 'pī', meaning: '通“披”，穿在身上、披散', eg: '“被坚执锐” / “被发行吟泽畔”' }
    ]
  },
  假: {
    readings: [
      { py: 'jiǎ', meaning: '借、凭借；宽容', eg: '“假舟楫者，非能水也”' },
      { py: 'jià', meaning: '假期（后起义，文言罕用）', eg: '“假期”' }
    ]
  },
  王: {
    readings: [
      { py: 'wáng', meaning: '君王、国王（名词）', eg: '“王好战，请以战喻”' },
      { py: 'wàng', meaning: '称王、统治（名词活用作动词）', eg: '“沛公欲王关中”' }
    ]
  },
  莫: {
    readings: [
      { py: 'mò', meaning: '没有谁；不要', eg: '“莫不私王” / “莫用众人之议”' },
      { py: 'mù', meaning: '通“暮”，傍晚', eg: '“至莫夜月明”' }
    ]
  },
  盖: {
    readings: [
      { py: 'gài', meaning: '车盖；大概、原来是', eg: '“日初出大如车盖” / “盖余所至”' },
      { py: 'hé', meaning: '通“盍”，何不、怎么', eg: '“技盖至此乎”' }
    ]
  },
  从: {
    readings: [
      { py: 'cóng', meaning: '跟随、听从；由、自', eg: '“公从之” / “从径道亡”' },
      { py: 'zòng', meaning: '通“纵”，合纵（战国盟约）', eg: '“合从缔交，相与为一”' }
    ]
  },
  朝: {
    readings: [
      { py: 'zhāo', meaning: '早晨', eg: '“朝服衣冠，窥镜”' },
      { py: 'cháo', meaning: '朝见、朝拜；朝廷', eg: '“相如每朝时” / “入朝见威王”' }
    ]
  },
  曾: {
    readings: [
      { py: 'céng', meaning: '曾经', eg: '“相逢何必曾相识”' },
      { py: 'zēng', meaning: '竟然、连……都；隔两代的亲属', eg: '“曾不若孀妻弱子”' }
    ]
  },
  乘: {
    readings: [
      { py: 'chéng', meaning: '乘坐；趁着、凭借', eg: '“乘彼垝垣” / “因利乘便”' },
      { py: 'shèng', meaning: '兵车（四马一车为一乘）', eg: '“致万乘之势” / “千乘之国”' }
    ]
  },
  当: {
    readings: [
      { py: 'dāng', meaning: '面对、阻挡；应当；掌管；判处', eg: '“当是时” / “一夫当关”' },
      { py: 'dàng', meaning: '抵押、抵作（文言中较少）', eg: '“典当”' }
    ]
  },
  度: {
    readings: [
      { py: 'dù', meaning: '尺度、标准；限度、法度', eg: '“宁信度，无自信也”' },
      { py: 'duó', meaning: '量长短；揣度、估计', eg: '“度长絜大” / “相如度秦王虽斋”' }
    ]
  },
  间: {
    readings: [
      { py: 'jiān', meaning: '中间、期间；一会儿', eg: '“奉命于危难之间”' },
      { py: 'jiàn', meaning: '参与；間或；离间；抄小路', eg: '“又何间焉” / “间至军中”' }
    ]
  },
  见: {
    readings: [
      { py: 'jiàn', meaning: '看见；拜见；表被动（见……于）', eg: '“见笑于大方之家”' },
      { py: 'xiàn', meaning: '通“现”，显现、出现', eg: '“图穷而匕首见”' }
    ]
  },
  内: {
    readings: [
      { py: 'nèi', meaning: '内部、里面', eg: '“内立法度，务耕织”' },
      { py: 'nà', meaning: '通“纳”，接纳、放进来', eg: '“距关，毋内诸侯”' }
    ]
  },
  期: {
    readings: [
      { py: 'qī', meaning: '约定；期限、日期', eg: '“陈太丘与友期行”' },
      { py: 'jī', meaning: '一周年（期年）；期服', eg: '“期年之后，虽欲言”' }
    ]
  },
  奇: {
    readings: [
      { py: 'qí', meaning: '奇特、罕见；出人意料', eg: '“奇山异水”' },
      { py: 'jī', meaning: '零数、余数；单数', eg: '“长约八分有奇”' }
    ]
  },
  少: {
    readings: [
      { py: 'shǎo', meaning: '数量少；稍微、略微', eg: '“少时，一狼径去”' },
      { py: 'shào', meaning: '年轻；年轻人', eg: '“陈涉少时” / “少长咸集”' }
    ]
  },
  胜: {
    readings: [
      { py: 'shèng', meaning: '战胜；胜过；优美的（胜状）', eg: '“予观夫巴陵胜状”' },
      { py: 'shēng', meaning: '承受得住；尽、完', eg: '“不胜杯杓” / “不可胜数”' }
    ]
  },
  识: {
    readings: [
      { py: 'shí', meaning: '知道、懂得；认识', eg: '“相逢何必曾相识”' },
      { py: 'zhì', meaning: '通“志”，记住、记号', eg: '“汝识之乎”' }
    ]
  },
  适: {
    readings: [
      { py: 'shì', meaning: '到、往；适合；恰好', eg: '“适千里者，三月聚粮”' },
      { py: 'dí', meaning: '通“嫡”，正妻所生', eg: '“适子”' }
    ]
  },
  属: {
    readings: [
      { py: 'shǔ', meaning: '类、等辈；隶属', eg: '“忠之属也” / “若属皆且为所虏”' },
      { py: 'zhǔ', meaning: '连接；委托、嘱托（属予作文）', eg: '“衡少善属文” / “属予作文以记之”' }
    ]
  },
  数: {
    readings: [
      { py: 'shù', meaning: '数目；命运、天数；技术', eg: '“胜负之数，存亡之理”' },
      { py: 'shǔ', meaning: '计算；责备、数落', eg: '“不可胜数”' },
      { py: 'shuò', meaning: '屡次、多次', eg: '“范增数目项王”' }
    ]
  },
  率: {
    readings: [
      { py: 'shuài', meaning: '率领；一概、全都', eg: '“率妻子邑人来此绝境”' },
      { py: 'lǜ', meaning: '标准、比例（后起义）', eg: '“效率”' }
    ]
  },
  说: {
    readings: [
      { py: 'shuō', meaning: '说明、讲述；学说、主张', eg: '“说尽心中无限事”' },
      { py: 'shuì', meaning: '劝说、游说', eg: '“说秦王书十上”' },
      { py: 'yuè', meaning: '通“悦”，高兴', eg: '“学而时习之，不亦说乎”' }
    ]
  },
  汤: {
    readings: [
      { py: 'tāng', meaning: '热水（古义）', eg: '“媵人持汤沃灌”' },
      { py: 'shāng', meaning: '水势浩大（汤汤）', eg: '“浩浩汤汤，横无际涯”' }
    ]
  },
  亡: {
    readings: [
      { py: 'wáng', meaning: '逃跑；灭亡；死亡', eg: '“今亡亦死” / “六国破灭”' },
      { py: 'wú', meaning: '通“无”，没有', eg: '“河曲智叟亡以应”' }
    ]
  },
  恶: {
    readings: [
      { py: 'è', meaning: '坏、丑陋；罪恶', eg: '“恶衣恶食” / “无恶不作”' },
      { py: 'wù', meaning: '厌恶、憎恨', eg: '“所恶有甚于死者”' },
      { py: 'wū', meaning: '怎么、哪里（疑问代词）', eg: '“彼恶知之”' }
    ]
  },
  相: {
    readings: [
      { py: 'xiāng', meaning: '互相；偏指一方（相迎、相告）', eg: '“相与枕藉乎舟中”' },
      { py: 'xiàng', meaning: '察看、相貌；辅佐；宰相', eg: '“相夫教子” / “王侯将相”' }
    ]
  },
  信: {
    readings: [
      { py: 'xìn', meaning: '诚信；确实、的确；书信', eg: '“信可乐也” / “家书抵万金”' },
      { py: 'shēn', meaning: '通“伸”，伸张、伸展', eg: '“欲信大义于天下”' }
    ]
  },
  兴: {
    readings: [
      { py: 'xīng', meaning: '兴起、兴盛；发动', eg: '“兴复汉室” / “清风徐来，水波不兴”' },
      { py: 'xìng', meaning: '兴致、兴趣', eg: '“兴尽晚回舟”' }
    ]
  },
  行: {
    readings: [
      { py: 'xíng', meaning: '行走；施行；品行', eg: '“三人行，必有我师焉”' },
      { py: 'háng', meaning: '行列、队伍；辈分', eg: '“陈涉、吴广皆次当行”' }
    ]
  },
  要: {
    readings: [
      { py: 'yāo', meaning: '通“邀”，邀请；要挟；中途拦截', eg: '“张良出，要项伯”' },
      { py: 'yào', meaning: '重要、关键；想要', eg: '“要之死日，然后是非乃定”' }
    ]
  },
  遗: {
    readings: [
      { py: 'yí', meaning: '遗失、遗漏；遗留', eg: '“小学而大遗”' },
      { py: 'wèi', meaning: '给予、赠送', eg: '“厚遗秦王宠臣中庶子蒙嘉”' }
    ]
  },
  知: {
    readings: [
      { py: 'zhī', meaning: '知道、了解；主持、掌管', eg: '“句读之不知” / “知之为知之”' },
      { py: 'zhì', meaning: '通“智”，智慧', eg: '“则知明而行无过矣”' }
    ]
  },
  卒: {
    readings: [
      { py: 'zú', meaning: '士兵；终于、最终；死', eg: '“卒相与欢” / “信臣精卒”' },
      { py: 'cù', meaning: '通“猝”，仓促、突然', eg: '“卒然临之而不惊”' }
    ]
  }
};

/** 取某字的多音信息，没有则返回 null。 */
export function polyphoneOf(char) {
  const item = polyphones[char];
  if (!item || !Array.isArray(item.readings) || item.readings.length < 2) return null;
  return item;
}
