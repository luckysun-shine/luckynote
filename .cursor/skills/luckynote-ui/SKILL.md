---
name: luckynote-ui
description: >
  luckynest 记账的界面规范。改 frontend/ 下的任何界面时使用：薄荷绿主色、黑色选中态和加号、
  白色圆角卡片、五栏悬浮底栏（首页/账单/记一笔/统计/我的）、浅色与深色两套。
---

# luckynest 界面

先读 `design-system/MASTER.md`，定稿原型在 `docs/prototypes/v2/`。

- 颜色、圆角、字号只用 `frontend/src/styles.css` 开头的变量，不写死色值；新增颜色要同时给深色值
- 先找现成组件：`ui.jsx`（图标、分段选择、环形图、折线图、弹窗）、`calendar.jsx`（月历、整年）、`tx.jsx`（账单列表与编辑）
- 新页面放 `frontend/src/pages/`，在 `App.jsx` 的 `PAGES` 登记；内层页用 `SubPageHead`，返回用 `back("上级页")`
- 改完检查 375、390、430 宽和电脑宽度，浅色深色都看，并试试空账本、断网和很大的金额
- 登录页不能出现演示账号和密码
