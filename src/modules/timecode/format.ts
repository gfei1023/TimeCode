/**
 * 时间编码格式引擎
 * ==================
 * 把一个 Date 按「格式串」渲染成时间编码字符串，
 * 并能反过来根据格式串生成一个「检测正则」，用于判断标题是否已带编码前缀。
 *
 * 支持的占位符（其余字符原样保留，如 年 月 日 _ : 空格）：
 *   YYYY 四位年   YY 两位年
 *   MM 补零月    M  不补零月
 *   DD 补零日    D  不补零日
 *   HH 补零时(24) H 不补零时
 *   mm 补零分    m  不补零分
 *   ss 补零秒    s  不补零秒
 *
 * 例：
 *   "YYYY年M月D日HH:mm:ss" -> "2026年7月1日16:07:03"
 *   "YYYYMMDD_HHmmss"      -> "20260701_161904"
 */

/** 匹配所有占位符，长的写在前面，保证单次扫描时优先匹配双字符 token。 */
const TOKEN_RE = /YYYY|YY|MM|DD|HH|mm|ss|M|D|H|m|s/g;

function pad(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

/**
 * 按格式串渲染日期。
 * @param date 要格式化的时间
 * @param template 格式串
 */
export function formatByTemplate(date: Date, template: string): string {
  const map: Record<string, string> = {
    YYYY: String(date.getFullYear()),
    YY: pad(date.getFullYear() % 100),
    MM: pad(date.getMonth() + 1),
    M: String(date.getMonth() + 1),
    DD: pad(date.getDate()),
    D: String(date.getDate()),
    HH: pad(date.getHours()),
    H: String(date.getHours()),
    mm: pad(date.getMinutes()),
    m: String(date.getMinutes()),
    ss: pad(date.getSeconds()),
    s: String(date.getSeconds()),
  };
  return template.replace(TOKEN_RE, (token) => map[token]);
}

/** 转义正则里的特殊字符，让字面字符（年 月 日 . 等）被当成普通文本匹配。 */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 每个占位符对应的数字位数正则片段。 */
const TOKEN_TO_PATTERN: Record<string, string> = {
  YYYY: "\\d{4}",
  YY: "\\d{2}",
  MM: "\\d{2}",
  M: "\\d{1,2}",
  DD: "\\d{2}",
  D: "\\d{1,2}",
  HH: "\\d{2}",
  H: "\\d{1,2}",
  mm: "\\d{2}",
  m: "\\d{1,2}",
  ss: "\\d{2}",
  s: "\\d{1,2}",
};

/**
 * 根据格式串 + 分隔符生成「前缀检测正则」。
 * 用来判断某个标题是不是已经以「时间编码 + 分隔符」开头，从而实现幂等跳过。
 *
 * 注意：正则由「当前」格式串生成。如果之后改了格式串，旧格式的前缀将无法被识别。
 *
 * @param template 格式串
 * @param separator 编码与原标题之间的分隔符
 */
export function buildPrefixRegex(template: string, separator: string): RegExp {
  let pattern = "";
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(template)) !== null) {
    // 占位符之前的字面文本，原样转义
    pattern += escapeRegExp(template.slice(lastIndex, match.index));
    // 占位符本身换成数字位数模式
    pattern += TOKEN_TO_PATTERN[match[0]];
    lastIndex = match.index + match[0].length;
  }
  // 末尾剩余的字面文本
  pattern += escapeRegExp(template.slice(lastIndex));
  // 锚定行首，并要求后面紧跟分隔符
  return new RegExp("^" + pattern + escapeRegExp(separator));
}
