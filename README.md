# 锦城日记 · 大城版

[下载可直接玩的 v1.0.0 离线包](https://github.com/111jc/jincheng-diary/releases/download/v1.0.0/jincheng-diary-v1.0.0-play.zip) · [版本说明](https://github.com/111jc/jincheng-diary/releases/tag/v1.0.0) · [许可](LICENSE)

**免费游玩。** 下载文件名以 `-play.zip` 结尾的游戏包，解压后双击 `index.html`。GitHub 自动生成的 Source code 压缩包是开发者用的源码，需要先构建。


一款原创的中文第三人称 3D 城市生活游戏原型。你刚刚大学毕业，带着 1,680 元存款和一只双肩包，住进了春熙公寓的毕业周转房。

![锦城日记实机街景](docs/street.jpg)

## 开始游戏

如果下载的是压缩包，先解压。双击 `index.html`，用支持 WebGL 2 的新版 Edge 或 Chrome 打开。游戏资源已内嵌，无需联网、安装软件或注册账号。电脑上建议用独立窗口全屏玩。首次加载需要解码模型与材质，请等几秒。

第一次玩，按 M 打开地图，点选锦城人才中心，选择“乘车前往”。抵达后按两次 E，进门并和招聘顾问交流。想直接逛新城，可在地图里选“全城地标”，或在右侧列表往下滚动选择锦城东站、交子双塔等地点。地图支持拖动、缩放及定位。

进度自动保存在本机浏览器。移动文件、换浏览器、使用隐私模式或清理浏览器数据可能影响读档。按 H 可手动保存、更换角色、调整时间天气和画质，或回到出生点。重新开局需要再次确认，会覆盖旧进度。

## 毕业后的第一天

- **找工作**　沿右侧人行道往前走约 26 米到锦城人才中心。按一次 E 进门，再按 E 与陈悦交流。选一段校园经历，核对简历并投递。收到邀请后前往青禾科技，面试通过后可签约打卡。和同事处理工作问题，每班领取底薪和表现奖励。
- **考研**　到锦城大学核对材料、报名缴费，再前往锦江考点答题。通过初试后回学校复试。录取后可参与有津贴的课题调研。
- **考公或考编**　到政务服务中心选择街道办或文化馆岗位，报名后去锦江考点笔试，再回政务中心参加情境面试。
- **先赚生活费**　慢时光咖啡可接日结兼职。在室外按 L 或在咖啡店接配送单，去指定店门取货。步行或开车送到收件人面前，按 E 当面交付。包裹在手时不能搭公交，按 L 可查看或取消订单。
- **休息与安家**　去超市买吃的，用背包补充精力。春熙公寓可以睡觉，存够 5,800 元即可买下住房。公寓旁的蓝色 P 牌下是车库，能开车进去，下车后按 E 回家。

四条毕业路线可以同时准备。按 J 查看阶段和选择追踪目标。图书馆能积累复习笔记。笔试和面试均为三题，答对两题通过，中途离开可续答，未过可重试。每天最多完成两班工作。游戏中的流程、考题、时间、价格和薪酬均为简化的虚构设定。

## 操作

| 按键 | 功能 |
| --- | --- |
| W A S D 或方向键 | 按相机方向移动。驾驶时 W 加速，S 减速和倒车，A / D 转向 |
| 鼠标拖动 / 滚轮 / C | 转动视角 / 调整距离 / 回正 |
| Shift / 空格 | 跑步 / 跳跃。驾驶时空格刹车 |
| E / X | 进门、与人交流、坐下或起身 / 离开室内 |
| R | 拿起物品，再按一次放进背包 |
| F / V | 上下车 / 呼叫自己的车到附近道路。蓝点是车，停车后才可下车 |
| M / J / B / L | 地图与公交 / 毕业手记 / 背包 / 配送 |
| T | 结束和居民的同行 |
| Q / G | 室外徒手挥拳 / 通缉时配合处理 |
| H / Esc | 设置与说明 / 关闭面板 |
| 数字 1–6 | 选择当前对话中的选项 |
| P | 隐藏或恢复界面，便于截图 |

触屏设备使用左下角摇杆，推到底可跑步。拖动画面转动镜头，右下角显示可用动作。点小地图或右上角按钮打开地图，在地点列表选择目标。手机本地文件预览器可能不执行脚本，请在支持 WebGL 2 的浏览器中打开。若手机浏览器不支持从文件启动，可在本机局域网或静态网页服务器上提供同一个 HTML 文件。

## 城市与后果

地图借鉴成都街区、锦江和公园茶座，按游戏动线虚构布局，南北和东西跨度各约 4.23 公里。原有街区和 14 个主要地点保留，新增 5 个可互动地标。城市共有 7,642 栋普通建筑，228 个分店复用对应类型的室内场景。游戏有 12 种可步行室内场景和 9 处配送目的地。其余楼房主要是街景，室内通过门口按键切换。

天府环球中心、交子双塔、锦江体育公园、蜀锦文创坊和锦城东站各有体验与纪念章。在入口广场按 E 查看。场馆和车站是缩尺创作，部分活动通过情境选项完成。

除了原有的 80 名居民，还有随街区和时间变化的人流与骑手。人群在玩家附近动态生成，较远的人物会使用简化模型。24 名居民有专门编写的背景、喜好和委托。与他们聊天、送礼或完成小事能增加好感。选择“沿街散步”可以邀请对方跟随你步行去公园，到达后按 E 一起歇脚。公园里有还书委托，廊桥可收集不同时段的明信片。

红条是生命值，绿条是精力。打中居民、驾车撞伤行人或确认带走超市里未结账的物品会触发一至三星通缉。受害者可能逃跑或还手，民警会追捕。持续被控制或按 G 会扣除游戏币并推进时间。民警失去视线后，界面会显示倒计时。就医能恢复生命和精力，在家睡觉也能回血。生命归零会被送医。

## 画面与性能

建议先选自适应。高画质有动态阴影、屏幕空间环境光遮蔽和水面反射。流畅模式会缩短视距，关闭部分阴影与反射。触屏默认优先流畅。实际表现随设备、显卡驱动和浏览器而变化。

## 开发与复测

成品无需安装开发环境。修改源码后可用 Node.js 执行以下命令。

```sh
npm ci
npm run build
npx playwright-core install chromium
npm test
```

浏览器测试依赖 Playwright Chromium。可在首次运行前执行 `npx playwright-core install chromium`。测试使用单独的浏览器上下文与调试构建，不会修改正常游玩的存档。性能测试使用 `node perf.mjs`。游戏原生音效由 Web Audio 合成。执行 `npm run build` 后可用 `npm run test:offline` 检查断网运行。仓库中的人物网格和纹理已处理完毕，无需重新下载原始素材包。

## 许可

原创代码按 [MIT + NO CLAUDE（MITNC-1.0）](LICENSE) 公开，适用该许可的用户可以免费使用。该许可包含对特定主体的排除条款，属于源码可用许可，不属于 OSI 认可的开放源代码许可。第三方代码和素材按各自的许可使用。详见 [第三方声明](THIRD_PARTY.md)。

## 素材与许可

- 3D 引擎采用 [Three.js](https://github.com/mrdoob/three.js)，图标采用 [Lucide](https://lucide.dev/)。
- 天空、路面、铺石和树皮取自 Poly Haven 的 [Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)、[Asphalt 02](https://polyhaven.com/a/asphalt_02)、[Pavement 02](https://polyhaven.com/a/pavement_02) 和 [Bark Brown 02](https://polyhaven.com/a/bark_brown_02)，采用 [CC0](https://polyhaven.com/license)。
- 树叶与草地贴图来自 [EZ-Tree](https://github.com/dgreenheck/ez-tree)。相关第三方许可随网页内嵌。
- 近景人物采用 [MakeHuman MPFB 的 HM08 基础网格与成年人物形变数据](https://github.com/makehumancommunity/mpfb2/tree/master/src/mpfb/data)，头发、皮肤、眉毛、衣物与鞋履来自 [MakeHuman 系统资源包](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)，采用 [CC0](https://static.makehumancommunity.org/about/license.html)。已重新适配实时动画和游戏骨架。
- 建筑、街景与路面也使用了 Poly Haven 的 [Pavement 04](https://polyhaven.com/a/pavement_04)、[Grey Tiles](https://polyhaven.com/a/grey_tiles)、[Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007)、[Exterior Wall Cladding 03](https://polyhaven.com/a/exterior_wall_cladding_03)、[Dark Wooden Planks](https://polyhaven.com/a/dark_wooden_planks)、[Wood Table 001](https://polyhaven.com/a/wood_table_001) 和 [Urban Street 01](https://polyhaven.com/a/urban_street_01)。
- 场景设计参考成都的[银杏街道和公园茶座](https://mobile.chengdu.cn/show/id/68d13bb75729515cc6988d5e)与[锦江沿岸](https://news.chengdu.cn/2025/0723/2492388.shtml?phone=yes)。


