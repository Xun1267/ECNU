# 会意 · leornian

文学学习与考研备考平台。以陶渊明《五柳先生传》“每有会意，便欣然忘食”为题词，现收录华东师范大学非全日制学科教学（语文）普通在职项目的初试科目、文学课程、备考阶段与招生信息。

## 本地预览与部署

在项目根目录运行：

```sh
python3 -m http.server 8130 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:8130/)。也可以直接在浏览器打开 `index.html`。

在 Vercel 导入 GitHub 仓库，框架预设选 Other，根目录指向包含 `index.html` 的目录。仓库中的 vercel.json 已将框架设为空、关闭安装与构建步骤，并将输出目录固定为根目录。GitHub Pages 可从仓库分支的根目录发布。页面用相对资源路径和哈希路由，课程链接可在仓库子路径下直接打开。

## 内容维护

- `data.js` 保存四科分值、六个备考阶段和考试时间节点。
- `literature.js` 保存八门文学课程、研读单元、参考教材、发展脉络与作品阅读。
- `reference.js` 保存 333、204、101 的内容与网课，以及附来源的历年考情。
- `papers.js` 负责独立导航栏目「847真题」（`#papers`）的试卷浏览、关键词检索、答案原地展开、题型分值统计及课程真题联动。
- `data/847_questions_2003_2026.json`、`data/847_answers_2003_2026.json` 保存 2003—2026 年 847 真题与参考答案，`data/847_taxonomy.json` 预留文学课程与知识点分类映射（按题号 `id` 配置 `courses` 与 `topics` 数组）。
- `app.js` 负责页面路由、章节目录、引文和阅读主题。日间与夜读偏好保存在浏览器。
- `style.css` 管理排版、双主题、响应式布局与减少动态效果设置。

初试倒计时暂按 2027 年 12 月 25 日估算。正式日期发布后修改 `data.js` 的 `EXAM_DATE`，并更新首页与院校考情的日期说明。教材目录依所选版本查阅，站内章节按复习主题编排。

## 图像与版式来源

- 卷首图取自清代王翚《仿巨然燕文贵山水图》（1713）局部，大都会艺术博物馆 Open Access。经裁切、调色并转换为 WebP。[馆藏记录](https://www.metmuseum.org/art/collection/search/49157)
- 教材封面来自出版社书目、北京大学出版社旗舰店和全国大中专教材网络采选系统。各封面链接对应版次和卷册信息。
- 课程配图包含团扇、书法、沪上街景、文学版画和手稿。馆藏与版权信息可通过图注进入原始记录。 [《后赤壁赋图》](https://www.metmuseum.org/art/collection/search/44451) · [沈周《行书赠汉文诗》](https://www.metmuseum.org/art/collection/search/45684) · [1979 年上海街头](https://www.loc.gov/item/2012650119/) · [惠特曼手稿](https://www.loc.gov/exhibits/whitman/sage.html#0059)
- 西方文论配图来自维基共享资源的公有领域作品。 [亚里士多德《诗学》](https://commons.wikimedia.org/wiki/File:Aristotle_poetics.jpg) · [康定斯基《构成第八号》](https://commons.wikimedia.org/wiki/File:Kandinsky_-_Composition_8,_1923.jpg)
- 首页信息层级参考 M+ 杂志的作品图注和《巴黎评论》的出版物分栏。站内图文与版式为独立编排。[M+](https://www.mplus.org.hk/tc/) · [The Paris Review](https://www.theparisreview.org/)
