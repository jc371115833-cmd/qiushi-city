# 正大门、校园中轴与围墙

[地图校核索引](../README.md) · [修改地图](../../how-to/modify-map.md) · [复查机位与路线](../../how-to/testing.md#地图和建模)

从东侧正门面向图书馆看，右手为运动场和生活区。单位米，正门附近为场景原点。轴线向前依次可见校庆倒计时、近门草坪、求是大草坪、[毛主席像](https://www.openstreetmap.org/way/681615266)、[碧玉池](https://www.openstreetmap.org/way/529027100)、[竺可桢像](https://www.openstreetmap.org/node/14144103785)与图书馆。毛主席像、碧玉池与竺可桢像距门的纵向投影分别约 278、380、449 米。地标与取景编号按[校核索引](../README.md#坐标与编号)区分。

[校界轮廓](https://www.openstreetmap.org/way/28907128)包含石虎山路旁的附属地块。游戏围墙沿连续教学生活区和山路内侧铺设，保留正大门、小桥门、新桥门、南门、北门、[西门](https://www.openstreetmap.org/node/5356012214)与[求是小路入口](https://www.openstreetmap.org/node/5122377022)。这里的开口用于游戏通行，不代表现实的开放时间或车辆权限。沿坡地墙线、屋顶高度、楼前广场和树位存在估算。其他校门和山脊步道见[校门与外沿](gates.md)。老和山采用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 地形，局部顺接游戏路面。

## 从玉古路进正门

**2026-12-31　正大门（地标 0）**　站在报告树与校门之间面向西。对照[正面近景](https://youimg1.c-ctrip.com/target/0106z120009db0c7bB8CB_W_10000_1200.jpg?proc=autoorient)、[正面全景](https://n.sinaimg.cn/sinacn10015/775/w1905h1270/20191126/8388-iixntzz2853819.jpg)与[斜仰视](https://youimg1.c-ctrip.com/target/100e0w000000kcdmbD0DE.jpg)，可见左柱门牌路名在号码上方，右柱铜匾上方有弧排校名。地址与邮编核对[浙江大学电镜中心联系方式](https://cem.zju.edu.cn/lxwm/list.htm)。原先从正面判断楣下只有两排灯，斜看能看到前后错列，游戏按三排分别布置 5、4、5 盏。石材分缝、灯数、间距和亮度按照片比例与游戏昼夜估算。近景未标拍摄日期，部分照片柱前没有盆栽，游戏保留苏铁和花盆。盆栽品种、饰带和配花均为美术推断。

- [2025 年 9 月的正面照片](https://commons.wikimedia.org/wiki/File:西湖_浙江大学玉泉校区东二门.jpg)、[斜前方视角](https://pic5.40017.cn/i/ori/T4XN4dlpSw_680x_02.jpg)、[2013 年校内回望](https://commons.wikimedia.org/wiki/File:Yuquan_campus_81.JPG)用于校正前后立柱、两端浮雕和门扇。图案为观察后手工描摹。正门外报告树以 [OSM 节点](https://www.openstreetmap.org/node/14144012858)定位，形态参考[补种报道](https://tidenews.com.cn/video_detail.html?id=3027457)，不同拍摄时间外观会有差别。
- [路口卫星图](https://www.google.com/maps/@30.2635144,120.1210543,20.82z/data=!3m1!1e3)可见广场、两块花坛、南北侧车道和三处过街线。红色花箱根据 2025 年照片沿路缘布置，单元数量、闸机尺寸与灯位为估算。游戏中间铁门会自动打开，方便从初始位置直行。复拍用 `node areas/yuquan/tools/scenery.mjs entOblique entReturn entDark entDrive entCross --people`。测试逐条走过人行闸机，并检查车道和花箱。
- 正门近景复拍用 `node areas/yuquan/tools/scenery.mjs entFace entLight entCeiling entNumber entBadge entCycad --people`。固定镜头不检查树枝，正面机位设在树池西侧。桌面键盘和模拟横屏触控均从出生点走过中门，快旅 148 后能对准摄影 33。未改碰撞、路网、快旅或摄影点，未在真机复查。玉泉进入页使用[独立场景概念图](../../reference/assets.md#随游戏使用的资源)。林小满等角色、信件和社团路线为游戏剧情。

## 正大门内的建校 130 周年倒计时

2026-12-27 校核。以[浙大校旗传递报道](https://m.thepaper.cn/newsDetail_forward_33221614)里「玉泉」与「西溪」两段之间的合影定位。图中牌前是沥青路面，圆形银灰花坛后有双道护绳、草坪和两侧带挂旗的多头路灯。对照[近门草坪轮廓](https://www.openstreetmap.org/way/529027101)和[卫星俯视](https://www.arcgis.com/apps/mapviewer/index.html?center=120.12048,30.2637&level=19&basemap=satellite)，将花坛置于门内横向车道西侧、第一块草坪东缘，面朝进校方向。游戏中距校门原点约 27 米。横路、两侧步道保持通行，行人从北侧绕过花坛。

[学校揭牌近照](https://www.zju.edu.cn/english/2026/0601/c75270a3176910/page.psp)用于观察金色弧面、顶部鹰形、左侧球形杆架、红色包边、日期与底部题字。[校庆第一号公告](https://m.thepaper.cn/newsDetail_forward_33210319)明确日期为 2027 年 5 月 21 日。按设备时间换算北京时间的自然日，游戏时钟不干预。当天显示「校庆日」，之后保留「130 周年」作为游戏纪念。

- 牌高约 2.2 米、花坛直径约 2.76 米，用合影人物和揭牌照片估算。平面位置、厚度、背面、配花、挂旗小字、灯效、护桩和树位未经实测。花灯的挂旗借用校庆主题文字。护绳是柔性装饰，护桩、牌体和花坛分别有碰撞。
- 地标 148 快旅到牌前，摄影 33 对准装置。

[校庆装置的位置与自然日](../../../game/areas/yuquan/src/world/scenery/anniversary.ts)共用同一基准，快旅点向一侧留出人物宽度，摄影机位独立对焦。[造型与屏幕](../../../game/areas/yuquan/src/art/landscape/countdown.ts)和[花坛与灯具](../../../game/areas/yuquan/src/art/landscape/clockGarden.ts)挂在正门组内。屏幕在日期切换后更新贴图。对照 `node areas/yuquan/tools/scenery.mjs relayLawn clockFace clockInside clockRain clockAxis clockClose clockLeft clockBack clockLight clockDusk clockOver --people`。

## 教十一前的求是书院界碑（2026-12-28）

从正门向西看，右侧教十一、左侧教十二。两栋楼的分翼、标高、快旅和教十一侧门见[教十一与教十二](research.md#正门内的教十一与教十二2026-12-28)。

- [校方正面照片](https://m.thepaper.cn/newsDetail_forward_18100140)可见深灰斜碑、白色竖字和前低后高的红色支座。[浙江日报](https://zjrb.zjol.com.cn/html/2012-05/18/content_1516155.htm?div=0)说明旧址和教十一前的迁置区域。[玉泉前后对照图文](https://kknews.cc/zh-my/travel/xm53erg.html)记载了 1992 年的迁置时间。程序生成石面和字迹，右侧说明为史实摘要。
- [浙江大学 2023 年植树节图文](https://m.thepaper.cn/newsDetail_forward_22264846)给出碑前古樟 010631200004 的树高 20 米、冠幅 18 米、胸径 85.35 厘米。沿照片中车道、人行道、树根和碑座的相对关系调整了北侧步道与绿地。单株坐标、碑面方位与尺寸、灰色条石、地灯和两株伴生樟树仍是推算。快旅 48 保留“近似位置”提示。
- 在 [gardens.ts](../../../game/areas/yuquan/src/world/scenery/gardens.ts) 维护路面、碑面倾角、分段碰撞与树木尺寸，[academyStone.ts](../../../game/areas/yuquan/src/art/landscape/academyStone.ts) 负责石材与字面。用 `node --import tsx --test areas/yuquan/tests/academy.test.ts` 检查步行、斜面与三档树冠，`node areas/yuquan/tools/arrivals.mjs 48` 看玩家会不会挡碑。复拍用 `node areas/yuquan/tools/scenery.mjs academy tabletClose tabletNight treeArch treeStone treeSouth --people`。

## 大草坪与旗台

- [浙大本科生院的玉泉印记](https://ugrs.zju.edu.cn/81370/list5.htm)、[1982 届毕业礼物报道](https://zjnews.zjol.com.cn/zjnews/201706/t20170604_4163712.shtml)以及[升旗现场](https://mse.zju.edu.cn/2022/0509/c50924a2530753/page.htm)可以相互印证旗台在大草坪靠近正门的一端。对照[碑座照片](https://commons.wikimedia.org/wiki/File:玉泉校区草坪祖国万岁碑.jpg)调整“祖国万岁”朝向，面对题字可以看到远处的毛主席像。旗杆距门约 126 米，退距、杆高和铺地尺寸为估计。碑座小字按照片辨认，未核实字迹。旗面按布料分段计算风吹弯曲。
- [草坪旁步道照片](https://commons.wikimedia.org/wiki/File:Yuquan_campus_79.JPG)呈现树池、低分杈树形、靠楼侧纵向停车和路面。参照升旗照片重排两段路上的老樟与花篱。树位、路灯、停车数量和花篱边界为推算，车种与涂装为游戏选择。复拍用 `node areas/yuquan/tools/scenery.mjs flagStone flagGate flagWide flagStreet flagSouth flagApproach --people`。
- [东端附近上空](https://www.google.com/maps/@30.263981,120.119691,115m/data=!3m1!1e3)可见教十一、教十二的端翼，树冠遮住部分路面，具体花坛边界依正反照片估算。地点 113「祖国万岁 · 国旗台」落在题字一侧，杆身也有单独的飞行碰撞。

## 毛主席像前平台

- [广场卫星图](https://www.google.com/maps/@30.264478,120.118029,115m/data=!3m1!1e3)、[2017 年 3 月侧视图](https://commons.wikimedia.org/wiki/File:Statue_of_Mao_Zedong_Yuquan_Campus_and_graduted_students_2017-03-28.jpg)和[2018 年 2 月正视图](https://commons.wikimedia.org/wiki/File:20180217_Hangzhou_Wiki_Science_Competition_Murillo_Morales_03.jpg)用于复核两段台阶、广场边界、台面分块、花箱和修剪绿篱。地点 27、取景 6，雕像底面保留原有地物坐标。按可辨的台阶前缘做下段七级、左右上段各六级，台宽约 33.5 米，后缘补了一段绿篱提示落差。具体级数、材质和尺寸待现场复核。
- 参照[大草坪西望，2010 年](https://commons.wikimedia.org/wiki/File:Yuquan_campus_4.jpg)和[图书馆正面](https://commons.wikimedia.org/wiki/File:Yuquan_campus_18.jpg)调整两侧树高。楼座与基座保留水平台地，路面从正门向图书馆逐渐上升。长焦看见的图书馆屋顶和窗带仍会与实拍有差异。复拍用 `node areas/yuquan/tools/scenery.mjs lawnLens flagStone platform platformLeft platformSteps platformRear platformAerial --people`。实走中间路线停在第一层，左右可以登上第二层。

## 碧玉池

2026-12-28 核对。地点 28，取景 7。站在正门一侧朝图书馆看。

- 池心和浅水底保留 [OSM way 529027100](https://www.openstreetmap.org/way/529027100) 的 19 个测点。地图仍按原轮廓填色，石沿和水线依各点到中心的距离拟合成圆。快旅在池前，约向前走三米能许愿。
- 依据[浙江大学图书馆玉泉分馆](https://libweb.zju.edu.cn/56683/list.htm)的[正面照](https://libweb.zju.edu.cn/_upload/article/images/5f/0d/838daba34ee2b84454cc2badbb85/b13e067f-34fc-4f98-900c-5569dc6ef6ff.jpg)和[浙江大学继续教育学院配图](https://www.zjucce.zju.edu.cn/res/cb3d130c26b44e77af0c643bb63e562c.jpg)对照卷纹石座、两层石盘、顶饰、花钵、短灯、池后绿篱和左侧斜松。两图的拍摄日期未确认。按馆舍柱距、屋顶轮廓与水线推估，池径约 18 米，石雕顶端距地约 3.4 米，下盘直径约 1.9 米。花木位置、材质、石雕背面与花纹数量仍待现场校核。
- 常态为静水。浅水深约 20 厘米、24 个喷口、36 秒许愿、水柱起跳和夜间效果都是游戏设计。模型和碰撞共用[池体数据](../../../game/areas/yuquan/src/world/scenery/jadePond.ts)，池沿、两层石盘和池底分别判定落脚高度。
- 运行 `node areas/yuquan/tools/scenery.mjs jadeLibrary jadeSunset jadeStone jadeBowl jadeOverhead jadePlatform jadeJets jadeRain jadeNight jadeMobile --people` 对照。用 `npm run test:browser -- jade` 复查跳入水中、许愿起飞与纸翼落地。

## 图书馆前草坪

2026-12-28 核对。竺可桢像为地点 25、取景 8。尺寸依据、机位与推测项见[分馆外观与两座雕塑](halls.md#玉泉分馆外观与两座雕塑)。

- [校方尺寸说明](https://www.zju.edu.cn/2016/1209/c32811a1515607/pagem.htm)和[后勤三维扫描报道](https://zulg.zju.edu.cn/info/1021/4050.htm)都记载竺可桢铜像高 3.2 米。游戏以此为比例依据，未取得校方的扫描模型。按[早期正面照](https://commons.wikimedia.org/wiki/File:Yuquan_campus_18.jpg)、[2016 年图书馆全景](https://commons.wikimedia.org/wiki/File:16-03-31_Library_Building_Hanghzhou_University.jpg)和[125 周年图集](https://www.thepaper.cn/newsDetail_forward_18656595)对照图书馆的窗带、矮台座、三道浅阶、方铺石和花盆。背后的绿篱取较新照片修剪平齐的样式。台座和景观尺度由画面估算，铭牌文字和夜灯效果为近似。
- 复拍用 `node areas/yuquan/tools/scenery.mjs libCompare libLawn libStep libOver libDusk --people`。`areas/yuquan/tests/survey.test.ts` 从地标落点走至台座，检查地坪和三道阶面高度。

补充参考有[校园设计史](https://www.zju.edu.cn/2022/0408/c66108a2514991/pagem.htm)、[校门实景](https://you.ctrip.com/sight/hangzhou14/5137791.html)和[图书馆前照片](https://www.zju.edu.cn/2016/1209/c32811a1515607/page.htm)。
