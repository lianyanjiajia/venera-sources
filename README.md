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
