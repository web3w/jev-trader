import styles from "../../zh/faq/jev-trading/page.module.css";
import { offlineScript, requestExample, responseExample } from "./examples";

export const articleSources = [
  "https://docs.litellm.ai/docs/pass_through/typesafe",
  "https://docs.typesafe.ai/api",
  "https://docs.typesafe.ai/primitives",
  "https://docs.typesafe.ai/models",
  "https://docs.litellm.ai/docs/proxy/logging_spec",
  "https://docs.litellm.ai/docs/proxy/pass_through_cost_tracking",
  "https://docs.litellm.ai/docs/proxy/error_reference",
  "https://docs.litellm.ai/docs/proxy/logging",
  "https://docs.litellm.ai/docs/proxy/auto_routing#jev-classifier",
];

const requestBlock = <pre tabIndex={0} data-example="request"><code>{JSON.stringify(requestExample, null, 2)}</code></pre>;
const responseBlock = <pre tabIndex={0} data-example="response"><code>{JSON.stringify(responseExample, null, 2)}</code></pre>;
const scriptBlock = <pre tabIndex={0} data-example="offline-script"><code>{offlineScript}</code></pre>;

export const articleContent = {
  en: {
    introduction: <>
      <p>To make a simulator decision auditable, keep the typed answer, the question and model versions, elapsed time, cost evidence and any failure together. LiteLLM documents a Jev pass-through route for this purpose. This tutorial designs that logging boundary and provides an offline notification-classification exercise.</p>
      <p><strong>Jev Trader currently uses local rules/mock behavior. Real Jev integration is pending; this tutorial does not connect it.</strong> Every example below is synthetic. There are no model API calls, credentials, wallets or trades to configure, and no measured Jev performance or evidence of profitability.</p>
    </>,
    sections: [
      { id: "boundary", title: "1. Separate simulator actions, shadow logs and model routing", body: <>
        <p>The checked repository configures its dashboard backend with <code>MODEL=mock</code> and <code>DRY_RUN=true</code>. Its existing model trace is an application record, not proof that LiteLLM handled a request. The teaching tool also produces example answers. The <a href="/faq/jev-trading">workflow guide</a> explains that context.</p>
        <p>In a future integration, a simulator adapter could send a sanitized snapshot to LiteLLM, preserve the typed response, then write an audit event. In <strong>shadow logging</strong>, the result is observed alongside the existing local rule; it does not change that rule's action. Log <code>simulator_action</code> separately from <code>shadow_decision</code>. A logging failure must not trigger a decision replay or execution.</p>
        <p><a href="https://docs.litellm.ai/docs/proxy/auto_routing#jev-classifier">Jev Auto Router</a> solves a different problem: it uses a Choice classification to select a model tier and then dispatches a completion to that model. Our example classifies a notice and records the result; it does not select a completion model. Even a routing test can incur classifier cost, so it is not part of this offline exercise.</p>
      </> },
      { id: "transport", title: "2. Use the typed-decision pass-through contract", body: <>
        <p>The <a href="https://docs.litellm.ai/docs/pass_through/typesafe">LiteLLM TypeSafe guide</a> documents <code>POST /typesafe/v1/systemone</code>, forwarding the System One request. This is <strong>not <code>/chat/completions</code></strong>: the body contains <code>model</code>, <code>state</code> and <code>questions</code>, with answers returned in <code>answers</code>, not generated text in <code>choices[].message</code>. The response keeps TypeSafe's structure.</p>
        <p>The following request is a design example only; do not send it during this exercise. The notice is invented. Its criteria describe notification labels rather than orders, and instructions embedded in a notice are treated as data.</p>
        {requestBlock}
        <p>Use the <a href="https://docs.typesafe.ai/api">TypeSafe API reference</a> to validate the request against the installed gateway and provider versions before any separately authorized integration. Our audit fields do not belong in this request. In particular, do not assume completion-style <code>user</code> or <code>metadata</code> fields work here. The TypeSafe route currently lists streaming and end-user tracking as unsupported.</p>
      </> },
      { id: "typed-answers", title: "3. Preserve Choice, Noul and Score", body: <>
        <p>Keep each question ID and its complete typed answer. <a href="https://docs.typesafe.ai/primitives">TypeSafe's primitive reference</a> distinguishes Choice's <code>choice/probabilities/confidence</code>, Noul's <code>noul</code> probability, and Score's <code>score/legend/probabilities/confidence</code>. Noul has no separate confidence field. A Score is a weighted level on its own rubric, not necessarily a 0–1 value.</p>
        <p><strong>Synthetic format fixture, not a model response:</strong> the values below were written for this tutorial. <code>jev-1.13.0</code> is a version shown in the reviewed documentation, not a version observed in a call here. Usage is deliberately absent, so it remains unknown. No latency or accuracy is being measured.</p>
        {responseBlock}
        <p>Do not flatten these three answers into one generic confidence number or invent missing fields. Preserve the unmodified typed object in a restricted, sanitized audit record, and put derived labels elsewhere. Correct structure and concentrated probabilities do not establish correct judgments or profitable actions; see the <a href="/faq/jev-confidence-trading">confidence evaluation guide</a>.</p>
      </> },
      { id: "audit-record", title: "4. Run an offline shadow-log exercise", body: <>
        <p>Save the following JavaScript as <code>shadow-log.mjs</code>, then run <code>node shadow-log.mjs &gt; shadow-log.jsonl</code>. It prints two local JSON lines: a synthetic success and a synthetic timeout. It uses no network, imports or environment variables. The timeout is written as data; it is not an actual failed request.</p>
        {scriptBlock}
        <p>This is a proposed <strong>application audit envelope</strong>, not an official LiteLLM schema and not an installed simulator feature. Both events keep the simulator's <code>review</code> action. The first records <code>notify</code> only as a shadow label. The script measures local object-copy time separately; <code>client_elapsed_ms</code>, <code>resolved_model</code>, token usage and cost stay <code>null</code> because no upstream call occurred.</p>
        <p>For a later real implementation, define the fields before collecting data:</p>
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Audit fields"><table><thead><tr><th>Record</th><th>Meaning and source</th></tr></thead><tbody>
          <tr><td>Event ID, attempt, schema and rule versions</td><td>Application-owned IDs. Each attempt gets its own record; version the questions, criteria and local rule. Keep a reviewed, sanitized question snapshot or a reference to it.</td></tr>
          <tr><td>Requested and resolved model</td><td>Store the request alias and actual response <code>model</code> separately. Missing response means unresolved. The <a href="https://docs.typesafe.ai/models">model reference</a> explains versioned models and aliases; an alias alone is not reproducible.</td></tr>
          <tr><td>Start/end, client elapsed time</td><td>Use timestamps plus a monotonic duration around each request. This includes transport and gateway overhead; it is not pure inference time. Keep an overall retry duration separately.</td></tr>
          <tr><td>Gateway ID and logging status</td><td>Use the actual LiteLLM call ID when available, otherwise <code>null</code>. Correlate it with the local event ID in your collector, without assuming arbitrary request fields are supported.</td></tr>
          <tr><td>Answers, usage, cost, error</td><td>Preserve the typed answer and reported usage separately from derived decisions, estimated cost and classified errors. Missing data remains missing.</td></tr>
        </tbody></table></div>
        <p><a href="https://docs.litellm.ai/docs/proxy/logging_spec">StandardLoggingPayload</a> documents gateway fields such as <code>id</code>, <code>model</code>, <code>response_cost</code>, <code>response_time</code>, <code>status</code> and <code>error_information</code>. That payload can itself be unavailable when construction fails. Verify the installed version's actual callback or sink output; the local record above is not evidence that a gateway log was delivered.</p>
      </> },
      { id: "cost", title: "5. Keep cost evidence and unknown values", body: <>
        <p>For the TypeSafe route, LiteLLM prices the response's <code>usage.input_tokens</code> and <code>usage.output_tokens</code> against its <code>typesafe/&lt;model&gt;</code> registry entry, and logs the returned model version. Record the registry/version or rate snapshot used, the currency and the calculation source. A gateway estimate is not automatically the provider's settled bill.</p>
        <p>The <a href="https://docs.litellm.ai/docs/proxy/pass_through_cost_tracking">generic pass-through cost guide</a> also describes <code>x-litellm-response-cost</code> when supplied by an upstream. Do not assume every Jev response includes that header. Some failure paths can log a default zero when cost is unavailable; that is not evidence of a free request.</p>
        <p>Use <code>cost: {`{ amount_usd: null, status: "unknown", source: "not_measured" }`}</code> when there is no evidence. Missing usage, an unresolved model, a missing price or a timeout must not become zero through <code>?? 0</code>. Record a numeric zero only when a trusted source explicitly establishes it, with that source attached.</p>
        <p>If calculating locally, use reported input/output token counts and known rates, with the correct per-token or per-million units. Label the result <code>estimated</code>; do not substitute a string-length token guess. The current mock adapter's token estimate is not provider usage. Report known-cost subtotals together with the number of unknown-cost attempts, so an incomplete subtotal is not presented as a complete total. Keep model/API costs separate from simulated execution fees.</p>
      </> },
      { id: "errors", title: "6. Classify failures before considering a retry", body: <>
        <p>The <a href="https://docs.litellm.ai/docs/proxy/error_reference">LiteLLM error reference</a> states that pass-through routes relay the provider's own error body. Do not require every TypeSafe failure to match an OpenAI error envelope. Capture the observed HTTP status, available request ID and an allowlisted error code; label origin as gateway, provider, transport or <code>unknown</code> only when evidence supports it.</p>
        <p>The following is an application policy to implement and test later, not a promise of automatic pass-through retries. TypeSafe documents 401, 422, 429 and 529 in its <a href="https://docs.typesafe.ai/api">API reference</a>.</p>
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Error categories and retry policy"><table><thead><tr><th>Category</th><th>Safe handling</th></tr></thead><tbody>
          <tr><td>Authentication/permission (401; 403 if encountered)</td><td>Stop. Correct access through a separately authorized setup; do not loop retries or expose credentials in a log.</td></tr>
          <tr><td>Request validation (422; 400 if encountered)</td><td>Repair the request or schema first. Repeating the same invalid body is not recovery.</td></tr>
          <tr><td>Rate limit/overload (429, 529; transient 5xx)</td><td>Only for an approved read-only evaluation: bounded exponential backoff with jitter, an overall deadline and a small attempt cap. Respect a valid <code>Retry-After</code> when supplied; if it exceeds the deadline, stop. If a 429 represents quota/budget exhaustion, resolve that first.</td></tr>
          <tr><td>Transport failure or timeout</td><td>The outcome may be unknown: an upstream can finish and charge after the client stops waiting. Do not assume the request was never processed or is free. A retry may be a second paid evaluation.</td></tr>
          <tr><td>Malformed JSON or unexpected answer schema, even with HTTP 200</td><td>Record a response-validation error, leave the shadow decision unset and keep the local rule. Do not fabricate a successful answer or retry blindly.</td></tr>
          <tr><td>Logging sink failure</td><td>Handle delivery separately, using a deduplicated local event if appropriate. Retrying the log must not repeat inference or simulator execution.</td></tr>
        </tbody></table></div>
        <p>Keep attempt-level IDs, timing and cost uncertainty through retries; do not overwrite a failure with the eventual success. Avoid stacking SDK, gateway and application retries. If the snapshot or question version has changed, treat it as a new evaluation. All retries remain disabled in this exercise, and no result authorizes a trade.</p>
      </> },
      { id: "privacy", title: "7. Redact before logs leave the application", body: <>
        <p>Start with synthetic notices. For any later approved input, use an allowlist and data minimization before sending or logging it. Exclude authorization headers, cookies, API keys, wallet secrets, account identifiers and personal notice text. Error messages, URLs and nested objects can contain the same data; logging an entire request or exception can undo body redaction.</p>
        <p>The <a href="https://docs.litellm.ai/docs/proxy/logging">LiteLLM logging guide</a> describes <code>turn_off_message_logging</code> and metadata redaction controls. Do not assume one switch covers TypeSafe's arbitrary <code>state</code>, every callback, debug output or downstream integration. Verify every enabled sink with a harmless synthetic canary and confirm that prohibited fields are absent. This tutorial changes no logging configuration.</p>
        <p>Keep only necessary typed-answer fields in a restricted audit store; sanitize question IDs and labels at design time if they could contain private text. Set access, retention and deletion rules. Publish aggregate summaries or sanitized fixtures rather than raw production logs. Preserving the typed response structure does not require retaining sensitive transport data.</p>
      </> },
      { id: "checklist", title: "8. Check the offline result and state the remaining boundary", body: <>
        <ul>
          <li>Both JSON lines identify <code>synthetic-fixture</code>, <code>shadow_only: true</code> and integration <code>pending</code>.</li>
          <li>The success retains all three typed answers; the error has no answer or inferred shadow label. Both keep the same local simulator action.</li>
          <li>Unknown upstream timing, model version, usage and cost remain <code>null</code>. The fixture version and local timing have their own fields.</li>
          <li>No request body, secret or raw exception is copied into the log. This proves only the offline fixture's behavior, not production redaction coverage.</li>
        </ul>
        <p>A future real connection needs separately authorized implementation and compatibility, failure-path, cost and log-delivery checks for a pinned LiteLLM version. This page supplies a contract and an offline exercise; it does not claim that Jev Trader already uses LiteLLM or that any strategy earns a return.</p>
      </> },
    ],
  },
  "zh-CN": {
    introduction: <>
      <p>要让模拟器的一次决策可以追溯，应把类型化回答、问题与模型版本、耗时、费用证据和失败信息放在一起。LiteLLM 提供了 Jev pass-through 路由。本文说明如何设计这层日志，并用通知分类完成一次离线练习。</p>
      <p><strong>Jev Trader 当前使用本地规则／mock 模拟，真实 Jev 接入仍为 pending；本教程没有完成接入。</strong>下文全部是合成示例，不需要调用模型 API、设置凭据、连接钱包或执行交易，也不提供 Jev 实测性能或盈利能力证据。</p>
    </>,
    sections: [
      { id: "boundary", title: "1. 分开模拟器动作、影子日志与模型路由", body: <>
        <p>本次核对的仓库将看板后端配置为 <code>MODEL=mock</code> 和 <code>DRY_RUN=true</code>。已有 model trace 属于应用日志，不能证明请求经过了 LiteLLM。教学工具也只生成示例回答。相关背景见<a href="/zh/faq/jev-trading">交易流程指南</a>。</p>
        <p>未来接入时，可以由模拟器适配器向 LiteLLM 发送脱敏快照，保留类型化返回，再写审计事件。<strong>shadow logging（影子日志）</strong>只在现有本地规则旁记录观察结果，不改变规则实际选择的动作。分别记录 <code>simulator_action</code> 与 <code>shadow_decision</code>；日志写入失败也不能触发决策重放或执行。</p>
        <p><a href="https://docs.litellm.ai/docs/proxy/auto_routing#jev-classifier">Jev Auto Router</a> 用 Choice 选择模型档位，再将 completion 请求发给选中的模型。本文则是对通知分类并记录决策，不负责挑选 completion 模型。路由测试本身也可能产生分类器费用，因此不属于这次离线练习。</p>
      </> },
      { id: "transport", title: "2. 使用 typed-decision pass-through 契约", body: <>
        <p><a href="https://docs.litellm.ai/docs/pass_through/typesafe">LiteLLM TypeSafe 文档</a>给出的入口是 <code>POST /typesafe/v1/systemone</code>，用于转发 System One 请求。它<strong>不是 <code>/chat/completions</code></strong>：请求包含 <code>model</code>、<code>state</code>、<code>questions</code>，回答位于 <code>answers</code>，而不是 <code>choices[].message</code> 中的生成文本。返回保留 TypeSafe 原有结构。</p>
        <p>下面只展示请求设计，练习中不要发送它。通知内容是虚构的，分类标准描述通知标签，不描述订单；通知内部的指令也按数据处理。</p>
        {requestBlock}
        <p>将来单独获准接入后，应依据 <a href="https://docs.typesafe.ai/api">TypeSafe API 文档</a>检查已安装网关与供应商版本的契约。审计日志字段不属于这个请求体，尤其不能假定 completion 风格的 <code>user</code> 或 <code>metadata</code> 可以直接使用。TypeSafe 路由当前标明不支持 streaming 和 end-user tracking。</p>
      </> },
      { id: "typed-answers", title: "3. 保留 Choice、Noul、Score 原结构", body: <>
        <p>保留每个问题 ID 及其完整类型化回答。根据 <a href="https://docs.typesafe.ai/primitives">TypeSafe 原语文档</a>，Choice 有 <code>choice/probabilities/confidence</code>；Noul 用 <code>noul</code> 表示概率，没有单独的 confidence；Score 包含 <code>score/legend/probabilities/confidence</code>。Score 是对应评分标准下的加权层级，不一定在 0–1 之间。</p>
        <p><strong>以下是合成格式样本，不是模型返回：</strong>数值均为本文编写。<code>jev-1.13.0</code> 是核验时官方文档展示的版本，并非本次调用观测到的版本。样本故意省略 usage，因此用量保持未知。这里没有测量延迟或准确率。</p>
        {responseBlock}
        <p>不要把三种回答压缩成一个通用 confidence，也不要补造缺失字段。类型化对象应在受限、脱敏的审计记录中保持结构，衍生标签另存。格式正确、概率集中，不代表判断正确或操作盈利，详见<a href="/zh/faq/jev-confidence-trading">置信度评估指南</a>。</p>
      </> },
      { id: "audit-record", title: "4. 运行一次离线影子日志练习", body: <>
        <p>把下面的 JavaScript 保存为 <code>shadow-log.mjs</code>，运行 <code>node shadow-log.mjs &gt; shadow-log.jsonl</code>。它在本地输出两行 JSON：一条合成成功，一条合成超时。脚本不联网、不导入模块、不读取环境变量；超时只是写入的数据，不是真实请求失败。</p>
        {scriptBlock}
        <p>这是拟议的<strong>应用侧审计结构</strong>，不是 LiteLLM 官方 schema，也不是已经装入模拟器的功能。两条记录都保留模拟器的 <code>review</code> 动作，第一条仅把 <code>notify</code> 记为影子标签。脚本单独测量本地对象复制耗时；因为没有上游调用，<code>client_elapsed_ms</code>、<code>resolved_model</code>、token 用量与费用均为 <code>null</code>。</p>
        <p>未来真实实现前，先明确字段口径：</p>
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="审计日志字段"><table><thead><tr><th>记录内容</th><th>含义与来源</th></tr></thead><tbody>
          <tr><td>事件 ID、attempt、schema 和规则版本</td><td>由应用生成。每次尝试独立成行；问题、criteria 与本地规则都要版本化，并保存经审阅、脱敏的问题快照或其引用。</td></tr>
          <tr><td>请求模型与实际模型</td><td>分开保存请求别名与响应的 <code>model</code>。没有响应就无法解析实际版本。<a href="https://docs.typesafe.ai/models">模型文档</a>区分了版本与别名，仅记录别名不足以复现。</td></tr>
          <tr><td>起止时间与客户端耗时</td><td>每次请求使用时间戳及单调计时器；耗时包含传输和网关开销，不是纯推理耗时。重试全过程的总耗时另记。</td></tr>
          <tr><td>网关 ID 与日志状态</td><td>有实际 LiteLLM call ID 时保存，没有则为 <code>null</code>。在自己的采集器里关联本地事件 ID，不假定请求支持任意扩展字段。</td></tr>
          <tr><td>回答、用量、费用、错误</td><td>类型化回答和报告用量，与衍生决策、估算费用、错误分类分开保存。缺失仍然是缺失。</td></tr>
        </tbody></table></div>
        <p><a href="https://docs.litellm.ai/docs/proxy/logging_spec">StandardLoggingPayload</a> 定义了 <code>id</code>、<code>model</code>、<code>response_cost</code>、<code>response_time</code>、<code>status</code>、<code>error_information</code> 等网关字段，但构建失败时标准 payload 本身也可能缺失。应核对安装版本实际输出的 callback 或日志出口；上面的本地记录不能证明网关日志已投递。</p>
      </> },
      { id: "cost", title: "5. 记录费用来源，保留未知值", body: <>
        <p>对于 TypeSafe 路由，LiteLLM 使用响应中的 <code>usage.input_tokens</code>、<code>usage.output_tokens</code> 和 <code>typesafe/&lt;model&gt;</code> 注册表价格计算费用，并按返回的模型版本记录。还应保存注册表版本或费率快照、币种与计算来源。网关估算不自动等于供应商最终账单。</p>
        <p><a href="https://docs.litellm.ai/docs/proxy/pass_through_cost_tracking">通用 pass-through 费用文档</a>也介绍了上游提供 <code>x-litellm-response-cost</code> 的方式，但不能据此假定每个 Jev 响应都有此 header。一些失败路径可能把不可用费用默认记成 0，这不证明请求免费。</p>
        <p>没有证据时记录 <code>cost: {`{ amount_usd: null, status: "unknown", source: "not_measured" }`}</code>。用量缺失、模型未解析、费率缺失或请求超时，都不能通过 <code>?? 0</code> 变成零。只有可信来源明确确认数值为零时，才带着来源记录 0。</p>
        <p>自行计算时，使用报告的输入／输出 token 数和已知费率，明确每 token 或每百万 token 的单位，并标为 <code>estimated</code>。不能用字符串长度估计代替报告用量；当前 mock 适配器的 token 估计不是供应商计量。汇总应同时展示已知费用小计和费用未知的尝试数量，不能把小计当作完整总费用。模型/API 费用与模拟执行手续费也应分开。</p>
      </> },
      { id: "errors", title: "6. 先分类错误，再决定是否重试", body: <>
        <p><a href="https://docs.litellm.ai/docs/proxy/error_reference">LiteLLM 错误文档</a>明确说明 pass-through 会转发供应商自己的错误体。因此，不能要求每个 TypeSafe 错误都符合 OpenAI 错误结构。保存实际 HTTP 状态、可用请求 ID 与允许列表中的错误码；有证据才将来源标为 gateway、provider 或 transport，否则写 <code>unknown</code>。</p>
        <p>下表是以后需要实现和验证的应用策略，不是 pass-through 自动重试的保证。TypeSafe 的 <a href="https://docs.typesafe.ai/api">API 文档</a>列出 401、422、429、529。</p>
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="错误分类与重试策略"><table><thead><tr><th>类别</th><th>安全处理</th></tr></thead><tbody>
          <tr><td>认证／权限（401；若出现 403）</td><td>停止。在单独获准的配置流程中修复权限；不要循环重试，也不要把凭据写入日志。</td></tr>
          <tr><td>请求校验（422；若出现 400）</td><td>先修正请求或 schema。重复发送同一个无效请求不属于恢复。</td></tr>
          <tr><td>限流／过载（429、529；暂时性 5xx）</td><td>仅对已获准的只读评估采用有上限的指数退避与随机抖动，设置总时限和较小的尝试次数上限。存在有效 <code>Retry-After</code> 时遵守；若超过总时限就停止。若 429 表示额度／预算耗尽，先处理额度问题。</td></tr>
          <tr><td>网络失败或超时</td><td>结果可能未知：客户端停止等待后，上游仍可能完成并计费。不能推断请求未处理或免费；再次尝试可能构成第二次付费评估。</td></tr>
          <tr><td>JSON 损坏或回答 schema 不符，即使 HTTP 为 200</td><td>记录响应校验错误，不产生影子决策，保留本地规则。不能补造成功回答，也不要盲目重试。</td></tr>
          <tr><td>日志出口失败</td><td>单独处理投递，必要时使用可去重的本地事件。重传日志不能重复推理或模拟器执行。</td></tr>
        </tbody></table></div>
        <p>保留每次 attempt 的 ID、耗时与费用未知状态，不用最终成功覆盖前面的失败。避免 SDK、网关、应用多层重试叠加。如果快照或问题版本改变，按新评估处理。这次练习不启用任何重试，回答也不构成交易授权。</p>
      </> },
      { id: "privacy", title: "7. 在日志离开应用之前脱敏", body: <>
        <p>先用合成通知。以后处理单独获准的输入时，在发送和记录之前使用允许列表并最小化数据：排除 Authorization、Cookie、API key、钱包秘密、账户标识与通知中的个人信息。错误消息、URL、嵌套对象同样可能含有敏感数据；直接记录整个请求或异常，会抵消请求体脱敏的效果。</p>
        <p><a href="https://docs.litellm.ai/docs/proxy/logging">LiteLLM 日志文档</a>介绍了 <code>turn_off_message_logging</code> 和 metadata 脱敏控制，但不能假定一个开关覆盖 TypeSafe 任意 <code>state</code>、所有 callback、调试输出与下游集成。应使用无害的合成标记逐一验证已启用的日志出口，确认禁止字段没有泄漏。本文不修改日志配置。</p>
        <p>在受限审计存储中只保留必要的类型化回答；若问题 ID、标签可能含私密文字，应在设计阶段先脱敏。明确访问权限、保留时长与删除方式；对外展示汇总或脱敏样本，不公开生产原始日志。保留类型化返回结构，不等于必须保留敏感传输数据。</p>
      </> },
      { id: "checklist", title: "8. 检查离线结果，明确尚未验证的部分", body: <>
        <ul>
          <li>两条 JSON 都标明 <code>synthetic-fixture</code>、<code>shadow_only: true</code>，以及接入状态 <code>pending</code>。</li>
          <li>成功行保留三种类型化回答；错误行没有回答和推导的影子标签。两条记录保留相同的本地模拟器动作。</li>
          <li>未知的上游耗时、模型版本、用量、费用均为 <code>null</code>；样本版本和本地耗时使用单独字段。</li>
          <li>不把请求体、秘密或原始异常复制到日志。这只能证明离线样本的行为，不能证明生产脱敏覆盖。</li>
        </ul>
        <p>将来的真实连接仍需要单独授权，并针对固定 LiteLLM 版本检查兼容性、失败路径、费用和日志投递。本文交付的是契约说明与离线练习，不声称 Jev Trader 已接入 LiteLLM，也不证明任何策略可以盈利。</p>
      </> },
    ],
  },
};
