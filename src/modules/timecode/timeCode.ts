/**
 * 时间编码核心逻辑
 * ==================
 * 给选中的文献条目 / 笔记(卡片)，按各自的「添加时间(dateAdded)」生成时间编码，
 * 加到标题最前面：
 *   - 文献：写到 title 字段前缀
 *   - 笔记：写到正文第一行开头（列表里显示的标题即带编码）
 *
 * 已带编码前缀的条目会被跳过（幂等）。支持多选。
 */

import { getPref } from "../../utils/prefs";
import { formatByTemplate, buildPrefixRegex } from "./format";

/** 默认格式串：2026年7月1日16:07:03 样式 */
const DEFAULT_FORMAT = "YYYY年M月D日HH:mm:ss";
/** 默认分隔符：一个空格 */
const DEFAULT_SEPARATOR = " ";

/** 读取当前配置（格式串 + 分隔符），带默认值兜底。 */
function getConfig(): { format: string; separator: string } {
  const format = (getPref("timecodeFormat") as string) || DEFAULT_FORMAT;
  const rawSep = getPref("timecodeSeparator");
  // 分隔符允许是空字符串以外的任意值；未设置时用默认空格
  const separator = typeof rawSep === "string" ? rawSep : DEFAULT_SEPARATOR;
  return { format, separator };
}

/** 把 Zotero 的 dateAdded（UTC 的 SQL 字符串）转成本地时间 Date。 */
function getAddedDate(item: Zotero.Item): Date {
  // sqlToDate(str, true)：把输入当作 UTC 解析，返回本地时区的 Date
  return Zotero.Date.sqlToDate(item.dateAdded, true) as Date;
}

/** HTML 转义，避免编码里的特殊字符破坏笔记结构（正常编码不含这些字符，仅作保险）。 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * 找到笔记正文里「第一段文字」的起始位置。
 * Zotero 笔记通常外面包着 <div data-schema-version> 再套 <p>，
 * 要把编码插到第一段文字的正前面（而不是包裹标签之间），否则会另起一行。
 * 做法：跳过开头连续的起始标签（<div>、<p>、<h1> 等），返回其后的下标。
 */
function firstTextInsertPos(html: string): number {
  // 匹配开头的空白 + 连续起始标签（排除 </ 结束标签和 <! 注释）
  const leading = html.match(/^(\s*(?:<[^/!][^>]*>\s*)*)/);
  return leading ? leading[0].length : 0;
}

/**
 * 给一条文献加编码前缀。
 * @returns 是否实际做了修改（false 表示已有前缀被跳过）
 */
async function applyToRegularItem(
  item: Zotero.Item,
  code: string,
  separator: string,
  prefixRe: RegExp,
): Promise<boolean> {
  const title = item.getField("title") || "";
  if (prefixRe.test(title)) {
    return false; // 已有编码前缀，跳过
  }
  item.setField("title", code + separator + title);
  await item.saveTx();
  return true;
}

/**
 * 给一条笔记加编码前缀（插到正文第一行开头）。
 * @returns 是否实际做了修改（false 表示已有前缀被跳过）
 */
async function applyToNote(
  item: Zotero.Item,
  code: string,
  separator: string,
  prefixRe: RegExp,
): Promise<boolean> {
  // 笔记的“标题”即正文第一行纯文本，用它判断是否已带前缀
  const noteTitle = item.getNoteTitle() || "";
  if (prefixRe.test(noteTitle)) {
    return false;
  }

  const inject = escapeHtml(code + separator);
  const html = item.getNote() || "";
  let newHtml: string;
  if (html.trim() === "") {
    // 空笔记：直接建一段
    newHtml = `<p>${inject}</p>`;
  } else {
    // 插到第一段文字的正前面（跳过 <div><p> 等包裹标签，避免另起一行）
    const pos = firstTextInsertPos(html);
    newHtml = html.slice(0, pos) + inject + html.slice(pos);
  }

  item.setNote(newHtml);
  await item.saveTx();
  return true;
}

/**
 * 对当前选中的条目批量添加时间编码。
 * 文献改 title，笔记改正文第一行；附件等其它类型自动跳过。
 */
export async function applyTimeCodeToSelectedItems(): Promise<void> {
  const ZoteroPane = ztoolkit.getGlobal("ZoteroPane");
  const items = ZoteroPane.getSelectedItems();

  if (!items || items.length === 0) {
    ztoolkit.getGlobal("alert")(
      "请先选中一条或多条文献 / 笔记，再添加时间编码。",
    );
    return;
  }

  const { format, separator } = getConfig();
  const prefixRe = buildPrefixRegex(format, separator);

  let applied = 0; // 成功加编码
  let skipped = 0; // 已有前缀跳过
  let ignored = 0; // 类型不支持（附件等）

  for (const item of items) {
    const code = formatByTemplate(getAddedDate(item), format);
    if (item.isRegularItem()) {
      if (await applyToRegularItem(item, code, separator, prefixRe)) {
        applied++;
      } else {
        skipped++;
      }
    } else if (item.isNote()) {
      if (await applyToNote(item, code, separator, prefixRe)) {
        applied++;
      } else {
        skipped++;
      }
    } else {
      ignored++; // 附件、快照等
    }
  }

  const parts = [`已添加 ${applied} 条`];
  if (skipped > 0) parts.push(`跳过 ${skipped} 条(已有编码)`);
  if (ignored > 0) parts.push(`忽略 ${ignored} 条(不支持的类型)`);

  new ztoolkit.ProgressWindow("时间编码")
    .createLine({
      text: parts.join("，"),
      type: applied > 0 ? "success" : "default",
      progress: 100,
    })
    .show();
}

/**
 * 从一条文献去掉编码前缀。
 * @returns 是否实际做了修改（false 表示没有匹配到前缀）
 */
async function removeFromRegularItem(
  item: Zotero.Item,
  prefixRe: RegExp,
): Promise<boolean> {
  const title = item.getField("title") || "";
  if (!prefixRe.test(title)) {
    return false; // 没有编码前缀，跳过
  }
  item.setField("title", title.replace(prefixRe, ""));
  await item.saveTx();
  return true;
}

/**
 * 从一条笔记去掉编码前缀（正文第一行开头）。
 * @returns 是否实际做了修改（false 表示没有匹配到前缀）
 */
async function removeFromNote(
  item: Zotero.Item,
  prefixRe: RegExp,
): Promise<boolean> {
  const html = item.getNote() || "";
  // 编码就在第一段文字的正前面，跳过包裹标签后从那里判断/删除
  const pos = firstTextInsertPos(html);
  const head = html.slice(0, pos);
  const rest = html.slice(pos);
  if (!prefixRe.test(rest)) return false;
  item.setNote(head + rest.replace(prefixRe, ""));
  await item.saveTx();
  return true;
}

/**
 * 对当前选中的条目批量移除时间编码前缀。
 * 只处理由「当前」格式串+分隔符生成的前缀；其它类型/无前缀者自动跳过。
 */
export async function removeTimeCodeFromSelectedItems(): Promise<void> {
  const ZoteroPane = ztoolkit.getGlobal("ZoteroPane");
  const items = ZoteroPane.getSelectedItems();

  if (!items || items.length === 0) {
    ztoolkit.getGlobal("alert")(
      "请先选中一条或多条文献 / 笔记，再移除时间编码。",
    );
    return;
  }

  const { format, separator } = getConfig();
  const prefixRe = buildPrefixRegex(format, separator);

  let removed = 0; // 成功移除
  let skipped = 0; // 无匹配前缀跳过
  let ignored = 0; // 类型不支持（附件等）

  for (const item of items) {
    if (item.isRegularItem()) {
      if (await removeFromRegularItem(item, prefixRe)) {
        removed++;
      } else {
        skipped++;
      }
    } else if (item.isNote()) {
      if (await removeFromNote(item, prefixRe)) {
        removed++;
      } else {
        skipped++;
      }
    } else {
      ignored++; // 附件、快照等
    }
  }

  const parts = [`已移除 ${removed} 条`];
  if (skipped > 0) parts.push(`跳过 ${skipped} 条(无匹配前缀)`);
  if (ignored > 0) parts.push(`忽略 ${ignored} 条(不支持的类型)`);

  new ztoolkit.ProgressWindow("时间编码")
    .createLine({
      text: parts.join("，"),
      type: removed > 0 ? "success" : "default",
      progress: 100,
    })
    .show();
}
