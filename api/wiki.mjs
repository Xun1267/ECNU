const USER_AGENT = "Leornian/1.0 (https://github.com/Xun1267/ECNU)";
const ALLOWED_LANGS = new Set(["zh", "en"]);
const ALLOWED_IMAGE_HOSTS = new Set([
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
]);

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control":
        status === 200
          ? "public, s-maxage=86400, stale-while-revalidate=604800"
          : "no-store",
      ...extraHeaders,
    },
  });
}

function buildHeaders(lang) {
  const headers = {
    "User-Agent": USER_AGENT,
    Accept: "application/json",
  };
  if (lang === "zh") {
    headers["Accept-Language"] = "zh-CN,zh;q=0.9";
  }
  return headers;
}

async function fetchWithTimeout(url, headers, timeoutMs, parentSignal) {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) controller.abort();
    else parentSignal.addEventListener("abort", onParentAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener("abort", onParentAbort);
  }
}

async function fetchRestSummary(lang, title, parentSignal) {
  const endpoint = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const res = await fetchWithTimeout(
    endpoint,
    buildHeaders(lang),
    5500,
    parentSignal,
  );
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.title || data.type === "disambiguation") return null;
  return data;
}

// 单跳检索：一次请求同时完成搜索、简繁转换、摘要、描述与缩略图获取
async function fetchSingleHopSearchSummary(lang, query, parentSignal) {
  const variantParam = lang === "zh" ? "&variant=zh-cn" : "";
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=3&prop=extracts|pageimages|description|info&exintro=1&explaintext=1&pithumbsize=330&inprop=url${variantParam}&utf8=1&format=json`;
  const res = await fetchWithTimeout(
    url,
    buildHeaders(lang),
    7500,
    parentSignal,
  );
  if (!res.ok) return null;
  const data = await res.json();
  const pagesObj = data?.query?.pages;
  if (!pagesObj) return null;

  const pages = Object.values(pagesObj).sort(
    (a, b) => (a.index || 99) - (b.index || 99),
  );
  // 尽量跳过消歧义页（description 含消歧义或 extract 极短且含"可以指"）
  const best =
    pages.find(
      (p) =>
        p.extract &&
        !/消歧义|disambiguation/i.test(p.description || "") &&
        !/可以指：|may refer to:/i.test(p.extract),
    ) || pages[0];

  if (!best || !best.title) return null;
  return {
    title: best.title,
    description: best.description || "",
    extract: (best.extract || "").trim(),
    lang,
    type: "standard",
    thumbnail: best.thumbnail?.source
      ? { source: best.thumbnail.source }
      : undefined,
    content_urls: { desktop: { page: best.fullurl || "" } },
  };
}

async function proxyImage(rawUrl, parentSignal) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return jsonResponse({ error: "Invalid image URL" }, 400);
  }
  if (
    parsed.protocol !== "https:" ||
    !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)
  ) {
    return jsonResponse({ error: "Unsupported image host" }, 403);
  }

  const upstream = await fetchWithTimeout(
    parsed.toString(),
    { "User-Agent": USER_AGENT },
    9000,
    parentSignal,
  );
  if (!upstream.ok) {
    return jsonResponse({ error: "Failed to fetch image" }, upstream.status);
  }

  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    return jsonResponse({ error: "Upstream is not an image" }, 400);
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000",
    },
  });
}

function formatSummaryPayload(data, lang) {
  const thumbSource = data?.thumbnail?.source || "";
  return {
    title: data?.title || "",
    description: data?.description || "",
    extract: data?.extract || "",
    lang: data?.lang || lang,
    type: data?.type || "standard",
    thumbnail: thumbSource
      ? `/api/wiki?img=${encodeURIComponent(thumbSource)}`
      : "",
    rawThumbnail: thumbSource,
    pageUrl: data?.content_urls?.desktop?.page || "",
  };
}

export async function GET(request) {
  const url = new URL(request.url);
  if (url.searchParams.get("ping") === "1") {
    return jsonResponse({ ok: true }, 200, { "Cache-Control": "no-store" });
  }

  const imgUrl = url.searchParams.get("img");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    if (imgUrl) {
      return await proxyImage(imgUrl, controller.signal);
    }

    const rawTitle = (url.searchParams.get("title") || "").trim();
    const langParam = (url.searchParams.get("lang") || "zh").toLowerCase();
    const lang = ALLOWED_LANGS.has(langParam) ? langParam : "zh";

    if (!rawTitle) {
      return jsonResponse({ error: "Missing title parameter" }, 400);
    }

    // 优先并行或快速走 REST Summary，不命中/重定向失败时直接走单跳搜索
    let summary = null;
    try {
      summary = await fetchRestSummary(lang, rawTitle, controller.signal);
    } catch {}

    if (!summary) {
      summary = await fetchSingleHopSearchSummary(
        lang,
        rawTitle,
        controller.signal,
      );
    }

    if (!summary) {
      return jsonResponse({ error: "Wikipedia entry not found" }, 404);
    }

    return jsonResponse(formatSummaryPayload(summary, lang));
  } catch (err) {
    console.error("[api/wiki] upstream error:", err?.message || err);
    return jsonResponse(
      { error: "Failed to reach Wikipedia upstream" },
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}
