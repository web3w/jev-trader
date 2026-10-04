export type ArticleLocale = "en" | "zh-CN";
export const articlePaths = { en: "/faq/jev-litellm-logging", "zh-CN": "/zh/faq/jev-litellm-logging" };
export const articleTitles = { en: "Log Simulator Jev Decisions, Costs and Errors with LiteLLM", "zh-CN": "用 LiteLLM 记录模拟器的 Jev 决策、费用和错误" };
export const articleDescriptions = {
  en: "Learn Jev typed-decision pass-through, preserve Choice, Noul and Score, and design redacted shadow logs with model versions, unknown costs and safe retries.",
  "zh-CN": "了解 Jev typed-decision pass-through，保留 Choice、Noul、Score 原结构，用离线合成示例设计含模型版本、未知费用、错误分类与安全重试的脱敏影子日志。",
};
export const articleUrls = { en: `https://jev-trader.com${articlePaths.en}`, "zh-CN": `https://jev-trader.com${articlePaths["zh-CN"]}` };
