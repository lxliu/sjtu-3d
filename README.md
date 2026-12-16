# 思源漫游 · 上海交通大学闵行校区 V3

默认出生在东川路 800 号思源门。按 **R 或 1 思源门 / 2 下院 / 3 中院 / 4 上院 / 5 包图** 快速定位。可沿思源湖东岸连续步行到三院，也可走二层外廊。找连廊时，从下院门牌下穿过过厅，朝湖一侧转向北楼南外廊，在折返梯上二楼，沿外廊往东接向南的连廊，经中院走到上院。室内教室不开放。

浏览器直接打开的第三人称漫游，**没有构建步骤**。克隆后在仓库根目录起任意静态文件服务器即可：

```sh
python3 -m http.server 8080   # 或 npm run serve
```

然后访问 <http://localhost:8080/>。也可以用 GitHub Pages 托管：Settings → Pages → Source 选 *Deploy from a branch* → 分支 `main`、目录 `/`，仓库根就是站点根，`.nojekyll` 已就位，首次发布需要一两分钟。

必须经 HTTP 访问；直接双击 `index.html`（`file://`）会被浏览器的模块和 fetch 安全策略拦住。原始场景截图拼图见 [preview.jpg](preview.jpg)。

每次发布前只需更新 `index.html` 中的 `const release`（例如 `20261215-2`）。此版本只更新游戏代码、CSS 和 JSON。模型按文件、贴图按组单独使用 `assets.js` 的 `versions`；替换人物模型时同步更新 `assets.js` 的 `total` 字节数。引擎、图标和启动背景单独在 `index.html` 维护版本。首屏进度统计人物 GLB 文件字节数，不代表全站流量。思源门和人物一起准备，包图和三座教学楼在首帧后加载，加载失败可重新选择地点重试。新增模块或 JSON 时同步登记到 import map 的列表。新版本在浏览器取得新版 `index.html` 后生效，已打开的页面需要刷新。

页面用原生 ES 模块加载，`index.html` 里的 import map 把 `three` 与 `three/addons/` 指向 `vendor/three/`。那里是 three.js 0.187 的 `three.module.js`、`three.core.js` 及 `GLTFLoader`、`Reflector`、两个工具模块的未压缩副本（约 2.3MB，MIT，授权声明保留在 `vendor/three/LICENSE`）。不打包的代价是首屏多下载约 300KB gzip，换来改完 `*.js` 刷新即可生效。升级 three 时从 `node_modules/three` 重新拷贝这 6 个文件即可，`node_modules` 本身不是运行依赖。

手机：点击「开始漫游」即可竖屏或横屏游玩，随时可旋转手机，不锁定方向。左半屏任意位置轻推走、推满跑；右侧滑动转视角、双指捏合缩放，右下箭头跳跃。右上菜单可回到思源门或传送到三座教学楼、包图，支持全屏的浏览器另有全屏开关。`node verify-mobile.mjs` 可用 Chrome 模拟多指操作（依赖同 `verify.mjs`），不代替真机测试。

右上角按钮显示 **实测帧率 / 帧率上限**，点击或按 **F** 在 30、60 之间即时切换。首次使用电脑默认 60、手机默认 30，选择保存在当前浏览器的本地存储。锁定鼠标时可直接按 F。上限仅控制渲染调度，物理使用经过的时间分步计算。实际帧率由设备性能和浏览器调度决定。

性能诊断：打开 <http://localhost:8080/?stats>，观察同一视角下前 60 秒内的最低秒均 FPS 和最长帧间隔。面板也显示渲染缓冲尺寸、纹理数量和最近一帧所有通道的绘制调用及三角形数。切换帧率或切换页面可见性会重置统计。统计的是游戏提交的帧，不等同于显示器最终呈现帧数或 GPU 耗时。

WASD 移动、按住 Shift 或鼠标左键跑（左键拖动仍可转向）、空格跳（按住跳得更高）、跳向可够到的台沿自动翻上；点击锁定鼠标，Esc 解锁，滚轮调距离，R 复位，H 切换界面。按键或点击后开启合成环境声。无计分、无 NPC，不开放室内。可从正门往西沿湖走，绕过西侧楼梯间，经北停车区、东北斜角、东侧架空连廊回到前广场。

## 还原依据与限制

- [上海交通大学校园电子地图](https://map.sjtu.edu.cn/) → 闵行 → 三维，图层 `sjtu:mh2023011501`。WMS 声明为 ImagePyramid，读取的是有透视的航拍影像，而非可编辑的三维网格。[本地参考裁片](tmp/official.png)用于核对层层退台、三处西端凸出体、架空连接、入口柱列、广场折线、树群和停车区。下载入口另指向交大云盘，本项目未取得校方原始 BIM 或点云。
- [奥默默工作室改造项目](https://www.gooood.cn/reconstruction-of-bao-yugang-library-of-jiaotong-university-china-by-oumoumou-studio.htm)，图 061、062、063、064、066 等平面和 001、003 外部摄影。按平面图手工提取楼层折角，用 OSM 外轮廓估算比例。另参考[交大新闻网入口照片](https://news.sjtu.edu.cn/resource/upload/202201/20220107_142340_117.jpg)及[入口近景](https://news.sjtu.edu.cn/resource/upload/202104/20210408_122858_169.PNG)。
- [思源湖改造后航拍](https://p8.itc.cn/q_70/images03/20230408/550527dc30c34374bb4828b9dccdfa69.jpeg)与[2023 年景观报道](https://www.sohu.com/a/664332421_121118946)用于校核亲水平台、沿岸林带、雕塑、喷泉及小岛的相对位置。
- 湖岸底图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL](https://opendatacommons.org/licenses/odbl/1-0/)。`lake.json` 是约米制投影的思源湖折线，原点 121.42°E、31.024°N，向东、向南为正。`world.js` 平移并按馆前轴线旋转约 6.3°，亲水台阶段按航拍重新构线。`library.py` 以入口轴线为局部坐标基准。
- 航拍存在遮挡，平面图不能给出完整立面。北面门窗、管线、西侧楼梯细节、层高、台阶高差、树种和单株位置、雕塑及周边建筑为推断造型与简化表达。不是工程测绘或逐砖复原；初夏上午是美术设定，不是天文光照计算。参考图片不打包到客户端。

## 三院的依据与精度

- [交大电子地图](https://map.sjtu.edu.cn/) 闵行三维图层[原始局部裁片](tmp/courts.png)用于校对错层体块、连廊走向和院间绿地。结合 OSM 的 Upper Hall、Middle Hall、Lower Hall 外轮廓及南洋南路、思源西路和服务道路，手工调整为可通行的建筑体。下院和中院依据资料有相似的 λ 形布局，共用构件；上院为更长的 μ 形布局，南端有八角形建筑。
- [《μ、λ、λ！听说，这是交大人才知道的“秘密”？》](https://www.sohu.com/a/255195171_407267) 的建筑说明和照片用于判断南外廊、架空过厅、白色方格隔断、外挑弧形平台及双跑楼梯。该文为 2018 年资料，航拍层标识为 2023 年，未获得近期四面立面测绘。门窗、设备、楼梯数量、入口落差、二层连接开口、植栽和停车位按资料推断和游戏通行需求处理；不等同于校园最新竣工模型，不能用于现实导航。
- [Poly Haven](https://polyhaven.com/license) CC0：`asphalt_02`、`concrete_pavement`、`brick_floor_02`、`grass_ground`、`bark_willow`、`chinese_cedar_bark`。颜色、法线、AO 和粗糙度图已本地化为 WebP，红砖分缝另行合成。`ambient.webp` 是基于模型投影的近地遮蔽，不是整楼光照烘焙。`district.js` 载入三份 GLB，运行时对各院和构件按距离分级显示，并非只在靠近时下载。

## 资产与开发

`boy.blend`、`library.blend`、`halls.blend` 为 Blender 源文件；对应 `boy.py`、`library.py`、`halls.py` 可从头生成模型，写入 `public/*.glb` 和建筑碰撞文件 `library.json`、`halls.json`。重跑脚本会覆盖同名 Blender 文件，请先保留手动编辑版本。男孩骨架蒙皮在 Blender，实时姿势和动作混合在 `main.js`，无预烘焙动作片段。广场、植物、道路、水体、程序材质和环境设施由 `campus.js`、`garden.js`、`world.js` 生成，不在建筑 `.blend` 文件中。

```sh
mkdir -p tmp
export TMPDIR="$PWD/tmp"
/Applications/Blender.app/Contents/MacOS/Blender -b -P library.py
/Applications/Blender.app/Contents/MacOS/Blender -b -P boy.py
/Applications/Blender.app/Contents/MacOS/Blender -b -P halls.py
```

### 思源门至思源湖南岸

按 **1** 从东川路 800 号同侧人行道出发，穿过校门桥，直行至菁菁堂广场。向左可走到菁菁堂台阶；沿中轴绕过花坛，站到中国地图上可拉远镜头俯瞰。旗杆北侧穿过树带是《雄鹰展翅》。绕到湖东岸即可回到包图。东川路车道、菁菁堂室内和老行政楼不开放。

- `south.js` 以雄鹰基座为原点，沿旗杆和校门斜向校准，接入已有湖岸。参考[校园电子地图](https://map.sjtu.edu.cn/)闵行三维图层、OpenStreetMap 的国旗杆、鹰、中国地图轮廓、菁菁堂及东新河位置。仅加载小型脚本和两张 WebP，未打包航拍和摄影参考。替换两张贴图时更新 `south.js` 的 URL 版本。
- [思源门校史](https://news.sjtu.edu.cn/hlxy/20190221/96079.html)、[菁菁堂大修工程](https://jjc.sjtu.edu.cn/info/1043/1296.htm)、[校报对雕塑及仰思坪的介绍](https://news.sjtu.edu.cn/jdyw/20180404/8530.html)、[思源湖景观照片](https://qyjt.sjtu.edu.cn/Data/View/472)、[升旗仪式现场](https://news.sjtu.edu.cn/jdyw/20251003/214969.html)用于核对结构、比例及视线。校徽来自[交大官网](https://www.sjtu.edu.cn/resource/assets/img/svg/Min-logo-pic.svg)。鹰翼、台基、桥拱曲线、门房、植栽、铺装高差根据照片推断，不是扫描或施工图模型。
- 彩石拼地图采用[DataV 省级轮廓](https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json)投影生成，配色和拼缝为美术近似，并非现场逐块拓印或标准地图。

测试：起好静态服务器后，`npm install --prefix tmp playwright-core --cache tmp/npm`，执行 `TMPDIR="$PWD/tmp" node verify.mjs http://localhost:8080/`。脚本在 Chrome 中通过同一运动控制器走完 11 个连续路点、检查正门台阶、跳跃、攀边和湖岸边界，再检查三院过厅、沿湖 16 个路点、折返梯及二层连廊 21 个路点，再从东川路连续走到包图入口、从广场登菁菁堂、穿过两侧步行通道并验证河岸边界，最后在 1440×900 下对十个机位各取 60 帧采样。URL 加 `?inspect` 会暴露 `window.view` 供测试脚本驱动，线上同样可用，仅用于调试。本地参考和测试日志放在 `tmp/`，运行时不依赖该目录。
