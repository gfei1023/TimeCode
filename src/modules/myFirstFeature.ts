/**
 * 我的第一个功能
 * ----------------
 * 在 Zotero 顶部「工具」菜单里添加一个菜单项，
 * 点击后读取“当前选中的文献条目”，并把它们的标题列出来弹窗显示。
 *
 * 说明：
 * - `ztoolkit` 是模板注入的全局对象（无需 import），封装了常用的 Zotero 操作。
 * - `ztoolkit.Menu.register(位置, 选项)` 用来往各种菜单里加项。
 * - `ztoolkit.getGlobal("ZoteroPane")` 拿到主界面控制器，可获取选中条目。
 * - `ztoolkit.getGlobal("alert")` 拿到弹窗函数。
 */
export function registerMyFirstMenuItem() {
  ztoolkit.Menu.register("menuTools", {
    tag: "menuitem",
    // id 建议带上插件前缀，避免和其他插件/Zotero 自身冲突
    id: "myfirstplugin-tools-hello",
    label: "👋 显示选中文献的标题",
    // 点击菜单项时执行的回调
    commandListener: () => {
      showSelectedItemTitles();
    },
  });
}

/**
 * 读取当前选中的条目，弹窗显示它们的标题。
 * 把“真正做事的逻辑”单独抽成函数，菜单注册处只负责“调用”，代码更清晰。
 */
function showSelectedItemTitles() {
  // getSelectedItems() 返回当前在条目列表里选中的所有条目（数组）
  const items = ztoolkit.getGlobal("ZoteroPane").getSelectedItems();

  // 处理“没选中任何条目”的情况，给用户友好提示
  if (items.length === 0) {
    ztoolkit.getGlobal("alert")("你还没有选中任何文献，请先在列表里选中一条或多条。");
    return;
  }

  // getDisplayTitle() 返回条目在界面上显示的标题
  const titleList = items
    .map((item, index) => `${index + 1}. ${item.getDisplayTitle()}`)
    .join("\n");

  ztoolkit.getGlobal("alert")(
    `你选中了 ${items.length} 条文献：\n\n${titleList}`,
  );
}
