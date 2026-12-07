/**
 * Build data/persons.json: a hand-curated table of biblical people.
 *
 * The corpus has no entity markup, so people have to be declared. Chinese name
 * matching is genuinely ambiguous — 撒马利亚 is a place containing 马利亚, 西门
 * can be "the west gate", 约伯 in Genesis 46 is a different man — so each entry
 * carries:
 *
 *   names   every spelling found in the text
 *   guard   longer strings that contain a name but are NOT this person
 *           (place names, book titles, other people)
 *   caveat  what remains ambiguous after guarding, shown to the reader
 *
 * Run: node build/build-persons.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, "..", "dsh-bible", "data", "persons.json");

const PEOPLE = [
  { name: "亚当", names: ["亚当"], note: "第一人", tags: [] },
  { name: "夏娃", names: ["夏娃"], note: "第一个女人", tags: ["妇女"] },
  { name: "该隐", names: ["该隐"], note: "第一个杀人者", tags: [] },
  { name: "亚伯", names: ["亚伯"], guard: ["亚伯拉罕", "亚伯兰", "亚伯尼歌", "亚伯米勒", "亚伯沙仑", "亚伯玛斯"], note: "该隐的弟弟，被哥哥所杀", tags: [] },
  { name: "以诺", names: ["以诺"], guard: ["以诺书"], note: "与神同行，被神取去", tags: [] },
  { name: "挪亚", names: ["挪亚"], guard: ["挪亚的日子", "挪亚方舟"], note: "造方舟", tags: ["族长"] },
  { name: "亚伯拉罕", names: ["亚伯拉罕", "亚伯兰"], note: "信心之父，神与他立约", tags: ["族长"] },
  { name: "撒拉", names: ["撒拉", "撒莱"], note: "亚伯拉罕的妻子，以撒的母亲", tags: ["妇女", "族长"] },
  { name: "以撒", names: ["以撒"], note: "应许之子", tags: ["族长"] },
  { name: "利百加", names: ["利百加"], note: "以撒的妻子", tags: ["妇女"] },
  { name: "以扫", names: ["以扫"], note: "雅各的哥哥，以东人的祖先", tags: ["族长"] },
  { name: "雅各", names: ["雅各"], guard: ["雅各书"], note: "又名以色列，十二支派之祖", tags: ["族长"], caveat: "新约的雅各另有多人（西庇太之子、主的兄弟），经文只写「雅各」时无法区分。" },
  { name: "利亚", names: ["利亚"], guard: ["摩利亚", "以利亚", "以赛亚", "何西阿", "撒迦利亚", "西底家", "亚撒利雅", "乌西雅", "耶利米亚", "利亚雅"], note: "雅各的妻子", tags: ["妇女"] },
  { name: "拉结", names: ["拉结"], note: "雅各的妻子，约瑟与便雅悯的母亲", tags: ["妇女"] },
  { name: "约瑟", names: ["约瑟"], guard: ["约瑟夫", "约瑟的子孙"], note: "雅各之子，被卖到埃及", tags: ["族长"], caveat: "新约的约瑟（马利亚的丈夫、亚利马太的约瑟）同名，需看上下文。" },
  { name: "摩西", names: ["摩西"], note: "领以色列人出埃及的领袖", tags: ["先知", "领袖"] },
  { name: "亚伦", names: ["亚伦"], note: "摩西的哥哥，第一任大祭司", tags: ["祭司"] },
  { name: "约书亚", names: ["约书亚"], guard: ["约书亚记"], note: "接续摩西领以色列人进迦南", tags: ["领袖"] },
  { name: "迦勒", names: ["迦勒"], guard: ["迦勒底"], note: "十二探子中与约书亚同报好信的人", tags: ["领袖"] },
  { name: "喇合", names: ["喇合"], note: "耶利哥的妓女，因信得救", tags: ["妇女", "外邦"] },
  { name: "底波拉", names: ["底波拉"], note: "士师，女先知", tags: ["士师", "先知", "妇女"] },
  { name: "基甸", names: ["基甸"], note: "士师，以三百人破米甸", tags: ["士师"] },
  { name: "参孙", names: ["参孙"], note: "士师，力大无穷", tags: ["士师"] },
  { name: "路得", names: ["路得"], guard: ["路得记"], note: "摩押女子，大卫的曾祖母", tags: ["妇女", "外邦"] },
  { name: "哈拿", names: ["哈拿"], note: "撒母耳的母亲", tags: ["妇女"] },
  { name: "撒母耳", names: ["撒母耳"], guard: ["撒母耳记上", "撒母耳记下"], note: "先知、士师，膏立扫罗与大卫", tags: ["先知", "士师"] },
  { name: "扫罗", names: ["扫罗"], note: "以色列第一位王", tags: ["王"], caveat: "保罗原名也叫扫罗（徒 7 章起），经文只写「扫罗」时需看上下文。" },
  { name: "大卫", names: ["大卫"], guard: ["大卫城", "大卫家", "大卫的城"], note: "以色列最著名的王，诗篇作者", tags: ["王", "诗人"] },
  { name: "拿单", names: ["拿单"], note: "先知，指责大卫犯罪", tags: ["先知"], caveat: "大卫的兒子拿单、以及其他人也叫拿单。" },
  { name: "所罗门", names: ["所罗门"], note: "大卫之子，建第一圣殿", tags: ["王"] },
  { name: "示巴女王", names: ["示巴女王"], note: "来见所罗门的外邦女王", tags: ["外邦", "妇女"] },
  { name: "以利亚", names: ["以利亚"], note: "先知，迦密山斗巴力先知", tags: ["先知"] },
  { name: "以利沙", names: ["以利沙"], note: "以利亚的继承者", tags: ["先知"] },
  { name: "约拿", names: ["约拿"], guard: ["约拿单", "约拿书", "约拿斯"], note: "先知，被大鱼吞下", tags: ["先知"] },
  { name: "约拿单", names: ["约拿单"], note: "扫罗之子，大卫的朋友", tags: [] },
  { name: "以赛亚", names: ["以赛亚"], guard: ["以赛亚书"], note: "先知，预言弥赛亚", tags: ["先知"] },
  { name: "耶利米", names: ["耶利米"], guard: ["耶利米亚", "耶利米书", "耶利米哀歌"], note: "先知，被称为流泪的先知", tags: ["先知"] },
  { name: "以西结", names: ["以西结"], guard: ["以西结书"], note: "被掳时期的先知", tags: ["先知"] },
  { name: "但以理", names: ["但以理"], guard: ["但以理书"], note: "被掳到巴比伦，解梦者", tags: ["先知"] },
  { name: "何西阿", names: ["何西阿"], guard: ["何西阿书"], note: "先知，以婚姻比喻神与以色列", tags: ["先知"] },
  { name: "约珥", names: ["约珥"], guard: ["约珥书"], note: "先知，预言圣灵浇灌", tags: ["先知"] },
  { name: "阿摩司", names: ["阿摩司"], guard: ["阿摩司书"], note: "先知，强调公义", tags: ["先知"] },
  { name: "俄巴底亚", names: ["俄巴底亚"], guard: ["俄巴底亚书"], note: "先知，最短的旧约书卷", tags: ["先知"] },
  { name: "弥迦", names: ["弥迦"], guard: ["弥迦书"], note: "先知，预言伯利恒", tags: ["先知"] },
  { name: "哈巴谷", names: ["哈巴谷"], guard: ["哈巴谷书"], note: "先知，问神为何容忍恶", tags: ["先知"] },
  { name: "西番雅", names: ["西番雅"], guard: ["西番雅书"], note: "先知，宣告耶和华的日子", tags: ["先知"] },
  { name: "哈该", names: ["哈该"], guard: ["哈该书"], note: "先知，催促重建圣殿", tags: ["先知"] },
  { name: "撒迦利亚", names: ["撒迦利亚"], guard: ["撒迦利亚书"], note: "先知，见异象", tags: ["先知"], caveat: "施洗约翰的父亲、以及被杀的祭司撒迦利亚同名。" },
  { name: "玛拉基", names: ["玛拉基"], guard: ["玛拉基书"], note: "旧约最后一位先知", tags: ["先知"] },
  { name: "以斯拉", names: ["以斯拉"], guard: ["以斯拉记", "以斯拉人"], note: "祭司，带领归回，宣读律法", tags: ["祭司"], caveat: "「以斯拉人」是以法莲的后裔，不是同一个人。" },
  { name: "尼希米", names: ["尼希米"], guard: ["尼希米记"], note: "重建耶路撒冷城墙", tags: ["领袖"] },
  { name: "以斯帖", names: ["以斯帖"], guard: ["以斯帖记"], note: "波斯王后，拯救犹太人", tags: ["妇女"] },
  { name: "末底改", names: ["末底改"], note: "以斯帖的堂兄", tags: [] },
  { name: "约伯", names: ["约伯"], guard: ["约伯记"], note: "受苦的义人", tags: [], caveat: "创世记 46 章另有一个以萨迦之子约伯。" },
  { name: "马利亚", names: ["马利亚"], guard: ["撒马利亚", "抹大拉的马利亚", "马利亚的母亲", "革罗罢的妻子马利亚"], note: "耶稣的母亲", tags: ["妇女"], caveat: "新约有多位马利亚（抹大拉的、革罗罢的妻子、马大的妹妹），经文只写「马利亚」时需看上下文。" },
  { name: "施洗约翰", names: ["施洗约翰", "约翰"], guard: ["约翰一书", "约翰二书", "约翰三书", "约翰福音", "约翰马可"], note: "旷野的呼声，为耶稣预备道路", tags: ["先知"], caveat: "使徒约翰与施洗约翰同名，经文只写「约翰」时需看上下文。" },
  { name: "耶稣", names: ["耶稣"], guard: ["耶稣基督"], note: "基督，福音的中心", tags: ["基督"], caveat: "「耶稣」在希伯来书中也指约书亚（来 4:8）。" },
  { name: "彼得", names: ["彼得", "西门彼得", "矶法"], note: "十二使徒之首", tags: ["使徒"] },
  { name: "安得烈", names: ["安得烈"], note: "彼得的兄弟，先跟从耶稣", tags: ["使徒"] },
  { name: "腓力", names: ["腓力"], guard: ["腓立比", "腓力斯"], note: "十二使徒之一", tags: ["使徒"], caveat: "另有一位执事腓利（徒 6、8 章），中文译名不同但常被混淆。" },
  { name: "巴多罗买", names: ["巴多罗买", "拿但业"], note: "十二使徒之一", tags: ["使徒"] },
  { name: "多马", names: ["多马"], note: "怀疑的多马", tags: ["使徒"] },
  { name: "马太", names: ["马太", "利未"], guard: ["马太福音", "利未记", "利未人", "利未支派"], note: "税吏出身的使徒，第一卷福音书作者", tags: ["使徒"] },
  { name: "犹大", names: ["犹大"], guard: ["犹大书", "犹大国", "犹大支派", "犹大人", "犹大省", "犹大城", "犹大的狮子"], note: "出卖耶稣的门徒", tags: ["使徒"], caveat: "旧约的犹大（雅各之子、犹大支派的祖先）与新约的犹大同名；主的兄弟犹大也同名。" },
  { name: "西门", names: ["西门"], guard: ["西门彼得", "西门巴约拿", "西门（西边）"], note: "奋锐党的西门，十二使徒之一", tags: ["使徒"], caveat: "「西门」也指城门方位（如代上 26:16），以及行邪术的西门。" },
  { name: "保罗", names: ["保罗"], note: "外邦人的使徒，原名扫罗", tags: ["使徒"] },
  { name: "巴拿巴", names: ["巴拿巴"], note: "劝慰子，保罗的同工", tags: ["使徒"] },
  { name: "提摩太", names: ["提摩太"], guard: ["提摩太前书", "提摩太后书"], note: "保罗属灵的儿子", tags: [] },
  { name: "提多", names: ["提多"], guard: ["提多书"], note: "保罗的同工，革哩底教会的牧者", tags: [], caveat: "徒 18:7 的「提多·犹士都」是另一个人。" },
  { name: "司提反", names: ["司提反"], note: "第一位殉道的执事", tags: [] },
  { name: "亚拿尼亚", names: ["亚拿尼亚"], note: "为大数的扫罗祷告的人", tags: [], caveat: "另有大祭司亚拿尼亚、以及欺哄圣灵的亚拿尼亚。" },
  { name: "百基拉", names: ["百基拉"], note: "保罗的织帐篷同工", tags: ["妇女"] },
  { name: "亚居拉", names: ["亚居拉"], note: "百基拉的丈夫", tags: [] },
  { name: "路加", names: ["路加"], guard: ["路加福音"], note: "医生，路加福音与使徒行传作者", tags: [] },
  { name: "马可", names: ["马可", "约翰马可"], guard: ["马可福音"], note: "马可福音作者", tags: [] },
  { name: "亚波罗", names: ["亚波罗"], guard: ["亚波罗尼亚"], note: "有口才的传道人", tags: [] },
  { name: "腓利（执事）", names: ["腓利"], guard: ["腓力", "腓立比", "腓利门"], note: "传福音给埃塞俄比亚太监的执事", tags: [] },
  { name: "尼哥德慕", names: ["尼哥德慕"], note: "夜里来见耶稣的法利赛人", tags: [] },
  { name: "撒该", names: ["撒该"], note: "耶利哥的税吏长", tags: [] },
  { name: "巴拉巴", names: ["巴拉巴"], note: "被释放的囚犯", tags: [] },
  { name: "彼拉多", names: ["彼拉多"], note: "判耶稣钉十字架的总督", tags: ["外邦"] },
  { name: "希律", names: ["希律"], guard: ["希律党", "希律底"], note: "希律王朝的统治者", tags: ["王", "外邦"], caveat: "希律是一个王朝的称号，大希律、希律安提帕、希律亚基帕不是同一个人。" },
  { name: "该亚法", names: ["该亚法"], note: "大祭司", tags: ["祭司"] },
  { name: "抹大拉的马利亚", names: ["抹大拉的马利亚"], note: "耶稣复活后最先见到他的人", tags: ["妇女"] },
  { name: "马大", names: ["马大"], note: "马利亚与拉撒路的姐姐", tags: ["妇女"] },
  { name: "拉撒路", names: ["拉撒路"], note: "耶稣使他从死里复活", tags: [] },
];

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({
  note: "手工人名表。names 是经文写法；guard 是包含本名但属于别的人/地/书的更长串；caveat 是消歧后仍存在的歧义。",
  people: PEOPLE,
}, null, 1));
console.log("wrote", path.relative(path.join(here, ".."), OUT), "| people:", PEOPLE.length);
