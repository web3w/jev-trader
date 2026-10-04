import assert from "node:assert/strict";

// Read-only HTML checks for a local preview or an authorized production verification.
const base = new URL(process.env.FAQ_BASE_URL ?? "http://127.0.0.1:3010");
const origin = "https://jev-trader.com";
const localPreview = ["http:", "https:"].includes(base.protocol) && ["127.0.0.1", "localhost", "[::1]"].includes(base.hostname);
// URL.origin normalizes HTTPS port 443 and rejects other production ports here.
assert.ok(!base.username && !base.password && (localPreview || base.origin === origin), "Use an HTTP(S) local preview or https://jev-trader.com on port 443, without credentials");
const pages = [
  { path: "/faq/jev-litellm-logging", locale: "en", title: "Log Simulator Jev Decisions, Costs and Errors with LiteLLM", directory: "/faq", disclosures: ["local rules/mock behavior", "Real Jev integration is pending", "Every example below is synthetic", "no measured Jev performance or evidence of profitability", "not /chat/completions"] },
  { path: "/zh/faq/jev-litellm-logging", locale: "zh-CN", title: "用 LiteLLM 记录模拟器的 Jev 决策、费用和错误", directory: "/zh/faq", disclosures: ["本地规则／mock 模拟", "真实 Jev 接入仍为 pending", "下文全部是合成示例", "不提供 Jev 实测性能或盈利能力证据", "不是 /chat/completions"] },
];
const agents = ["Mozilla/5.0", "Googlebot", "OAI-SearchBot"];
const requiredSources = [
  "https://docs.litellm.ai/docs/pass_through/typesafe",
  "https://docs.litellm.ai/docs/proxy/logging_spec",
  "https://docs.litellm.ai/docs/proxy/logging",
  "https://docs.litellm.ai/docs/proxy/error_reference",
  "https://docs.litellm.ai/docs/proxy/pass_through_cost_tracking",
  "https://docs.litellm.ai/docs/proxy/auto_routing#jev-classifier",
  "https://docs.typesafe.ai/api",
  "https://docs.typesafe.ai/primitives",
  "https://docs.typesafe.ai/models",
];
const decode = (value) => value.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const withoutScripts = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
const text = (html) => decode(html.replace(/<[^>]*>/g, ""));
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key.toLowerCase(), decode(value)]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map(([tag]) => attrs(tag));
const meta = (html, key) => tags(html, "meta").find((tag) => tag.name === key || tag.property === key)?.content;
const get = (path, agent = agents[0]) => fetch(new URL(path, base), { redirect: "manual", headers: { "User-Agent": agent, "x-page-language": "invalid" } });
const articleDescriptions = new Set();
let sharedCode;

for (const page of pages) {
  let ordinaryMain;
  let ordinaryMetadata;
  for (const agent of agents) {
    const response = await get(page.path, agent);
    assert.equal(response.status, 200, `${page.path}: ${agent} HTTP status`);
    assert.ok(!/noindex|nofollow/i.test(response.headers.get("x-robots-tag") ?? ""), "public indexing headers");
    const html = await response.text();
    const visible = withoutScripts(html);
    const main = visible.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
    assert.ok(main, `${page.path}: server-rendered main`);
    assert.equal(tags(visible, "html")[0]?.lang, page.locale, "document language follows URL");
    assert.equal(tags(main, "main")[0]?.lang, page.locale, "article language follows URL");
    assert.equal((visible.match(/<h1\b/g) ?? []).length, 1, "exactly one H1");
    assert.equal(text(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ""), page.title);
    assert.ok((main.match(/<h2\b/g) ?? []).length > 1, "structured server-rendered tutorial");
    assert.equal(text(visible.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ""), `${page.title} | Jev Trader`);
    const description = meta(visible, "description");
    assert.ok(description?.length > 30, "meaningful page description");
    articleDescriptions.add(description);
    assert.ok(!/noindex|nofollow/i.test(meta(visible, "robots") ?? ""));
    assert.ok(!/noindex|nofollow/i.test(meta(visible, "googlebot") ?? ""));
    const links = tags(visible, "link");
    assert.deepEqual(links.filter((link) => link.rel === "canonical").map((link) => link.href), [origin + page.path]);
    const alternates = links.filter((link) => link.rel === "alternate" && link.hreflang);
    assert.deepEqual(Object.fromEntries(alternates.map((link) => [link.hreflang, link.href])), {
      en: origin + pages[0].path,
      "zh-CN": origin + pages[1].path,
      "x-default": origin + pages[0].path,
    }, "exact reciprocal language versions; no unpublished Korean route");
    assert.equal(alternates.length, 3, "no duplicate hreflang links");
    const mainLinks = tags(main, "a").map((link) => link.href);
    for (const alternate of pages) assert.ok(mainLinks.includes(alternate.path), "real language-switch link");
    for (const source of requiredSources) assert.ok(mainLinks.includes(source), `visible official source: ${source}`);
    assert.ok(!mainLinks.some((href) => href?.startsWith("/ko/faq/jev-litellm-logging")));
    assert.equal(meta(visible, "og:type"), "article");
    assert.equal(meta(visible, "og:url"), origin + page.path);
    assert.equal(meta(visible, "og:title"), page.title);
    assert.equal(meta(visible, "og:description"), description);
    assert.equal(meta(visible, "og:locale"), page.locale === "en" ? "en_US" : "zh_CN");
    assert.ok(meta(visible, "og:image"), "Open Graph image");
    assert.equal(meta(visible, "twitter:card"), "summary_large_image");
    assert.equal(meta(visible, "twitter:title"), page.title);
    assert.equal(meta(visible, "twitter:description"), description);
    assert.ok(meta(visible, "twitter:image"), "Twitter image");
    const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .flatMap(([, json]) => { const schema = JSON.parse(json); return schema["@graph"] ?? [schema]; });
    const articles = schemas.filter((schema) => schema["@type"] === "Article" && schema.url === origin + page.path);
    assert.equal(articles.length, 1, "one Article schema");
    const article = articles[0];
    assert.equal(article.headline, page.title);
    assert.equal(article.description, description);
    assert.equal(article.inLanguage, page.locale);
    assert.equal(article.dateModified, "2026-10-03");
    assert.ok(!article.author && !article.datePublished, "no invented author or publication date");
    assert.ok(tags(main, "time").some((tag) => tag.datetime === article.dateModified), "visible review date matches schema");
    assert.ok(Array.isArray(article.citation), "source-backed structured data");
    for (const source of requiredSources) assert.ok(article.citation.includes(source), `schema citation: ${source}`);
    for (const source of article.citation) assert.ok(mainLinks.includes(source), "every structured-data citation is visible");
    for (const id of ["boundary", "transport", "typed-answers", "audit-record", "cost", "errors", "privacy", "checklist"]) {
      assert.ok(tags(main, "h2").some((tag) => tag.id === id), `complete tutorial section: ${id}`);
      assert.ok(mainLinks.includes(`#${id}`), `crawlable section navigation: ${id}`);
    }
    const body = text(main);
    for (const marker of ["/typesafe/v1/systemone", "Choice", "Noul", "Score", "Auto Router", "null"]) assert.ok(body.includes(marker), `visible technical explanation: ${marker}`);
    for (const disclosure of page.disclosures) assert.ok(body.includes(disclosure), `visible disclosure: ${disclosure}`);
    for (const marker of ["401", "422", "429", "529", "Retry-After", "turn_off_message_logging", "x-litellm-response-cost", "response_cost", "error_information"]) {
      assert.ok(body.includes(marker), `cost, error and redaction explanation: ${marker}`);
    }
    assert.ok(!/[\uac00-\ud7af]/.test(body), "no untranslated Korean body");
    if (page.locale === "en") assert.ok(!/[\u4e00-\u9fff]/.test(body.replace("中文", "")), "English tutorial prose is translated");
    const codeBlocks = [...main.matchAll(/<pre\b([^>]*)><code(?:\s[^>]*)?>([\s\S]*?)<\/code><\/pre>/g)];
    assert.ok(codeBlocks.length >= 3, "request, response and offline logging examples");
    for (const [, attributes] of codeBlocks) assert.equal(attrs(attributes).tabindex, "0", "keyboard-focusable code block");
    const code = codeBlocks.map(([, , content]) => text(content));
    if (sharedCode) assert.deepEqual(code, sharedCode, "bilingual examples remain identical"); else sharedCode = code;
    const jsonExamples = code.flatMap((block) => {
      try { return [JSON.parse(block)]; } catch { return []; }
    });
    const request = jsonExamples.find((example) => example.questions && example.state);
    const responseFixture = jsonExamples.find((example) => example.answers);
    assert.ok(request && responseFixture, "complete typed request and response JSON");
    assert.ok(!("messages" in request) && !("choices" in responseFixture), "typed decisions retain their native envelope");
    for (const type of ["choice", "noul", "score"]) {
      assert.ok(Object.values(request.questions).some((question) => question.type === type), `request includes ${type}`);
      const answer = Object.values(responseFixture.answers).find((answer) => answer.type === type);
      assert.ok(answer && type in answer, `response preserves the ${type} field`);
      if (type !== "noul") {
        assert.equal(typeof answer.probabilities, "object", `${type} probabilities are preserved`);
        assert.equal(typeof answer.confidence, "number", `${type} confidence is preserved`);
      }
      if (type === "score") assert.equal(typeof answer.legend, "object", "Score legend is preserved");
    }
    const offline = code.find((block) => block.includes("schema_version:"));
    assert.ok(offline, "offline audit record example");
    assert.match(offline, /\bcost:\s*\{\s*amount_usd:\s*null\s*,\s*status:\s*"unknown"\s*,\s*source:\s*"not_measured"/);
    assert.ok(!/\b(?:amount_usd|input_tokens|output_tokens):\s*0(?:\D|$)/.test(offline), "unknown cost and usage are not zero");
    for (const marker of ["decision_schema_version:", "simulator_rule_version:", "requested_model:", "resolved_model: null", "client_elapsed_ms: null", "local_fixture_elapsed_ms:", 'live_jev_integration: "pending"', "shadow_only: true"]) {
      assert.ok(offline.includes(marker), `auditable offline boundary: ${marker}`);
    }
    // Guard against accidentally turning the offline tutorial into a billable integration example.
    assert.ok(!code.some((block) => /\b(?:fetch\s*\(|curl\s|axios\.|requests\.(?:get|post)\s*\(|Authorization\s*:|Bearer\s)/.test(block)), "examples do not issue requests or configure credentials");
    const snapshot = { title: page.title, description, alternates, article, sharing: tags(visible, "meta").filter((tag) => /^(?:og:|twitter:)/.test(tag.property ?? tag.name ?? "")) };
    if (ordinaryMain) {
      assert.equal(main, ordinaryMain, `${page.path}: identical body for ${agent}`);
      assert.deepEqual(snapshot, ordinaryMetadata, `${page.path}: identical metadata for ${agent}`);
    } else {
      ordinaryMain = main;
      ordinaryMetadata = snapshot;
    }
  }
  const directoryResponse = await get(page.directory);
  assert.equal(directoryResponse.status, 200);
  const directory = withoutScripts(await directoryResponse.text());
  const directoryMain = directory.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
  assert.ok(tags(directoryMain, "a").some((link) => link.href === page.path), "directory discovery");
  const preview = directory.match(/<ul data-faq-articles[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? "";
  const previewLinks = tags(preview, "a");
  assert.equal(previewLinks.length, 3, "footer previews the latest three articles");
  assert.equal(previewLinks[0].href, page.path, "new tutorial leads localized footer");
  const prefix = page.locale === "en" ? "" : "/zh";
  for (const related of [`${prefix}/faq/jev-trading`, `${prefix}/faq/jev-confidence-trading`]) {
    assert.ok(tags(ordinaryMain, "a").some((link) => link.href === related), `related reading: ${related}`);
    const relatedResponse = await get(related);
    assert.equal(relatedResponse.status, 200);
    if (related.endsWith("/jev-trading")) {
      const relatedHtml = withoutScripts(await relatedResponse.text());
      const relatedArticle = relatedHtml.match(/<article\b[^>]*>[\s\S]*?<\/article>/)?.[0] ?? relatedHtml.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0] ?? "";
      assert.ok(tags(relatedArticle, "a").some((link) => link.href === page.path), `contextual discovery link from ${related}`);
    }
  }
  console.log(`PASS ${page.path}: SSR, language, metadata, citations, safe examples, navigation and three user agents`);
}
assert.equal(articleDescriptions.size, pages.length, "unique translated descriptions");

const sitemapResponse = await get("/sitemap.xml");
assert.equal(sitemapResponse.status, 200);
const sitemap = await sitemapResponse.text();
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => decode(url));
assert.equal(new Set(locations).size, locations.length, "no duplicate sitemap locations");
for (const page of pages) assert.equal(locations.filter((url) => url === origin + page.path).length, 1, "one canonical sitemap entry per language");
assert.ok(!sitemap.includes(origin + "/ko/faq/jev-litellm-logging"));
const koreanDirectory = await get("/ko/faq");
assert.equal(koreanDirectory.status, 200);
assert.ok(!withoutScripts(await koreanDirectory.text()).includes("jev-litellm-logging"), "no unpublished translation in Korean navigation");
const robotsResponse = await get("/robots.txt");
assert.equal(robotsResponse.status, 200);
const robots = await robotsResponse.text();
assert.match(robots, /User-Agent:\s*\*\s+Allow:\s*\/\s+Disallow:\s*\/api\//i);
assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
assert.ok(!robots.includes("jev-litellm-logging"));
for (const path of ["/ko/faq/jev-litellm-logging", "/faq/jev-litellm-logging/missing", "/zh/faq/jev-litellm-logging/missing"]) {
  for (const agent of agents) assert.equal((await get(path, agent)).status, 404, `${path}: real 404 for ${agent}`);
}
console.log("PASS LiteLLM tutorial sitemap uniqueness, unchanged public crawl policy and missing-route 404s");
