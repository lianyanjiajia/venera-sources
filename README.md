# Venera 漫画源仓库

自用及修复版漫画源合集，兼容 **Venera** / **Venera-Next** / **VeneraX** / **Venera Prime** 等支持 Venera JavaScript 扩展规范的阅读器。

---

## JSON 源仓库订阅链接

在客户端的「漫画源 → 漫画源列表 / 添加源仓库」中粘贴以下任意一个 `index.json` 地址即可订阅：

- **GitHub Raw（直连 / 代理）**：
  [https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/index.json](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/index.json)
  ```text
  https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/index.json
  ```

- **jsDelivr 镜像（国内加速）**：
  [https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/index.json](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/index.json)
  ```text
  https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/index.json
  ```

---

## 已收录漫画源

| 名称 | Key | 版本 | 源脚本（Raw / jsDelivr） | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| 紳士漫畫 | `wnacg` | `1.0.7` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/wnacg.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/wnacg.js) | 适配 `wnacglink.com` / `wnacglink.net` 自动刷新域名；支持 WebView 手动滑块登录、Cookie 登录及多域名 Cookie 同步 |
| nhentai | `nhentai` | `1.1.6` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/nhentai.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/nhentai.js) | 切换至官方 API v2；修复 WebView / Cookie / API Key 登录；支持同步官网账户 Tag 屏蔽并修复账户屏蔽导致 `Popular Now` 为空的问题 |
| Lanraragi | `lanraragi` | `1.2.8` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/lanraragi.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/lanraragi.js) | 探索页上下混排（「随机浏览」+「首页」无限下滑），修复搜索选项默认值导致 400 错误，绕过客户端缓存支持真随机刷新，查看更多带「换一批」与分页；网络收藏支持自定义分类 |
| ehentai | `ehentai` | `1.2.5` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/ehentai.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/ehentai.js) | E-Hentai / ExHentai 漫画源；探索保留 `eh latest`，分类含「AI精选」/ `Popular` / `Watched`，搜索修复 `f_cats=0` 并新增忽略账号过滤等高级搜索选项 |
| Picacg | `picacg` | `1.0.7` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/picacg.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/picacg.js) | 哔咔漫画；探索仅保留 `Picacg Latest`，随机推荐及日/周/月榜移至分类（支持换一批），含登录与图床修复 |
| 禁漫天堂 | `jm` | `1.9.4` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/jm.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/jm.js) | 禁漫天堂（基于 Venera-Next 活跃维护版 v1.9.4，含多线路/图床回退、每日签到及登录过期重登） |
| hitomi.la | `hitomi` | `1.1.4` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/hitomi.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/hitomi.js) | hitomi.la 漫画源，全站（探索、分类、排行、搜索、相关推荐）仅显示日语和中文作品，图片切换为 WebP 格式兼容各设备解码 |
| DLsite 同人(漫画/CG) | `dlsite` | `1.0.2` | [Raw](https://raw.githubusercontent.com/lianyanjiajia/venera-sources/main/dlsite.js) / [jsDelivr](https://cdn.jsdelivr.net/gh/lianyanjiajia/venera-sources@main/dlsite.js) | DLsite 男性向 18X 同人（漫画 MNG + CG ICG）；探索页按分区展示（最新漫画/CG + 排行榜，带查看更多），修复搜索选项默认值兼容性并支持官方试阅浏览，详情页提供去装饰纯标题/RJ号/社团/画师 Tag（长按复制可粘贴至全源聚合搜索） |

---

## 在 Venera-Next 中导入使用

### 方式一：订阅整库（推荐）
1. 打开 **Venera-Next** → 进入 **漫画源** 页面。
2. 打开源仓库列表设置，添加上方的 `index.json` 订阅地址并刷新。
3. 在列表中找到对应漫画源点击安装即可（如之前安装过同 `key` 的旧版源，建议先卸载旧版再装）。

### 方式二：单独导入脚本
- 复制表格中的 `wnacg.js` 链接，或下载后在漫画源管理页选择「从链接 / 本地文件导入」。

### 使用提示（紳士漫畫）
- **域名刷新**：默认使用当前可用主域名；若日后主域变更，进入该源的「设置 → 刷新域名列表」即可自动从最新地址发布页同步线路。
- **账号登录**：因站点启用了滑块验证，点击登录后会打开内置 WebView，手动输入账号密码并完成滑块验证即可自动捕获并同步 Cookie；若所在平台不方便使用 WebView，也可切换为 Cookie 登录模式粘贴浏览器 Cookie。

### 使用提示（nhentai）
- **WebView 登录（推荐）**：点击登录后会自动跳转到登录页并重定向至收藏页，按提示完成人机验证和登录即可自动捕获 `access_token`。
- **Cookie / Token / API Key 登录**：若 WebView 无法获取 Cookie，可切换 Cookie 登录，直接粘贴浏览器整段 `Cookie`、单独的 `access_token` 值，或在源设置中填写 `API Key`。
- **官网账户 Tag 屏蔽**：登录后默认自动同步官网账户的黑名单 Tag（可在源设置开关「启用官网账户 Tag 屏蔽」或点击「刷新账户屏蔽列表」手动同步），在探索、热门、搜索、分类、排行和相关推荐中自动隐藏匹配作品。

### 使用提示（Lanraragi）
- **上下混排探索页**：上方为「随机浏览」预览（刷新绕过客户端缓存、每次重新随机），下方为「首页」（按最新添加无限下滑加载）；两块都带「查看更多」按钮：
  - 点「随机浏览 → 查看更多」会进入整页随机浏览，顶部带 **换一批① / ② / ③ / 仅新漫画 / 仅未打标签** 等按钮可随时重抽；
  - 点「首页 → 查看更多」会进入独立列表页，支持在客户端分页模式下精准跳页。
- **搜索随机与数量设置**：搜索页排序选择「随机」可按关键词/标签随机抽看；在源设置「随机浏览每页数量」可调整单次拉取条数（默认 `20`，范围 `1–100`）。
- **网络收藏显示自定义分类**：Venera 只有在源处于「已登录」状态时才会显示「网络收藏」页。先在源设置填好服务器 `API`，再到账号页点登录（输入你的 `APIKEY`；若服务端未设密码可填 `none`）即可在网络收藏里看到并管理 LANraragi 的静态自定义分类（如 `fav1`），支持新建/删除分类及移入/移出漫画。

### 使用提示（ehentai）
- **探索与分类**：探索页仅保留 `eh latest`；`Popular`、`Watched` 已移至 **分类 → ehentai**，并新增 **「AI精选」**（自带 `f_cats=960&advsearch=1&f_sfl=on&f_sft=on`，自动绕过账号默认屏蔽的 `Misc` 分类、日语排除和 `AI` 标签隐藏；默认排除 `speechless`、16–120 页、4 星以上，顶部芯片可一键切换「日文精选」「日文漫画(comic标签)」「纯日文(排除中英)」「日文全部」和最低评分）。
- **搜索增强**：搜索时始终显式发送 `f_cats`（包括全选 10 个分类时的 `f_cats=0`），确保即使在账号设置中排除了某些分类，搜索页仍按勾选分类正常搜出结果；同时搜索选项新增「高级搜索」多选，支持一键勾选 **忽略账号语言屏蔽**（`f_sfl`）、**忽略账号标签屏蔽**（`f_sft`）、**忽略账号上传者屏蔽**（`f_sfu`）、**显示已删除画廊**（`f_sh`）与 **仅显示含种子画廊**（`f_sto`），选择 `Language` 下拉项时也会自动附带 `f_sfl=on`。

### 使用提示（hitomi.la）
- **图片格式兼容性**：封面、详情页缩略图与章节正文均已切换为 `WebP` 格式，以修复部分设备因无法解码 `AVIF` 导致 `Invalid image data` 报错的问题。
- **双语过滤**：探索、分类（含日语/汉语和各类型）、排行榜、默认搜索及详情页相关推荐均已默认只显示**日语和中文**作品（若在搜索框主动输入 `language:english` 等语言标签仍可按指定语言检索）。

### 使用提示（DLsite 同人）
- **分区探索与查看更多**：探索页采用与紳士漫畫相同的多分区展示（「最新同人漫画」「最新同人CG」「漫画排行榜」「CG排行榜」），点击每区右上角「查看更多」即可进入完整分页或榜单页。
- **快捷复制进行全源聚合搜索**：在作品详情页顶部专门生成了 **`标题`**（自动去除 `【期間限定】` / `【○%OFF】` 等促销装饰括号的纯标题 + 原标题 + 系列名）、**`RJ号`**、**`社团`** 与 **`画师/作者`** 标签组；在 Venera-Next 中**长按任意标签即可自动复制**，随后点全局搜索框粘贴就能在全部漫画源中聚合搜索该作品、社团或画师。
- **站内直达与官方试阅**：点击 `社团` / `画师/作者` / `标题` / `标签` 可直接在 DLsite 源内按社团、作者或关键词继续检索；点击「开始阅读」可浏览 DLsite 官方全部试阅样图（`image_samples`）。

---

## 后续扩展新源

如需向本仓库追加新的漫画源：
1. 将编写或修复好的 `.js` 脚本放入仓库根目录（或子目录）；
2. 在 [`index.json`](index.json) 中按以下格式追加一条记录并提交推送：
   ```json
   {
     "name": "漫画源名称",
     "fileName": "example.js",
     "key": "example",
     "version": "1.0.0",
     "description": "可选说明"
   }
   ```
