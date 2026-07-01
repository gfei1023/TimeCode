/**
 * 设置页脚本
 * ============
 * 设置页打开时调用。时间编码的「格式串 / 分隔符」用 XHTML 里的原生
 * `preference="..."` 绑定，Zotero 会自动读写偏好，无需额外 JS。
 * 这里暂时留空，后续若要给设置页加交互逻辑，写在这里即可。
 */

export async function registerPrefsScripts(_window: Window) {
  // no-op：目前设置项全部走原生 preference 绑定
}
