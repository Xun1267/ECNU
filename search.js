"use strict";

(() => {
  const CATEGORY_LABELS = [
    ["all", "全部"],
    ["courses", "课程与单元"],
    ["readings", "作品选读卡"],
    ["papers", "847 真题"],
    ["guides", "考纲与考情"],
  ];

  let dialogEl = null;
  let inputEl = null;
  let resultsEl = null;
  let statusEl = null;
  let staticItems = null;
  let paperItems = null;
  let paperLoadState = "idle"; // idle | loading | ready | error
  let debounceTimer = null;
  let activeCategory = "all";
  let activeIndex = 0;
  let currentMatches = [];
  let lastFocused = null;
  let isComposing = false;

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

  function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return (tmp.textContent || tmp.innerText || "").replace(/\s+/g, " ").trim();
  }

  function buildStaticIndex() {
    if (staticItems) return staticItems;
    const items = [];

    // 1. 8 门文学课程与章节、脉络
    if (typeof LITERATURE !== "undefined" && Array.isArray(LITERATURE)) {
      const scopes = typeof COURSE_SCOPE !== "undefined" ? COURSE_SCOPE : [];
      const maps = typeof COURSE_MAPS !== "undefined" ? COURSE_MAPS : [];
      LITERATURE.forEach((course, ci) => {
        const scope = scopes[ci] || "";
        const mapText = (maps[ci] || [])
          .map((row) => row.join(" "))
          .join("；");
        items.push({
          id: `course:${course.id}`,
          category: "courses",
          badge: "文学课程",
          title: course.title,
          subtitle: `${course.book} · ${course.author}`,
          text: `${course.title} ${course.book} ${course.author} ${scope} ${course.intro} ${course.focus} ${mapText}`,
          snippetSource: `${scope}。${course.intro}`,
          route: `#subjects/847/${course.id}`,
          target: { type: "route" },
        });

        (course.chapters || []).forEach((ch, idx) => {
          items.push({
            id: `chapter:${course.id}:${idx}`,
            category: "courses",
            badge: course.title,
            title: `${String(idx + 1).padStart(2, "0")} ${ch.title}`,
            subtitle: `阅读材料：${ch.reading}`,
            text: `${course.title} ${ch.title} ${ch.points} ${ch.reading} ${ch.guide}`,
            snippetSource: `${ch.points}（阅读材料：${ch.reading}）`,
            route: `#subjects/847/${course.id}`,
            target: {
              type: "chapter",
              courseId: course.id,
              chapterIndex: idx,
            },
          });
        });
      });
    }

    // 2. 作品选读卡
    if (Array.isArray(window.READING_CARDS)) {
      const litList =
        typeof LITERATURE !== "undefined" && Array.isArray(LITERATURE)
          ? LITERATURE
          : [];
      const courseMap = new Map(litList.map((c) => [c.id, c.title]));
      window.READING_CARDS.forEach((card) => {
        const courseTitle = courseMap.get(card.courseId) || card.courseId;
        const apiTags = [
          card.poetryDb ? "PoetryDB 英文原诗" : "",
          card.gutendex ? "Gutendex 公版原著" : "",
        ]
          .filter(Boolean)
          .join(" · ");
        items.push({
          id: `reading:${card.id}`,
          category: "readings",
          badge: "选读卡",
          title: card.title,
          subtitle: `${courseTitle} · ${card.author}${apiTags ? ` · ${apiTags}` : ""}`,
          text: `${card.title} ${card.author} ${card.era} ${card.excerpt} ${card.note} ${card.poetryDb?.title || ""} ${card.poetryDb?.author || ""}`,
          snippetSource: `${card.note}`,
          route: `#subjects/847/${card.courseId}`,
          target: {
            type: "reading",
            courseId: card.courseId,
            chapterIndex: card.chapterIndex,
            readingId: card.id,
          },
        });
      });
    }

    // 3. 科目（333 / 204 / 101）
    if (
      typeof SUBJECTS !== "undefined" &&
      Array.isArray(SUBJECTS) &&
      typeof SUBJECT_GUIDES !== "undefined"
    ) {
      SUBJECTS.forEach(([code, title, points, desc]) => {
        if (code === "847") return;
        const guide = SUBJECT_GUIDES[code];
        if (!guide) return;
        items.push({
          id: `subject:${code}`,
          category: "guides",
          badge: `${code} · ${points} 分`,
          title: `${code} ${title}`,
          subtitle: desc,
          text: `${code} ${title} ${desc} ${guide.intro} ${guide.book} ${guide.method}`,
          snippetSource: guide.intro,
          route: `#subjects/${code}`,
          target: { type: "route" },
        });
        (guide.chapters || []).forEach((ch, idx) => {
          items.push({
            id: `subch:${code}:${idx}`,
            category: "guides",
            badge: `${code} ${title}`,
            title: ch.title,
            subtitle: `参考：${ch.reading}`,
            text: `${code} ${title} ${ch.title} ${ch.points} ${ch.reading} ${ch.guide}`,
            snippetSource: ch.points,
            route: `#subjects/${code}`,
            target: { type: "subject-chapter", code, chapterIndex: idx },
          });
        });
      });
    }

    // 4. 备考阶段与院校考情
    if (typeof PHASES !== "undefined" && Array.isArray(PHASES)) {
      const methods =
        typeof PHASE_METHODS !== "undefined" ? PHASE_METHODS : [];
      PHASES.forEach(([start, end, name, ...goals], i) => {
        const method = methods[i] || "";
        items.push({
          id: `phase:${i}`,
          category: "guides",
          badge: "备考指南",
          title: `${name}（${start.slice(0, 7)} — ${end.slice(0, 7)}）`,
          subtitle: goals.join(" · "),
          text: `${name} ${goals.join(" ")} ${method}`,
          snippetSource: `${method} ${goals.join(" / ")}`,
          route: "#plan",
          target: { type: "route" },
        });
      });
    }

    if (typeof SCHOOL_HTML === "string") {
      const plain = stripHtml(SCHOOL_HTML);
      items.push({
        id: "school:info",
        category: "guides",
        badge: "院校考情",
        title: "华东师范大学 · 学科教学（语文）考情与复试细则",
        subtitle: "招生计划 · 报考资格 · 历年复试线与录取统计",
        text: `华东师范大学 学科教学 语文 非全日制 普通在职 复试 353 341 350 ${plain}`,
        snippetSource: plain.slice(0, 140),
        route: "#school",
        target: { type: "route" },
      });
    }

    staticItems = items;
    return items;
  }

  async function ensurePaperIndex() {
    if (paperLoadState === "ready") return paperItems;
    if (paperLoadState === "loading") return null;
    if (typeof window.loadLeornianPapersBundle !== "function") return null;

    paperLoadState = "loading";
    updateStatusText();
    try {
      const bundle = await window.loadLeornianPapersBundle();
      const typeNames = {
        fill_blank: "填空题",
        definition: "名词解释",
        short_answer: "简答题",
        essay: "论述题",
      };
      paperItems = (bundle.questionIndex || []).map((entry) => {
        const ans = bundle.answers?.[entry.question.id]?.answer || "";
        const typeLabel =
          typeNames[entry.section.type] || entry.section.title || "真题";
        const topicText = entry.topics?.length
          ? entry.topics.join(" / ")
          : "";
        return {
          id: `paper:${entry.question.id}`,
          category: "papers",
          badge: `${entry.year} 年 · ${typeLabel}`,
          title: entry.question.question.replace(/\n+/g, " "),
          subtitle: topicText
            ? `${topicText} · ${entry.question.points} 分`
            : `${entry.question.points} 分`,
          text: `${entry.year} ${typeLabel} ${topicText} ${entry.question.question} ${ans}`,
          snippetSource: ans
            ? `答案要点：${ans.replace(/\n+/g, " ")}`
            : entry.question.question,
          route: "#papers",
          target: {
            type: "paper",
            year: entry.year,
            qid: entry.question.id,
          },
        };
      });
      paperLoadState = "ready";
      if (dialogEl?.open) {
        renderResults();
      }
      return paperItems;
    } catch {
      paperLoadState = "error";
      updateStatusText();
      return null;
    }
  }

  function highlightMatch(raw, query) {
    const text = String(raw);
    const trimmed = query.trim();
    if (!trimmed) return escapeHtml(text);
    const terms = trimmed.split(/\s+/).filter(Boolean);
    if (!terms.length) return escapeHtml(text);

    // 高亮第一个命中的关键词以便保持清晰克制
    const lowerText = text.toLowerCase();
    let bestIdx = -1;
    let bestLen = 0;
    terms.forEach((t) => {
      const idx = lowerText.indexOf(t.toLowerCase());
      if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
        bestIdx = idx;
        bestLen = t.length;
      }
    });
    if (bestIdx === -1) return escapeHtml(text);
    return `${escapeHtml(text.slice(0, bestIdx))}<mark class="q-highlight">${escapeHtml(text.slice(bestIdx, bestIdx + bestLen))}</mark>${escapeHtml(text.slice(bestIdx + bestLen))}`;
  }

  function extractSnippet(item, query) {
    const source = item.snippetSource || item.text || "";
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const maxLen = 110;
    if (!terms.length) {
      return source.length > maxLen ? `${source.slice(0, maxLen)}…` : source;
    }
    const lower = source.toLowerCase();
    let hit = -1;
    for (const t of terms) {
      const idx = lower.indexOf(t);
      if (idx !== -1) {
        hit = idx;
        break;
      }
    }
    if (hit === -1) {
      return source.length > maxLen ? `${source.slice(0, maxLen)}…` : source;
    }
    const start = Math.max(0, hit - 28);
    const slice = source.slice(start, start + maxLen);
    return `${start > 0 ? "…" : ""}${slice}${start + maxLen < source.length ? "…" : ""}`;
  }

  function updateStatusText() {
    if (!statusEl) return;
    if (paperLoadState === "loading") {
      statusEl.textContent = "正在索引 337 道 847 历年真题…";
    } else if (paperLoadState === "error") {
      statusEl.textContent =
        "已索引站内课程与选读卡（本地 file:// 协议下暂无法读取真题 JSON）";
    } else {
      const count =
        (staticItems?.length || 0) + (paperItems?.length || 0);
      statusEl.textContent = `已索引 ${count} 条课程、选读卡与历年真题 · ↑↓ 选择 · Enter 跳转`;
    }
  }

  function computeMatches(query) {
    const base = buildStaticIndex();
    const all = paperItems ? base.concat(paperItems) : base;
    const scoped =
      activeCategory === "all"
        ? all
        : all.filter((item) => item.category === activeCategory);

    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      // 无关键词时展示精选入口：每类取代表条目
      const defaults = [
        ...base.filter((i) => i.category === "readings").slice(0, 4),
        ...base.filter((i) => i.category === "courses").slice(0, 4),
        ...(paperItems ? paperItems.slice(0, 4) : []),
      ];
      return activeCategory === "all" ? defaults : scoped.slice(0, 12);
    }

    const terms = trimmed.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const item of scoped) {
      const hay = item.text.toLowerCase();
      let matchedAll = true;
      let score = 0;
      const titleLower = item.title.toLowerCase();
      for (const term of terms) {
        if (!hay.includes(term)) {
          matchedAll = false;
          break;
        }
        if (titleLower.includes(term)) score += 10;
        else score += 2;
      }
      if (matchedAll) {
        if (item.category === "readings") score += 2;
        if (item.category === "courses") score += 1;
        scored.push({ item, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 28).map((s) => s.item);
  }

  function renderResults() {
    if (!resultsEl || !inputEl) return;
    const query = inputEl.value;
    currentMatches = computeMatches(query);
    activeIndex = 0;
    updateStatusText();

    if (!currentMatches.length) {
      resultsEl.innerHTML = `<div class="search-empty"><p>未找到与 “${escapeHtml(query.trim())}” 匹配的内容。</p><p class="section-note">试试搜索作家名（如 杜甫、鲁迅、雪莱）、文论概念（如 陌生化、境界），或切换“全部”分类。</p></div>`;
      return;
    }

    const headingLabel = query.trim()
      ? `匹配 ${currentMatches.length}${currentMatches.length >= 28 ? "+" : ""} 条结果`
      : "快捷直达（输入关键词搜索全部课程、选读卡与 847 真题）";

    resultsEl.innerHTML = `
      <p class="search-results-caption">${escapeHtml(headingLabel)}</p>
      <ul class="search-result-list" role="listbox" aria-label="全站搜索结果">
        ${currentMatches
          .map((item, idx) => {
            const snippet = extractSnippet(item, query);
            return `
              <li role="option" aria-selected="${idx === 0}">
                <button type="button" class="search-result-btn${idx === 0 ? " is-selected" : ""}" data-search-idx="${idx}">
                  <div class="search-result-top">
                    <span class="search-badge">${escapeHtml(item.badge)}</span>
                    <span class="search-subtitle">${escapeHtml(item.subtitle)}</span>
                  </div>
                  <strong class="search-title">${highlightMatch(item.title, query)}</strong>
                  <p class="search-snippet">${highlightMatch(snippet, query)}</p>
                </button>
              </li>`;
          })
          .join("")}
      </ul>`;
  }

  function updateSelection(nextIdx) {
    if (!currentMatches.length || !resultsEl) return;
    activeIndex =
      (nextIdx + currentMatches.length) % currentMatches.length;
    const buttons = resultsEl.querySelectorAll("[data-search-idx]");
    buttons.forEach((btn, idx) => {
      const selected = idx === activeIndex;
      btn.classList.toggle("is-selected", selected);
      btn.closest("li")?.setAttribute("aria-selected", String(selected));
      if (selected) {
        btn.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function navigateToResult(item) {
    if (!item) return;
    window.__leornianTarget = item.target;
    closeSearch(false);
    if (location.hash === item.route) {
      window.applyLeornianTarget?.();
    } else {
      location.hash = item.route;
    }
  }

  function ensureDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement("dialog");
    dialogEl.className = "search-dialog";
    dialogEl.setAttribute("aria-label", "全站搜索");
    dialogEl.innerHTML = `
      <div class="search-panel">
        <div class="search-input-row">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <label class="sr-only" for="global-search-input">搜索全站课程、选读卡与 847 真题</label>
          <input id="global-search-input" type="search" placeholder="搜索课程、作家作品、文论术语、847 真题或考情…" autocomplete="off" />
          <button type="button" class="search-esc" data-search-close>Esc</button>
        </div>
        <div class="search-cats" role="group" aria-label="筛选搜索范围">
          ${CATEGORY_LABELS.map(
            ([key, label]) =>
              `<button type="button" class="year-chip" data-search-cat="${key}" aria-pressed="${key === activeCategory}">${label}</button>`,
          ).join("")}
        </div>
        <div class="search-results" data-search-results></div>
        <div class="search-foot" data-search-status></div>
      </div>`;

    document.body.appendChild(dialogEl);
    inputEl = dialogEl.querySelector("#global-search-input");
    resultsEl = dialogEl.querySelector("[data-search-results]");
    statusEl = dialogEl.querySelector("[data-search-status]");

    dialogEl.addEventListener("click", (event) => {
      if (event.target === dialogEl || event.target.closest("[data-search-close]")) {
        closeSearch(true);
        return;
      }
      const catBtn = event.target.closest("[data-search-cat]");
      if (catBtn) {
        activeCategory = catBtn.dataset.searchCat;
        dialogEl.querySelectorAll("[data-search-cat]").forEach((b) => {
          b.setAttribute("aria-pressed", String(b === catBtn));
        });
        renderResults();
        inputEl.focus();
        return;
      }
      const resBtn = event.target.closest("[data-search-idx]");
      if (resBtn) {
        const idx = Number(resBtn.dataset.searchIdx);
        navigateToResult(currentMatches[idx]);
      }
    });

    dialogEl.addEventListener("close", () => {
      if (lastFocused && document.contains(lastFocused)) {
        lastFocused.focus();
      }
      lastFocused = null;
    });

    inputEl.addEventListener("compositionstart", () => {
      isComposing = true;
    });
    inputEl.addEventListener("compositionend", () => {
      isComposing = false;
      renderResults();
    });
    inputEl.addEventListener("input", () => {
      if (isComposing) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(renderResults, 70);
    });

    dialogEl.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        updateSelection(activeIndex + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        updateSelection(activeIndex - 1);
      } else if (event.key === "Enter" && !isComposing) {
        if (currentMatches[activeIndex]) {
          event.preventDefault();
          navigateToResult(currentMatches[activeIndex]);
        }
      }
    });

    return dialogEl;
  }

  function openSearch() {
    lastFocused = document.activeElement;
    const dlg = ensureDialog();
    if (!dlg.open) {
      if (typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open", "");
    }
    ensurePaperIndex();
    renderResults();
    requestAnimationFrame(() => inputEl?.focus());
  }

  function closeSearch(restoreFocus = true) {
    if (!dialogEl?.open) return;
    if (!restoreFocus) lastFocused = null;
    if (typeof dialogEl.close === "function") dialogEl.close();
    else dialogEl.removeAttribute("open");
  }

  function initGlobalSearch() {
    const trigger = document.querySelector("[data-search-open]");
    if (trigger && trigger.dataset.bound !== "true") {
      trigger.dataset.bound = "true";
      trigger.addEventListener("click", openSearch);
    }

    document.addEventListener("keydown", (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialogEl?.open) closeSearch(true);
        else openSearch();
        return;
      }
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !dialogEl?.open
      ) {
        const tag = document.activeElement?.tagName;
        if (
          tag !== "INPUT" &&
          tag !== "TEXTAREA" &&
          tag !== "SELECT" &&
          !document.activeElement?.isContentEditable
        ) {
          event.preventDefault();
          openSearch();
        }
      }
    });
  }

  window.openLeornianSearch = openSearch;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGlobalSearch);
  } else {
    initGlobalSearch();
  }
})();
