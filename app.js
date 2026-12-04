"use strict";

const main = document.querySelector("main");
const nav = document.querySelector(".primary-nav");
const themeButton = document.querySelector(".theme-switch");
const darkPreference = matchMedia("(prefers-color-scheme: dark)");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const number = (index) => String(index + 1).padStart(2, "0");
const icon = (path) =>
  `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon("M4 12h15m-5-5 5 5-5 5");
const linked = (href, text) =>
  `<a class="text-link" href="${href}">${text} ${arrow}</a>`;
const courseHref = (course) => `#subjects/847/${course.id}`;
const quotes = [
  ["操千曲而后晓声，观千剑而后识器。", "刘勰《文心雕龙·知音》"],
  ["不识庐山真面目，只缘身在此山中。", "苏轼《题西林壁》"],
  ["Ripeness is all.", "莎士比亚《李尔王》第五幕第二场", "en"],
];

const art = {
  landscape: [
    "王翚《仿巨然燕文贵山水图》局部，1713",
    "https://www.metmuseum.org/art/collection/search/49157",
    1198,
    518,
  ],
  modern: [
    "伯顿·霍姆斯，上海外滩码头，美国国会图书馆",
    "https://www.loc.gov/pictures/item/2001705635/",
    453,
    640,
  ],
  world: [
    "戴维·克莱普尔·约翰斯顿《堂吉诃德历险插图》讽刺版画，1837",
    "https://www.loc.gov/item/2008661298/",
    640,
    628,
  ],
  ancient: [
    "佚名《后赤壁赋图》团扇，14 世纪末至 15 世纪初",
    "https://www.metmuseum.org/art/collection/search/44451",
    1119,
    1050,
  ],
  contemporary: [
    "让·E. 诺伍德摄影，1979 年上海街头，美国国会图书馆",
    "https://www.loc.gov/item/2012650119/",
    1024,
    683,
  ],
  theory: [
    "惠特曼《哥伦布之思》手稿，美国国会图书馆",
    "https://www.loc.gov/exhibits/whitman/sage.html#0059",
    321,
    640,
  ],
  "classical-criticism": [
    "沈周《行书赠汉文诗》扇页，1493，大都会艺术博物馆",
    "https://www.metmuseum.org/art/collection/search/45684",
    1150,
    598,
  ],
  "western-criticism": [
    "亚里士多德《诗学》1780 年版扉页，悉尼大学馆藏影像",
    "https://commons.wikimedia.org/wiki/File:Aristotle_poetics.jpg",
    609,
    1050,
  ],
  "modern-criticism": [
    "康定斯基《构成第八号》，1923",
    "https://commons.wikimedia.org/wiki/File:Kandinsky_-_Composition_8,_1923.jpg",
    980,
    682,
  ],
};

function artwork(key, eager = false) {
  const [credit, url, width, height] = art[key];
  return `<figure class="artwork art-${key}"><img src="assets/${key}.webp" width="${width}" height="${height}" alt="${credit}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"><figcaption>${sourceLink(url, credit)}</figcaption></figure>`;
}
function heading(title, kicker, description = "") {
  return `<div class="page-heading"><p class="eyebrow">${kicker}</p><h1>${title}</h1>${description ? `<p class="lede">${description}</p>` : ""}</div>`;
}
function sectionHeading(title, link = "") {
  return `<div class="section-heading"><h2>${title}</h2>${link}</div>`;
}
function subjectIndex() {
  return `<ol class="subject-index">${SUBJECTS.map(
    ([code, title, points, description]) =>
      `<li><a href="#subjects/${code}"><span class="code">${code}</span><span class="subject-text"><strong>${title}</strong><small>${description}</small></span><span class="marks">${points} 分</span><span class="row-arrow">${arrow}</span></a></li>`,
  ).join("")}</ol>`;
}
function coverImage([file, width, height], alt = "") {
  return `<img class="textbook-cover" src="assets/book-${file}.webp" width="${width}" height="${height}" alt="${alt}" loading="lazy" decoding="async">`;
}
function courseCollection() {
  return `<ol class="course-collection">${LITERATURE.map(
    (course, i) => `
    <li class="volume">
      <a href="${courseHref(course)}">
        <span class="volume-preview">${coverImage(BOOK_COVERS[course.id][0])}</span>
        <div class="volume-note"><h3>${course.title}</h3><p>${COURSE_SCOPE[i]}</p><small>${course.book}</small></div>
        <span class="volume-arrow">${arrow}</span>
      </a>
    </li>`,
  ).join("")}</ol>`;
}

function dateStatus() {
  const current = new Date();
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(current);
  const remaining = Math.round(
    (Date.parse(EXAM_DATE) - Date.parse(today)) / 86400000,
  );
  const phase = PHASES.find(([start, end]) => today >= start && today <= end);
  return { remaining, phase };
}

function home() {
  const { remaining, phase } = dateStatus();
  const dateText =
    remaining >= 0
      ? `距预计初试 <strong>${remaining}</strong> 天`
      : "预计初试日期已过";
  return `
    <section class="cover">
      <div class="cover-copy">
        <h1>会意 <span lang="en">leornian</span></h1>
        <blockquote><p>每有会意，<br>便欣然忘食。</p><cite>陶渊明《五柳先生传》</cite></blockquote>
        <div class="cover-actions">${linked("#subjects/847", "阅读文学课程")}</div>
      </div>
      ${artwork("landscape", true)}
    </section>
    <section class="exam-strip" aria-label="考试信息">
      <div><span class="eyebrow">2028 届硕士研究生招生考试</span><h2>华东师范大学 · 学科教学（语文）</h2><p>中国语言文学系 · 非全日制普通在职项目</p></div>
      <div class="exam-date"><p>${dateText}</p><small>暂按 2027 年 12 月 25 日估算</small></div>
      ${linked("#school", "查看考情")}
    </section>
    <div class="home-index">
      <section>${sectionHeading("考试科目", `<span class="section-note">初试 500 分</span>`)}${subjectIndex()}</section>
      <section class="home-milestones">${sectionHeading("备考节点", linked("#plan", "备考指南"))}
        <p class="current-phase">当前阶段 <strong>${phase?.[2] || (remaining >= 0 ? "备考准备" : "复试准备")}</strong></p>
        <ol class="milestones">${MILESTONES.map(([time, event]) => `<li><span>${time}</span><strong>${event}</strong></li>`).join("")}</ol>
      </section>
    </div>
    <section class="home-volumes">${sectionHeading("847 文学基础", linked("#subjects/847", "课程总览"))}${courseCollection()}</section>
    <section class="quotation">
      <h2>文学引文</h2>
      <blockquote aria-live="polite"><p class="quote-text"></p><cite></cite></blockquote>
      <button type="button" data-quote>下一则 ${arrow}</button>
    </section>`;
}

function subjects() {
  return `${heading("考试科目", "初试 · 2028 届", "华东师范大学学科教学（语文）普通在职项目")}
    <div class="index-layout"><section>${sectionHeading("科目与分值")}${subjectIndex()}</section>
    <aside class="index-aside"><h2>847 文学基础</h2><p>从文学史进入作品阅读，结合中西文论解释文本。</p>${linked("#subjects/847", "查看八门课程")}</aside></div>`;
}
function subjectTabs(active) {
  return `<nav class="subject-tabs" aria-label="考试科目">${SUBJECTS.map(
    ([code, title]) =>
      `<a href="#subjects/${code}" ${code === active ? 'aria-current="page"' : ""}>${code} ${title}</a>`,
  ).join("")}</nav>`;
}
function literatureOverview() {
  return `${heading("847 文学基础", "专业课 · 150 分", "四个知识板块，八门文学课程。")}${subjectTabs("847")}
    <section class="overview-intro prose"><h2>考试范围</h2>${LIT_EXAM_HTML}</section>
    <section class="collection-section">${sectionHeading("课程目录")}${courseCollection()}</section>
    <section class="prose essay-section"><h2>三轮研读</h2><p>第一轮按课程目录通读教材、观看课程。文学理论基础可以与现当代文学并行。第二轮以体裁与思潮串联作家作品，整理比较题。第三轮限时完成论述，用文本细节检验观点。</p>${linked("#plan", "查看备考指南")}</section>`;
}
function papersPage() {
  return `${heading("847 真题", "2003—2026 年 · 24 套试卷", "337 道历年真题与参考答案，按原卷题型、顺序与分值编排。")}
    <section id="papers" class="papers-section papers-standalone">
      <div class="papers-top-bar">
        <span class="section-note">默认收起答案，点击每题下方按钮原地展开</span>
        <a class="text-link" href="#paper-stats" data-anchor="paper-stats">真题统计 ${arrow}</a>
      </div>
      <div class="papers-mount" data-papers-mount><p class="papers-loading">正在载入历年真题…</p></div>
    </section>
    <section id="paper-stats" class="essay-section stats-section">
      ${sectionHeading("真题统计", `<a class="text-link" href="#papers" data-anchor="papers">返回真题 ${arrow}</a>`)}
      <div class="stats-mount" data-stats-mount></div>
    </section>`;
}
function resourceItem({ title, url, why }) {
  return `<div class="resource-item"><h3>${sourceLink(url, title)}</h3><p>${why}</p></div>`;
}
function chapterLibrary(chapters, extra = [], courseId = "") {
  return `<div class="chapter-list">${chapters
    .map(
      (ch, i) => `
    <details class="chapter" name="chapters" data-chapter="${i}">
      <summary><span>${number(i)}</span><b>${ch.title}</b><span class="chapter-plus" aria-hidden="true"></span></summary>
      <div class="chapter-body"><dl><div><dt>知识点</dt><dd>${ch.points}</dd></div><div><dt>阅读材料</dt><dd>${ch.reading}</dd></div><div><dt>研读方法</dt><dd>${ch.guide}</dd></div></dl>
      ${courseId ? window.renderReadingSectionHtml?.(courseId, i) || "" : ""}
      ${extra[i] ? resourceItem({ title: extra[i][0], url: extra[i][1], why: extra[i][2] }) : ""}</div>
    </details>`,
    )
    .join("")}</div>`;
}
function readingIndex(items, course) {
  const courses = course
    ? LITERATURE.map(
        (item, i) =>
          `<a href="${courseHref(item)}" ${course === item ? 'aria-current="page"' : ""}><span>${number(i)}</span>${item.title}</a>`,
      ).join("")
    : "";
  return `<aside class="reading-index"><nav aria-label="本页目录"><h2>本页目录</h2>
    ${items.map(([id, title]) => `<a href="#${id}" data-anchor="${id}">${title}</a>`).join("")}</nav>
    ${
      course
        ? `<nav class="other-volumes" aria-label="文学课程"><h2>文学课程</h2>
    ${courses}</nav><details class="mobile-courses"><summary>全部文学课程</summary><nav aria-label="文学课程">${courses}</nav></details>`
        : ""
    }
  </aside>`;
}
function standaloneSection(id, title, body) {
  return `<section id="${id}" class="essay-section"><h2>${title}</h2>${body}</section>`;
}
function eraMap(i) {
  const map = `<ol class="era-map">${COURSE_MAPS[i]
    .map(
      ([era, note, readings]) =>
        `<li><h3>${era}</h3><p>${note}</p><p class="era-reading">${readings}</p></li>`,
    )
    .join("")}</ol>`;
  if (i !== 0) return map;
  return (
    map +
    `<div class="genre-compare"><h3>按文体比较</h3>
    <div class="segmented" role="group" aria-label="选择文体">${GENRE_TRACKS.map(
      ([name], j) =>
        `<button type="button" data-genre="${j}" aria-pressed="${j === 0}">${name}</button>`,
    ).join("")}</div>
    <p class="genre-track" aria-live="polite">${GENRE_TRACKS[0][1]}</p>
    <h3>唐代文体横向对读</h3><p>近体诗用格律与对偶组织表达，可读杜甫《登高》。古文以散体论辩，可读韩愈《师说》。传奇用人物与情节经营叙事，可读白行简《李娃传》。</p>
  </div>`
  );
}
function bookEntry(course, index) {
  const [publisher, edition, url, intro] = BOOKS[index];
  const covers = BOOK_COVERS[course.id]
    .map((cover) => {
      const [, , , volume, volumeUrl = url] = cover;
      return `<li><a href="${volumeUrl}" target="_blank" rel="noopener" aria-label="${course.book}${volume ? " · " + volume : ""}出版信息">
      <span class="book-image">${coverImage(cover, course.book + (volume ? " · " + volume : "") + "封面")}</span>
      ${volume ? `<span>${volume}</span>` : ""}
    </a></li>`;
    })
    .join("");
  return `<div class="book-entry">
    <ul class="book-covers">${covers}</ul>
    <div class="book-description"><h3>${course.book}</h3><p class="edition">${course.author} · ${publisher} · ${edition}</p><p>${intro}</p>
    <p>${sourceLink(url, "查看版本与出版信息")}</p></div></div>`;
}
function literatureCourse(course) {
  const i = LITERATURE.indexOf(course);
  const previous = LITERATURE[i - 1];
  const next = LITERATURE[i + 1];
  const mapTitle = i === 4 ? "知识框架" : "发展脉络";
  const isWorld = course.id === "world";
  const tocItems = [
    ["intro", "学科介绍"],
    ["book", "参考教材"],
    ["map", mapTitle],
    ["chapters", "章节目录与作品"],
    ...(isWorld
      ? [
          ["poetry-library", "英文原诗馆"],
          ["gutenberg-library", "公版原著库"],
        ]
      : []),
    ["past-questions", "相关真题"],
    ["method", "学习方法"],
    ["resources", "网络课程"],
  ];
  return `
    <div class="breadcrumbs"><a href="#subjects">考试科目</a><span> / </span><a href="#subjects/847">847 文学基础</a></div>
    ${heading(course.title, `文学课程 ${number(i)} / ${LITERATURE.length}`, COURSE_SCOPE[i])}
    <div class="reading-layout"><article class="prose">
      ${artwork(course.id)}
      ${standaloneSection("intro", "学科介绍", `<p>${course.intro}</p><h3>学习重点</h3><p>${course.focus}</p>`)}
      ${standaloneSection("book", "参考教材", bookEntry(course, i))}
      ${standaloneSection("map", mapTitle, `${eraMap(i)}<div class="wiki-box-mount" data-wiki-explorer-mount="${course.id}"></div>`)}
      ${standaloneSection("chapters", "章节目录与作品", chapterLibrary(course.chapters, [], course.id))}
      ${
        isWorld
          ? standaloneSection(
              "poetry-library",
              "英文原诗馆 · PoetryDB",
              `<div data-poetry-explorer-mount></div>`,
            ) +
            standaloneSection(
              "gutenberg-library",
              "公版原著书库 · Gutendex",
              `<div data-gutendex-explorer-mount></div>`,
            )
          : ""
      }
      ${standaloneSection("past-questions", "相关真题", `<div class="course-papers" data-course-papers="${course.id}"></div>`)}
      ${standaloneSection("method", "学习方法", `<p>${course.method}</p><h3>阶段安排</h3><p>${course.schedule}</p>`)}
      ${standaloneSection("resources", "网络课程", resourceItem(course.resource))}
      <div class="pagination">${previous ? linked(courseHref(previous), `上一门 · ${previous.title}`) : linked("#subjects/847", "返回课程目录")}${next ? linked(courseHref(next), `下一门 · ${next.title}`) : linked("#plan", "备考指南")}</div>
    </article>${readingIndex(tocItems, course)}</div>`;
}
function subjectDetail(item) {
  const [code, title, points] = item;
  const guide = SUBJECT_GUIDES[code];
  const isEnglish = code === "204";
  const tocItems = [
    ["intro", "考试范围"],
    ["chapters", "知识体系"],
    ...(isEnglish ? [["poetry-library", "英文诗歌精读"]] : []),
    ["book", "参考教材"],
    ["method", "复习方法"],
    ["resources", "网络课程"],
  ];
  return `${heading(`${code} ${title}`, `初试 · ${points} 分`)}${subjectTabs(code)}
    <div class="reading-layout"><article class="prose">
      ${standaloneSection("intro", "考试范围", `<p>${guide.intro}</p>`)}
      ${standaloneSection("chapters", "知识体系", chapterLibrary(guide.chapters, CHAPTER_RESOURCES[code]))}
      ${
        isEnglish
          ? standaloneSection(
              "poetry-library",
              "英文诗歌精读 · PoetryDB",
              `<div data-poetry-explorer-mount></div>`,
            )
          : ""
      }
      ${standaloneSection("book", "参考教材", `<p>${guide.book}</p>`)}
      ${standaloneSection("method", "复习方法", `<p>${guide.method}</p>`)}
      ${standaloneSection("resources", "网络课程", resourceItem(guide.resource))}
    </article>${readingIndex(tocItems)}</div>`;
}
function plan() {
  return `${heading("备考指南", "2026 年 12 月 — 2027 年 12 月", "从通读教材、建立知识框架，到专题比较与限时训练。")}
    <div class="reading-layout"><article class="prose">
      ${standaloneSection(
        "stages",
        "备考阶段",
        `<ol class="plan-timeline">${PHASES.map(
          ([start, end, title, ...goals], i) => `
        <li><p class="phase-date">${start.slice(0, 7).replace("-", "/")} — ${end.slice(0, 7).replace("-", "/")}</p><h3>${title}</h3>
        <p>${PHASE_METHODS[i]}</p><dl class="phase-subjects">${goals.map((goal, j) => `<div><dt><a href="#subjects/${SUBJECTS[j][0]}">${SUBJECTS[j][1]}</a></dt><dd>${goal}</dd></div>`).join("")}</dl></li>`,
        ).join("")}</ol>`,
      )}
      ${standaloneSection(
        "sequence",
        "课程学习顺序",
        `<p>古代、现代、当代与外国文学依历史阶段建立作品坐标。文学理论基础可与现当代文学并行。中国古代文论结合古代作品阅读，西方文论史为现代批评流派提供概念背景。</p>
      <ol class="course-sequence">${LITERATURE.map((c) => `<li><a href="${courseHref(c)}">${c.title}</a></li>`).join("")}</ol>
      <p>教育综合先读原理，再读中外教育史，最后读教育心理学。英语从词汇与长难句入手，逐步加入阅读、翻译和写作。政治可从暑期进入系统复习。</p>`,
      )}
      ${standaloneSection("dates", "考试时间节点", `<ol class="milestones">${MILESTONES.map(([time, event]) => `<li><span>${time}</span><strong>${event}</strong></li>`).join("")}</ol><p>时间按往年安排估算，以当年招生公告为准。</p>`)}
    </article>${readingIndex([
      ["stages", "备考阶段"],
      ["sequence", "课程学习顺序"],
      ["dates", "考试时间节点"],
    ])}</div>`;
}
function school() {
  return `${heading("院校考情", "华东师范大学 · 中国语言文学系", "045100 教育 · 学科教学（语文）普通在职项目")}
    <div class="reading-layout"><article class="prose school-article">${SCHOOL_HTML}</article>
      ${readingIndex([
        ["project", "报考项目"],
        ["eligibility", "报考资格"],
        ["results", "历年统考数据"],
        ["exams", "初试与复试"],
        ["dates", "时间安排"],
      ])}</div>`;
}

let currentRoute;
let activationAnimation;
let navigationVersion = 0;
let quoteIndex = 0;
const routeScroll = new Map();
const openChapters = new Map();

function route() {
  const hash = location.hash.slice(1);
  const [page, code, courseId] = hash.split("/");
  if (!hash || page === "home" || page === "records")
    return { key: "home", page: "home", title: "", view: home };
  if (page === "plan")
    return { key: "plan", page, title: "备考指南", view: plan };
  if (page === "papers")
    return {
      key: "papers",
      page: "papers",
      title: "847真题",
      anchor: code === "stats" ? "paper-stats" : "",
      view: papersPage,
    };
  if (page === "school")
    return { key: "school", page, title: "院校考情", view: school };
  if (page === "subjects") {
    const item = SUBJECTS.find(([id]) => id === code);
    if (!item)
      return { key: "subjects", page, title: "考试科目", view: subjects };
    const title = `${item[0]} ${item[1]}`;
    if (code !== "847")
      return {
        key: `subjects/${code}`,
        page,
        title,
        view: () => subjectDetail(item),
      };
    if (courseId === "papers" || courseId === "stats")
      return {
        key: "papers",
        page: "papers",
        title: "847真题",
        anchor: courseId === "stats" ? "paper-stats" : "",
        view: papersPage,
      };
    const course = LITERATURE.find((item) => item.id === courseId);
    if (course)
      return {
        key: `subjects/847/${course.id}`,
        page,
        title: course.title,
        view: () => literatureCourse(course),
      };
    return {
      key: "subjects/847",
      page,
      title,
      view: literatureOverview,
    };
  }
  return {
    key: "missing",
    page: "",
    title: "页面未找到",
    view: () => heading("页面未找到", "会意") + linked("#home", "返回首页"),
  };
}

function moveIndicator() {
  const active = nav.querySelector('[aria-current="page"]');
  const indicator = nav.querySelector(".nav-indicator");
  indicator.style.width = `${active?.offsetWidth || 0}px`;
  indicator.style.transform = `translateX(${active?.offsetLeft || 0}px)`;
}
function updateQuote() {
  const text = main.querySelector(".quote-text");
  if (!text) return;
  const [quote, citation, lang = "zh-CN"] = quotes[quoteIndex];
  text.textContent = quote;
  text.lang = lang;
  text.nextElementSibling.textContent = citation;
}
async function renderRoute() {
  const next = route();
  const version = ++navigationVersion;
  const opacity = getComputedStyle(main).opacity;
  activationAnimation?.cancel();

  if (next.key === currentRoute?.key) {
    if (!reduceMotion.matches && Number(opacity) < 1) {
      activationAnimation = main.animate([{ opacity }, { opacity: 1 }], {
        duration: 240,
        easing: "ease-out",
      });
    }
    if (next.anchor) {
      document.getElementById(next.anchor)?.scrollIntoView({
        behavior: reduceMotion.matches ? "instant" : "smooth",
      });
    }
    applyLeornianTarget();
    return;
  }

  if (currentRoute) {
    routeScroll.set(currentRoute.key, window.scrollY);
    const chapter = main.querySelector(".chapter[open]");
    if (chapter) openChapters.set(currentRoute.key, chapter.dataset.chapter);
    else openChapters.delete(currentRoute.key);
  }

  const navigated = Boolean(currentRoute);
  if (navigated && !reduceMotion.matches) {
    activationAnimation = main.animate([{ opacity }, { opacity: 0 }], {
      duration: 220,
      easing: "ease-in-out",
      fill: "forwards",
    });
    await activationAnimation.finished.catch(() => {});
    if (version !== navigationVersion) return;
  }
  currentRoute = next;
  document.title = next.title
    ? `${next.title} · 会意 · leornian`
    : "会意 · leornian";
  nav.querySelectorAll("[data-page]").forEach((link) => {
    if (link.dataset.page === next.page)
      link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  moveIndicator();
  activationAnimation?.cancel();
  main.innerHTML = next.view();
  updateQuote();
  if (openChapters.has(next.key)) {
    const el = main.querySelector(
      `[data-chapter="${openChapters.get(next.key)}"]`,
    );
    if (el) el.open = true;
  }
  const hasTarget = Boolean(window.__leornianTarget);
  window.initLeornianReadings?.(next);
  window.initLeornianPapers?.(next);
  if (navigated) {
    if (!next.anchor && !hasTarget) {
      window.scrollTo({
        top: routeScroll.get(next.key) || 0,
        behavior: "instant",
      });
    }
    main.focus({ preventScroll: true });
    if (!reduceMotion.matches) {
      activationAnimation = main.animate(
        [
          { opacity: 0, transform: "translateY(5px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
  }
  applyLeornianTarget();
}

function applyLeornianTarget() {
  const target = window.__leornianTarget;
  if (!target) return;
  if (target.type === "paper") {
    window.applyLeornianPaperTarget?.();
    return;
  }
  if (
    target.type === "chapter" ||
    target.type === "reading" ||
    target.type === "subject-chapter"
  ) {
    const ch = main.querySelector(
      `.chapter[data-chapter="${target.chapterIndex}"]`,
    );
    if (!ch) return;
    window.__leornianTarget = null;
    ch.open = true;
    if (target.type === "reading" && target.readingId) {
      const drawer = ch.querySelector("[data-reading-drawer]");
      if (drawer) window.openReadingInDrawer?.(drawer, target.readingId);
    }
    requestAnimationFrame(() => {
      ch.scrollIntoView({
        behavior: reduceMotion.matches ? "instant" : "smooth",
        block: "start",
      });
    });
  }
}
window.applyLeornianTarget = applyLeornianTarget;

function theme() {
  return (
    document.documentElement.dataset.theme ||
    (darkPreference.matches ? "dark" : "light")
  );
}
function updateThemeControl() {
  const dark = theme() === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.innerHTML =
    (dark
      ? icon("M21 12.9A9 9 0 1 1 11.1 3 7 7 0 0 0 21 12.9Z")
      : icon(
          "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2m-2 5a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z",
        )) + "<span>夜读</span>";
  document.querySelector('meta[name="theme-color"]').content = dark
    ? "#1c201e"
    : "#f8f7f3";
}

themeButton.addEventListener("click", () => {
  const next = theme() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("leornian-theme", next);
  } catch {}
  updateThemeControl();
});
darkPreference.addEventListener("change", updateThemeControl);
reduceMotion.addEventListener("change", () => {
  if (reduceMotion.matches) activationAnimation?.cancel();
});
main.addEventListener("click", (event) => {
  const anchor = event.target.closest("a[data-anchor]");
  if (anchor) {
    event.preventDefault();
    const section = document.getElementById(anchor.dataset.anchor);
    section.scrollIntoView({
      behavior: reduceMotion.matches ? "instant" : "smooth",
    });
    section.querySelector("h2").setAttribute("tabindex", "-1");
    section.querySelector("h2").focus({ preventScroll: true });
  }
  if (event.target.closest("[data-quote]")) {
    quoteIndex = (quoteIndex + 1) % quotes.length;
    updateQuote();
  }
  const genre = event.target.closest("[data-genre]");
  if (genre) {
    genre.parentElement
      .querySelectorAll("button")
      .forEach((button) =>
        button.setAttribute("aria-pressed", String(button === genre)),
      );
    main.querySelector(".genre-track").textContent =
      GENRE_TRACKS[Number(genre.dataset.genre)][1];
  }
});
document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("hashchange", renderRoute);
new ResizeObserver(moveIndicator).observe(nav);
updateThemeControl();
renderRoute();
