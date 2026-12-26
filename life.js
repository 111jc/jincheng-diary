// The simulation is stored entirely in the save. Dialogues are reconstructed
// from it, so leaving the room never discards a half-completed exam or shift.
const PATHS = {
  office: {
    name: '求职', site: 'office', place: '青禾科技', role: '产品运营', title: '运营主管',
    apply: '去人才中心投递简历', interview: '招聘面试', join: '签约入职',
    person: '项目主管 · 许宁', colleague: '同事 · 小乔', pay: 500,
    intro: '我们在做一款街坊团购应用。想听听你在学校做过的事，也想看你怎么解决用户的问题。',
    offer: '小乔刚发来消息，说靠窗的工位给你留着了。来和我们一起做街坊们爱用的产品吧。',
  },
  campus: {
    name: '考研', site: 'campus', place: '锦城大学', role: '城市规划研究生', title: '课题组组长',
    apply: '去锦城大学报名考研', interview: '研究生复试', join: '确认入学', fee: 120,
    person: '招生老师 · 林岚', colleague: '课题组 · 蒋师姐', pay: 440,
    intro: '课题组研究老城区的步行环境。通过初试和复试，就能入学，参与有津贴的街巷调研。',
    offer: '欢迎来研究锦城的街巷。组里有一张空绘图桌，下个课题是「婴儿车能走多远」。',
  },
  civil: {
    name: '考公', site: 'gov', place: '政务服务中心', role: '街道办科员', title: '服务组组长',
    apply: '去政务中心报名考公', interview: '公务员面试', join: '报到入职', fee: 100,
    person: '街道办 · 胡主任', colleague: '综合窗口 · 陈姐', pay: 470,
    intro: '综合服务岗每天都要和居民打交道。先去锦江考点参加笔试，再回这里参加情境面试。',
    offer: '你被录取了。先到综合窗口跟陈姐轮岗，过两天，我们一起去院子里听街坊的意见。',
  },
  staff: {
    name: '考编', site: 'gov', place: '政务服务中心', role: '文化馆馆员', title: '活动策划主管',
    apply: '去政务中心报名考编', interview: '事业单位面试', join: '报到入职', fee: 80,
    person: '文化馆 · 方馆长', colleague: '文化服务站 · 阿杰', pay: 460,
    intro: '文化馆驻政务中心的服务站缺一名馆员，负责社区展览和公益课堂。笔试过了来找我试讲。',
    offer: '你的试讲有想法。文化服务站就在大厅西侧，第一场街坊摄影展等着你来布置。',
  },
};
const KEYS = Object.keys(PATHS);
const CAFE = {name: '咖啡馆兼职', site: 'cafe', place: '慢时光咖啡', colleague: '店长 · 小鹿', pay: 210};
const COST = 5800;
const GOODS = {
  矿泉水: [3, 10], 饭团: [8, 25], 酸奶: [6, 18], 橙子: [4, 13], 面包: [10, 30], 咖啡: [15, 32],
};
const BOOK = '锦江鸟类手册';
const SLIP = '归还回执';

// Each question has a prompt, a best response, two alternatives and feedback.
// The order of responses changes between questions and attempts.
const RESUMES = [
  ['校园市集', '协调二十个摊位，减少排队',
    ['简历上说你调整了市集动线。怎么验证改完真的少排队了？', '对比同一时段的平均等待时间', '对比两次活动的总营业额', '问布展同学觉得哪次好看', '等待时间能直接检验排队是否改善。']],
  ['社区调研', '走访六十户家庭，整理需求',
    ['走访了六十户人家，你怎么让我们相信调研结果？', '交代抽样方式、原始记录和局限', '只展示最打动人的两则故事', '把正面回答做成一页海报', '交代样本来源和局限，结论才站得住。']],
  ['社团运营', '招新推文带来一百次报名',
    ['你写的推文带来一百次报名。怎么核实这些人从哪来？', '用推文专属链接核对报名来源', '按推文的点赞数进行估算', '把当周全部报名都算进去', '来源标记可以把报名和推文关联起来。']],
];
const PAPERS = {
  campus: [
    ['地图上 1 厘米代表实地 200 米。沿河步道在图上长 6 厘米，实际有多长？', '1.2 公里', '12 公里', '0.12 公里', '6 × 200 米就是 1.2 公里。'],
    ['要估计居民的日常步行时间，哪种抽样更有代表性？', '在不同片区分年龄随机抽样', '只在健身房门口发放问卷', '只向跑步社团征集志愿者', '多片区分层抽样能覆盖不同的人群。'],
    ['经过树荫改造，街道夏季人流增加了。仅凭这两条信息，能得出什么？', '两者同时出现，原因仍需调查', '树荫一定是人流增加的唯一原因', '所有街道种树都会增加人流', '同时发生不足以证明因果关系。'],
    ['五位受访者步行到车站的用时为 4、5、6、7、23 分钟。中位数是多少？', '6 分钟', '9 分钟', '7 分钟', '排序后处在正中的是第 3 个数。'],
    ['一块长 60 米、宽 40 米的广场，四分之一用作绿地。绿地有多大？', '600 平方米', '800 平方米', '1,800 平方米', '面积为 2,400 平方米，取四分之一。'],
  ],
  civil: [
    ['窗口周一受理 80 件，周二比周一多 25%。周二受理多少件？', '100 件', '105 件', '120 件', '80 件的四分之一是 20 件。'],
    ['通知写着「本周三至周五，每天上午开放」。以下哪次到访符合通知？', '周四上午', '周二上午', '周五下午', '日期和时间段都得符合通知。'],
    ['所有参加培训的同事都领到了手册，小周没有领到手册。能推出什么？', '小周没有参加培训', '小周一定请假了', '小周领取了电子版', '参加培训就有手册，没领到说明没参加。'],
    ['甲必须排在乙之前，丙必须排在乙之后。三人依次发言，顺序是什么？', '甲、乙、丙', '甲、丙、乙', '丙、甲、乙', '乙在甲之后、丙之前。'],
    ['甲窗口每小时办 12 件，乙窗口每小时办 8 件。两窗口同时工作两小时，共办多少件？', '40 件', '20 件', '32 件', '先相加得到每小时 20 件，再乘以 2。'],
  ],
  staff: [
    ['公益课有 120 个名额，九成已报名。还可以接收多少人？', '12 人', '18 人', '108 人', '还剩一成名额，即 12 人。'],
    ['目录按藏品编号从小到大排列。「锦江 017」应该放在哪里？', '锦江 016 和 018 之间', '锦江 018 和 019 之间', '锦江 014 和 015 之间', '先看系列，再按编号升序排列。'],
    ['展览主题是「桥边的一天」，要表现同一地点随时间的变化，哪组照片最合题？', '同一座桥的早晨、中午和黄昏', '同一时刻拍下的三座桥', '同一条街上的三家茶馆', '固定地点，改变拍摄时间。'],
    ['每次读书会 45 分钟，两场之间休息 15 分钟。上午 9 点开场，第二场几点结束？', '10 点 45 分', '10 点 30 分', '11 点整', '两场共 90 分钟，中间只休息一次。'],
    ['海报上写「本次活动面向所有社区居民」。哪项最符合原意？', '社区里的每位居民都能报名', '仅社区里的学生能报名', '仅往期参与者能报名', '所有居民都在邀请范围内。'],
  ],
};
const INTERVIEWS = {
  office: [
    ['更新后订单量骤降，你接到很多投诉。第一步怎么做？', '核对下单流程，复现失败步骤', '先把首页海报换成新配色', '马上投放广告补足订单量', '先找到订单掉在哪一步。'],
    ['研发同事说周五做不完新功能，商家已经在等了。你会怎么沟通？', '确认最小可交付范围并同步商家', '等到周五再统一说明延期', '按原计划先向商家承诺上线', '协商实际范围，给对方留出准备时间。'],
    ['两版活动页各有一千人看过。怎样判断哪版更能带来购买？', '比较两版的实际购买人数', '比较标题的文字长度', '比较设计稿完成的时间', '访问人数相同，可以直接比较成交人数。'],
  ],
  campus: [
    ['你说老街缺座椅。研究开始前，怎么判断大家真正需要什么？', '观察停留位置，再访谈不同人群', '先选定长椅的品牌和颜色', '照搬新城区广场的座位数量', '观察与访谈能相互验证。'],
    ['你在雨天调查了公交站使用情况，能直接拿来推算全年吗？', '补充晴天和不同季节的数据', '将雨天的数字直接乘以 365', '只保留当天最繁忙的时段', '要考虑天气和季节的影响。'],
    ['实测结果和你的预期相反，论文答辩怎么讲？', '保留结果，检验方法并解释差异', '只汇报符合预期的街区', '换个题目，略过这次观测', '研究允许与假设不同的结果。'],
    ['现在要比较两条街的夜间照明。如何减少测量条件的差异？', '同一晚用相同方法分点测量', '一条街测中午，一条街测晚上', '只看两条街名字的长短', '比较时要尽量控制无关变量。'],
  ],
  civil: [
    ['一位老人不会操作自助机，后面也在排队。你怎么处理？', '引导到帮办台，征得同意再协助', '让后面的人替他保管证件', '给他一份说明书让他明天来', '帮助要兼顾意愿、隐私和排队秩序。'],
    ['两个院子都想先修路，居民争执起来。你怎么组织协商？', '听取双方诉求，现场核查后说明排序', '按在场人数多少决定先后', '先答应双方下周都能开工', '可核实的事实能帮助大家达成共识。'],
    ['收到群众反映，指路牌的方向写反了。怎么办？', '到场核实、临时引导并跟进更换', '只把反馈转发到工作群', '等更多居民投诉再去看', '核实、处理和反馈缺一不可。'],
    ['社区正在设计意见征集活动。怎样照顾不会上网的居民？', '保留线上问卷并安排线下座谈', '把线上问卷换成扫码投票', '只在群里多发几次链接', '线下渠道能补上数字使用门槛。'],
  ],
  staff: [
    ['给第一次看摄影展的小朋友试讲，你怎样开场？', '请孩子找出老照片里熟悉的地标', '逐条读完相机的技术参数', '先让孩子背诵所有作品编号', '从熟悉的事物引导观察。'],
    ['现场有听障观众，放映访谈短片时可以怎么做？', '提供同步字幕和文字讲义', '换一个声音更大的音箱', '把主持人的语速加快一些', '字幕和讲义提供另一种信息渠道。'],
    ['社区居民愿意借出老照片参展。布展前要先谈妥什么？', '使用范围、署名和归还时间', '展厅墙面的颜色和高度', '下一次展览要安排的城市', '清楚记下出借人的意愿与约定。'],
    ['活动结束后，怎么判断零基础的观众有没有学会构图？', '让大家现场拍摄并讲解自己的选择', '只统计直播间的点赞数', '只统计活动当天的报名人数', '作品和说明能直接体现学习成果。'],
  ],
};

const PROJECTS = {
  office: [
    ['周末团购',
      ['早餐店要看首日成绩。店铺页有 200 位访客，40 人下单，转化率是？', '20%', '40%', '5%', '40 ÷ 200 得到 20%。'],
      ['商家说不少人忘了取餐。先试哪种改动？', '预约取餐前发送一次提醒', '商品图换成更显眼的颜色', '把结算页分成两页', '在取餐前提醒，能直接减少忘取。']],
    ['新店上线',
      ['店主发来两份价格不同的菜单。先怎么处理？', '请店主核对版本，留存确认记录', '随机挑一份先上线', '两份菜单的价格各取平均', '上线前先确认有效版本。'],
      ['店铺营业时间是 7 点到 14 点。怎么测打烊逻辑？', '在 13:59 和 14:01 分别试单', '早上九点连续试单两次', '中午只检查店铺头像', '边界前后都要测试。']],
    ['用户回访',
      ['投诉说找不到取餐码。怎么请顾客帮忙定位问题？', '请他描述从下单到找码的过程', '让他给整个应用打分', '先问他喜欢哪种配色', '还原操作路径有助于发现卡点。'],
      ['大家都先去订单页找码。你推荐哪个修改？', '把取餐码固定在订单详情顶部', '把取餐码放进设置页', '只给新用户发操作手册', '关键信息应该出现在用户预期的位置。']],
  ],
  campus: [
    ['婴儿车路线',
      ['从小区到公园，今天和带娃家庭一起走。哪些信息最该记？', '台阶高度、坡道和绕行距离', '沿街招牌的色彩搭配', '每家店的营业时间', '障碍和绕行更能反映通行难度。'],
      ['地图显示 400 米，推车实际要走 600 米。多走了多少？', '200 米', '100 米', '300 米', '绕行距离是两条路线的长度差。']],
    ['树荫普查',
      ['我们要比较两条街午后的遮阴情况，如何布点？', '同一时间按等距离设观测点', '只在第一条街的树下测量', '挑两条街最好拍照的地方', '统一时间和间距，结果才好比较。'],
      ['20 个点中 15 个有树荫，覆盖比例是多少？', '75%', '15%', '25%', '15 ÷ 20 得到四分之三。']],
    ['街坊访谈',
      ['街坊愿意聊天，不愿录像，怎么记下调研结果？', '询问能否用不记名的文字笔记', '直接把相机架在远处', '只访问同意出镜的游客', '先和受访者商量合适的记录方式。'],
      ['一位居民说「这条路天天堵」，材料里怎么写？', '标明是受访者感受，再核对流量', '直接写成每天全时段拥堵', '只保留不拥堵的描述', '访谈感受和实际测量要分开。']],
  ],
  civil: [
    ['便民窗口',
      ['排到 26 号了，叫号屏突然黑了。怎么办？', '保留号码顺序，人工叫号并报修', '请大厅所有人重新排队', '暂停接待，等屏幕恢复', '人工叫号能维持原来的等候顺序。'],
      ['一位居民说听不见叫号，怎样帮助他？', '用纸牌同步展示当前号码', '请他不停询问身边的排队者', '建议他改日再来', '同步展示可以减少信息遗漏。']],
    ['巷口路灯',
      ['三条留言都说路灯坏了，但都没写门牌号，怎么办？', '联系居民，在图上核对具体位置', '直接当作三盏灯报修', '把留言统一标记为重复', '先核对位置才能合并工单。'],
      ['施工人员回复修好了，还需要做什么？', '夜间确认亮灯，再向居民反馈', '只统计本周收到的留言数', '先把所有相关留言删掉', '实际效果和居民反馈同样重要。']],
    ['邻里议事',
      ['老人想增设座椅，家长希望留出玩耍空间。如何协调？', '把场地画出来，一起标注使用需求', '先移走所有长椅再讨论', '直接按一位代表的方案施工', '标注需求能看出可共用的区域。'],
      ['新布局试行两周，怎样判断效果？', '分时段走访，记录使用情况和意见', '只看当天剪彩的人数', '只询问施工队长的看法', '试用之后应听取不同使用者的感受。']],
  ],
  staff: [
    ['街坊摄影展',
      ['相册里混进几张来历不明的底片，怎么处理？', '单独编号，查证来源后再布展', '统一写成馆藏原作', '猜一个年份标上去', '查清来源，说明才可靠。'],
      ['展墙长 6 米，平均分给 12 张等宽照片。每张占多少？', '50 厘米', '60 厘米', '20 厘米', '600 厘米分成 12 份。']],
    ['手作课堂',
      ['有 5 张桌子，每桌 6 人。报名来了 36 人，怎么安排？', '安排 30 个正席并登记 6 位候补', '登记 25 位并通知其余 11 位', '全部排进一个班不留座位', '5 × 6 是 30 个座位。'],
      ['两位学员取消，三个候补都在等。怎么递补？', '按候补登记顺序依次通知两人', '给三个人都发确认短信', '只联系自己的熟人', '按公开顺序安排补位。']],
    ['老歌的故事',
      ['采访了三位老街坊。剪辑前，要核对哪些资料？', '受访者称呼、授权和时间标记', '录音设备的包装颜色', '采访地点附近的饭店', '先核对授权和访谈记录。'],
      ['一位街坊想删去家庭往事。怎样处理展出版本？', '删去相关片段，再与本人核对', '只改标题，保留完整内容', '把这段改到花絮里播放', '展出的内容要尊重受访者意愿。']],
  ],
  cafe: [
    ['早班拿铁',
      ['顾客点了一杯热燕麦拿铁，不加糖。拿哪组材料？', '浓缩咖啡、热燕麦奶', '浓缩咖啡、冰块、牛奶', '燕麦奶、糖浆、冰块', '杯签上写着热饮、燕麦奶、无糖浆。'],
      ['拿铁 22 元，顾客递来 50 元。找多少？', '28 元', '32 元', '18 元', '50 减去 22，找零 28 元。']],
    ['午后冰饮',
      ['一杯冰美式，一杯热牛奶。哪个杯子加冰？', '美式那杯', '牛奶那杯', '两个杯子都加', '先看杯签上的冷热要求。'],
      ['两杯饮料总价 36 元，使用 8 元券。应收多少？', '28 元', '32 元', '26 元', '36 减去 8，实收 28 元。']],
    ['周末外带',
      ['32 号单是两杯，33 号单是一杯。怎么打包？', '分单装袋，在袋口贴上取餐号', '三杯一起装入同一个纸袋', '不看小票，按杯子颜色分', '对应单号装袋，核对数量。'],
      ['32 号客人到了，想再买两块 9 元的饼干。加收多少？', '18 元', '19 元', '27 元', '9 元一块，2 块 18 元。']],
  ],
};

export function newLife() {
  const routes = {};
  for (const key of KEYS) routes[key] = {
    stage: 0, written: 0, talks: 0, examScore: null, talkScore: null, run: null, shifts: 0,
  };
  return {
    money: 1680, energy: 92, health: 100, day: 1, minutes: 480, owned: false, job: '', track: 'office',
    routes, resume: 0, bag: { 饭团: 1, 矿泉水: 1 }, notes: 0, fitness: 0, friends: {}, social: {},
    shift: null, shiftsToday: 0, shiftDay: 0, cafeShifts: 0, bookQuest: 0, postcards: [],
  };
}
const uses = (s, key) => key === 'cafe' ? s.cafeShifts : s.routes[key].shifts;
const shiftsToday = s => s.shiftDay === s.day ? s.shiftsToday : 0;
const role = (s, key) => !key ? '应届毕业生' : uses(s, key) >= 3 ? PATHS[key].title : PATHS[key].role;
const station = key => key === 'cafe' ? CAFE : PATHS[key];
const writtenName = key => key === 'campus' ? '考研初试' : PATHS[key].name + '笔试';
const money = n => '¥' + n.toLocaleString('zh-CN');
const time = n => [Math.floor(n / 60), Math.floor(n % 60)].map(x => String(x).padStart(2, '0')).join(':');
const itemCount = (s, k) => Object.hasOwn(s.bag, k) ? s.bag[k] : 0;
export function giveItem(s, name, count = 1) {
  if (!name || name === '__proto__' || !Number.isInteger(count) || count <= 0) return false;
  s.bag[name] = itemCount(s, name) + count;
  return true;
}
function removeItem(s, name) {
  if (itemCount(s, name) > 1) s.bag[name]--;
  else delete s.bag[name];
}
function goal(s, key) {
  const p = PATHS[key], r = s.routes[key], name = p.site === 'gov' ? '政务中心' : p.place;
  if (r.stage === 0) return {place: key === 'office' ? 'jobs' : p.site, task: p.apply};
  if (r.stage === 1) return {place: 'exam', task: '去锦江考点参加' + writtenName(key)};
  if (r.stage === 2) return {place: p.site, task: '去' + name + '参加' + p.interview};
  if (r.stage === 3) return {place: p.site, task: '去' + name + p.join};
  if (s.job !== key) return {place: p.site, task: '可回' + name + '报到'};
  if (shiftsToday(s) >= 2 && !s.shift) return {place: 'home', task: '回公寓休息，明天再上班'};
  return {place: p.site, task: '去' + name + (key === 'campus' ? '参与课题' : '上班')};
}
export function status(s) {
  const current = s.shift ? {place: station(s.shift.key).site, task: '继续完成' + station(s.shift.key).place + '的排班'} : goal(s, s.track);
  return { title: role(s, s.job), ...current };
}
function stageLabel(s, key) {
  const r = s.routes[key];
  return [key === 'office' ? '待投递' : '待报名', '待笔试', key === 'campus' ? '待复试' : '待面试',
    '已录取', s.job === key ? '进行中' : '已报到'][r.stage];
}
const button = (label, hint, go, disabled = false) => ({label, hint, go, disabled});
const rotate = (a, offset) => a.slice(offset).concat(a.slice(0, offset));
const order = variant => [[1,0,2],[0,2,1],[2,1,0],[1,2,0],[2,0,1],[0,1,2]][variant % 6];


export const visit = (s, place, api) => interaction(s, api).visit(place);
export const journal = (s, api) => interaction(s, api).journal();
export const useItem = (s, api) => interaction(s, api).bag();

function interaction(s, api) {
  s.health ??= 100;
  function page(title, person, body, ...buttons) {
    // A tap is consumed once even if an input device sends a duplicate click.
    let used = false;
    const choices = buttons.filter(Boolean).map(({go, ...option}) => ({
      ...option, go() {
        if (used || option.disabled) return;
        used = true;
        go();
      },
    }));
    api.show({title, person, body, choices});
  }
  const finish = message => { api.close(); if (message) api.toast(message); };
  const leave = button('先离开', '', () => finish());
  const guide = (label, id, hint = '') => button(label, hint, () => api.guide(id));
  const navigate = key => {
    const g = goal(s, key);
    return button(g.task, '设置路线指引', () => { s.track = key; api.guide(g.place); });
  };
  const restore = amount => { s.energy = Math.min(100, s.energy + amount); };
  const eat = button('打开背包', '吃点东西，恢复精力', () => bag());
  function enough(cost, back, energy = 0) {
    if (s.money < cost) {
      page('手头有点紧', '', '还差 ' + money(cost - s.money) + '。咖啡馆有日结兼职，做完一班就能领工资。',
        guide('去慢时光咖啡', 'cafe'), button('返回', '', back), leave);
      return false;
    }
    if (s.energy < energy) {
      page('歇一歇再出发', '', '这件事需要 ' + energy + ' 点精力，现在有 ' + s.energy + ' 点。',
        button('原地休息', '1 小时 · 精力 +35', () => { restore(35); api.advance(60); back(); }),
        eat, guide('回公寓睡觉', 'home'), leave);
      return false;
    }
    return true;
  }
  function journal() {
    const running = s.shift ? '排班中 · ' + station(s.shift.key).place : '今日排班 ' + shiftsToday(s) + ' / 2';
    page('我的日记', '第 ' + s.day + ' 天 · ' + role(s, s.job),
      '存款 ' + money(s.money) + '　精力 ' + s.energy + '　笔记 ' + s.notes + ' 份\n' + running + '　体能 ' + s.fitness + ' 级',
      ...KEYS.map(k => button(PATHS[k].name + ' · ' + PATHS[k].role,
        (s.track === k ? '追踪中 · ' : '') + stageLabel(s, k), () => details(k))),
      button('随身背包', Object.keys(s.bag).length + ' 种物品', () => bag()),
      guide('回春熙公寓', 'home', s.owned ? '已购房 · 我的家' : '安家还差 ' + money(Math.max(0, COST - s.money))));
  }
  function details(key) {
    const p = PATHS[key], r = s.routes[key];
    const flow = key === 'office' ? '投递 → 面试 → 签约 → 上班' :
      key === 'campus' ? '报名 → 初试 → 复试 → 入学 → 调研' : '报名 → 笔试 → 面试 → 录用 → 上班';
    const record = [
      key === 'office' && r.stage > 0 && '简历 · ' + RESUMES[s.resume][0],
      r.examScore !== null && '笔试 ' + r.examScore + '/3',
      r.talkScore !== null && '面试 ' + r.talkScore + '/3',
      r.run && '已作答 ' + r.run.index + '/3',
      r.stage === 4 && '已完成 ' + r.shifts + ' 班',
    ].filter(Boolean).join('　');
    page(p.name + ' · ' + stageLabel(s, key), p.place + ' · ' + p.role, flow + '\n' + (record || p.intro),
      navigate(key),
      button('只追踪这个目标', '', () => { s.track = key; finish(goal(s, key).task); }),
      r.stage < 3 && guide('去图书馆复习', 'library', '获取答题提示'),
      button('返回日记', '', journal));
  }
  function jobs() {
    const r = s.routes.office;
    page('锦城人才中心', '招聘顾问 · 陈悦',
      r.stage ? '青禾那边已经收到你的材料了。趁着毕业季，有别的打算也可以一并准备。' :
        '毕业快乐！青禾科技在招新人。想先赚点生活费，街角的咖啡馆也在招兼职。你怎么打算？',
      !r.stage ? button('投递简历 · 青禾科技', '产品运营 · 每班 ¥500 起', resume) : navigate('office'),
      guide('找一份日结兼职', 'cafe', '慢时光咖啡 · 每班 ¥210 起'),
      ...KEYS.slice(1).map(k => button(PATHS[k].name + ' · ' + PATHS[k].role,
        goal(s, k).task, () => details(k))), leave);
  }
  function resume() {
    page('编辑简历', '招聘顾问 · 陈悦', '校招不要求全职经历。挑一个你最想和面试官聊的项目，写在简历最前面。',
      ...RESUMES.map(([name, line], i) => button(name, line, () => {
        page('核对投递信息', '青禾科技 · 产品运营岗', '应届本科毕业生\n项目经历 · ' + name + '\n' + line,
          button('确认投递', '耗时 10 分钟', () => {
            s.resume = i;
            s.track = 'office';
            s.routes.office.stage = 2;
            api.advance(10);
            page('收到面试邀请', '项目主管 · 许宁', '我看到了你的' + name + '经历。来青禾科技聊聊吧，记得想想怎么衡量项目成果。',
              navigate('office'), guide('先去图书馆准备', 'library'), leave);
          }), button('换一个项目', '', resume), leave);
      })), button('返回', '', jobs));
  }
  function registration(key) {
    const p = PATHS[key], r = s.routes[key];
    page(p.name + '报名', p.person, p.role + '\n' + p.intro,
      button('核对报名材料', '报名费 ' + money(p.fee), () => {
        page('确认报名', p.name + ' · ' + p.role,
          '学历材料已备齐，考点选在锦江考点。\n本次报名费 ' + money(p.fee) + '，补考免费。每轮 3 题，答对 2 题即可通过。',
          button('缴费并领取准考证', '耗时 10 分钟', () => {
            if (!enough(p.fee, () => registration(key))) return;
            s.track = key;
            r.stage = 1;
            s.money -= p.fee;
            api.advance(10);
            ticket(key);
          }), leave);
      }), leave);
  }
  function ticket(key) {
    const r = s.routes[key];
    page('准考证 · ' + writtenName(key), '锦江考点 · ' + (KEYS.indexOf(key) + 1) + ' 号考场',
      PATHS[key].role + '报名成功，进场时会自动出示准考证。' +
        (r.run ? '\n目前已答 ' + r.run.index + '/3 题，回考场即可继续。' : '\n可以直接赴考，也可以去市图书馆复习。'),
      navigate(key), guide('去市图书馆复习', 'library', '积累答题提示'), leave);
  }
  function hall() {
    const signed = KEYS.filter(k => s.routes[k].stage === 1);
    const waiting = KEYS.filter(k => k !== 'office' && s.routes[k].stage !== 1);
    page('锦江考点', '监考老师 · 周老师',
      signed.length ? '已核对准考证。请选考场，草稿纸和笔都在桌上。' :
        '参加笔试前先到学校或政务中心报名。通过笔试的同学，请到对应单位参加面试。',
      ...signed.map(k => button(writtenName(k), s.routes[k].run ? '继续作答' : '3 题 · 60 分钟', () => test(k))),
      ...waiting.map(k => button(PATHS[k].name + ' · ' + stageLabel(s, k), goal(s, k).task,
        () => { s.track = k; api.guide(goal(s, k).place); })), leave);
  }
  function service() {
    page('政务服务中心', '窗口工作人员 · 梁静', '街道办和文化馆服务站都在这层。想了解哪个岗位？',
      ...['civil', 'staff'].map(k => button(PATHS[k].name + ' · ' + PATHS[k].role,
        s.job === k ? '上班 · 领取任务' : stageLabel(s, k), () => workplace(k))),
      guide('前往锦江考点', 'exam', '已报名考生参加笔试'), leave);
  }
  function workplace(key) {
    const r = s.routes[key], p = PATHS[key];
    switch (r.stage) {
      case 0:
        if (key !== 'office') return registration(key);
        return page('青禾科技', p.person, '来面试的吗？先到锦城人才中心找陈悦投一份简历，我们收到后就能约面试。', navigate(key), leave);
      case 1: return ticket(key);
      case 2: return test(key);
      case 3: return offer(key);
      case 4: return s.job === key ? work(key) : offer(key);
    }
  }
  function test(key) {
    const p = PATHS[key], r = s.routes[key], isPaper = r.stage === 1;
    const title = isPaper ? writtenName(key) : p.interview;
    const who = isPaper ? '监考老师 · 周老师' : p.person;
    const minutes = isPaper ? 60 : 30, energy = isPaper ? 12 : 8;
    if (!r.run) {
      const intro = isPaper ? '准考证核验通过。坐好后就可以开始了。' :
        key === 'office' ? p.intro : '笔试通过了，接下来聊聊' + p.role + '会遇到的实际问题。';
      return page(title, who, intro + '\n共 3 题，答对 2 题通过。离开后能继续。',
        button(isPaper ? '开始答题' : '开始面试', minutes + ' 分钟 · 精力 −' + energy, () => {
          if (!enough(0, () => test(key), energy)) return;
          s.track = key;
          r.run = { index: 0, score: 0, helped: false, feedback: '' };
          s.energy -= energy;
          api.advance(minutes);
          test(key);
        }), guide('先去图书馆准备', 'library', '现有 ' + s.notes + ' 份笔记'), leave);
    }
    const run = r.run, i = run.index, tries = isPaper ? r.written : r.talks;
    const bank = isPaper ? PAPERS[key] : INTERVIEWS[key];
    const qs = rotate(bank, (tries * 2) % bank.length);
    if (key === 'office') qs.unshift(RESUMES[s.resume][2]);
    const q = qs[i];
    const picks = order(i + 2 * tries + KEYS.indexOf(key));
    page(title + ' · ' + (i + 1) + '/3', who, (run.feedback ? run.feedback + '\n' : '') + q[0],
      ...picks.map(n => button(q[n + 1], run.helped && n === 2 ? '已排除' : '', () => {
        run.feedback = (n === 0 ? '✓ ' : '△ ') + q[4];
        if (n === 0) run.score++;
        run.index++;
        run.helped = false;
        if (run.index < 3) test(key);
        else result(key, isPaper);
      }, run.helped && n === 2)),
      s.notes > 0 && !run.helped && button('回忆复习笔记', '消耗 1 份 · 排除一个选项', () => {
        s.notes--; run.helped = true; test(key);
      }));
  }
  function result(key, isPaper) {
    const r = s.routes[key], p = PATHS[key], {score, feedback} = r.run;
    const passed = score >= 2;
    r.run = null;
    if (isPaper) { r.written++; r.examScore = score; }
    else { r.talks++; r.talkScore = score; }
    s.track = key;
    if (passed) r.stage++;
    page((passed ? '通过' : '未通过') + ' · ' + score + '/3', isPaper ? writtenName(key) : p.person,
      feedback + '\n' + (passed ? isPaper ? '恭喜进入下一轮，请到' + p.place + '参加' + p.interview + '。' : p.offer :
        '还差 ' + (2 - score) + ' 题。可以免费再试一次，或去图书馆整理复习笔记。'),
      passed ? isPaper ? navigate(key) : button('查看录取通知', p.role, () => offer(key)) :
        button(isPaper ? '重新考试' : '再次面试', '无须重新报名', () => test(key)),
      !passed && guide('去图书馆复习', 'library'), leave);
  }
  function offer(key) {
    const r = s.routes[key], p = PATHS[key], old = s.job && s.job !== key;
    if (s.shift && s.shift.key !== key) return unfinished();
    page(r.stage === 3 ? '录取通知' : '重新报到', p.person,
      p.role + ' · 每班 ' + money(p.pay) + ' 起\n完成 3 班可晋升' + p.title + '。' +
        (old ? '\n确认后会暂停当前的' + role(s, s.job) + '工作，随时可以回去。' : ''),
      button(r.stage === 3 ? p.join : '回到这个岗位', p.place, () => {
        s.job = s.track = key;
        r.stage = 4;
        work(key);
      }), button('暂时保留名额', '', () => finish('名额已保留，随时可以来报到')));
  }


  function unfinished() {
    const p = station(s.shift.key);
    page('还有一班没结束', p.colleague, '上次的进度留着呢！先回来把手里的任务做完，结算后再换岗吧。',
      guide('回' + p.place + '继续', p.site), leave);
  }
  function work(key) {
    if (s.shift && s.shift.key === key) return shiftQuestion();
    const p = station(key), temp = key === 'cafe', count = uses(s, key);
    const salary = p.pay + (!temp && count >= 3 ? 160 : 0);
    const duration = temp ? 120 : 180;
    const energy = (temp ? 24 : 34) - 2 * s.fitness;
    const full = shiftsToday(s) >= 2;
    const project = PROJECTS[key][count % PROJECTS[key].length];
    page(temp ? p.place : role(s, key), p.colleague, full ? '今天已经做完两班了，回去好好歇歇。明天见！' :
      '这班做「' + project[0] + '」，我和你搭档。完成两件事就能结算。\n底薪 ' + money(salary) + '，每做好一件再加 ¥60。今日已排 ' + shiftsToday(s) + '/2 班。',
      full ? guide('回春熙公寓休息', 'home') :
      button(key === 'campus' ? '开始课题调研' : temp ? '接日结兼职' : '打卡上班', duration / 60 + ' 小时 · 精力 −' + energy, () => {
        if (s.shift) return unfinished();
        if (!enough(0, () => work(key), energy)) return;
        if (!temp) s.track = key;
        s.shift = { key, salary, index: 0, score: 0, feedback: '' };
        s.energy -= energy;
        api.advance(duration);
        shiftQuestion();
      }),
      temp && snack('燕麦拿铁', 22, 42, 20, () => work(key)),
      temp && button('外带咖啡', '¥15 · 放进背包', () => buyItem('咖啡', () => work(key))),
      temp && api.delivery && button('同城配送', '接外送订单，步行或开车送货', api.delivery),
      !temp && button('查看职业进度', '已完成 ' + count + ' 班', () => details(key)), leave);
  }
  function shiftQuestion() {
    const run = s.shift, k = run.key, p = station(k), count = uses(s, k);
    const project = PROJECTS[k][count % PROJECTS[k].length], q = project[1 + run.index];
    page(project[0] + ' · ' + (1 + run.index) + '/2', p.colleague,
      (run.feedback ? run.feedback + '\n' : '') + q[0],
      ...order(count + run.index + KEYS.indexOf(k) + 1).map(n => button(q[n + 1], '', () => {
        run.feedback = (n === 0 ? '做得好！' : '我来帮你。') + q[4];
        if (n === 0) run.score++;
        run.index++;
        if (run.index < 2) return shiftQuestion();
        const earned = run.salary + run.score * 60;
        if (s.shiftDay !== s.day) { s.shiftDay = s.day; s.shiftsToday = 0; }
        s.shiftsToday++;
        s.money += earned;
        if (k === 'cafe') s.cafeShifts++;
        else s.routes[k].shifts++;
        s.shift = null;
        const promotion = k !== 'cafe' && uses(s, k) === 3;
        page('工资到账 +' + money(earned), p.colleague, run.feedback + '\n底薪 ' + money(run.salary) +
          ' ＋ 奖励 ' + money(run.score * 60) + '　余额 ' + money(s.money) +
          (promotion ? '\n晋升' + role(s, k) + '！以后每班底薪多 ¥160。' : ''),
          shiftsToday(s) < 2 && button('看看下一班', '', () => work(k)),
          guide('回春熙公寓', 'home', s.owned ? '回家休息' : s.money >= COST ? '已攒够购房款' : '距购房还差 ' + money(COST - s.money)),
          button('下班逛逛', '', () => finish('辛苦了，今天已完成 ' + shiftsToday(s) + ' 班')));
      })));
  }

  function bag(start = 0) {
    const items = Object.keys(s.bag).filter(k => itemCount(s, k) > 0);
    if (start >= items.length) start = 0;
    page('随身背包', '精力 ' + s.energy + ' / 100',
      items.length ? '挑一件物品使用或查看。' : '背包是空的，去好邻超市补给吧。',
      ...items.slice(start, start + 4).map(name => {
        const power = GOODS[name]?.[1];
        return button(name + ' ×' + s.bag[name], power ? '使用 · 精力 +' + power : '查看物品', () => {
          if (power) {
            if (s.energy >= 100) return page('精力充沛', '', '留着' + name + '，饿了再吃吧。', button('返回背包', '', () => bag(start)), leave);
            const before = s.energy;
            restore(power);
            removeItem(s, name);
            finish(name + ' · 精力 +' + (s.energy - before));
            return;
          }
          const book = name === BOOK && s.bookQuest === 1;
          const slip = name === SLIP && s.bookQuest === 2;
          page(name, '随身物品', book ? '何叔托我把这本手册归还到市图书馆。' :
            slip ? '书已归还，把回执送给人民公园的何叔。' : name.endsWith('明信片') ?
              '锦江廊桥留念。清晨、日间、黄昏、夜晚各有一张，已收集 ' + s.postcards.length + '/4。' :
              '在锦城收集的物件，已存进背包。',
            book && guide('去市图书馆', 'library'), slip && guide('去人民公园', 'park'),
            button('返回背包', '', () => bag(start)), leave);
        });
      }),
      items.length > 4 && button(start + 4 < items.length ? '下一页' : '回到第一页', '', () => bag(start + 4)),
      !items.length && guide('去好邻超市', 'market'), button('收起背包', '', () => finish()));
  }
  function buyItem(name, back) {
    const [cost, power] = GOODS[name];
    if (!enough(cost, back)) return;
    s.money -= cost;
    giveItem(s, name);
    page('已购入' + name, '余额 ' + money(s.money), '背包里有 ' + s.bag[name] + ' 份' + name + '，每份恢复 ' + power + ' 点精力。',
      button('继续选购', '', back), eat, leave);
  }
  function market() {
    page('好邻超市', '收银员 · 阿敏', '选好付钱就能带走，在背包里随时可以吃。余额 ' + money(s.money),
      ...Object.keys(GOODS).slice(0, 5).map(name => button(name + ' · ' + money(GOODS[name][0]),
        '精力 +' + GOODS[name][1], () => buyItem(name, market))), eat);
  }
  function snack(name, cost, power, duration, back) {
    return button(name + (cost ? ' · ' + money(cost) : ''), duration + ' 分钟 · 精力 +' + power, () => {
      if (!enough(cost, back)) return;
      s.money -= cost;
      const before = s.energy;
      restore(power);
      api.advance(duration);
      finish(name + ' · 精力 +' + (s.energy - before) + '　' + time(s.minutes));
    });
  }
  function food() {
    page('巷子面馆', '掌勺师傅 · 罗哥', '红油是今早才泼的，吃不得辣也有清汤。今天来点啥？',
      snack('甜水面', 9, 35, 15, food), snack('杂酱面', 14, 55, 20, food),
      snack('清汤牛肉面', 22, 80, 25, food), leave);
  }
  function home() {
    const wake = s.minutes < 480 ? 480 - s.minutes : 1920 - s.minutes;
    const breakfast = s.breakfastDay !== s.day;
    page('春熙公寓 · 502', s.owned ? '我的家' : '公寓管家 · 田姐',
      s.owned ? '窗台上的绿萝又长了新叶。' + (breakfast ? '楼下有今天的业主早餐。' : '冰箱里还留着明早的牛奶。') :
        '这里是你的毕业周转房。想在锦城安家，补齐 ' + money(COST) + ' 就可以买下这套公寓。\n当前存款 ' + money(s.money),
      button(s.minutes < 480 ? '睡到今天 08:00' : '睡到明天 08:00', '精力回满 · 生命最多 +40', () => {
        const healed = Math.min(40, 100 - s.health);
        s.health += healed;
        restore(100); api.advance(wake);
        finish('早安，锦城 · 第 ' + s.day + ' 天 · ' + (healed ? '生命 +' + healed : '生命已满'));
      }), snack('在沙发上小睡', 0, 50, 90, home),
      !s.owned && button('购买这套公寓', money(COST) + ' · 一次付清', () => {
        if (s.money < COST) return page('攒钱安家', '公寓管家 · 田姐',
          '还差 ' + money(COST - s.money) + '。先找份工作，也可以接咖啡馆的日结班。',
          s.job ? navigate(s.job) : guide('去锦城人才中心', 'jobs'), guide('接咖啡馆兼职', 'cafe'), button('回屋休息', '', home));
        page('确认购房', '春熙公寓 · 502', '支付 ' + money(COST) + ' 后还剩 ' + money(s.money - COST) + '。产权归你，以后每天可以领一份业主早餐。',
          button('签字并付款', money(COST), () => {
            s.owned = true;
            s.money -= COST;
            page('在锦城有家了', '公寓管家 · 田姐', '钥匙交给你了，以后记得常回来看看。今晚的锦江一定很亮。',
              button('回新家', '', home), guide('去锦江廊桥散步', 'bridge'), leave);
          }), button('再想想', '', home));
      }),
      s.owned && button('领取业主早餐', breakfast ? '面包和酸奶 · 存入背包' : '明天再来', () => {
        s.breakfastDay = s.day;
        giveItem(s, '面包'); giveItem(s, '酸奶'); finish('早餐已放进背包');
      }, !breakfast),
      button('整理日记', '', journal), eat, leave);
  }
  function library() {
    const book = s.bookQuest === 1;
    page('市图书馆', '馆员 · 宋之', '靠窗有空位。每份复习笔记能帮你在笔试或面试时排除一个选项。\n现有 ' + s.notes + '/3 份。',
      book && button('归还《锦江鸟类手册》', '何叔的委托', () => {
        removeItem(s, BOOK); giveItem(s, SLIP); s.bookQuest = 2;
        page('借书已归还', '馆员 · 宋之', '书很干净，里面还夹着一片银杏叶。请把这张回执带给何叔。',
          guide('去人民公园找何叔', 'park'), leave);
      }),
      button('整理一份笔记', '30 分钟 · 精力 −5', () => {
        if (!enough(0, library, 5)) return;
        s.energy -= 5;
        s.notes++;
        api.advance(30);
        library();
      }, s.notes >= 3), navigate(s.track), button('查看日记', '', journal), leave);
  }
  function park() {
    const step = s.bookQuest;
    page('人民公园 · 湖畔茶座', '茶座老板 · 何叔', '竹椅给你摆好咯。今早湖边来了只白鹭，踩着荷叶走，像在练轻功。',
      snack('喝一碗茉莉花茶', 8, 28, 30, park), snack('沿湖散步', 0, 16, 20, park),
      !step && button('聊聊那只白鹭', '街坊委托 · 帮忙还书', () => {
        page('夹着银杏叶的书', '茶座老板 · 何叔', '我专门借了本书来认鸟。今天要守茶铺，能帮我把它还到市图书馆吗？回来给你包个红包。',
          button('接下委托', '带书去市图书馆', () => {
            giveItem(s, BOOK); s.bookQuest = 1; api.guide('library');
          }), button('改天再说', '', park));
      }),
      step === 1 && guide('帮何叔还书', 'library', '去市图书馆'),
      step === 2 && button('把回执交给何叔', '完成委托 · ¥180', () => {
        removeItem(s, SLIP); s.bookQuest = 3; s.money += 180;
        page('街坊的谢礼', '茶座老板 · 何叔', '多亏你跑这一趟！收下 ¥180，等下次白鹭来了，我给你留最靠湖的位子。', leave);
      }), leave);
  }
  function bridge() {
    const t = s.minutes, scene = t >= 300 && t < 540 ? '晨雾' : t >= 540 && t < 1020 ? '日光' :
      t >= 1020 && t < 1170 ? '落霞' : '灯影';
    const period = ['05:00', '09:00', '17:00', '19:30'];
    const hours = [300, 540, 1020, 1170];
    const next = hours.findIndex(x => x > t);
    const i = next < 0 ? 0 : next, owned = s.postcards.includes(scene);
    page('锦江廊桥', '船工 · 夏师傅', '晨雾、日光、落霞、灯影，桥上每个时段都有一张纪念明信片。你已经收了 ' + s.postcards.length + '/4 张。',
      button('收藏「' + scene + '」', owned ? '已收入背包' : '免费纪念明信片', () => {
        s.postcards.push(scene); giveItem(s, scene + '明信片');
        if (s.postcards.length === 4) {
          s.money += 260;
          page('锦江一日', '船工 · 夏师傅', '四张拼起来，正好是一整幅锦江长卷。来，这是集齐纪念奖励 ¥260。', leave);
        } else bridge();
      }, owned),
      button('沿江等到 ' + period[i], '观赏下个时段的景色', () => {
        const delay = hours[i] - t + (next < 0 ? 1440 : 0);
        restore(Math.min(40, Math.floor(delay / 2))); api.advance(delay); finish('江边 · ' + time(s.minutes));
      }), leave);
  }
  function gym() {
    const train = (n, cost, duration, energy) => {
      if (!enough(cost, gym, energy)) return;
      s.money -= cost; s.energy -= energy;
      s.fitness = Math.min(5, s.fitness + n);
      api.advance(duration);
      finish('体能 ' + s.fitness + ' 级 · 每班节省 ' + (2 * s.fitness) + ' 点精力');
    };
    page('全民健身馆', '私教 · 高远', '你现在的体能是 ' + s.fitness + '/5 级。每升一级，上班时少消耗 2 点精力。',
      button('慢跑 · ¥15', '30 分钟 · 精力 −10 · 体能 +1', () => train(1, 15, 30, 10), s.fitness >= 5),
      button('力量训练 · ¥28', '50 分钟 · 精力 −18 · 体能 +2', () => train(2, 28, 50, 18), s.fitness > 3),
      snack('拉伸放松', 0, 12, 20, gym), leave);
  }
  function clinic() {
    page('社区医院', '值班医生 · 李青', '生命 ' + s.health + '/100　精力 ' + s.energy + '/100\n累了可以在休息室坐会儿。',
      button('就诊 · ¥50', '30 分钟 · 生命和精力回满', () => {
        if (!enough(50, clinic)) return;
        s.money -= 50; s.health = 100; restore(100); api.advance(30); finish('就诊结束 · 生命和精力已回满');
      }, s.health >= 100 && s.energy >= 100), snack('到休息室坐一会儿', 0, 20, 30, clinic), leave);
  }
  const places = { jobs, office: () => workplace('office'), campus: () => workplace('campus'),
    library, exam: hall, gov: service, market, park, home, cafe: () => work('cafe'), food, gym, clinic, bridge };
  return {journal, bag, visit: place => places[place]?.()};
}

