"use strict";
const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (k) =>
  '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  ICONS[k] +
  '"/></svg>';
const day = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const date = (s) => new Date(s + "T12:00:00");
const shift = (s, n) => {
  const d = date(s);
  d.setDate(d.getDate() + n);
  return day(d);
};
const today = day(new Date()),
  monday = (s) => shift(s, -((date(s).getDay() + 6) % 7));
const momentLabel = (s) => s.slice(5).replace("-", "月") + "日";
const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  Date.now() + "-" + Math.random().toString(36).slice(2);
const navs = [
  ["home", "首页", "home"],
  ["plan", "备考计划", "plan"],
  ["subjects", "考试科目", "book"],
  ["school", "院校与考情", "school"],
  ["records", "学习记录", "record"],
];
const courses = (s) =>
  s === "847"
    ? LITERATURE
    : [{ id: s, title: subject(s)[1], ...SUBJECT_GUIDES[s] }];
const subject = (s) => SUBJECTS.find((x) => x[0] === s);
const chapter = (s, c, i) => courses(s).find((v) => v.id === c)?.chapters[i];
const chapterKey = (s, c, i) => [s, c, i].join("/");
const key = "ecnu-study-journal-v1";
const stages = ["教材阅读", "网课学习", "笔记整理", "知识背诵"];
const task = (title, s, d, min, c = "", ch = -1) => ({
  id: uid(),
  title,
  s,
  d,
  min,
  c,
  ch,
  actual: 0,
  done: false,
});
function initial() {
  const tasks = [],
    date0 = today;
  if (today < "2026-12-01")
    for (const [s, title, m] of [
      ["847", "初读《诗经》：从《关雎》认识比兴", 40],
      ["333", "梳理教育学的基本概念", 30],
      ["204", "整理第一组基础词汇", 20],
    ])
      tasks.push(task(title, s, date0, m, courses(s)[0].id, 0));
  const phasePools = [
    [0],
    [1, 2, 4],
    [3, 4],
    [5, 6, 7],
    [0, 1, 2, 3, 4, 5, 6, 7],
    [0, 1, 2, 3, 4, 5, 6, 7],
  ];
  PHASES.forEach(([start, end], p) => {
    const pool = phasePools[p].flatMap((ci) =>
      LITERATURE[ci].chapters.map((a, i) => [LITERATURE[ci].id, i, a.title]),
    );
    let week = 0;
    for (let d = start; d <= end; d = shift(d, 7), week++) {
      const weeks = Math.ceil((date(end) - date(start) + 86400000) / 604800000);
      for (let j = 0; j < 6 && shift(d, j) <= end; j++) {
        const s =
          j === 0 || j === 3
            ? "847"
            : j === 1 || (j === 5 && p < 3)
              ? "333"
              : j === 5
                ? "101"
                : "204";
        let c, i, name;
        if (s === "847") {
          [c, i, name] =
            pool[
              Math.min(
                pool.length - 1,
                Math.floor(
                  ((2 * week + (j === 3 ? 1 : 0)) * pool.length) / (2 * weeks),
                ),
              )
            ];
        } else {
          const cs = courses(s)[0];
          c = cs.id;
          i =
            s === "333" && p < 3
              ? Math.min(cs.chapters.length - 1, [0, 1 + (week % 2), 3][p])
              : week % cs.chapters.length;
          if (s === "204") {
            const sequence = [
              [0, 1],
              [0, 1],
              [0, 2],
              [2, 3, 4],
              [2, 5, 6],
              [2, 3, 4, 5, 6],
            ][p];
            i = sequence[(2 * week + (j === 4 ? 1 : 0)) % sequence.length];
          }
          name = cs.chapters[i].title;
        }
        const verb =
          p < 3 ? "研读" : p === 3 ? "复习" : p === 4 ? "专题整理" : "限时练习";
        tasks.push({
          ...task(
            verb + " · " + name,
            s,
            shift(d, j),
            s === "847" ? 60 : 30,
            c,
            i,
          ),
          seedPhase: p,
        });
      }
    }
  });
  return {
    version: 1,
    tasks,
    logs: [],
    progress: {},
    phases: PHASES.map((x) => x.slice()),
    hours: [
      [2, 4],
      [4, 6],
      [1.5, 4],
    ],
    allocation: [45, 25, 20, 10],
    weekly: 16,
  };
}
function validDate(v) {
  return (
    typeof v === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(+date(v)) &&
    day(date(v)) === v
  );
}
const validNum = (n) => Number.isFinite(n) && n >= 0;
function validate(x) {
  const validSubject = (s) => SUBJECTS.some((t) => t[0] === s);
  return (
    x?.version === 1 &&
    Array.isArray(x.tasks) &&
    x.tasks.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.title === "string" &&
        validSubject(t.s) &&
        validDate(t.d) &&
        validNum(t.min) &&
        validNum(t.actual) &&
        (!t.completed || validDate(t.completed)) &&
        typeof t.done === "boolean",
    ) &&
    new Set(x.tasks.map((t) => t.id)).size === x.tasks.length &&
    Array.isArray(x.logs) &&
    x.logs.every(
      (t) =>
        t &&
        validDate(t.d) &&
        validNum(t.min) &&
        validSubject(t.s) &&
        typeof t.title === "string",
    ) &&
    x.progress &&
    Object.getPrototypeOf(x.progress) === Object.prototype &&
    Object.entries(x.progress).every(
      ([k, v]) =>
        /^\d{3}\/[\w-]+\/\d+$/.test(k) &&
        v &&
        Array.isArray(v.flags) &&
        v.flags.length === 4 &&
        v.flags.every((b) => typeof b === "boolean") &&
        (!v.review || validDate(v.review)) &&
        (!v.first || validDate(v.first)),
    ) &&
    Array.isArray(x.phases) &&
    x.phases.length === 6 &&
    x.phases.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 7 &&
        p.every((a) => typeof a === "string") &&
        validDate(p[0]) &&
        validDate(p[1]) &&
        p[0] <= p[1],
    ) &&
    Array.isArray(x.hours) &&
    x.hours.length === 3 &&
    x.hours.every(
      (a) => Array.isArray(a) && a.length === 2 && a.every(validNum),
    ) &&
    Array.isArray(x.allocation) &&
    x.allocation.length === 4 &&
    x.allocation.every(validNum) &&
    validNum(x.weekly)
  );
}
let db;
let loadError = false;
try {
  const raw = localStorage.getItem(key);
  db = raw ? JSON.parse(raw) : initial();
  if (!validate(db)) throw Error();
  localStorage.setItem(key, JSON.stringify(db));
} catch {
  loadError = true;
  db = initial();
}
let timer;
function toast(s) {
  $("#toast").textContent = s;
  $("#toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("#toast").classList.remove("show"), 2200);
}
function save() {
  try {
    if (loadError) throw Error();
    localStorage.setItem(key, JSON.stringify(db));
    return true;
  } catch {
    toast("本次更改仅在当前页面，请导出备份");
    return false;
  }
}
let selected = today,
  weekDay = today,
  planMode = "day",
  recordMode = "summary";
function nav() {
  return location.hash.slice(1).split("/");
}
function btn(label, action, cls = "", ic = "") {
  return (
    '<button class="btn ' +
    cls +
    '" data-act="' +
    action +
    '">' +
    (ic ? icon(ic) : "") +
    label +
    "</button>"
  );
}
function head(t, ic, en = "", right = "") {
  return (
    '<div class="heading"><div class="title">' +
    icon(ic) +
    "<h2>" +
    t +
    "</h2>" +
    (en ? '<span class="en">' + en + "</span>" : "") +
    "</div>" +
    right +
    "</div>"
  );
}
function page(t, k, desc) {
  return (
    '<div class="pagehead"><div class="kicker">' +
    k +
    "</div><h1>" +
    t +
    "</h1><p>" +
    desc +
    "</p></div>"
  );
}
function metric(label, n, u, info, ic, color) {
  return (
    '<div class="metric"><span class="bubble tinted ' +
    color +
    '">' +
    icon(ic) +
    '</span><div class="metric-label">' +
    label +
    '</div><div class="num">' +
    n +
    '<span class="unit">' +
    u +
    '</span></div><div class="note">' +
    info +
    "</div></div>"
  );
}
function logs() {
  return [
    ...db.logs,
    ...db.tasks
      .filter((t) => t.done && t.actual > 0)
      .map((t) => ({ ...t, d: t.completed || t.d, min: t.actual })),
  ];
}
const sum = (arr, k) => arr.reduce((n, t) => n + t[k], 0);
const hrs = (n) => Number((n / 60).toFixed(1));
const due = (d) => db.tasks.filter((t) => t.d === d);
const tag = (s) =>
  '<span class="tag tinted ' +
  subject(s)[5] +
  '">' +
  s +
  " " +
  subject(s)[1] +
  "</span>";
function taskRow(t) {
  return (
    '<div class="task ' +
    (t.done ? "done" : "") +
    '"><button class="check" data-act="toggle" data-id="' +
    esc(t.id) +
    '" aria-label="切换任务完成状态" aria-pressed="' +
    t.done +
    '">' +
    (t.done ? icon("check") : "") +
    '</button><button class="task-body" data-act="task" data-id="' +
    esc(t.id) +
    '"><strong>' +
    esc(t.title) +
    '</strong><span class="task-meta">' +
    tag(t.s) +
    '</span></button><span class="duration">' +
    icon("clock") +
    t.min +
    " 分钟</span></div>"
  );
}
const taskList = (ts) =>
  ts.length
    ? ts.map(taskRow).join("")
    : '<p class="empty">这一天尚未安排任务。</p>';
function progress(s) {
  let n = 0,
    total = 0;
  for (const c of courses(s))
    c.chapters.forEach((_, i) => {
      total++;
      if (db.progress[chapterKey(s, c.id, i)]?.flags.every(Boolean)) n++;
    });
  return { n, total, pct: Math.round((n * 100) / total) };
}
function subjectCards() {
  return (
    '<div class="subject-grid">' +
    SUBJECTS.map(([s, name, max, target, ic, color]) => {
      const p = progress(s);
      return (
        '<a class="subject-card" href="#subjects/' +
        s +
        '"><div class="flexbetween"><span class="bubble tinted ' +
        color +
        '">' +
        icon(ic) +
        "</span><small>" +
        s +
        "</small></div><h3>" +
        name +
        '</h3><div class="flexbetween"><small>目标 ' +
        target +
        " / " +
        max +
        " 分</small><small>" +
        p.pct +
        '%</small></div><div class="bar"><i style="width:' +
        p.pct +
        '%"></i></div></a>'
      );
    }).join("") +
    "</div>"
  );
}
function weekStrip(sel, action) {
  const start = monday(sel);
  return (
    '<div class="week">' +
    Array.from({ length: 7 }, (_, i) => {
      const d = shift(start, i);
      return (
        '<button data-act="' +
        action +
        '" data-id="' +
        d +
        '" aria-pressed="' +
        (sel === d) +
        '" class="' +
        (sel === d ? "sel " : "") +
        (due(d).length ? "has" : "") +
        '"><small>周' +
        "一二三四五六日"[i] +
        "</small><b>" +
        Number(d.slice(-2)) +
        "</b><i></i></button>"
      );
    }).join("") +
    "</div>"
  );
}
function home() {
  const ts = due(today),
    done = ts.filter((t) => t.done).length,
    phase =
      db.phases.find((p) => p[0] <= today && p[1] >= today)?.[2] ||
      (today < db.phases[0][0] ? "备考准备" : "阶段复盘");
  const ws = monday(weekDay),
    wt = db.tasks.filter((t) => t.d >= ws && t.d <= shift(ws, 6)),
    sel = due(weekDay);
  return (
    '<section class="hero"><div class="kicker">ECNU 2028 <span>／</span> 个人备考手记</div><h1>学科语文备考书案</h1><p>华东师范大学 · 中国语言文学系 · 非全日制</p><div class="actions"><a class="btn primary" href="#plan">' +
    icon("plan") +
    '查看备考计划</a><a class="btn" href="#subjects">浏览考试科目 ' +
    icon("arrow") +
    '</a></div></section><div class="stats">' +
    metric(
      "距预计初试",
      Math.max(0, Math.round((date("2027-12-25") - date(today)) / 86400000)),
      "天",
      "暂按 2027.12.25 估算",
      "calendar",
      "jade",
    ) +
    metric("目标总分", 420, "/ 500 分", "四门初试科目", "target", "red") +
    metric(
      "累计学习",
      hrs(sum(logs(), "min")),
      "小时",
      "按实际学习时长统计",
      "timer",
      "ochre",
    ) +
    metric(
      "今日完成",
      done,
      "/ " + ts.length + " 项",
      "当前阶段 · " + esc(phase),
      "checklist",
      "blue",
    ) +
    '</div><div class="dashgrid"><section class="panel">' +
    head(
      "今日学习任务",
      "checklist",
      "TODAY",
      btn("添加任务", "task", "", "plus"),
    ) +
    taskList(ts) +
    '</section><section class="panel">' +
    head(
      "本周研读",
      "calendar",
      "WEEKLY",
      '<span class="pill">' +
        ws.slice(5).replace("-", ".") +
        " — " +
        shift(ws, 6).slice(5).replace("-", ".") +
        "</span>",
    ) +
    weekStrip(weekDay, "week") +
    '<div class="week-summary"><span>' +
    momentLabel(weekDay) +
    " · " +
    sel.length +
    " 项任务</span><span>本周 " +
    hrs(sum(wt, "min")) +
    " 小时计划</span></div>" +
    sel
      .slice(0, 2)
      .map((t) => '<div class="mini-task">' + esc(t.title) + "</div>")
      .join("") +
    '<button class="link" data-act="weekplan">查看当日计划 ' +
    icon("arrow") +
    '</button></section></div><section class="section">' +
    head("科目研习", "book", "SUBJECTS") +
    subjectCards() +
    '</section><section class="panel">' +
    head(
      "备考节点",
      "flag",
      "",
      '<a class="link" href="#school">院校与考情 ' + icon("arrow") + "</a>",
    ) +
    "<p>2026 年 12 月开始基础研读，2027 年暑期转入强化，秋季关注报名与网上确认。预计 2027 年 12 月初试、2028 年 9 月入学。</p><small>科目设置参考 2027 届目录，2028 届政策与正式考试日期以当年公告为准。</small></section>"
  );
}
function timeBudget(mode, d, tasks) {
  const stage = d < "2027-07-01" ? 0 : d < "2027-09-01" ? 1 : 2;
  const isRest = [0, 6].includes(date(d).getDay());
  if (mode === "day")
    return (
      "<small>当日可用 " +
      db.hours[stage][isRest ? 1 : 0] +
      " 小时 · " +
      ["本科在读", "毕业暑期", "在职任教"][stage] +
      "</small>"
    );
  if (mode !== "week") return "";
  return (
    '<div class="capacity"><b>每周目标 ' +
    db.weekly +
    ' 小时</b><div class="actions">' +
    SUBJECTS.map(
      ([s, n], i) =>
        "<small>" +
        n +
        " " +
        hrs(
          sum(
            tasks.filter((t) => t.s === s),
            "min",
          ),
        ) +
        " / " +
        Number(((db.weekly * db.allocation[i]) / 100).toFixed(1)) +
        " 小时</small>",
    ).join("") +
    "</div></div>"
  );
}
function plan() {
  const periodStart =
    planMode === "week"
      ? monday(selected)
      : planMode === "month"
        ? selected.slice(0, 7) + "-01"
        : selected;
  const ts = db.tasks
    .filter((t) =>
      planMode === "month"
        ? t.d.startsWith(selected.slice(0, 7))
        : planMode === "week"
          ? t.d >= periodStart && t.d <= shift(periodStart, 6)
          : t.d === selected,
    )
    .sort((a, b) => a.d.localeCompare(b.d));
  const groups = [...new Set(ts.map((t) => t.d))];
  return (
    page(
      "备考计划",
      "STUDY PLANNER",
      "从年度目标，落到每周的章节与每天的阅读。",
    ) +
    '<div class="tabs">' +
    [
      ["day", "日计划"],
      ["week", "周计划"],
      ["month", "月计划"],
      ["year", "年度与阶段"],
    ]
      .map(
        ([k, n]) =>
          '<button data-act="planmode" data-id="' +
          k +
          '" class="' +
          (planMode === k ? "active" : "") +
          '">' +
          n +
          "</button>",
      )
      .join("") +
    "</div>" +
    (planMode === "year"
      ? '<section class="panel">' +
        head("年度研读安排", "plan", "", "" + btn("时间分配", "hours")) +
        db.phases
          .map(
            (p, i) =>
              '<div class="phase"><div class="flexbetween"><div><small>' +
              esc(p[0]) +
              " 至 " +
              esc(p[1]) +
              "</small><h3>" +
              esc(p[2]) +
              '</h3></div><button class="btn" data-act="phase" data-id="' +
              i +
              '">调整阶段</button></div>' +
              SUBJECTS.map(
                ([s, n], j) => "<p>" + tag(s) + " " + esc(p[j + 3]) + "</p>",
              ).join("") +
              "</div>",
          )
          .join("") +
        "</section>"
      : '<section class="panel"><div class="toolbar"><input type="date" aria-label="计划日期" id="plandate" value="' +
        selected +
        '"><button class="link" data-act="today">回到今天</button>' +
        btn("添加任务", "task", "primary", "plus") +
        "</div>" +
        (planMode === "day" ? weekStrip(selected, "plandate") : "") +
        timeBudget(planMode, selected, ts) +
        '<div class="week-summary"><span>' +
        ts.length +
        " 项计划 · 已完成 " +
        ts.filter((t) => t.done).length +
        " 项</span><span>预计 " +
        hrs(sum(ts, "min")) +
        " 小时</span></div>" +
        (groups.length
          ? groups
              .map(
                (d) =>
                  (planMode === "day"
                    ? ""
                    : '<h3 class="phase">' + momentLabel(d) + "</h3>") +
                  taskList(ts.filter((t) => t.d === d)),
              )
              .join("")
          : '<p class="empty">本时段尚无任务，可添加阅读、背诵或答题训练。</p>') +
        "</section>")
  );
}
function subjects(s, cid) {
  if (!subject(s))
    return (
      page(
        "考试科目",
        "SUBJECT INDEX",
        "四门初试科目，共 500 分。选择科目查看研读指引、教材与章节进度。",
      ) + subjectCards()
    );
  const [, name, max, target] = subject(s),
    cs = courses(s),
    c = cs.find((a) => a.id === cid) || (s !== "847" ? cs[0] : null);
  const tabs =
    '<div class="tabs">' +
    SUBJECTS.map(
      ([id, n]) =>
        '<a href="#subjects/' +
        id +
        '" class="' +
        (s === id ? "active" : "") +
        '">' +
        id +
        " " +
        n +
        "</a>",
    ).join("") +
    "</div>";
  let html =
    page(
      c && s === "847" ? c.title : name,
      s + " ／ " + (s === "847" ? "LITERATURE" : "STUDY GUIDE"),
      "科目满分 " + max + " 分 · 个人目标 " + target + " 分",
    ) + tabs;
  if (!c)
    return (
      html +
      '<section class="panel prose">' +
      LIT_EXAM_HTML +
      "<h3>三轮研读</h3><p>第一轮按下列顺序通读教材、观看课程。文学理论基础可与现当代文学并行。第二轮以体裁与思潮串联作家作品，整理比较题。第三轮限时完成论述，用文本细节检验观点。</p></section>" +
      head("课程与教材", "book", "READING LIST") +
      '<div class="courses">' +
      cs
        .map(
          (v, i) =>
            '<a class="course" href="#subjects/847/' +
            v.id +
            '"><small>第 ' +
            (i + 1) +
            " 门</small><h3>" +
            esc(v.title) +
            "</h3><p>" +
            esc(v.author) +
            " · " +
            esc(v.book) +
            "</p><small>" +
            v.chapters.length +
            " 个研读单元 →</small></a>",
        )
        .join("") +
      "</div>"
    );
  html +=
    (s === "847"
      ? '<a class="link" href="#subjects/847">← 返回文学基础课程目录</a>'
      : "") +
    '<section class="panel prose">' +
    head("研读指引", "book") +
    "<p>" +
    esc(c.intro) +
    "</p><h3>参考教材</h3><p>" +
    esc([c.author, c.book].filter(Boolean).join(" · ")) +
    "</p><h3>学习方法</h3><p>" +
    esc(c.method) +
    "</p>" +
    (c.focus ? "<p>" + esc(c.focus) + "</p>" : "") +
    (c.schedule ? "<h3>阶段安排</h3><p>" + esc(c.schedule) + "</p>" : "") +
    '<h3>课程资源</h3><a target="_blank" rel="noopener" href="' +
    esc(c.resource.url) +
    '">' +
    esc(c.resource.title) +
    " ↗</a><p>" +
    esc(c.resource.why) +
    "</p><small>课时、开课批次与访问费用以课程页面当期说明为准。</small></section>";
  return (
    html +
    '<section class="panel prose">' +
    head(
      "章节研读与进度",
      "checklist",
      "",
      "<small>" + c.chapters.length + " 个单元</small>",
    ) +
    c.chapters
      .map((ch, i) => {
        const k = chapterKey(s, c.id, i),
          p = db.progress[k];
        return (
          '<details class="chapter"><summary>' +
          esc(ch.title) +
          " <small>　" +
          (p?.flags.filter(Boolean).length || 0) +
          "/4</small></summary><p><b>学习重点　</b>" +
          esc(ch.points) +
          "</p><p><b>阅读材料　</b>" +
          esc(ch.reading) +
          "</p><p>" +
          esc(ch.guide) +
          "</p>" +
          (CHAPTER_RESOURCES[s]?.[i]
            ? "<p>" +
              sourceLink(
                CHAPTER_RESOURCES[s][i][1],
                CHAPTER_RESOURCES[s][i][0],
              ) +
              "　" +
              esc(CHAPTER_RESOURCES[s][i][2]) +
              "</p>"
            : "") +
          '<div class="actions"><button class="btn" data-act="chapter" data-id="' +
          k +
          '">记录章节进度</button><button class="btn" data-act="newchaptertask" data-id="' +
          k +
          '">加入计划</button></div><small>掌握程度 · ' +
          esc(p?.mastery || "待学习") +
          "　最近复习 · " +
          esc(p?.review || "尚无记录") +
          "</small></details>"
        );
      })
      .join("") +
    "</section>"
  );
}
function records() {
  const entries = logs().sort((a, b) => b.d.localeCompare(a.d)),
    past = db.tasks.filter((t) => t.d <= today),
    done = past.filter((t) => t.done).length,
    over = past.filter((t) => !t.done),
    reviews = db.tasks
      .filter((t) => t.reviewKey && !t.done)
      .sort((a, b) => a.d.localeCompare(b.d));
  const stats =
    '<div class="stats">' +
    [
      ["今日", (t) => t.d === today],
      ["本周", (t) => t.d >= monday(today) && t.d <= today],
      ["本月", (t) => t.d.startsWith(today.slice(0, 7)) && t.d <= today],
      ["累计", () => true],
    ]
      .map(([label, filter]) =>
        metric(
          label + "学习",
          hrs(sum(entries.filter(filter), "min")),
          "小时",
          "共 " + entries.filter(filter).length + " 条记录",
          "clock",
          "jade",
        ),
      )
      .join("") +
    "</div>";
  let html =
    page(
      "学习记录",
      "STUDY LOG",
      "按实际学习时长与章节完成情况，回看备考进度。",
    ) +
    stats +
    '<div class="toolbar">' +
    btn("记录学习", "log", "primary", "plus") +
    btn("导出备份", "export") +
    btn("导入备份", "import") +
    '<input type="file" accept=".json,application/json" id="backup" hidden></div><div class="tabs">' +
    [
      ["summary", "学习统计"],
      ["history", "时长明细"],
      ["pending", "任务与复习"],
    ]
      .map(
        ([k, n]) =>
          '<button class="' +
          (recordMode === k ? "active" : "") +
          '" data-act="recordmode" data-id="' +
          k +
          '">' +
          n +
          "</button>",
      )
      .join("") +
    "</div>";
  if (recordMode === "history")
    return (
      html +
      '<section class="panel">' +
      head("时长明细", "clock") +
      (entries.length
        ? entries
            .map(
              (t) =>
                '<div class="logline flexbetween"><div>' +
                tag(t.s) +
                " <strong>" +
                esc(t.title) +
                "</strong><br><small>" +
                esc(t.d) +
                (t.c
                  ? " · " +
                    esc(courses(t.s).find((c) => c.id === t.c)?.title || "")
                  : "") +
                (t.s === "204"
                  ? " · 新学 " +
                    Number(t.words || 0) +
                    " 词 / 复习 " +
                    Number(t.wordsReview || 0) +
                    " 词"
                  : "") +
                "</small></div><span>" +
                t.min +
                " 分钟</span></div>",
            )
            .join("")
        : '<p class="empty">记录一次学习，或在已完成任务中填写实际时长。</p>') +
      "</section>"
    );
  if (recordMode === "pending")
    return (
      html +
      '<section class="panel">' +
      head("到期未完成任务", "checklist") +
      taskList(over) +
      '</section><section class="panel">' +
      head("待复习章节", "book") +
      (reviews.length
        ? reviews
            .map((t) => "<small>" + esc(t.d) + "</small>" + taskRow(t))
            .join("")
        : '<p class="empty">在章节进度中勾选复习提醒，即可生成复习计划。</p>') +
      "</section>"
    );
  const recent = Array.from({ length: 7 }, (_, i) => {
    const d = shift(today, i - 6);
    return [
      d,
      sum(
        entries.filter((t) => t.d === d),
        "min",
      ),
    ];
  });
  return (
    html +
    '<div class="studycols"><section class="panel">' +
    head("各科学习", "record") +
    SUBJECTS.map(([s, n]) => {
      const p = progress(s);
      return (
        '<div class="phase"><div class="flexbetween"><b>' +
        n +
        "</b><small>" +
        hrs(
          sum(
            entries.filter((t) => t.s === s),
            "min",
          ),
        ) +
        " 小时</small></div><small>已完成 " +
        p.n +
        " / " +
        p.total +
        " 章 · " +
        p.pct +
        '%</small><div class="bar"><i style="width:' +
        p.pct +
        '%"></i></div></div>'
      );
    }).join("") +
    '</section><section class="panel">' +
    head("近七日时长", "clock") +
    recent
      .map(
        ([d, m]) =>
          '<div class="trend"><small>' +
          d.slice(5) +
          '</small><div class="bar"><i style="width:' +
          (100 * m) / Math.max(1, ...recent.map((x) => x[1])) +
          '%"></i></div><small>' +
          m +
          " 分</small></div>",
      )
      .join("") +
    '</section></div><section class="panel">' +
    head("计划与轮次", "plan") +
    "<p>截至今日，完成 " +
    done +
    " / " +
    past.length +
    " 项计划，完成率 " +
    (past.length ? Math.round((done / past.length) * 100) : 0) +
    "%。</p>" +
    [
      [0, 2, "一轮基础"],
      [3, 4, "二轮巩固"],
      [5, 5, "三轮冲刺"],
    ]
      .map(([a, b, n]) => {
        const arr = db.tasks.filter(
          (t) => t.d >= db.phases[a][0] && t.d <= db.phases[b][1],
        );
        return (
          '<div class="logline flexbetween"><span>' +
          n +
          "</span><small>已完成 " +
          arr.filter((t) => t.done).length +
          " / " +
          arr.length +
          " 项</small></div>"
        );
      })
      .join("") +
    "</section>"
  );
}
function render(anim = false) {
  const focused = document.activeElement?.closest("[data-act]");
  const focusId = focused?.dataset.id,
    focusAct = focused?.dataset.act;
  const opened = anim
    ? []
    : [...document.querySelectorAll(".chapter[open]")].map(
        (el) => el.querySelector("[data-act=chapter]").dataset.id,
      );
  let [route, s, c] = nav();
  if (!navs.some((n) => n[0] === route)) route = "home";
  $("nav").innerHTML = navs
    .map(
      ([k, n, i]) =>
        '<a href="#' +
        k +
        '" ' +
        (route === k ? 'class="active" aria-current="page"' : "") +
        ">" +
        icon(i) +
        n +
        "</a>",
    )
    .join("");
  const main = $("#main");
  main.innerHTML =
    route === "plan"
      ? plan()
      : route === "subjects"
        ? subjects(s, c)
        : route === "school"
          ? page(
              "院校与考情",
              "ADMISSIONS",
              "华东师范大学 · 中国语言文学系 · 学科教学（语文）普通在职项目",
            ) +
            '<div class="prose">' +
            SCHOOL_HTML +
            "</div>"
          : route === "records"
            ? records()
            : home();
  for (const section of main.querySelectorAll(".chapter"))
    if (opened.includes(section.querySelector("[data-act=chapter]").dataset.id))
      section.open = true;
  if (!anim && focusAct && focusId) {
    const next = [...main.querySelectorAll("[data-act]")].find(
      (el) => el.dataset.act === focusAct && el.dataset.id === focusId,
    );
    next?.focus({ preventScroll: true });
  }
  if (anim) {
    main.classList.remove("enter");
    void main.offsetWidth;
    main.classList.add("enter");
  }
  document.title = navs.find((n) => n[0] === route)[1] + " · 砚池书房";
}
const input = (name, value, type = "text", extra = "") =>
  '<input type="' +
  type +
  '" name="' +
  name +
  '" value="' +
  esc(value) +
  '" ' +
  extra +
  ">";
const label = (s, html) =>
  "<label>" +
  s +
  html.replace(/^<(select|input) /, '<$1 aria-label="' + esc(s) + '" ') +
  "</label>";
const options = (arr, sel) =>
  arr
    .map(
      ([v, n]) =>
        '<option value="' +
        esc(v) +
        '" ' +
        (String(v) === String(sel) ? "selected" : "") +
        ">" +
        esc(n) +
        "</option>",
    )
    .join("");
const select = (n, arr, v) =>
  '<select name="' + n + '">' + options(arr, v) + "</select>";
const dialog = $("#dialog");
function modal(title, content, onSave, left = "") {
  $("#dialog-inner").innerHTML =
    '<div class="heading"><h2>' +
    title +
    '</h2><button aria-label="关闭" data-act="close">' +
    icon("close") +
    '</button></div><form class="form">' +
    content +
    '<div class="actions">' +
    left +
    btn("取消", "close") +
    '<button class="btn primary" type="submit">保存</button></div></form>';
  const form = dialog.querySelector("form");
  form.querySelectorAll("[data-act]").forEach((b) => (b.type = "button"));
  form.onsubmit = (e) => {
    e.preventDefault();
    if (onSave(Object.fromEntries(new FormData(form)), form) === false) return;
    const saved = save();
    dialog.close();
    render();
    if (saved) toast("已保存");
  };
  if (!dialog.open) dialog.showModal();
  return form;
}
function associated(form, s, c, i) {
  const sync = (course, idx) => {
    const sub = form.elements.s.value,
      cs = courses(sub);
    form.elements.c.innerHTML = options(
      [["", "整门科目"], ...cs.map((a) => [a.id, a.title])],
      course,
    );
    const current = cs.find((a) => a.id === form.elements.c.value);
    form.elements.ch.innerHTML = options(
      [
        [-1, "不限章节"],
        ...(current?.chapters || []).map((a, i) => [i, a.title]),
      ],
      idx,
    );
    form.querySelector(".words")?.toggleAttribute("hidden", sub !== "204");
  };
  sync(c, i);
  form.elements.s.onchange = () => sync("", -1);
  form.elements.c.onchange = () => sync(form.elements.c.value, -1);
}
function editTask(id, chapterId, asLog = false) {
  const original = db.tasks.find((t) => t.id === id);
  const [sub, cid, idx] = chapterId?.split("/") || [];
  const t =
    original ||
    task(
      chapterId ? "研读 · " + chapter(sub, cid, idx).title : "",
      sub || "847",
      asLog ? today : nav()[0] === "plan" ? selected : today,
      30,
      cid || "",
      idx ?? -1,
    );
  const fields =
    label(
      asLog ? "学习内容" : "任务名称",
      input("title", t.title, "text", 'required maxlength="180" autofocus'),
    ) +
    '<div class="fieldgrid">' +
    label(
      "科目",
      select(
        "s",
        SUBJECTS.map((x) => [x[0], x[1]]),
        t.s,
      ),
    ) +
    label("日期", input("d", t.d, "date", "required")) +
    label("课程", select("c", [], "")) +
    label("章节", select("ch", [], "")) +
    '</div><div class="fieldgrid">' +
    label(
      asLog ? "学习时长（分钟）" : "预计时长（分钟）",
      input("min", t.min, "number", 'required min="1" max="1440"'),
    ) +
    (!asLog
      ? label(
          "实际时长（分钟）",
          input("actual", t.actual, "number", 'required min="0" max="1440"'),
        )
      : "") +
    "</div>" +
    (!asLog
      ? label(
          "任务状态",
          select(
            "done",
            [
              [0, "待完成"],
              [1, "已完成"],
            ],
            t.done ? 1 : 0,
          ),
        )
      : "") +
    '<div class="words"><div class="fieldgrid">' +
    label(
      "新学词数",
      input("words", t.words || 0, "number", 'min="0" step="1"'),
    ) +
    label(
      "复习词数",
      input("wordsReview", t.wordsReview || 0, "number", 'min="0" step="1"'),
    ) +
    "</div></div>";
  const form = modal(
    asLog ? "记录学习" : original ? "编辑任务" : "添加学习任务",
    fields,
    (f) => {
      const value = {
        ...t,
        ...f,
        title: f.title.trim(),
        ch: Number(f.ch),
        min: Number(f.min),
        actual: Number(f.actual || 0),
        words: Number(f.words || 0),
        wordsReview: Number(f.wordsReview || 0),
        done: f.done === "1",
      };
      if (!value.title) {
        toast("请填写学习内容");
        return false;
      }
      if (asLog) db.logs.push(value);
      else {
        if (value.done && !t.done) value.completed = today;
        if (!value.done) delete value.completed;
        if (original && original.d !== value.d) {
          delete original.seedPhase;
          delete value.seedPhase;
        }
        if (original) Object.assign(original, value);
        else db.tasks.push(value);
      }
    },
    original
      ? '<button class="danger" data-act="delete" data-id="' +
          esc(id) +
          '">删除任务</button>'
      : "",
  );
  associated(form, t.s, t.c, t.ch);
}
function editProgress(k) {
  const [s, c, i] = k.split("/"),
    name = chapter(s, c, i).title,
    p = db.progress[k] || { flags: [false, false, false, false] };
  modal(
    "章节进度",
    "<p>" +
      esc(name) +
      '</p><div class="fieldgrid">' +
      stages
        .map(
          (n, j) =>
            '<label class="tick"><input type="checkbox" name="f' +
            j +
            '" ' +
            (p.flags[j] ? "checked" : "") +
            ">" +
            n +
            "</label>",
        )
        .join("") +
      "</div>" +
      label(
        "掌握程度",
        select(
          "mastery",
          ["待学习", "初步理解", "能够复述", "独立运用"].map((n) => [n, n]),
          p.mastery,
        ),
      ) +
      '<div class="fieldgrid">' +
      label(
        "首次学习日期",
        input("first", p.first || today, "date", "required"),
      ) +
      label("最近复习日期", input("review", p.review || "", "date")) +
      '</div><label class="tick"><input type="checkbox" name="remind">安排第 1、3、7、14、30 天复习</label>',
    (f) => {
      db.progress[k] = {
        flags: stages.map((_, j) => !!f["f" + j]),
        mastery: f.mastery,
        review: f.review,
        first: f.first,
      };
      if (f.remind)
        for (const n of [1, 3, 7, 14, 30])
          if (!db.tasks.some((t) => t.reviewKey === k && t.interval === n))
            db.tasks.push({
              ...task("复习 · " + name, s, shift(f.first, n), 20, c, Number(i)),
              reviewKey: k,
              interval: n,
            });
    },
  );
}
function editPhase(id) {
  const p = db.phases[id];
  modal(
    "调整阶段",
    '<p class="note">更改日期会按新阶段长度移动尚未完成的预设任务，手动改期的任务保留原安排。</p>' +
      label("阶段名称", input("name", p[2], "text", "required")) +
      '<div class="fieldgrid">' +
      label("起始日期", input("start", p[0], "date", "required")) +
      label("结束日期", input("end", p[1], "date", "required")) +
      "</div>" +
      SUBJECTS.map(([s, n], i) =>
        label(n, input(s, p[i + 3], "text", "required")),
      ).join(""),
    (f) => {
      if (
        f.start > f.end ||
        (+id > 0 && f.start <= db.phases[+id - 1][1]) ||
        (+id < db.phases.length - 1 && f.end >= db.phases[+id + 1][0])
      ) {
        toast("阶段日期需按先后排列，且不能重叠");
        return false;
      }
      if (f.start !== p[0] || f.end !== p[1]) {
        const oldSpan = Math.max(1, date(p[1]) - date(p[0])),
          newDays = Math.round((date(f.end) - date(f.start)) / 86400000);
        db.tasks
          .filter((t) => !t.done && t.seedPhase === Number(id))
          .forEach((t) => {
            const fraction = Math.min(
              1,
              Math.max(0, (date(t.d) - date(p[0])) / oldSpan),
            );
            t.d = shift(f.start, Math.round(fraction * newDays));
          });
      }
      db.phases[id] = [f.start, f.end, f.name, ...SUBJECTS.map(([s]) => f[s])];
    },
  );
}
function hoursForm() {
  modal(
    "学习时间分配",
    label(
      "每周学习目标（小时）",
      input(
        "weekly",
        db.weekly,
        "number",
        'required min="0" max="168" step=".5"',
      ),
    ) +
      ["本科在读", "毕业暑期", "在职任教"]
        .map(
          (n, i) =>
            "<div><b>" +
            n +
            '</b><div class="fieldgrid">' +
            ["工作日", "休息日"]
              .map((l, j) =>
                label(
                  l + "（小时 / 天）",
                  input(
                    "h" + i + j,
                    db.hours[i][j],
                    "number",
                    'required min="0" max="24" step=".5"',
                  ),
                ),
              )
              .join("") +
            "</div></div>",
        )
        .join("") +
      '<div class="fieldgrid">' +
      SUBJECTS.map(([s, n], i) =>
        label(
          n + "占比（%）",
          input(s, db.allocation[i], "number", 'required min="0" max="100"'),
        ),
      ).join("") +
      "</div>",
    (f) => {
      const a = SUBJECTS.map(([s]) => Number(f[s]));
      if (a.reduce((a, b) => a + b, 0) !== 100) {
        toast("四科占比之和应为 100%");
        return false;
      }
      db.allocation = a;
      db.weekly = Number(f.weekly);
      db.hours = db.hours.map((_, i) => [
        Number(f["h" + i + "0"]),
        Number(f["h" + i + "1"]),
      ]);
    },
  );
}
function exportData() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "砚池书房备份-" + today + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act,
    id = b.dataset.id;
  switch (act) {
    case "close":
      return dialog.close();
    case "task":
      return editTask(id);
    case "log":
      return editTask(null, null, true);
    case "chapter":
      return editProgress(id);
    case "newchaptertask":
      return editTask(null, id);
    case "phase":
      return editPhase(id);
    case "hours":
      return hoursForm();
    case "toggle": {
      const t = db.tasks.find((t) => t.id === id);
      t.done = !t.done;
      if (t.done) {
        t.completed = today;
        if (t.reviewKey && db.progress[t.reviewKey])
          db.progress[t.reviewKey].review = today;
      } else delete t.completed;
      save();
      break;
    }
    case "delete":
      if (confirm("删除这项任务及其关联的时长记录？")) {
        db.tasks = db.tasks.filter((t) => t.id !== id);
        save();
        dialog.close();
      } else return;
      break;
    case "week":
      weekDay = id;
      break;
    case "weekplan":
      selected = weekDay;
      planMode = "day";
      location.hash = "plan";
      return;
    case "plandate":
      selected = id;
      break;
    case "today":
      selected = today;
      break;
    case "planmode":
      planMode = id;
      break;
    case "recordmode":
      recordMode = id;
      break;
    case "export":
      return exportData();
    case "import":
      return $("#backup").click();
    default:
      return;
  }
  render();
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "plandate" && validDate(e.target.value)) {
    selected = e.target.value;
    render();
  }
  if (e.target.id === "backup") {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const x = JSON.parse(await file.text());
      if (!validate(x)) throw Error();
      if (
        confirm(
          "用备份中的 " +
            x.tasks.length +
            " 项任务和 " +
            x.logs.length +
            " 条独立学习记录替换当前数据？",
        )
      ) {
        db = x;
        loadError = false;
        if (save()) toast("已恢复备份");
        render();
      }
    } catch {
      toast("无法读取备份，请选择有效的书房 JSON 文件");
    }
    e.target.value = "";
  }
});
window.addEventListener("hashchange", () => {
  if (dialog.open) dialog.close();
  window.scrollTo(0, 0);
  render(true);
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
$("#topdate").innerHTML =
  icon("calendar") +
  new Date().toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
render(true);
if (loadError) toast("本地数据暂不可用，请导入备份或导出本次记录");
