---
name: online-calculator
overview: 设计并实现一款功能全面的在线计算器 Web 应用，包含标准/科学计算模式、历史记录、键盘与鼠标双操作支持、响应式布局、边界错误处理，并支持离线使用。
design:
  architecture:
    framework: html
  styleKeywords:
    - Glassmorphism
    - Minimalism
    - Responsive
    - Smooth animations
    - Dark gradient background
  fontSystem:
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif"
    heading:
      size: 28px
      weight: 600
    subheading:
      size: 16px
      weight: 500
    body:
      size: 14px
      weight: 400
  colorSystem:
    primary:
      - "#6C63FF"
      - "#5A52D5"
      - "#7B73FF"
    background:
      - "#0F0C29"
      - "#302B63"
      - "#24243E"
    text:
      - "#FFFFFF"
      - "#B0B0C0"
      - "#FF6B6B"
    functional:
      - "#FF6B6B"
      - "#4ECDC4"
      - "#FFE66D"
todos:
  - id: create-html
    content: 创建 index.html，搭建计算器页面结构（显示区、按钮面板、模式切换、历史记录面板）
    status: completed
  - id: create-css
    content: 创建 styles.css，实现玻璃拟态样式、响应式布局、按钮网格、动画效果
    status: completed
    dependencies:
      - create-html
  - id: create-core-logic
    content: 创建 calculator.js，实现表达式解析引擎、计算核心逻辑、错误处理
    status: completed
    dependencies:
      - create-html
  - id: create-ui-logic
    content: 实现 UI 交互逻辑：按钮事件委托、键盘输入映射、显示更新、模式切换、动画反馈
    status: completed
    dependencies:
      - create-core-logic
  - id: create-history
    content: 实现历史记录管理：LocalStorage 持久化、记录回填、清除功能、抽屉交互
    status: completed
    dependencies:
      - create-ui-logic
---

## 产品概述

一款功能全面的在线计算器软件，纯前端实现，界面简洁现代，支持标准与科学计算模式。

## 核心功能

- **标准计算模式**：加减乘除、百分比、正负号切换
- **科学计算模式**：三角函数(sin/cos/tan)、对数(log/ln)、幂运算、平方根、阶乘、常数(PI/e)、括号嵌套
- **历史记录**：自动保存最近计算记录至 LocalStorage，可点击回填复用，支持清空
- **双重输入**：键盘输入 + 鼠标/触屏点击按钮，按键高亮反馈
- **响应式布局**：桌面端水平排列、移动端自适应堆叠
- **错误处理**：除以零、语法错误等边界情况，内联红色提示文字，不使用 alert
- **离线可用**：零外部依赖，纯 HTML/CSS/JS，无网络也能正常使用

## 技术栈

- 前端：纯 HTML5 + CSS3 + 原生 JavaScript（ES6+），零外部依赖
- 数据持久化：LocalStorage
- 构建工具：无（直接部署静态文件）

## 实现方案

采用**分层架构**将计算器拆分为三层：展示层(HTML)、样式层(CSS)、逻辑层(JS)。计算核心使用自定义 Expression Evaluator（基于递归下降解析器），而非 eval()，确保安全性和精确控制。科学模式与标准模式共用同一个表达式解析引擎，通过功能模块（三角函数、对数等）按需扩展。历史记录存储在 LocalStorage，页面刷新或离线打开均不丢失。

### 关键技术决策

1. **自定义表达式解析器 vs eval()**：选择递归下降解析器，更安全、可控，便于精确的错误定位和提示
2. **CSS 变量驱动主题**：通过 CSS Custom Properties 定义颜色/间距/圆角等设计令牌，便于主题切换和统一维护
3. **事件委托 + 键盘事件**：按钮使用事件委托减少监听器数量；键盘事件通过 keydown 映射统一处理，避免重复逻辑
4. **LocalStorage 持久化**：历史记录存入 LocalStorage，离线可用，最多保存 50 条（LRU 策略）

### 性能与可靠性

- 表达式解析时间复杂度 O(n)，n 为表达式长度，对用户输入规模足够
- CSS 使用 transform/opacity 做动画，避免触发重排
- 按钮点击/按键高亮通过 CSS class 切换实现，JS 只添加/移除 class

### 边界情况处理

- 除以零：返回 Infinity 并在显示区显示 "Error: Division by zero"
- 无效表达式：捕获解析错误，显示 "Error: Invalid expression"
- 超长输入：限制表达式最大 200 字符，超出后禁止继续输入
- 结果精度：使用 toFixed(10) 避免浮点精度问题，去除末尾零

## 目录结构

```
c:\Users\mz736\CodeBuddy\calculate\
├── index.html              # [NEW] 主页面，包含计算器结构（显示区、按钮面板、历史记录面板、模式切换）
├── styles.css              # [NEW] 全局样式，CSS 变量定义，响应式布局，按钮样式，动画效果
└── calculator.js           # [NEW] 计算器核心逻辑：表达式解析器、历史记录管理、键盘/鼠标事件处理、UI 状态管理
```

## 架构设计

```mermaid
graph TD
    A[用户交互] --> B{输入方式}
    B -->|键盘输入| C[KeyboardEventHandler]
    B -->|鼠标/触屏| D[ButtonEventHandler]
    C --> E[InputProcessor]
    D --> E
    E --> F[ExpressionParser 递归下降解析器]
    F -->|成功| G[DisplayManager 更新显示]
    F -->|失败| H[ErrorHandler 显示错误]
    G --> I[HistoryManager 存储至 LocalStorage]
    E --> J[ModeManager 标准模式 / 科学模式切换]
    J --> K[UIRenderer 重渲染按钮面板]
```

## 设计风格

采用 **Glassmorphism（玻璃拟态）** 融合 **极简主义** 的设计风格。计算器主体为半透明磨砂玻璃面板，配合柔和阴影和渐变背景，营造高级现代感。桌面端计算器居中展示，移动端全宽自适应。

### 模式切换

顶部提供「标准」与「科学」模式切换标签，切换时平滑过渡展开/收起科学函数按钮区。

### 历史记录

右侧（桌面端）或底部抽屉（移动端）展示历史记录列表，每条记录显示表达式和结果，点击可回填，提供「清除全部」按钮。

### 按钮布局

- 标准模式：4 列 x 5 行网格（C, +/-, %, /, 7-9, *, 4-6, -, 1-3, +, 0(跨两列), ., =）
- 科学模式：在标准模式左侧扩展 4 列 x 5 行科学函数按钮（sin, cos, tan, log, ln, sqrt, x^2, x^y, !, PI, e, (, ) 等）

### 交互反馈

- 按钮点击时缩放 + 颜色加深，键盘按下时对应按钮高亮闪烁
- 错误提示在显示屏内以红色文字显示，2 秒后自动淡出
- 历史记录项 hover 时显示删除按钮

### 响应式策略

- 桌面端（>= 768px）：计算器 + 历史记录并排显示
- 移动端（< 768px）：历史记录以底部抽屉形式拉出，按钮尺寸放大适配触屏