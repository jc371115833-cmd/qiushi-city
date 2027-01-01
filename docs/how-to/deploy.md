# 生成与交付试玩包

[项目文档](../README.md) · [测试与排障](testing.md) · [素材与署名](../reference/assets.md)

**已有 `求是之城-网页包.zip` 时，直接从第二节开始。** 这是静态单人游戏。服务器只需提供文件访问，玩家无需 Node.js、数据库或账户。相机、存档和成绩卡都在浏览器内处理。

## 1. 从源码生成

### 选择源码

构建使用当前目录里的源码，包含尚未提交的工作。交付前请在干净工作树中确认 `git status --short --branch`、`git rev-parse HEAD` 和 `git describe --tags --always --dirty`。记录标签、提交号、构建平台和成品校验值。

**交付当前工作区的版本时，直接从[构建和验收](#构建和验收)开始。** 要复现历史版本，按[版本记录](../../CHANGELOG.md)选择标签，在空目录克隆。下例使用含工坊的 `v4.4.0` 标签。标签之后的维护提交需要另行核对提交号。

```sh
git clone --branch v4.4.0 --single-branch https://github.com/jc371115833-cmd/qiushi-city.git qiushi-deploy
cd qiushi-deploy
git describe --tags --exact-match
git rev-parse HEAD
```

复现 [2026-12-28 的旧部署快照](https://github.com/jc371115833-cmd/qiushi-city/tree/v1.1.1%2Bdeploy.20261228) 时，将上面的标签换成 `v1.1.1+deploy.20261228`，并另选空目录。它指向 `8939b18bb518d68485887839570d96146d83add4`，包内显示 `1.1.1`。**旧快照会把两件成品写到仓库根目录，可能覆盖同名文件。** 下文的 `release/` 目录和校验清单从 v1.2.0 开始提供。

### 构建和验收

使用 Node.js 24，在选定版本的仓库根目录执行以下命令。浏览器验收需要 Chromium 或 Windows 已安装的 Edge。找不到浏览器时进入 `game/` 执行 `npx playwright install chromium` 后重试。

```sh
cd game
npm ci
npm run release
```

| 命令 | 输出与检查 |
| --- | --- |
| `npm run build` | 类型检查和网页构建，结果在 `game/dist/`。可用 `npm run preview` 本机预览 |
| `npm run package:local` | 执行 `npm run verify`，生成下列三份文件，不启动浏览器 |
| `npm run release` | 先执行 `npm run package:local` 和隐私检查，再实测禁网打开单文件、从子目录运行 ZIP、下载署名和地图、拍照、演出、存档恢复与异常加载 |

```text
release/
├── 求是之城-网页包.zip
├── 求是之城-双击游玩.html
└── SHA256SUMS.txt
```

网页包解压后用于站点，离线 HTML 可以在桌面浏览器直接打开。清单记录这两个文件的 SHA-256。打包时统一按路径排序并固定 ZIP 条目时间。跨机器比对前，先确认提交、锁文件和 `VITE_ANALYTICS`、`VITE_WORKSHOP_CDN` 设置一致。若网页包摘要不同，可先比较包内的 `SITE-SHA256.txt` 定位差异文件。GitHub 的 Download ZIP 仅含源码。打包命令只生成和测试本地文件。

### 核对成品

- 在 `release/` 目录中，Linux 执行 `sha256sum -c SHA256SUMS.txt`。Windows PowerShell 执行 `Get-FileHash -Algorithm SHA256 -LiteralPath '求是之城-网页包.zip','求是之城-双击游玩.html'`，逐项与 `Get-Content -Encoding utf8 SHA256SUMS.txt` 比对，忽略摘要大小写。
- 再次打包会更新通过校验的上一套产物。要保留旧版，请先将整套文件复制到独立版本目录。遇到同名文件缺失、被改动或指向符号链接时，脚本会中止。请先核实并备份原文件，移开冲突项后重建。
- 若发布测试失败或打包中断，保留线上版本。清单只能检查文件内容是否一致。交付前还需确认 `npm run release` 正常退出。

## 2. 准备站点

解压网页包，将以下内容作为一个整体放在站点根目录或任意子目录。保留大小写、文件名、层级和署名。服务器从目录返回 `index.html`。下方结构对应当前源码。v1.5.0 固定版只有玉泉和舟山，v1.3.0 及以前的网页包与双击游玩的单文件版仅含玉泉。

```text
index.html
zhoushan/index.html
xixi/index.html
huajiachi/index.html
zhijiang/index.html
yiwu/index.html
haining/index.html
workshop-sw.js
assets/
YUQUAN.txt
yuquan-osm-odbl.json
zhoushan-osm-odbl.json
xixi-osm-odbl.json
huajiachi-osm-odbl.json
zhijiang-osm-odbl.json
SITE-SHA256.txt
```

从 v1.5.0 开始，ZIP 内另有 `SITE-SHA256.txt`，列出除自身外的全部站点文件。解压至空目录后可在 Linux 执行 `sha256sum -c SITE-SHA256.txt`。对应的 Docker 构建还会重新枚举复制进去的文件并核对完整清单。旧版 ZIP 与旧版容器配置配套使用，避免混用。

- **路径**　资源通过相对路径加载。假设放在 `/yuquan/`，分享目录末尾带斜杠的地址，或使用 `/yuquan/index.html`。访问 `/yuquan` 时让服务器重定向到 `/yuquan/`。
- **类型**　`.js` 使用 `text/javascript` 或 `application/javascript`，`.css` 使用 `text/css`，`.glb` 使用 `model/gltf-binary`。保留 `.webp`、`.jpg`、`.png`、`.svg`、`.mp3`、`.woff2`、`.ttf` 的正常媒体类型。资源缺失时返回 404，避免把 HTML 当作脚本。
- **缓存**　入口 HTML 每次重新验证。`assets/` 里带内容哈希的资源可以长期缓存，建议打开文本和 GLB 压缩。工坊的 `workshop-sw.js` 与入口同级，保持重新验证，勿重定向到首页。按[工坊部署约定](workshop.md#接口与生命周期)用 HTTPS 或本机回环地址复查下载和缓存。`YUQUAN.txt`、`SITE-SHA256.txt` 和地图数据随版本刷新。
- **边界**　仅发布包内文件。仓库、`.git/`、依赖、原始资料和测试日志留在开发机上。开发服务器和 `npm run preview` 只用于本机检查。

## 3. 访问和验收

1. 在无痕窗口打开分享地址。标题应为「GTA：求是之城」，标题页的「制作与来源」和 `YUQUAN.txt` 应显示相同版本。
2. 骑车进校，地图搜「校庆」，选中并预览，确认角色仍在原位。开启导航，检查沿路箭头。到站按 P 变焦拍照，重拍并下载两种格式。按 J 开启一项委托，中途离开，回到标题再进校，确认仍可骑车。用普通窗口按 K 换装、捏脸，刷新后检查保留情况。
3. 去永谦尝试听一段演出并退出，检查声音停止。手机竖着打开，点默认入口确认游戏横向显示。骑单车试摇杆、加速和刹车，按住刹车时切到后台再回来，确认没有跳过一段路。试相机、手册和暂停，回标题后点「竖屏玩」再走一次。
4. 从标题页右上角点「切换校区」，选择舟山，确认同一标签页打开 `zhoushan/index.html`。按[舟山指南](../player/guide.md#舟山校区)从码头上艇并返岸，步行时跳跃，在南门通过小潮接取再放弃一次委托。切到图书馆检查台阶，按 M 选「找车」试驾跑车，按 2 切到驾驶舱。按 J 接「点亮灯塔」，检查入夜、六个黄圈、登塔和点灯。
5. 按 K 选择造型，按 Y 依次前往[西溪](../player/guide.md#西溪校区)和[华家池](../player/guide.md#华家池校区)，确认子目录也可直达。在两地各完成一站，换区后返回核对各自的手记进度，再回玉泉确认换装仍在。启用统计时核对各校区独立上报，委托中的划艇不重复计入自由计时。
6. 从[之江](../player/guide.md#之江校区)完成一站校时，前往[义乌](../player/guide.md#一带一路国际医学院)用英文领取护照并完成第一站。回之江确认手记仍指向下一站，再去义乌确认语言与印章都在。
7. 从英文义乌的旅行页选择[海宁](../player/guide.md#海宁国际校区)启尔桥，完成一站灯影。打开履历，转动一块景片并切换版本。换校后核对灯影分数和拼景方向。
8. 用新浏览器配置进入七校基础版，确认未主动安装时没有请求工坊专属模型或音效。在漫游时打开[工坊](workshop.md)，下载并启用一个人物，点「试穿」，再到「角色与穿搭」点「保存形象」。换校后检查同一角色能否使用。禁用后检查基础造型，再次启用后检查原选择。
9. 检查网络面板是否有脚本、模型、贴图、字体或音频错误。确认地图数据和署名文件可以下载。记录版本、验收结果与浏览器。

## 4. 更新与回退

先在新目录解压和测试，确认通过再切换站点目录。若只能覆盖更新，先上传资源，最后替换入口，保留上一版资源到旧页面不再使用。保留每次发布的完整网页包。

**切回旧包之前先检查存档。** 进度存在玩家浏览器，服务器没有副本。域名、端口或协议变化可能使玩家看不到旧档。同源的旧包则可以改写新档。

1. 在独立的测试来源，用测试存档副本验证「新版保存 → 旧版游玩并保存 → 新版重读」。对照[各校存档和共享键](../reference/codebase.md#存档兼容)，核对捏脸、穿搭、履历、委托和拍照。
2. v2.0.0 至 v3.0.0 共用 `qiushi.profile.2`，但字段有变化。例如 v2.0.0、v2.1.0 的旧包不能保留 `portrait`，写回后再升级也不会自动还原捏脸。v2.0.0 会忽略 v2.1.0 新增的 `qiushi.last-area.1`，v1.6.0 只读取本校旧档。若旧版会丢字段，先把兼容读写修复带回旧版，或在当前版本修复后重新打包。
3. 验证通过后切回完整目录，让浏览器重新获取入口。保持原站点来源，保留旧包和存档，复测刷新与跨校。避免只换一个 JS 文件或要求玩家清除站点数据。

| 现象 | 先排查 |
| --- | --- |
| 双击解压后的入口停住 | 浏览器对本地模块有限制。使用双击版或通过 HTTP 访问网页版 |
| 提示游戏文件未载入 | 检查 `assets/` 是否一并上传、子目录末尾斜杠、脚本类型和缓存 |
| 基础游戏可用，工坊不能下载或换校后失效 | 检查 HTTPS 或本机回环环境、站点根目录的 `workshop-sw.js`、各入口的工坊清单与资源是否来自同一构建，确认浏览器允许站点存储 |
| 贴图退回纯色或字体变化 | 检查 WebP 和字体请求。网络恢复后重新载入即可，不用删除存档 |
| 提示画布或图形内存不足 | 关闭其他占用内存的标签页，在系统浏览器单独打开。记录设备、浏览器和出错步骤 |
| 提示需要 WebGL 2 | 开启硬件加速，关闭占用显存的页面，用支持 WebGL 2 的浏览器重试 |
| 仍是旧标题或旧模型 | 核对入口响应、代理缓存、`YUQUAN.txt` 版本和脚本哈希 |
| 有声音但很卡 | 在设置里切换「流畅」画质，关掉其他高负载页面，记录设备与出现问题的地点 |

## Docker 发布与回退

已有静态站点时可直接使用[网页版 ZIP](#2-准备站点)。下面介绍可选的容器发布流程，先在测试机验收，再把同一镜像交给源站。游戏源码和[部署模板](../../deploy/)优先取自同一已审核提交。复现 `v1.2.0` 等缺少 `deploy/` 的旧版时才另外取脚本，并记录两份提交号。

### 在测试机构建

准备 Linux amd64、Docker Engine 和支持 `up --wait` 的 Compose v2。将 [Dockerfile](../../deploy/Dockerfile)、[构建文件清单](../../deploy/.dockerignore)、[Nginx 配置](../../deploy/nginx.conf)、[Compose 配置](../../deploy/compose.yaml) 复制到仓库外的空目录。将[校验过的网页包](#核对成品)放在其中，命名为 `site.zip`。不要放入本机配置、证书或密钥。

在该目录执行。示例版本名和端口仅供本地测试，每次发布使用新标识。构建文件默认固定官方 Nginx Alpine 镜像的摘要。离线构建时先导入核实过的基础镜像，在 `docker build` 中加入 `--build-arg NGINX_IMAGE=本地镜像引用`。

```sh
export RELEASE_ID=demo-001 WEB_PORT=18081
unzip -q site.zip -d site
docker compose config --quiet
docker build --network=none -t "qiushi-city-web:$RELEASE_ID" .
docker compose up -d --wait --wait-timeout 75
curl -fsS "http://127.0.0.1:$WEB_PORT/healthz"
docker image inspect "qiushi-city-web:$RELEASE_ID" --format '{{.Id}}'
docker save -o image.tar "qiushi-city-web:$RELEASE_ID"
sha256sum image.tar
```

容器只绑定本机回环。用测试机浏览器或 SSH 本地转发进行[游玩验收](#3-访问和验收)。比较 ZIP 内文件，核对缺失脚本返回 404、音频分段请求返回 206。确认没有同名项目后，在隔离测试机执行 `docker compose down`、`docker load -i image.tar` 和 `docker compose up -d --wait`，核实镜像 ID 与游戏行为一致。

### 交付到源站

源站脚本适用于使用 systemd、Nginx `sites-available` 和 `sites-enabled` 的 Linux 主机，依赖 Bash、GNU coreutils、`flock`、`ss`、curl 与 Docker Compose。先核对主机身份、权限、磁盘、端口和同名服务。记录既有 `current` 指向并备份站点配置。仅由受信任的管理员操作，先审阅所有将以 root 运行的内容。

1. 在发布工作机创建**仓库之外的私有目录**，放入测试过的 `image.tar`、`compose.yaml`、[activate.sh](../../deploy/activate.sh) 和从[源站模板](../../deploy/origin.conf.example)生成的 `origin.conf`。将 `GAME_FQDN` 换成站点域名，`GATEWAY_IPV4` 换成网关的单个私网地址，`WEB_PORT` 换成源站空闲的回环端口。保留 LF 换行。发布脚本从 `proxy_pass` 读取该端口。
2. 在 PowerShell 7.2 以上版本使用[部署脚本](../../deploy/deploy.ps1)。下例在仓库根执行，变量由运维者在本机设置。`$commit` 为游戏源码完整提交号，`$imageId` 和 `$archiveHash` 分别取自上一步的 `docker image inspect` 和 `sha256sum`。`-WhatIf` 仅检查本地输入，不会连接服务器。核实 SSH 别名、预期主机名及已登记的主机密钥后，去掉该选项，在交互终端中执行。

```powershell
$server = @{ Target = $sshAlias; ExpectedHost = $linuxHost; InstallRoot = '/opt/qiushi-city' }
./deploy/deploy.ps1 @server -Domain $domain -ReleaseId $version -Revision $commit -ImageId $imageId -ImageHash $archiveHash -Bundle $bundle -WhatIf
```

脚本写入本地发布清单，经 SSH 传输固定文件，再用 sudo 在安装根目录下创建独立的 `releases/<版本>`。首次安装时生成游戏站点。后续更新发现站点配置变化会停止，需单独审核。容器、宿主机健康检查和标题核验通过后才切换 `current`。在源站用正确的 Host 头检查首页及 `/healthz`，检查容器日志。临时目录、机器清单和站点配置留在授权的运维环境。

### HTTPS 与恢复

- 在[网关模板](../../deploy/gateway.conf.example)的私有副本中替换全部 `GAME_FQDN` 和 `ORIGIN_IPV4`。先从网关带站点 Host 请求源站，确认标题与版本。单独启用 HTTP 段，核对 DNS 和证书验证目录后签发证书。按本机布局调整证书路径、缓存目录权限和 Nginx 语法。运行 `nginx -t`，通过后平滑加载，验证续期。
- 只为内容固定的哈希资源开启缓存。网关向源站请求未压缩内容，按浏览器需要压缩。用支持 gzip 的浏览器检查较大 GLB 的响应头是否含 `Content-Encoding: gzip`，再检查解压后的文件摘要、重复请求、媒体拖动及入口更新，最后从公网[验收](#3-访问和验收)。
- **升级失败**会尝试恢复原服务。若要退回保留的历史版本，用同一组 `$server` 参数运行[回退脚本](../../deploy/rollback.ps1) `./deploy/rollback.ps1 @server -ReleaseId $previousVersion -WhatIf`，复核后去掉 `-WhatIf`。回退允许当前站点离线，仍检查目标清单、镜像和配置。旧版本使用自身的激活脚本，先确认其支持该流程。回退后复测公网与存档。
- **首次发布失败**时没有上一版。先隔离公网路由，核对其他站点，再停用游戏站点并复查 Nginx。确认项目归属后，从本次发布目录设置 `RELEASE_ID` 和 `WEB_PORT`，用 `docker compose -p qiushi-city down` 撤下该项目。保留发布包、镜像、证书及诊断记录。

## Windows 本机运行

双击根目录的[求是之城-本机启动.cmd](../../求是之城-本机启动.cmd)。它只监听 `http://127.0.0.1:8765/`，无需连接校园网。启动后自动打开浏览器，保持窗口开启，按 Ctrl+C 停止。端口占用时会报错，其他设备不能通过网络访问。

安装 Node.js 24 并在 `game/` 下执行 `npm ci` 后，脚本优先启动当前源码，包含全部公开校区。若缺少 Node.js 或 Vite，脚本可用 Python 3 预览已有的 `release/求是之城-双击游玩.html`，此时只有玉泉，版本取决于上次打包。正常构建和静态部署无需此脚本。

## 私有游玩统计（可选）

普通静态站点不需要这一节。默认构建和离线单文件均不发送统计请求。仅在已有同源收集入口时才给网页包启用统计。玩家无需登录。

### 验证与构建

在仓库根目录执行。统计后台使用 Node.js 24 和独立的 Docker Compose 项目。

```sh
cd game
npm run test:analytics
npm run test:privacy
npm run analytics:labels
cd ../deploy/analytics
docker build -t qiushi-metrics:local .
```

- [名称表生成器](../../game/tools/analytics-labels.ts)从本次游戏源码生成 `deploy/analytics/labels.json`。不提交该文件。委托或地标有变更时，使用同一份源码重建统计镜像，保留旧地标编号和旧镜像。正式发布时把 `local` 换成唯一标签。
- [Compose](../../deploy/analytics/compose.yaml) 使用已验证的 Linux amd64 本地镜像，禁止运行时自动拉取。首次准备 `postgres:16-alpine` 和 `ghcr.io/umami-software/umami:3.5.1` 时核实镜像 ID 与 Compose 标签中的摘要前缀一致，再以文件中的名称打标。若上游镜像变更，从已有归档恢复，或在隔离项目重新验证后更新引用。
- 在测试站点确认收集和权限正确，再进入 `game/`，仅在本次进程设置 `VITE_ANALYTICS=1`，执行 `npm run release`。例如 Bash 运行 `VITE_ANALYTICS=1 npm run release`。PowerShell 可在新终端设置 `$env:VITE_ANALYTICS='1'` 后运行，完成后关闭该终端。不要把环境值写入公开仓库。

### 多校区升级顺序

**升级已启用统计的站点**　保留原 Umami 站点 ID、数据库、数据卷和密钥。v4.4.0 之前的[收集器](../../deploy/analytics/activity.mjs)不认识工坊事件。升级这些站点时，先按[统计部署步骤](#指标与隐私)更新收集器与名称表，验收后再切换统计网页包。已运行兼容收集器且名称表一致时可只换网页包。保留旧目录用于回退。

从玉泉出发，经过舟山、之江、义乌和海宁再回玉泉。每次确认出发都应结束当前一局，到达后分别计时。取消或存档失败时原局继续。打开工坊，检查匿名访问事件。退出统计后再换校、试穿，均不应有新上报。

**从四校及更早版本升级，或首次加入新校区**　先备份数据库、旧镜像和已发布的网页包。**先更新统计服务及名称表，再换开统计的网页包**。v1.4.0 起客户端上报 `area`，旧服务会拒绝带这个字段的事件。从 v1.4.0 更新至 v1.5.0 时重建名称表和统计镜像，确认舟山显示 18 个地点、4 项活动，保留已有编号。分别传送至遵义北楼和校医院，单次落点应只增加最近一处的到访。新服务兼容未填写校区的玉泉客户端，保留旧表，并将其他校区写入独立的 `region_*` 表。升级至本分支的七校区构建时，核对舟山 18 处地点、5 项活动，西溪 10 处地点、华家池 11 处地点，之江 32 处地点与 2 项活动，义乌 17 处地点、海宁 18 处地点。护照分数、语言、图版、信件和观鸟记录仅存本地。在隔离环境复测旧客户端、各校区入口和关闭统计。回退时先恢复旧网页包，待旧页面退出后再恢复旧服务，保留新表。未启用统计的站点直接替换静态包。

### 首次安装与更新

1. 仅新建空库时，在仓库外的私有目录放置 Compose 和[初始化脚本](../../deploy/analytics/bootstrap.sh)。用密码管理器生成高强度密码，仅将 bcrypt 哈希写到管理员可读的 `owner.hash`，成本系数 12，使用 `$2a$` 或 `$2b$` 格式。切勿把明文放入脚本或命令行。
2. 设置 `GAME_ORIGIN` 为完整的 HTTPS 来源，不带路径或末尾斜杠。本地测试可用 HTTP 回环地址。将 `ADMIN_HOST` 设为 SSH 客户端的本地入口，如 `127.0.0.1:18745`，`METRICS_TAG` 设为已构建的镜像标签。运行 `bash bootstrap.sh`，核对唯一账号为 `owner`。保护生成的 `.env`，移除临时哈希后执行 `docker compose up -d --wait`。
3. 按[源站示例](../../deploy/analytics/origin.conf.example)和[网关示例](../../deploy/analytics/gateway.conf.example)配置允许的地址。仅在游戏 HTTPS 站点增加精确匹配的 `POST /_qiushi`，在 http 块声明示例中的限流区。禁止缓存该请求。逐级检查 `nginx -t` 后平滑加载。不要转发管理端口、Umami 或数据库。
4. 更新前备份 PostgreSQL、活动库和密钥，先验证隔离恢复。SQLite 使用 WAL，运行中使用在线备份或 `VACUUM INTO`。复用原 Compose 项目名、数据卷和密钥，更新镜像标签后执行 `docker compose up -d --wait`，不要重跑初始化。要停用时，先切换普通静态包，再撤掉收集路由、停止统计容器，保留数据卷。

### 指标与隐私

校区报表的「完成活动次数」含自由划艇。以本地报表为准。工坊使用固定的 workshop_open、workshop_detail、workshop_start、workshop_success、workshop_error、workshop_enable、workshop_disable 和 workshop_uninstall 事件。只上报操作类型，不上报所选模块、昵称或配置，不写入原有游玩报表。发往 Umami 的请求最多同时 40 个，另有 400 个内存等待位。请求超时、进程重启或持续拥堵可能导致 Umami 少计。队列满时日志记录首条及每累计 100 条跳过总数，不记录玩家标识。此限制只影响转发，游戏与本地记账独立。

从本机执行 `ssh -N -L 127.0.0.1:18745:127.0.0.1:12004 <SSH主机别名>`，再访问 `http://127.0.0.1:18745/campus`。Umami 在同一地址的根路径。保持管理员名 `owner`，禁用公开分享。未登录访问 `/campus/data?days=1` 应返回 401，公网访问该路径应返回 404。测试环境还要核对[统计开关与中断](testing.md#统计与隐私)。

- [游戏客户端](../../game/platform/analytics.ts)用独立的随机浏览器标识，90 天到期。关闭统计会移除此标识。浏览器启用 DNT 或 GPC 时跳过上报。请求不携带存档、照片、学号、精确坐标或页面参数。
- [接收服务](../../deploy/analytics/server.mjs)只接受固定事件和已知活动、地标。按登记校区向内部 Umami 发送固定路径（玉泉 `/`、舟山 `/zhoushan/`、西溪 `/xixi/`、华家池 `/huajiachi/`、之江 `/zhijiang/`、义乌 `/yiwu/`、海宁 `/haining/`）及浏览器类型信息，不转发玩家 IP、Cookie 或登录头。Umami 数据独立管理，统计服务的清理任务不删除 PostgreSQL 数据。
- [游戏报表](../../deploy/analytics/activity.mjs)按北京时间统计，保留最近 90 天的活动记录。浏览量、开局人数和仍在游玩的人数分开计算。报表按校区区分任务与地点，同一浏览器访问多个校区时全站访客只计一次。地标每局计一次。前台约每 15 秒发一次心跳，50 秒无更新即离线。意外断网可能少计时长。次日留存按首次开局的第二个自然日再次开局计算，跨午夜的心跳不算新开局。跨设备或清除站点数据会影响去重。
