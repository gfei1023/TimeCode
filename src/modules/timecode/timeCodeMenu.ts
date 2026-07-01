/**
 * 时间编码菜单
 * ==============
 * 在条目右键菜单里注册一项「🕒 添加时间编码」，
 * 点击即对当前选中的文献 / 笔记按各自添加时间生成编码前缀。
 */

import {
  applyTimeCodeToSelectedItems,
  removeTimeCodeFromSelectedItems,
} from "./timeCode";

export function registerTimeCodeMenu() {
  const icon = `chrome://${addon.data.config.addonRef}/content/icons/favicon@0.5x.png`;

  ztoolkit.Menu.register("item", {
    tag: "menuitem",
    label: "添加时间编码",
    icon,
    commandListener: () => {
      applyTimeCodeToSelectedItems();
    },
  });

  ztoolkit.Menu.register("item", {
    tag: "menuitem",
    label: "移除时间编码",
    icon,
    commandListener: () => {
      removeTimeCodeFromSelectedItems();
    },
  });
}
