/**
 * 设置面板注册
 * ==============
 * 把插件的设置页（preferences.xhtml）注册到 Zotero 的「设置」窗口里。
 */

import { getString } from "../utils/locale";

export function registerPrefPane() {
  Zotero.PreferencePanes.register({
    pluginID: addon.data.config.addonID,
    src: rootURI + "content/preferences.xhtml",
    label: getString("prefs-title"),
    image: `chrome://${addon.data.config.addonRef}/content/icons/favicon.png`,
  });
}
