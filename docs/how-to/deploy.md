# 生成与交付试玩包

[项目文档](../README.md) · [测试与排障](testing.md) · [素材与署名](../reference/assets.md)

**已有 `求是之城-网页包.zip` 时，直接从第二节开始。** 这是静态单人游戏。服务器只需提供文件访问，玩家无需 Node.js、数据库或账户。相机、存档和成绩卡都在浏览器内处理。

## 1. 从源码生成

### 选择源码

构建使用当前目录里的源码，包含尚未提交的工作。交付前请在干净工作树中确认 `git status --short --branch`、`git rev-parse HEAD` 和 `git describe --tags --always --dirty`。记录标签、提交号、构建平台和成品校验值。

从[版本记录](../../CHANGELOG.md)选取标签。以下命令在新目录检出固定的 [v1.2.0](https://github.com/jc371115833-cmd/qiushi-city/tree/v1.2.0)。已在目标版本的仓库中可跳过克隆。

```sh
git clone --branch v1.2.0 --single-branch https://github.com/jc371115833-cmd/qiushi-city.git qiushi-deploy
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
| `npm run release` | 先执行 `npm run package:local`，再实测禁网打开单文件、从子目录运行 ZIP、下载署名和地图、拍照、演出、存档恢复与异常加载 |

```text
release/
├── 求是之城-网页包.zip
├── 求是之城-双击游玩.html
└── SHA256SUMS.txt
```

网页包解压后用于站点，离线 HTML 可以在桌面浏览器直接打开。清单记录这两个文件的 SHA-256。GitHub 的 Download ZIP 仅含源码。打包命令只生成和测试本地文件。

### 核对成品

- 在 `release/` 目录中，Linux 执行 `sha256sum -c SHA256SUMS.txt`。Windows PowerShell 执行 `Get-FileHash -Algorithm SHA256 -LiteralPath '求是之城-网页包.zip','求是之城-双击游玩.html'`，逐项与 `Get-Content -Encoding utf8 SHA256SUMS.txt` 比对，忽略摘要大小写。
- 再次打包会更新通过校验的上一套产物。要保留旧版，请先将整套文件复制到独立版本目录。遇到同名文件缺失、被改动或指向符号链接时，脚本会中止。请先核实并备份原文件，移开冲突项后重建。
- 若发布测试失败或打包中断，保留线上版本。清单只能检查文件内容是否一致。交付前还需确认 `npm run release` 正常退出。

## 2. 准备站点

解压网页包，将以下内容作为一个整体放在站点根目录或任意子目录。保留大小写、文件名、层级和署名。服务器从目录返回 `index.html`。

```text
index.html
assets/
YUQUAN.txt
yuquan-osm-odbl.json
```

- **路径**　资源通过相对路径加载。假设放在 `/yuquan/`，分享目录末尾带斜杠的地址，或使用 `/yuquan/index.html`。访问 `/yuquan` 时让服务器重定向到 `/yuquan/`。
- **类型**　`.js` 使用 `text/javascript` 或 `application/javascript`，`.css` 使用 `text/css`。保留 `.webp`、`.mp3`、`.woff2`、`.ttf` 的正常媒体类型。资源缺失时返回 404，避免把 HTML 当作脚本。
- **缓存**　入口 HTML 每次重新验证。`assets/` 里带内容哈希的资源可以长期缓存，建议打开文本压缩。`YUQUAN.txt` 和地图数据随版本刷新。
- **边界**　仅发布包内文件。仓库、`.git/`、依赖、原始资料和测试日志留在开发机上。开发服务器和 `npm run preview` 只用于本机检查。

## 3. 访问和验收

1. 在无痕窗口打开分享地址。标题应为「GTA：求是之城」，设置中的「制作与来源」和 `YUQUAN.txt` 应显示相同版本。
2. 骑车进校，地图搜「校庆」拍一张照片并下载。开启一项委托，中途离开，回到标题再进校，确认仍可骑车。用普通窗口换一次衣服，刷新检查保留情况。
3. 去永谦尝试听一段演出并退出，检查声音停止。手机竖着打开，点默认入口确认游戏横向显示。试摇杆、相机、手册和暂停，回标题后点「竖屏玩」再走一次。
4. 检查网络面板是否有脚本、字体或音频错误。确认地图数据和署名文件可以下载。记录版本、验收结果与浏览器。

## 4. 更新与回退

先在新目录解压和测试，确认通过再切换站点目录。若只能覆盖更新，先上传资源，最后替换入口，保留上一版资源到旧页面不再使用。若新版本异常，切回上一个完整目录并让浏览器重新获取入口。不要只换一个 JS 文件。

进度存在当前浏览器。域名、端口或协议变化可能使玩家看不到旧档。保持相同站点来源、保留旧版本包和原存档，不要求玩家清除站点数据。服务端从未保存玩家的游戏进度。回退后重测拍照、委托、换装和刷新。

| 现象 | 先排查 |
| --- | --- |
| 双击解压后的入口停住 | 浏览器对本地模块有限制。使用双击版或通过 HTTP 访问网页版 |
| 提示游戏文件未载入 | 检查 `assets/` 是否一并上传、子目录末尾斜杠、脚本类型和缓存 |
| 提示需要 WebGL 2 | 开启硬件加速，关闭占用显存的页面，用支持 WebGL 2 的浏览器重试 |
| 仍是旧标题或旧模型 | 核对入口响应、代理缓存、`YUQUAN.txt` 版本和脚本哈希 |
| 有声音但很卡 | 在设置里切换「流畅」画质，关掉其他高负载页面，记录设备与出现问题的地点 |

## 可选的 Windows 校园网预览

当前脚本从 `release/求是之城-双击游玩.html` 读取游戏。打包后连接 ZJUWLAN 或 ZJUWLAN-Secure，再双击[校园网预览脚本](../../求是之城-启动校园网分享.cmd)。需要 Python 3。看到地址后保持窗口开启，按 Ctrl+C 停止。更换网络后需要重启。正常构建和静态部署无需此脚本。

脚本仅绑定匹配网卡的 `10.x` 地址和 `8765` 端口，只返回游戏单文件。预览使用 HTTP，没有访问口令，可连接到本机该端口的 `10.x` 设备都可能打开游戏。无线网隔离、防火墙或学校网络策略可能使同学无法连接。请遵守所在网络的使用规定。
