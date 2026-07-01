/**
 * 时间编码菜单
 * ==============
 * 在条目右键菜单里注册「添加时间编码 / 移除时间编码」两项，
 * 点击即对当前选中的文献 / 笔记按各自添加时间生成（或移除）编码前缀。
 */

import {
  applyTimeCodeToSelectedItems,
  removeTimeCodeFromSelectedItems,
} from "./timeCode";

export function registerTimeCodeMenu() {
  ztoolkit.Menu.register("item", {
    tag: "menuitem",
    label: "添加时间编码",
    commandListener: () => {
      applyTimeCodeToSelectedItems();
    },
  });

  ztoolkit.Menu.register("item", {
    tag: "menuitem",
    label: "移除时间编码",
    commandListener: () => {
      removeTimeCodeFromSelectedItems();
    },
  });
}
