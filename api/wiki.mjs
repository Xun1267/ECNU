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

async function fetchSummary(lang, title, signal) {
  const endpoint = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  return fetch(endpoint, {
    headers: buildHeaders(lang),
    signal,
  });
}

async function searchBestTitle(lang, query, signal) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&utf8=1&format=json`;
  const res = await fetch(url, {
    headers: buildHeaders(lang),
    signal,
  });
  if (!res.ok) return null;
  const data = await res.json();
  const hits = data?.query?.search;
  return Array.isArray(hits) && hits.length ? hits[0].title : null;
}

async function proxyImage(rawUrl, signal) {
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

  const upstream = await fetch(parsed.toString(), {
    headers: { "User-Agent": USER_AGENT },
    signal,
  });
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

async function fetchActionSummary(lang, title, signal) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|description|info&exintro=1&explaintext=1&redirects=1&pithumbsize=330&inprop=url&titles=${encodeURIComponent(title)}&utf8=1&format=json`;
  const res = await fetch(url, {
    headers: buildHeaders(lang),
    signal,
  });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined) return null;
  return {
    title: page.title || title,
    description: page.description || "",
    extract: (page.extract || "").trim(),
    lang,
    type: "standard",
    thumbnail: page.thumbnail?.source ? { source: page.thumbnail.source } : undefined,
    content_urls: { desktop: { page: page.fullurl || "" } },
  };
}

export async function GET(request) {
  const url = new URL(request.url);
  const imgUrl = url.searchParams.get("img");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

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

    let res = await fetchSummary(lang, rawTitle, controller.signal);
    if (!res.ok) {
      const resolvedTitle = await searchBestTitle(
        lang,
        rawTitle,
        controller.signal,
      );
      if (resolvedTitle) {
        res = await fetchSummary(lang, resolvedTitle, controller.signal);
      }
      if (!res.ok) {
        const actionFallback = await fetchActionSummary(
          lang,
          resolvedTitle || rawTitle,
          controller.signal,
        );
        if (actionFallback) {
          return jsonResponse(formatSummaryPayload(actionFallback, lang));
        }
      }
    }

    if (!res.ok) {
      return jsonResponse(
        { error: "Wikipedia entry not found", status: res.status },
        res.status === 404 ? 404 : 502,
      );
    }

    const data = await res.json();

    // 若命中消歧义页，尝试按搜索词再定位具体条目
    if (data?.type === "disambiguation") {
      const disambigQuery =
        lang === "en" ? `${rawTitle} literature` : `${rawTitle} 文学`;
      const resolvedTitle = await searchBestTitle(
        lang,
        disambigQuery,
        controller.signal,
      );
      if (resolvedTitle && resolvedTitle !== data.title) {
        const retry = await fetchSummary(lang, resolvedTitle, controller.signal);
        if (retry.ok) {
          const retryData = await retry.json();
          if (retryData?.type !== "disambiguation") {
            return jsonResponse(formatSummaryPayload(retryData, lang));
          }
        }
      }
    }

    return jsonResponse(formatSummaryPayload(data, lang));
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
