# 📝 Todo List Web 应用

一个简单的前后端分离 Todo List（待办事项）Web 应用。

- **前端**：原生 HTML/CSS/JavaScript，无框架、无构建工具，浏览器直接打开即可使用
- **后端**：Node.js + Express，REST API + 本地 JSON 文件持久化

## 🧑‍💻 本项目的开发方式：AgentTeams 多智能体团队

本项目由 **Deepseek Harness**上的**AgentTeams（多智能体开发团队）** 协作完成。AgentTeams 是一种以 LLM 智能体作为团队成员、由队长（Captain）统一指挥的协作开发模式。

### 团队成员

| 成员 | 角色 | 职责 |
|---|---|---|
| **Captain（队长）** | 汇总与验收 | 创建团队、拆分任务、协调成员、最终汇总并确保项目可运行 |
| **frontend** | 前端工程师 | 负责前端页面（`client/`）：UI 与交互逻辑 |
| **backend** | 后端工程师 | 负责后端 API（`server/`）：REST API 与数据存储 |
| **reviewer** | 代码审查与测试工程师 | 负责代码审查与测试：检查前后端代码、运行测试、修复问题 |

### 协作流程

1. **团队组建**：Captain 创建团队 `todo-app-dev-team`，并添加三名成员（frontend、backend、reviewer）；
2. **任务拆分**：Captain 创建三个任务：
   - `t1` 后端 Todo API（分配给 backend）
   - `t2` 前端 Todo 页面（分配给 frontend）
   - `t3` 代码审查与测试（分配给 reviewer，依赖 t1、t2 完成）
3. **并行开发**：frontend 与 backend **并行开发**（t1、t2 无依赖关系，可同时进行）；
4. **审查测试**：前后端完成后，reviewer 自动接手 t3，进行代码审查、接口一致性检查与自动化测试，期间发现并修复了 1 个前端 bug（空状态提示节点被 `innerHTML=''` 意外移除），修复后全部测试通过；
5. **Captain 汇总验收**：所有任务完成后，Captain 亲自启动服务器，对 API 增删改查全流程与 CORS 进行实测，确认项目可运行，并输出本仓库。

> 📌 小插曲：任务创建后调度器曾把前后端任务分配反了（frontend 被分到后端任务），Captain 发现后立即通过 `reassign_task` 纠正了角色分配，确保各成员各司其职。

### 质量保障（reviewer 结论）

- 后端冒烟测试 **18/18** 通过，补充边界测试 **10/10** 通过
- 前端 jsdom 真实 DOM 交互测试 **10/10** 通过
- `node --check` 语法检查 3/3 通过
- 数据持久化（重启不丢数据）验证通过
- API 与前端调用完全一致，依赖无已知高危漏洞

详细审查报告见 [`REVIEW.md`](REVIEW.md)。

## 📁 项目结构

```
todo-app/
├── client/                  # 前端（纯 HTML/CSS/JS，无需构建）
│   ├── index.html           # 页面结构
│   ├── style.css            # 样式（卡片式 UI）
│   └── app.js               # 交互逻辑（fetch 调用后端 API）
├── server/                  # 后端（Node.js + Express）
│   ├── server.js            # REST API 服务
│   ├── package.json         # start 脚本
│   ├── todos.json           # 本地数据持久化（运行时生成）
│   └── smoke-test.js        # 冒烟测试（18 项）
├── .github/                 # GitHub 模板与 CI 工作流
│   ├── ISSUE_TEMPLATE/      # Issue 模板
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/ci.yml     # GitHub Actions 自动测试
├── LICENSE                  # MIT 开源协议
├── README.md                # 项目说明（本文件）
└── REVIEW.md                # 审查与测试报告
```

## 🚀 快速开始

### 环境要求

- [Node.js](https://nodejs.org/) 18+（后端；推荐 20+）

### 1. 启动后端

```bash
cd server
npm install      # 首次运行需要（安装 express、cors）
npm start        # 启动后监听 http://localhost:3000
```

看到以下输出即启动成功：

```
Todo API 已启动: http://localhost:3000
当前共 0 条 todo
```

### 2. 打开前端

直接用浏览器打开 `client/index.html` 即可使用（后端已启用 CORS，无需配置跨域）。

> 💡 提示：也可用任意静态服务器托管 `client/` 目录，例如 `npx serve client`。

## 🎯 使用方法

1. **添加待办**：在输入框输入内容，按回车或点击「添加」按钮；
2. **标记完成**：勾选待办左侧的复选框，可标记/取消标记完成；
3. **删除待办**：点击待办右侧的 ✕ 按钮；
4. **统计信息**：页面底部实时显示「共 N 项 / 未完成 N 项」；
5. **空状态提示**：列表为空时显示「🎉 暂无待办事项，添加一条吧」。

所有操作即时同步到后端并持久化到 `server/todos.json`，**服务器重启后数据不丢失**。

## 🔌 API 一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/todos` | 获取全部 todo |
| POST | `/api/todos` | 新建 todo，body：`{title, completed?}` |
| PUT | `/api/todos/:id` | 更新 todo，body：`{title?}` 或 `{completed?}` |
| DELETE | `/api/todos/:id` | 删除 todo |

## 🧪 运行测试

```bash
# 1. 启动服务器（另开终端）
cd server && npm start

# 2. 运行后端冒烟测试
cd server && node smoke-test.js

# 3. 前端语法检查
node --check client/app.js
```

在 GitHub 上，每次推送后 [GitHub Actions](.github/workflows/ci.yml) 会自动运行语法检查与冒烟测试。

## 📄 许可证

[MIT](LICENSE)
