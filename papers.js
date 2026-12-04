"use strict";

(() => {
  const TYPE_ORDER = ["fill_blank", "definition", "short_answer", "essay"];
  const TYPE_LABELS = {
    fill_blank: "填空题",
    definition: "名词解释",
    short_answer: "简答题",
    essay: "论述题",
  };

  let bundlePromise = null;
  let cachedBundle = null;
  let searchDebounceTimer = null;

  const state = {
    year: null,
    type: "all",
    query: "",
    course: "all",
    topic: "all",
    statsMetric: "score",
    activeStatYear: null,
    composing: false,
  };

  const escapeHtml = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  function loadBundle() {
    if (cachedBundle) return Promise.resolve(cachedBundle);
    if (!bundlePromise) {
      const fetchJson = (url) =>
        fetch(url).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        });

      bundlePromise = Promise.all([
        fetchJson("data/847_questions_2003_2026.json"),
        fetchJson("data/847_answers_2003_2026.json"),
        fetchJson("data/847_taxonomy.json").catch(() => ({
          schema_version: 1,
          courses: [],
          mappings: {},
        })),
      ])
        .then(([questionsData, answersData, taxonomyData]) => {
          const papers = Array.isArray(questionsData?.papers)
            ? questionsData.papers
            : [];
          const answers = answersData?.answers || {};
          const rawMappings = taxonomyData?.mappings || {};
          const normalizedMappings = new Map();
          const courseSet = new Set();
          const topicSet = new Set();

          Object.entries(rawMappings).forEach(([qid, entry]) => {
            if (!entry || typeof entry !== "object") return;
            const courses = Array.isArray(entry.courses)
              ? entry.courses.filter(Boolean)
              : entry.course
                ? [entry.course]
                : [];
            const topics = Array.isArray(entry.topics)
              ? entry.topics.filter(Boolean)
              : [];
            if (courses.length || topics.length) {
              normalizedMappings.set(qid, { courses, topics });
              courses.forEach((c) => courseSet.add(c));
              topics.forEach((t) => topicSet.add(t));
            }
          });

          const questionIndex = [];
          papers.forEach((paper) => {
            (paper.sections || []).forEach((section) => {
              (section.questions || []).forEach((q) => {
                const tax = normalizedMappings.get(q.id) || {
                  courses: [],
                  topics: [],
                };
                questionIndex.push({
                  year: paper.year,
                  paper,
                  section,
                  question: q,
                  courses: tax.courses,
                  topics: tax.topics,
                });
              });
            });
          });

          if (!state.year && papers.length) {
            state.year = String(papers[0].year);
          }
          if (!state.activeStatYear && papers.length) {
            state.activeStatYear = papers[0].year;
          }

          cachedBundle = {
            questionsData,
            papers,
            answers,
            taxonomy: {
              courses: Array.isArray(taxonomyData?.courses)
                ? taxonomyData.courses
                : [],
              courseTopics: taxonomyData?.courseTopics || {},
              mappings: normalizedMappings,
              hasData: normalizedMappings.size > 0,
              usedCourses: courseSet,
              usedTopics: [...topicSet].sort((a, b) =>
                a.localeCompare(b, "zh-CN"),
              ),
            },
            questionIndex,
          };
          return cachedBundle;
        })
        .catch((err) => {
          bundlePromise = null;
          throw err;
        });
    }
    return bundlePromise;
  }

  function highlightText(raw, query) {
    const text = String(raw);
    const trimmed = query.trim();
    if (!trimmed) return escapeHtml(text);
    const lowerText = text.toLowerCase();
    const lowerQuery = trimmed.toLowerCase();
    const len = lowerQuery.length;
    let cursor = 0;
    let out = "";
    while (cursor < text.length) {
      const idx = lowerText.indexOf(lowerQuery, cursor);
      if (idx === -1) {
        out += escapeHtml(text.slice(cursor));
        break;
      }
      if (idx > cursor) {
        out += escapeHtml(text.slice(cursor, idx));
      }
      out += `<mark class="q-highlight">${escapeHtml(text.slice(idx, idx + len))}</mark>`;
      cursor = idx + len;
    }
    return out;
  }

  function formatQuestionStem(text, query) {
    const lines = String(text).split("\n");
    const useBlankSpan = !query.trim().includes("_");
    return lines
      .map((line) => {
        if (!useBlankSpan) return highlightText(line, query);
        return line
          .split(/(_{2,})/)
          .map((part) =>
            /^_{2,}$/.test(part)
              ? `<span class="q-blank" aria-label="填空处"></span>`
              : highlightText(part, query),
          )
          .join("");
      })
      .join("<br>");
  }

  function formatAnswerHtml(answerRecord) {
    const raw = answerRecord?.answer;
    if (!raw || !raw.trim()) {
      return `<p class="q-missing">待补充</p>`;
    }
    const blocks = raw.trim().split(/\n{2,}/);
    return blocks
      .map((block) => {
        const trimmed = block.trim();
        const labelMatch = trimmed.match(/^(【提示】|【参考答案】)([\s\S]*)$/);
        if (labelMatch) {
          const [, label, rest] = labelMatch;
          const restHtml = escapeHtml(rest.replace(/^\s+/, "")).replace(
            /\n/g,
            "<br>",
          );
          return `<p><span class="ans-label">${escapeHtml(label)}</span>${restHtml}</p>`;
        }
        const isBullet = /^-\s+/.test(trimmed);
        const bodyHtml = escapeHtml(trimmed).replace(/\n/g, "<br>");
        return `<p${isBullet ? ' class="ans-bullet"' : ""}>${bodyHtml}</p>`;
      })
      .join("");
  }

  function selectionNote(section) {
    const sel = section.selection;
    if (!sel) return "";
    const total = section.questions.length;
    const mandatory = Array.isArray(sel.mandatory_numbers)
      ? sel.mandatory_numbers
      : [];
    const req = Number(sel.required_count);
    if (!req || (req >= total && mandatory.length === 0)) return "";
    if (mandatory.length > 0) {
      const optionalReq = Math.max(0, req - mandatory.length);
      return `第 ${mandatory.join("、")} 题必做，其余 ${total - mandatory.length} 题选做 ${optionalReq} 题`;
    }
    return `${total} 题选做 ${req} 题`;
  }

  function questionTag(section, question) {
    const sel = section.selection;
    if (!sel) return "";
    const total = section.questions.length;
    const mandatory = Array.isArray(sel.mandatory_numbers)
      ? sel.mandatory_numbers
      : [];
    const req = Number(sel.required_count);
    if (!req || (req >= total && mandatory.length === 0)) return "";
    if (mandatory.includes(question.number)) {
      return `<span class="q-tag is-mandatory">必做</span>`;
    }
    return `<span class="q-tag">选做</span>`;
  }

  function renderQuestionItem(
    { question, section, year, topics = [] },
    answers,
    { showYear = false, showType = false, query = "" } = {},
  ) {
    const ansId = `ans-${question.id}`;
    const numText = String(question.number).padStart(2, "0");
    const tagHtml = questionTag(section, question);
    const topicHtml = topics.length
      ? topics
          .map((t) => `<span class="q-topic">${escapeHtml(t)}</span>`)
          .join("")
      : "";
    return `
      <li class="q-item" data-qid="${escapeHtml(question.id)}">
        <div class="q-meta">
          <span class="q-num">${numText}</span>
          ${showYear ? `<span class="q-year">${year} 年</span>` : ""}
          ${showType ? `<span class="q-type">${escapeHtml(section.title)}</span>` : ""}
          <span class="q-points">${question.points} 分</span>
          ${tagHtml}
          ${topicHtml}
        </div>
        <div class="q-stem">${formatQuestionStem(question.question, query)}</div>
        <div class="q-actions">
          <button
            type="button"
            class="q-toggle"
            aria-expanded="false"
            aria-controls="${escapeHtml(ansId)}"
          >
            <span class="q-toggle-icon" aria-hidden="true"></span>
            <span class="q-toggle-text">查看答案</span>
          </button>
        </div>
        <div class="q-answer-panel" id="${escapeHtml(ansId)}" aria-hidden="true">
          <div class="q-answer-inner">
            <div class="q-answer-body">${formatAnswerHtml(answers[question.id])}</div>
          </div>
        </div>
      </li>`;
  }

  function matchesFilter(entry, { year, type, query, course, topic }) {
    if (year !== "all" && String(entry.year) !== String(year)) return false;
    if (type !== "all" && entry.section.type !== type) return false;
    if (course !== "all" && !entry.courses.includes(course)) return false;
    if (topic !== "all" && !entry.topics.includes(topic)) return false;
    if (query) {
      const qLower = query.toLowerCase();
      if (!entry.question.question.toLowerCase().includes(qLower)) return false;
    }
    return true;
  }

  function computeTypeCounts(bundle) {
    const counts = { all: 0 };
    TYPE_ORDER.forEach((t) => {
      counts[t] = 0;
    });
    bundle.questionIndex.forEach((entry) => {
      const ok = matchesFilter(entry, {
        year: state.year,
        type: "all",
        query: state.query.trim(),
        course: state.course,
        topic: state.topic,
      });
      if (ok) {
        counts.all += 1;
        counts[entry.section.type] = (counts[entry.section.type] || 0) + 1;
      }
    });
    return counts;
  }

  function renderPapersStage(bundle) {
    const query = state.query.trim();
    const matched = bundle.questionIndex.filter((entry) =>
      matchesFilter(entry, {
        year: state.year,
        type: state.type,
        query,
        course: state.course,
        topic: state.topic,
      }),
    );

    let crossYearHint = "";
    if (
      state.year !== "all" &&
      (query || state.course !== "all" || state.topic !== "all")
    ) {
      const allYearsCount = bundle.questionIndex.filter((entry) =>
        matchesFilter(entry, {
          year: "all",
          type: state.type,
          query,
          course: state.course,
          topic: state.topic,
        }),
      ).length;
      if (allYearsCount > matched.length) {
        crossYearHint = `<p class="papers-hint">当前仅检索 ${escapeHtml(state.year)} 年（${matched.length} 题）。<button type="button" class="inline-action" data-switch-all-years>在全部 24 年中查看全部 ${allYearsCount} 题 →</button></p>`;
      }
    }

    if (!matched.length) {
      return `${crossYearHint}<div class="papers-empty"><p>当前筛选条件下暂无真题。</p><button type="button" class="inline-action" data-reset-filters>重置筛选条件</button></div>`;
    }

    if (state.year !== "all") {
      const paper = bundle.papers.find(
        (p) => String(p.year) === String(state.year),
      );
      if (!paper) return "";
      const matchedIds = new Set(matched.map((m) => m.question.id));
      const sectionsHtml = paper.sections
        .map((section) => {
          const qs = section.questions.filter((q) => matchedIds.has(q.id));
          if (!qs.length) return "";
          const rule = selectionNote(section);
          const listHtml = qs
            .map((q) => {
              const tax = bundle.taxonomy.mappings.get(q.id);
              return renderQuestionItem(
                {
                  question: q,
                  section,
                  year: paper.year,
                  topics: tax?.topics || [],
                },
                bundle.answers,
                { query },
              );
            })
            .join("");
          return `
            <section class="paper-section">
              <div class="paper-section-head">
                <h3>${escapeHtml(section.title)}</h3>
                <p class="paper-instruction">${escapeHtml(section.instruction)}</p>
                ${rule ? `<p class="paper-selection-note">${escapeHtml(rule)}</p>` : ""}
              </div>
              <ol class="q-list">${listHtml}</ol>
            </section>`;
        })
        .join("");

      const totalPaperQuestions = paper.sections.reduce(
        (sum, s) => sum + s.questions.length,
        0,
      );
      const countText =
        matched.length === totalPaperQuestions
          ? `共 ${paper.sections.length} 大题 · ${totalPaperQuestions} 小题`
          : `筛选显示 ${matched.length} / ${totalPaperQuestions} 小题`;

      return `
        ${crossYearHint}
        <article class="paper-sheet">
          <header class="paper-head">
            <div>
              <h3>${paper.year} 年 847 文学基础真题</h3>
              <p class="paper-meta">${countText} · 满分 ${paper.total_score} 分</p>
            </div>
            <button type="button" class="batch-toggle" data-batch-answers aria-pressed="false">展开全部答案</button>
          </header>
          ${sectionsHtml}
        </article>`;
    }

    const byYear = new Map();
    matched.forEach((entry) => {
      if (!byYear.has(entry.year)) byYear.set(entry.year, []);
      byYear.get(entry.year).push(entry);
    });

    const groupsHtml = [...byYear.entries()]
      .map(([yr, entries]) => {
        const itemsHtml = entries
          .map((entry) =>
            renderQuestionItem(entry, bundle.answers, {
              showType: true,
              query,
            }),
          )
          .join("");
        return `
          <section class="paper-year-group">
            <div class="paper-year-head">
              <h3>${yr} 年</h3>
              <span>${entries.length} 题</span>
              <button type="button" class="inline-action" data-jump-year="${yr}">查看完整试卷 →</button>
            </div>
            <ol class="q-list">${itemsHtml}</ol>
          </section>`;
      })
      .join("");

    return `
      ${crossYearHint}
      <article class="paper-sheet is-multi">
        <header class="paper-head">
          <div>
            <h3>历年真题检索结果</h3>
            <p class="paper-meta">共匹配 ${matched.length} 题 · 涉及 ${byYear.size} 套试卷</p>
          </div>
          <button type="button" class="batch-toggle" data-batch-answers aria-pressed="false">展开全部答案</button>
        </header>
        ${groupsHtml}
      </article>`;
  }

  function buildTopicOptionsHtml(bundle) {
    const courseTopics = bundle.taxonomy.courseTopics || {};
    if (state.course !== "all" && Array.isArray(courseTopics[state.course])) {
      return courseTopics[state.course]
        .filter((t) => bundle.taxonomy.usedTopics.includes(t))
        .map(
          (t) =>
            `<option value="${escapeHtml(t)}"${state.topic === t ? " selected" : ""}>${escapeHtml(t)}</option>`,
        )
        .join("");
    }
    const groups = bundle.taxonomy.courses
      .filter((c) => Array.isArray(courseTopics[c.id]) && courseTopics[c.id].length)
      .map((c) => {
        const opts = courseTopics[c.id]
          .filter((t) => bundle.taxonomy.usedTopics.includes(t))
          .map(
            (t) =>
              `<option value="${escapeHtml(t)}"${state.topic === t ? " selected" : ""}>${escapeHtml(t)}</option>`,
          )
          .join("");
        return opts ? `<optgroup label="${escapeHtml(c.title)}">${opts}</optgroup>` : "";
      })
      .join("");
    if (groups) return groups;
    return bundle.taxonomy.usedTopics
      .map(
        (t) =>
          `<option value="${escapeHtml(t)}"${state.topic === t ? " selected" : ""}>${escapeHtml(t)}</option>`,
      )
      .join("");
  }

  function renderTaxonomyFilters(bundle) {
    if (!bundle.taxonomy.hasData) return "";
    const courseOptions = bundle.taxonomy.courses
      .filter((c) => bundle.taxonomy.usedCourses.has(c.id))
      .map(
        (c) =>
          `<option value="${escapeHtml(c.id)}"${state.course === c.id ? " selected" : ""}>${escapeHtml(c.title)}</option>`,
      )
      .join("");
    const topicOptions = buildTopicOptionsHtml(bundle);
    return `
      <div class="paper-tax-filters">
        <label>
          <span>课程</span>
          <select data-filter-course>
            <option value="all">全部课程</option>
            ${courseOptions}
          </select>
        </label>
        ${
          topicOptions
            ? `<label>
          <span>知识点</span>
          <select data-filter-topic>
            <option value="all">全部知识点</option>
            ${topicOptions}
          </select>
        </label>`
            : ""
        }
      </div>`;
  }

  function renderPapersShell(bundle) {
    const counts = computeTypeCounts(bundle);
    const yearsHtml = [
      `<button type="button" class="year-chip" data-year="all" aria-pressed="${state.year === "all"}">全部</button>`,
      ...bundle.papers.map(
        (p) =>
          `<button type="button" class="year-chip" data-year="${p.year}" aria-pressed="${String(state.year) === String(p.year)}">${p.year}</button>`,
      ),
    ].join("");

    const typesHtml = [
      ["all", "全部题型"],
      ...TYPE_ORDER.map((t) => [t, TYPE_LABELS[t]]),
    ]
      .map(
        ([key, label]) =>
          `<button type="button" data-qtype="${key}" aria-pressed="${state.type === key}">${label}<span class="type-count">${counts[key] || 0}</span></button>`,
      )
      .join("");

    return `
      <div class="papers-controls">
        <div class="year-bar" role="group" aria-label="选择年份">
          <span class="control-label">年份</span>
          <div class="year-grid">${yearsHtml}</div>
        </div>
        <div class="filter-row">
          <div class="segmented paper-type-tabs" role="group" aria-label="按题型筛选">
            ${typesHtml}
          </div>
          <div class="paper-search">
            <label class="sr-only" for="paper-search-input">搜索题目关键词</label>
            <input
              id="paper-search-input"
              type="search"
              data-paper-search
              value="${escapeHtml(state.query)}"
              placeholder="搜索题目关键词，如：意境、鲁迅、叙事……"
              autocomplete="off"
            />
            <button type="button" class="search-clear" data-search-clear ${state.query ? "" : "hidden"} aria-label="清空关键词">×</button>
          </div>
        </div>
        ${renderTaxonomyFilters(bundle)}
      </div>
      <div class="papers-stage" aria-live="polite">
        ${renderPapersStage(bundle)}
      </div>`;
  }

  function buildStatsData(papers) {
    const chronological = [...papers].reverse();
    const typeTotals = {};
    TYPE_ORDER.forEach((t) => {
      typeTotals[t] = { count: 0, years: [], minScore: Infinity, maxScore: 0 };
    });

    const rows = chronological.map((p) => {
      const byType = {};
      TYPE_ORDER.forEach((t) => {
        byType[t] = { count: 0, score: 0, hasSelection: false };
      });
      let totalCount = 0;
      let hasSelection = false;
      p.sections.forEach((s) => {
        const t = s.type;
        const c = s.questions.length;
        const sc = s.section_score;
        byType[t].count += c;
        byType[t].score += sc;
        totalCount += c;
        if (
          s.selection &&
          (s.selection.required_count < c ||
            (s.selection.mandatory_numbers || []).length > 0)
        ) {
          byType[t].hasSelection = true;
          hasSelection = true;
        }
        typeTotals[t].count += c;
        typeTotals[t].years.push(p.year);
        typeTotals[t].minScore = Math.min(typeTotals[t].minScore, sc);
        typeTotals[t].maxScore = Math.max(typeTotals[t].maxScore, sc);
      });
      return {
        year: p.year,
        totalScore: p.total_score,
        totalCount,
        hasSelection,
        byType,
      };
    });

    return { rows, typeTotals };
  }

  function formatStatReadout(row) {
    if (!row) return "";
    const parts = TYPE_ORDER.filter((t) => row.byType[t].count > 0).map(
      (t) =>
        `${TYPE_LABELS[t]} ${row.byType[t].count} 题（${row.byType[t].score} 分）`,
    );
    return `
      <span class="readout-main"><strong>${row.year} 年</strong> · 共 ${row.totalCount} 题 · 满分 ${row.totalScore} 分${row.hasSelection ? "（含选做题）" : ""}：${parts.join(" · ")}</span>
      <button type="button" class="inline-action" data-stats-jump="${row.year}">查看 ${row.year} 年真题 ↑</button>`;
  }

  function renderStatsChart(stats) {
    const isScore = state.statsMetric === "score";
    const rows = stats.rows;
    const maxVal = isScore
      ? 150
      : Math.max(...rows.map((r) => r.totalCount), 18);
    const step = isScore ? 50 : 5;
    const axisTop = Math.ceil(maxVal / step) * step;
    const ticks = [];
    for (let v = 0; v <= axisTop; v += step) ticks.push(v);

    const left = 40;
    const right = 14;
    const top = 16;
    const bottom = 186;
    const width = 760;
    const height = 216;
    const plotWidth = width - left - right;
    const colWidth = plotWidth / rows.length;
    const barWidth = Math.min(18, colWidth * 0.62);
    const yPos = (v) => bottom - (v / axisTop) * (bottom - top);

    const gridSvg = ticks
      .map(
        (t) => `
        <path class="stats-grid" d="M${left} ${yPos(t).toFixed(1)}H${width - right}" />
        <text class="stats-axis" x="${left - 8}" y="${yPos(t).toFixed(1)}" text-anchor="end" dominant-baseline="middle">${t}</text>`,
      )
      .join("");

    const barsSvg = rows
      .map((row, idx) => {
        const cx = left + colWidth * (idx + 0.5);
        const bx = cx - barWidth / 2;
        let acc = 0;
        const segments = TYPE_ORDER.map((t) => {
          const val = isScore ? row.byType[t].score : row.byType[t].count;
          if (!val) return "";
          const y0 = yPos(acc);
          acc += val;
          const y1 = yPos(acc);
          const h = Math.max(1, y0 - y1);
          return `<rect class="seg-${t}" x="${bx.toFixed(1)}" y="${y1.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${h.toFixed(1)}" rx="1" />`;
        }).join("");

        const active = Number(state.activeStatYear) === row.year;
        const shortYr = String(row.year).slice(2);
        return `
          <g
            class="stats-bar-col${active ? " is-active" : ""}"
            data-stat-year="${row.year}"
            tabindex="0"
            role="button"
            aria-label="${row.year} 年，共 ${row.totalCount} 题，满分 ${row.totalScore} 分"
          >
            <rect class="stats-hit" x="${(cx - colWidth / 2).toFixed(1)}" y="${top}" width="${colWidth.toFixed(1)}" height="${bottom - top + 24}" />
            ${segments}
            <text class="stats-xlabel" x="${cx.toFixed(1)}" y="${bottom + 16}" text-anchor="middle">${shortYr}</text>
          </g>`;
      })
      .join("");

    const activeRow =
      rows.find((r) => r.year === Number(state.activeStatYear)) ||
      rows[rows.length - 1];

    return `
      <div class="stats-chart-head">
        <div class="segmented" role="group" aria-label="统计维度">
          <button type="button" data-stats-metric="score" aria-pressed="${isScore}">分值构成（分）</button>
          <button type="button" data-stats-metric="count" aria-pressed="${!isScore}">题目数量（题）</button>
        </div>
        <ul class="stats-legend" aria-label="题型图例">
          ${TYPE_ORDER.map((t) => `<li><i class="seg-${t}"></i>${TYPE_LABELS[t]}</li>`).join("")}
        </ul>
      </div>
      <div class="stats-readout" aria-live="polite">${formatStatReadout(activeRow)}</div>
      <div class="stats-scroll" tabindex="0" role="region" aria-label="2003至2026年847真题演变图表">
        <svg class="stats-svg" viewBox="0 0 ${width} ${height}">
          ${gridSvg}
          ${barsSvg}
        </svg>
      </div>`;
  }

  function renderStatsSection(bundle) {
    const stats = buildStatsData(bundle.papers);
    const totalQuestions = stats.rows.reduce((s, r) => s + r.totalCount, 0);
    const totalPapers = stats.rows.length;
    const minYear = stats.rows[0]?.year || 2003;
    const maxYear = stats.rows[stats.rows.length - 1]?.year || 2026;

    const typeCards = TYPE_ORDER.map((t) => {
      const info = stats.typeTotals[t];
      const yrs = info.years;
      const spanText =
        yrs.length === totalPapers
          ? `${minYear}—${maxYear} 年`
          : `${Math.min(...yrs)}—${Math.max(...yrs)} 年`;
      const scoreSpan =
        info.minScore === info.maxScore
          ? `${info.minScore} 分`
          : `${info.minScore}–${info.maxScore} 分`;
      return `
        <div class="stats-type-item">
          <dt><i class="seg-${t}"></i>${TYPE_LABELS[t]}</dt>
          <dd><strong>${info.count}</strong> 题</dd>
          <small>${spanText} · 单卷 ${scoreSpan}</small>
        </div>`;
    }).join("");

    const tableRows = [...stats.rows]
      .reverse()
      .map((r) => {
        const cell = (t) =>
          r.byType[t].count
            ? `${r.byType[t].count} 题 / ${r.byType[t].score} 分`
            : "—";
        const notes = TYPE_ORDER.filter((t) => r.byType[t].hasSelection).map(
          (t) => `${TYPE_LABELS[t]}含选做`,
        );
        return `<tr>
          <td>${r.year}</td>
          <td>${r.totalScore}</td>
          <td>${cell("fill_blank")}</td>
          <td>${cell("definition")}</td>
          <td>${cell("short_answer")}</td>
          <td>${cell("essay")}</td>
          <td>${r.totalCount} 题</td>
          <td>${notes.length ? notes.join("；") : "必做"}</td>
        </tr>`;
      })
      .join("");

    return `
      <dl class="stats-summary">
        <div><dt>试卷年份</dt><dd>${minYear}—${maxYear} 年（${totalPapers} 套）</dd></div>
        <div><dt>真题总量</dt><dd>${totalQuestions} 题</dd></div>
        <div><dt>试卷满分</dt><dd>150 分</dd></div>
      </dl>
      <div class="stats-chart-box">${renderStatsChart(stats)}</div>
      <dl class="stats-types">${typeCards}</dl>
      <details class="chapter stats-table-details">
        <summary><span>表</span><b>历年题型、题量与分值明细（${minYear}—${maxYear}）</b><span class="chapter-plus" aria-hidden="true"></span></summary>
        <div class="chapter-body">
          <div class="table-wrap" tabindex="0" role="region" aria-label="历年题型与分值明细表">
            <table>
              <thead>
                <tr><th>年份</th><th>满分</th><th>填空题</th><th>名词解释</th><th>简答题</th><th>论述题</th><th>卷面题数</th><th>作答规则</th></tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        </div>
      </details>`;
  }

  function updateBatchButton(container) {
    const batchBtn = container.querySelector("[data-batch-answers]");
    if (!batchBtn) return;
    const items = [...container.querySelectorAll(".q-item")];
    if (!items.length) {
      batchBtn.hidden = true;
      return;
    }
    batchBtn.hidden = false;
    const allOpen = items.every((el) => el.classList.contains("is-open"));
    batchBtn.setAttribute("aria-pressed", String(allOpen));
    batchBtn.textContent = allOpen ? "收起全部答案" : "展开全部答案";
  }

  function setQuestionOpen(item, open) {
    item.classList.toggle("is-open", open);
    const btn = item.querySelector(".q-toggle");
    const panel = item.querySelector(".q-answer-panel");
    const textEl = item.querySelector(".q-toggle-text");
    if (btn) btn.setAttribute("aria-expanded", String(open));
    if (panel) panel.setAttribute("aria-hidden", String(!open));
    if (textEl) textEl.textContent = open ? "收起答案" : "查看答案";
  }

  function refreshPapersStage(container, bundle) {
    const stage = container.querySelector(".papers-stage");
    if (!stage) return;
    stage.innerHTML = renderPapersStage(bundle);

    container.querySelectorAll("[data-year]").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.year === String(state.year)),
      );
    });

    const counts = computeTypeCounts(bundle);
    container.querySelectorAll("[data-qtype]").forEach((btn) => {
      const key = btn.dataset.qtype;
      btn.setAttribute("aria-pressed", String(key === state.type));
      const countEl = btn.querySelector(".type-count");
      if (countEl) countEl.textContent = String(counts[key] || 0);
    });

    const clearBtn = container.querySelector("[data-search-clear]");
    if (clearBtn) clearBtn.hidden = !state.query;

    updateBatchButton(container);
  }

  function bindPaperInteractions(container, bundle) {
    if (container.dataset.papersBound === "true") return;
    container.dataset.papersBound = "true";

    container.addEventListener("click", (event) => {
      const qToggle = event.target.closest(".q-toggle");
      if (qToggle) {
        const item = qToggle.closest(".q-item");
        if (!item) return;
        setQuestionOpen(item, !item.classList.contains("is-open"));
        updateBatchButton(container);
        return;
      }

      const batchBtn = event.target.closest("[data-batch-answers]");
      if (batchBtn) {
        const items = [...container.querySelectorAll(".q-item")];
        const allOpen = items.every((el) => el.classList.contains("is-open"));
        items.forEach((item) => setQuestionOpen(item, !allOpen));
        updateBatchButton(container);
        return;
      }

      const yearBtn = event.target.closest("[data-year]");
      if (yearBtn) {
        state.year = yearBtn.dataset.year;
        refreshPapersStage(container, bundle);
        return;
      }

      const typeBtn = event.target.closest("[data-qtype]");
      if (typeBtn) {
        state.type = typeBtn.dataset.qtype;
        refreshPapersStage(container, bundle);
        return;
      }

      if (event.target.closest("[data-search-clear]")) {
        state.query = "";
        const input = container.querySelector("[data-paper-search]");
        if (input) {
          input.value = "";
          input.focus();
        }
        refreshPapersStage(container, bundle);
        return;
      }

      if (event.target.closest("[data-switch-all-years]")) {
        state.year = "all";
        refreshPapersStage(container, bundle);
        return;
      }

      if (event.target.closest("[data-reset-filters]")) {
        state.type = "all";
        state.query = "";
        state.course = "all";
        state.topic = "all";
        const input = container.querySelector("[data-paper-search]");
        if (input) input.value = "";
        const courseSel = container.querySelector("[data-filter-course]");
        if (courseSel) courseSel.value = "all";
        const topicSel = container.querySelector("[data-filter-topic]");
        if (topicSel) topicSel.value = "all";
        refreshPapersStage(container, bundle);
        return;
      }

      const jumpYear = event.target.closest("[data-jump-year]");
      if (jumpYear) {
        state.year = jumpYear.dataset.jumpYear;
        state.type = "all";
        state.query = "";
        const input = container.querySelector("[data-paper-search]");
        if (input) input.value = "";
        refreshPapersStage(container, bundle);
        container
          .closest("section")
          ?.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
            block: "start",
          });
      }
    });

    container.addEventListener("compositionstart", (event) => {
      if (event.target.matches("[data-paper-search]")) {
        state.composing = true;
      }
    });

    container.addEventListener("compositionend", (event) => {
      if (event.target.matches("[data-paper-search]")) {
        state.composing = false;
        state.query = event.target.value;
        refreshPapersStage(container, bundle);
      }
    });

    container.addEventListener("input", (event) => {
      if (event.target.matches("[data-paper-search]")) {
        if (state.composing) return;
        const val = event.target.value;
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
          state.query = val;
          refreshPapersStage(container, bundle);
        }, 90);
      }
    });

    container.addEventListener("change", (event) => {
      if (event.target.matches("[data-filter-course]")) {
        state.course = event.target.value;
        const allowed = bundle.taxonomy.courseTopics?.[state.course];
        if (
          state.course !== "all" &&
          Array.isArray(allowed) &&
          state.topic !== "all" &&
          !allowed.includes(state.topic)
        ) {
          state.topic = "all";
        }
        const topicSel = container.querySelector("[data-filter-topic]");
        if (topicSel) {
          topicSel.innerHTML = `<option value="all">全部知识点</option>${buildTopicOptionsHtml(bundle)}`;
          topicSel.value = state.topic;
        }
        refreshPapersStage(container, bundle);
      } else if (event.target.matches("[data-filter-topic]")) {
        state.topic = event.target.value;
        refreshPapersStage(container, bundle);
      }
    });
  }

  function bindStatsInteractions(statsContainer, papersContainer, bundle) {
    if (statsContainer.dataset.statsBound === "true") return;
    statsContainer.dataset.statsBound = "true";
    const stats = buildStatsData(bundle.papers);

    const activateYear = (yr) => {
      const yearNum = Number(yr);
      if (!yearNum || state.activeStatYear === yearNum) return;
      state.activeStatYear = yearNum;
      statsContainer.querySelectorAll("[data-stat-year]").forEach((el) => {
        el.classList.toggle("is-active", Number(el.dataset.statYear) === yearNum);
      });
      const readout = statsContainer.querySelector(".stats-readout");
      const row = stats.rows.find((r) => r.year === yearNum);
      if (readout && row) readout.innerHTML = formatStatReadout(row);
    };

    statsContainer.addEventListener("click", (event) => {
      const metricBtn = event.target.closest("[data-stats-metric]");
      if (metricBtn) {
        state.statsMetric = metricBtn.dataset.statsMetric;
        const chartBox = statsContainer.querySelector(".stats-chart-box");
        if (chartBox) chartBox.innerHTML = renderStatsChart(stats);
        return;
      }

      const jumpBtn = event.target.closest("[data-stats-jump]");
      if (jumpBtn) {
        const yr = jumpBtn.dataset.statsJump;
        state.year = yr;
        state.type = "all";
        state.query = "";
        const input = papersContainer.querySelector("[data-paper-search]");
        if (input) input.value = "";
        refreshPapersStage(papersContainer, bundle);
        document.getElementById("papers")?.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        });
        return;
      }

      const col = event.target.closest("[data-stat-year]");
      if (col) {
        activateYear(col.dataset.statYear);
      }
    });

    statsContainer.addEventListener("mouseover", (event) => {
      const col = event.target.closest("[data-stat-year]");
      if (col) activateYear(col.dataset.statYear);
    });

    statsContainer.addEventListener("focusin", (event) => {
      const col = event.target.closest("[data-stat-year]");
      if (col) activateYear(col.dataset.statYear);
    });

    statsContainer.addEventListener("keydown", (event) => {
      const col = event.target.closest("[data-stat-year]");
      if (col && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        activateYear(col.dataset.statYear);
      }
    });
  }

  function renderCoursePastQuestions(container, courseId, bundle) {
    const allMatched = bundle.questionIndex.filter((entry) =>
      entry.courses.includes(courseId),
    );
    if (!allMatched.length) {
      container.innerHTML = `
        <p class="course-papers-empty">本课程真题与知识点分类数据待补充，可在 847 真题栏目按年份、题型与关键词查阅。</p>
        <p><a class="text-link" href="#papers">前往 847 真题 <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-5-5 5 5-5 5"/></svg></a></p>`;
      return;
    }

    const courseState = { type: "all", topic: "all", showAll: false };
    const courseTopicOrder =
      bundle.taxonomy.courseTopics?.[courseId] || bundle.taxonomy.usedTopics;
    const allowedTopicSet = new Set(courseTopicOrder);
    const topicCounts = new Map();
    courseTopicOrder.forEach((t) => topicCounts.set(t, 0));
    allMatched.forEach((entry) => {
      entry.topics.forEach((t) => {
        if (allowedTopicSet.has(t)) {
          topicCounts.set(t, (topicCounts.get(t) || 0) + 1);
        }
      });
    });
    const availableTopics = courseTopicOrder.filter(
      (t) => (topicCounts.get(t) || 0) > 0,
    );

    const draw = () => {
      const topicScoped =
        courseState.topic === "all"
          ? allMatched
          : allMatched.filter((e) => e.topics.includes(courseState.topic));

      const typeCounts = { all: topicScoped.length };
      TYPE_ORDER.forEach((t) => {
        typeCounts[t] = 0;
      });
      topicScoped.forEach((e) => {
        typeCounts[e.section.type] = (typeCounts[e.section.type] || 0) + 1;
      });

      const filtered =
        courseState.type === "all"
          ? topicScoped
          : topicScoped.filter((e) => e.section.type === courseState.type);

      const isUnfiltered =
        courseState.type === "all" && courseState.topic === "all";
      const limit = 12;
      const truncated =
        isUnfiltered && !courseState.showAll && filtered.length > limit;
      const visible = truncated ? filtered.slice(0, limit) : filtered;

      const typeButtons = [
        ["all", "全部题型"],
        ...TYPE_ORDER.filter((t) =>
          allMatched.some((e) => e.section.type === t),
        ).map((t) => [t, TYPE_LABELS[t]]),
      ]
        .map(
          ([key, label]) =>
            `<button type="button" data-course-qtype="${key}" aria-pressed="${courseState.type === key}">${label}<span class="type-count">${typeCounts[key] || 0}</span></button>`,
        )
        .join("");

      const topicChips = availableTopics.length
        ? `<div class="course-topic-bar" role="group" aria-label="按知识点筛选">
            <button type="button" class="year-chip" data-course-topic="all" aria-pressed="${courseState.topic === "all"}">全部知识点<span class="type-count">${allMatched.length}</span></button>
            ${availableTopics
              .map(
                (t) =>
                  `<button type="button" class="year-chip" data-course-topic="${escapeHtml(t)}" aria-pressed="${courseState.topic === t}">${escapeHtml(t)}<span class="type-count">${topicCounts.get(t)}</span></button>`,
              )
              .join("")}
          </div>`
        : "";

      const itemsHtml = visible
        .map((entry) => {
          const scopedTopics = entry.topics.filter((t) =>
            allowedTopicSet.has(t),
          );
          return renderQuestionItem(
            {
              ...entry,
              topics: scopedTopics.length ? scopedTopics : entry.topics,
            },
            bundle.answers,
            {
              showYear: true,
              showType: true,
            },
          );
        })
        .join("");

      const summaryText =
        filtered.length === allMatched.length
          ? `共关联 ${allMatched.length} 道历年真题${truncated ? `（当前展示最近 ${visible.length} 题）` : ""}`
          : `筛选显示 ${filtered.length} / ${allMatched.length} 题`;

      const footHtml = `
        <div class="course-papers-foot">
          ${
            isUnfiltered && filtered.length > limit
              ? `<button type="button" class="batch-toggle" data-course-show-all>${
                  truncated
                    ? `查看全部 ${filtered.length} 题`
                    : `收起至最近 ${limit} 题`
                }</button>`
              : ""
          }
          <a class="text-link" href="#papers">前往 847 真题检索 <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-5-5 5 5-5 5"/></svg></a>
        </div>`;

      container.innerHTML = `
        <div class="course-papers-controls">
          ${topicChips}
          <div class="segmented paper-type-tabs" role="group" aria-label="按题型筛选">${typeButtons}</div>
        </div>
        <div class="course-papers-head">
          <p class="paper-meta">${summaryText}</p>
          <button type="button" class="batch-toggle" data-batch-answers aria-pressed="false">展开全部答案</button>
        </div>
        ${
          visible.length
            ? `<ol class="q-list">${itemsHtml}</ol>`
            : `<p class="course-papers-empty">当前筛选条件下暂无真题。</p>`
        }
        ${footHtml}`;
      updateBatchButton(container);
    };

    draw();

    if (container.dataset.courseBound !== "true") {
      container.dataset.courseBound = "true";
      container.addEventListener("click", (event) => {
        const qToggle = event.target.closest(".q-toggle");
        if (qToggle) {
          const item = qToggle.closest(".q-item");
          if (!item) return;
          setQuestionOpen(item, !item.classList.contains("is-open"));
          updateBatchButton(container);
          return;
        }
        const batchBtn = event.target.closest("[data-batch-answers]");
        if (batchBtn) {
          const items = [...container.querySelectorAll(".q-item")];
          const allOpen = items.every((el) => el.classList.contains("is-open"));
          items.forEach((item) => setQuestionOpen(item, !allOpen));
          updateBatchButton(container);
          return;
        }
        const topicBtn = event.target.closest("[data-course-topic]");
        if (topicBtn) {
          courseState.topic = topicBtn.dataset.courseTopic;
          draw();
          return;
        }
        const typeBtn = event.target.closest("[data-course-qtype]");
        if (typeBtn) {
          courseState.type = typeBtn.dataset.courseQtype;
          draw();
          return;
        }
        if (event.target.closest("[data-course-show-all]")) {
          courseState.showAll = !courseState.showAll;
          draw();
        }
      });
    }
  }

  function renderLoadError(container) {
    if (!container) return;
    const isFile = location.protocol === "file:";
    container.innerHTML = `<p class="papers-error">${
      isFile
        ? "本地直接打开文件时无法读取 JSON 数据，请通过本地 HTTP 服务或线上站点访问。"
        : "真题数据加载失败，请刷新页面重试。"
    }</p>`;
  }

  async function applyPaperTarget() {
    const target = window.__leornianTarget;
    if (!target || target.type !== "paper") return false;
    const papersMount = document.querySelector("[data-papers-mount]");
    if (!papersMount) return false;
    window.__leornianTarget = null;
    try {
      const bundle = await loadBundle();
      state.year = String(target.year);
      state.type = "all";
      state.query = "";
      state.course = "all";
      state.topic = "all";
      const input = papersMount.querySelector("[data-paper-search]");
      if (input) input.value = "";
      const courseSel = papersMount.querySelector("[data-filter-course]");
      if (courseSel) courseSel.value = "all";
      const topicSel = papersMount.querySelector("[data-filter-topic]");
      if (topicSel) topicSel.value = "all";
      refreshPapersStage(papersMount, bundle);
      const qEl = papersMount.querySelector(
        `.q-item[data-qid="${CSS.escape(target.qid)}"]`,
      );
      if (qEl) {
        setQuestionOpen(qEl, true);
        updateBatchButton(papersMount);
        qEl.classList.remove("is-target");
        void qEl.offsetWidth;
        qEl.classList.add("is-target");
        qEl.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "center",
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  window.loadLeornianPapersBundle = loadBundle;
  window.applyLeornianPaperTarget = applyPaperTarget;

  window.initLeornianPapers = async function initLeornianPapers(routeInfo) {
    const papersMount = document.querySelector("[data-papers-mount]");
    const statsMount = document.querySelector("[data-stats-mount]");
    const courseMount = document.querySelector("[data-course-papers]");
    if (!papersMount && !statsMount && !courseMount) return;

    try {
      const bundle = await loadBundle();
      if (papersMount && document.body.contains(papersMount)) {
        // Switching back to 847 overview defaults to collapsed answers as required.
        papersMount.innerHTML = renderPapersShell(bundle);
        bindPaperInteractions(papersMount, bundle);
        updateBatchButton(papersMount);
        if (window.__leornianTarget?.type === "paper") {
          await applyPaperTarget();
        }
      }
      if (statsMount && document.body.contains(statsMount)) {
        statsMount.innerHTML = renderStatsSection(bundle);
        if (papersMount) {
          bindStatsInteractions(statsMount, papersMount, bundle);
        }
      }
      if (courseMount && document.body.contains(courseMount)) {
        renderCoursePastQuestions(
          courseMount,
          courseMount.dataset.coursePapers,
          bundle,
        );
      }
      if (routeInfo?.anchor) {
        const target = document.getElementById(routeInfo.anchor);
        if (target) {
          target.scrollIntoView({ behavior: "instant", block: "start" });
        }
      }
    } catch {
      renderLoadError(papersMount || courseMount);
      if (statsMount) statsMount.innerHTML = "";
    }
  };
})();
