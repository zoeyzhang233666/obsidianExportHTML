export interface WechatEditorialSettings {
  wechatEditorialFontSize: number;
  wechatEditorialAccent: string;
  wechatEditorialMarker: string;
  wechatEditorialCoverage: number;
}

export interface WechatEditorialProfile {
  root: string;
  rules: [selector: string, styles: string][];
}

// V5 article styles are shared by the preview and the WeChat copy profile.
export const WECHAT_EDITORIAL_DEFAULTS: WechatEditorialSettings = {
  wechatEditorialFontSize: 14,
  wechatEditorialAccent: "#194F85",
  wechatEditorialMarker: "#C4DEF4",
  wechatEditorialCoverage: 35
};

export function getWechatEditorialStyles(settings: WechatEditorialSettings): WechatEditorialProfile {
  const { wechatEditorialFontSize, wechatEditorialAccent, wechatEditorialMarker, wechatEditorialCoverage } = settings;
  const size = `${wechatEditorialFontSize}px`;
  const coverage = `${wechatEditorialCoverage}%`;
  const blue = "#194F85";
  const text = `font-size:${size};line-height:1.9;letter-spacing:0.5px;color:#000;`;
  const heading = `padding:0;border:0;font-weight:700;line-height:1.5;letter-spacing:0.5px;color:${blue};`;
  const marker = wechatEditorialCoverage
    ? `box-shadow:inset 0 -${wechatEditorialCoverage / 100}em 0 ${wechatEditorialMarker};background-image:linear-gradient(to top,${wechatEditorialMarker} ${coverage},transparent ${coverage});`
    : "";
  const cell = "padding:9px 10px;border:0;border-bottom:1px solid #dce3ea;text-align:left;overflow-wrap:anywhere;word-break:break-word;";
  return {
    root: `${text}color-scheme:light;background-color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;`,
    rules: [
      ["p", `${text}margin:0 0 20px;`],
      ["h1", `${heading}font-size:26px;margin:0 0 24px;`],
      ["h2, .wechat-editorial-chapter", `${heading}font-size:19px;font-style:italic;margin:46px 0 26px;`],
      ["h3, h4, h5, h6", `${heading}font-size:16px;margin:26px 0 12px;`],
      [".wechat-editorial-band", "display:block;box-sizing:border-box;width:168px;height:23px;margin:0 0 25px 7px;padding-left:18px;background-color:#e0e2e4;line-height:23px;white-space:nowrap;"],
      [".wechat-editorial-number", `display:inline-block;min-width:109px;vertical-align:top;margin-top:-18px;font-family:Georgia,"Times New Roman",serif;font-size:60px;line-height:23px;font-weight:700;font-style:italic;letter-spacing:-2px;color:${blue};`],
      [".wechat-editorial-rule", `display:inline-block;width:54px;height:7px;vertical-align:top;margin-top:19px;background-color:${blue};font-size:1px;line-height:7px;`],
      ["strong, b", `font-size:inherit;font-weight:700;color:${wechatEditorialAccent};`],
      ["h1 strong, h2 strong, h3 strong, h4 strong, h5 strong, h6 strong", "color:inherit;"],
      [".wechat-editorial-mark", `display:inline;font-size:inherit;line-height:inherit;color:#16334d;font-weight:600;${marker}-webkit-box-decoration-break:clone;box-decoration-break:clone;`],
      [".wechat-editorial-mark strong, .wechat-editorial-mark b", "color:inherit;"],
      ["a", `color:${blue};text-decoration:none;`],
      ["img", "display:block;max-width:100%;height:auto;margin:14px auto 20px;border-radius:0;box-shadow:none;filter:none;"],
      ["table", `border-collapse:collapse;width:100%;margin:24px 0;font-size:${size};line-height:1.65;color:#000;`],
      ["th", `${cell}border-top:2px solid #bbcddd;background-color:#f1f5f9;color:#183d62;font-weight:700;`],
      ["td", cell],
      ["blockquote", "margin:0 0 20px;padding:12px 16px;border:0;border-radius:0;background-color:#f3f6f9;color:#000;"],
      ["blockquote > :last-child", "margin-bottom:0;"],
      ["ul, ol", "margin:0 0 20px;padding-left:24px;"],
      ["li", "margin:4px 0;"],
      ["hr", "border:0;height:1px;background-color:#dce3ea;margin:32px 0;"]
    ]
  };
}

export function buildWechatEditorialCss(profile: WechatEditorialProfile): string {
  const selector = ".wechat-editorial .prose";
  const rules = profile.rules.map(([targets, css]) =>
    `${targets.split(", ").map(target => `${selector} ${target}`).join(",")} {${css}}`
  );
  return `<style>
    .wechat-editorial .page {background:#fff;}
    ${selector} {${profile.root}max-width:756px;margin-inline:auto;}
    ${rules.join("\n")}
    ${selector} .table-scroll {margin:24px 0;border-radius:0;box-shadow:none;}
    ${selector} .table-scroll table {margin:0;}
    ${selector} .table-scroll th, ${selector} .table-scroll td {min-width:0;}
    ${selector} .wechat-editorial-chapter:first-child {margin-top:30px;}
    ${selector} .wechat-signature p {letter-spacing:normal;}
    @media print {${selector} {max-width:none;}}
  </style>`;
}

export function prepareWechatEditorialContent(root: HTMLElement, headings: NodeListOf<HTMLHeadingElement>): void {
  root.querySelectorAll("mark").forEach(mark => {
    // A styled span survives rich-text paste and still wraps as normal text.
    const span = document.createElement("span");
    span.className = "wechat-editorial-mark";
    span.append(...mark.childNodes);
    mark.replaceWith(span);
  });

  const firstHeading = headings[0];
  const topLevel = Array.from(headings).filter(heading => heading.tagName === "H1");
  const hasH2 = Array.from(headings).some(heading => heading.tagName === "H2");
  const articleTitle = firstHeading?.tagName === "H1" && (topLevel.length === 1 || hasH2) ? firstHeading : null;
  const existingNumber = /^\s*(?:第\s*[0-9０-９一二三四五六七八九十百〇零两]+\s*(?:部分|[章节篇])\s*[、.．:：—-]?\s*|[（(][0-9０-９一二三四五六七八九十百〇零两]+[）)]\s*|[0-9０-９]{1,3}(?:[、．:：|｜]\s*|\.(?![0-9０-９])\s*|[ \t]+)|[一二三四五六七八九十百〇零两]+[、.．:：|｜]\s*)/;
  let number = 0;
  headings.forEach(heading => {
    const title = heading.textContent || "";
    if (heading === articleTitle || !["H1", "H2"].includes(heading.tagName) || !title.trim()) return;
    const prefix = title.match(existingNumber)?.[0];
    if (prefix && title.slice(prefix.length).trim()) {
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      let remaining = prefix.length;
      for (let node = walker.nextNode() as Text | null; node && remaining > 0; node = walker.nextNode() as Text | null) {
        const count = Math.min(remaining, node.length);
        node.deleteData(0, count);
        remaining -= count;
      }
    }
    const band = document.createElement("span");
    band.className = "wechat-editorial-band";
    const numeral = document.createElement("span");
    numeral.className = "wechat-editorial-number";
    numeral.textContent = String(++number).padStart(2, "0");
    const rule = document.createElement("span");
    rule.className = "wechat-editorial-rule";
    rule.setAttribute("aria-hidden", "true");
    rule.textContent = "\u00a0";
    band.append(numeral, rule);
    heading.classList.add("wechat-editorial-chapter");
    heading.prepend(band);
  });
}

export function normalizeWechatEditorialSettings(settings: WechatEditorialSettings): void {
  for (const [key, min, max] of [["wechatEditorialFontSize", 10, 28], ["wechatEditorialCoverage", 0, 100]] as const) {
    const value = settings[key];
    settings[key] = Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : WECHAT_EDITORIAL_DEFAULTS[key];
  }
  for (const key of ["wechatEditorialAccent", "wechatEditorialMarker"] as const) {
    if (typeof settings[key] !== "string" || !/^#[a-f\d]{6}$/i.test(settings[key])) settings[key] = WECHAT_EDITORIAL_DEFAULTS[key];
  }
}
