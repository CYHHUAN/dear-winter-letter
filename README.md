# 冬日来信 · 3D 手势圣诞树 (`dear-winter-letter`)

一个融合「拆开火漆信封 → 阅读冬日贺卡 → 圣诞树从零粒子展开 → 3D 手势交互相册」的纯前端静态网页礼物。无需后端服务，支持自定义文字、照片、树色、飘雪与八音盒旋律，并可直接生成专属分享链接。

- **在线体验（GitHub Pages）**：https://cyhhuan.github.io/dear-winter-letter/
- **Bilibili Toy 互动版**：已提交审核（Toy ID: `63515226285056`，审核通过后可在 B 站搜索/通过 `mylist` 获取正式公开链接）
- **开源仓库**：https://github.com/CYHHUAN/dear-winter-letter

---

## 核心特性

1. **三幕式仪式感体验**
   - **第一幕 · 火漆信封**：复古米白信封 + 红色冬雪火漆印章，轻触拆封。
   - **第二幕 · 冬日贺卡**：信纸展开展示收信人称呼、祝福正文与落款，可随时修改内容。
   - **第三幕 · 圣诞树从零展开**：2,000+ 粒子与螺旋金线灯带自下而上逐层点亮，顶部星芒与飘浮拍立得记忆相册环绕旋转。
2. **手势与双模操控**
   - **摄像头手势识别（MediaPipe 21 点骨骼）**：
     - `✊` **握拳**：散开粒子聚拢成 3D 圣诞树
     - `🖐` **张掌**：圣诞树散开为宇宙星云，移动手掌可环绕视角
     - `🤏` **捏合**：放大悬停面前的拍立得照片
   - **无摄像头兼容**：支持下方控制坞按钮、鼠标拖拽旋转、滚轮缩放、点击照片放大，以及快捷键（`T` 聚树 / `S` 星云 / `P` 放大照片 / `H` 隐藏界面）。
3. **亲手定制与链接分享**
   - 内置 6 张原创冬日手绘明信片，同时支持上传本地照片即刻挂上圣诞树。
   - 支持 5 款圣诞树配色（经典松绿、香槟金夜、冰晶星蓝、圣诞莓红、樱雾玫瑰）与 4 档飘雪强度。
   - 收信人、正文、落款、树色与飘雪自动编码进 `#letter=...` URL 哈希，复制链接即可送给朋友。

---

## 本地预览

在 `d:\TOY\dear-winter-letter` 目录启动任意静态 HTTP 服务即可预览：

```powershell
cd d:\TOY\dear-winter-letter
python -m http.server 8088
```

浏览器打开 `http://localhost:8088` 即可完整体验。

---

## 部署到 GitHub Pages

本项目全部使用 `./` 相对路径且无构建依赖，可直接部署到 GitHub Pages 根路径或子路径（如 `https://<用户名>.github.io/dear-winter-letter/`）：

```powershell
cd d:\TOY\dear-winter-letter
git init
git add .
git commit -m "feat: dear winter letter 3d gesture christmas tree"
gh repo create dear-winter-letter --public --source=. --push
```

然后前往仓库 **Settings → Pages → Build and deployment**，选择 `main` 分支根目录 `/` 保存即可上线。

---

## 部署到 Bilibili Toy

已为你打包好符合 Bilibili Toy 静态资源规范与相对路径要求的压缩包：

- 上传包路径：`d:\TOY\dist\dear-winter-letter-toy.zip`
- 包含文件：`index.html`、`css/style.css`、`js/*.js`（全量使用 `./` 相对路径，不依赖后端）

发布方式：
1. 前往 Bilibili Toy 创作者入口（或安装官方 `toy` CLI：`npx skills add bilibili/toy`）。
2. 上传 `d:\TOY\dist\dear-winter-letter-toy.zip` 进行预览与提审。
3. 提醒：由于部分端内 WebView 权限策略差异，如端内无法调用摄像头，底部控制栏按钮、触屏拖拽旋转与点击放大照片均可 100% 流畅体验。
