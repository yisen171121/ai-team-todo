# Todo List 应用代码审查与测试报告

- 审查人：reviewer（代码审查与测试工程师）
- 审查范围：`F:\deepseekharness\todo-app`（client 前端 + server 后端）
- 审查时间：2026-08-18
- 测试环境：Node v22.22.1，Express 4.22.2，cors 2.8.6

---

## 一、总体结论

前后端代码质量良好，**API 与前端调用完全一致**，错误处理合理，数据持久化验证通过。
发现 **1 个前端功能性 bug（已修复并验证）**，无严重问题遗留。

- 后端冒烟测试：**18/18 通过**（官方 smoke-test.js）
- 补充边界测试（Invoke-RestMethod）：**全部通过**
- 前端 DOM 交互测试（jsdom 加载真实页面）：**10/10 通过**
- 语法检查：`node --check` 三个 JS 文件全部通过

---

## 二、发现并修复的问题（1 个）

### Bug：空状态提示（#empty-tip）永远不显示

**文件**：`client/app.js`（`renderTodos()` / `renderEmptyTip()`）

**原因**：`index.html` 中 `#empty-tip` 是 `<ul id="todo-list">` 的**子节点**，而 `renderTodos()` 使用
`list.innerHTML = ''` 清空列表——这一步把 `#empty-tip` 节点也从 DOM 中**永久移除**。
之后 `renderEmptyTip()` 只是对已脱离 DOM 的节点设置 `hidden` 属性，因此：
- 初始加载（列表为空）时「🎉 暂无待办事项，添加一条吧」不显示；
- 删除最后一条 todo 后提示也不恢复。

**复现**：用旧代码 + jsdom 加载真实页面，`document.getElementById('empty-tip')` 返回 `null`（节点已不在文档中）。

**修复**（`client/app.js`）：
1. `renderTodos()` 不再用 `innerHTML = ''`，改为只移除 `.todo-item` 节点，保留空状态提示节点；
2. `renderEmptyTip()` 增加兜底：若提示节点意外脱离 DOM，重新挂载回列表。

```js
// 修复后
function renderTodos(todos) {
  list.querySelectorAll('.todo-item').forEach(function (el) { el.remove(); });
  if (Array.isArray(todos)) {
    todos.forEach(function (t) { list.appendChild(createTodoItem(t)); });
  }
  updateCounts();
  renderEmptyTip();
}
```

**验证**：jsdom 加载真实 `index.html` + `app.js` 的交互测试 10 项全部通过：
空列表提示可见 → 添加后提示隐藏 → 删除最后一条后提示重新可见 → 勾选完成 → 计数正确。

---

## 三、测试结果明细

### 1. 语法检查（node --check，Node v22.22.1）

| 文件 | 结果 |
|---|---|
| `client/app.js` | ✅ 通过（修复后复检通过） |
| `server/server.js` | ✅ 通过 |
| `server/smoke-test.js` | ✅ 通过 |

### 2. 后端冒烟测试（server/smoke-test.js，服务器运行于 3000 端口）

**18 通过 / 0 失败**，覆盖：
- GET 空列表返回 200 + 空数组
- POST 新建（中文标题、自动 trim、completed 默认 false、含 id/createdAt）
- 输入校验：空 title / 缺 title → 400
- PUT 更新：切换 completed、更新标题 → 200；空请求体 → 400；不存在 id → 404
- GET 列表：返回 2 条、排序稳定（先创建在前）
- DELETE：204；重复删除 → 404
- CORS 头：`Access-Control-Allow-Origin: *`

### 3. 补充边界测试（Invoke-RestMethod）

| 用例 | 期望 | 结果 |
|---|---|---|
| POST `title` 为数字 | 400 | ✅ |
| POST title 201 字符 | 400 | ✅ |
| POST title 恰好 200 字符 | 201 | ✅（与前端 `maxlength="200"` 一致） |
| POST `completed` 为字符串 | 视为 false 默认值 | ✅ |
| PUT `completed` 为字符串 | 400 | ✅ |
| PUT `title` 为数字 | 400 | ✅ |
| 未知 API 路由 `/api/nope` | 404 JSON `{"error":"接口不存在"}` | ✅ |
| 非法 JSON 请求体 | 400 `{"error":"请求体不是合法的 JSON"}` | ✅ |
| OPTIONS 预检请求 | 204 + `Access-Control-Allow-Origin: *` | ✅ |

### 4. 数据持久化

- `todos.json` 正确写入新数据（含 id/title/completed/createdAt）✅
- **重启服务器后数据保留**（重启后自动加载 2 条）✅

### 5. 前端 DOM 交互测试（jsdom + 真实 index.html/app.js + 模拟 fetch）

**10 通过 / 0 失败**：初始空列表提示、添加两条、提示隐藏、删除最后一条后提示恢复、
勾选完成交互、计数（共 N 项 / 未完成 N 项）均正确。

---

## 四、API 与前端一致性检查

| 项 | 前端（client/app.js） | 后端（server/server.js） | 一致性 |
|---|---|---|---|
| 基地址 | `http://localhost:3000/api/todos` | 监听 3000 端口，路由 `/api/todos` | ✅ |
| 获取列表 | GET `/api/todos` | `app.get('/api/todos')` | ✅ |
| 新建 | POST，body `{title, completed}` | `app.post`，读取同名字段 | ✅ |
| 更新 | PUT `/api/todos/:id`，body `{completed}` / `{title}` | `app.put('/api/todos/:id')` | ✅ |
| 删除 | DELETE `/api/todos/:id`（处理 204 无 body） | `app.delete` 返回 204 | ✅ |
| 字段名 | `id / title / completed / createdAt` | 完全一致 | ✅ |
| CORS | 浏览器跨域调用 | `cors()` 全开 | ✅ |

---

## 五、错误处理与代码质量评价

**优点**
- 后端：参数校验完整（title 1-200 字符、completed 必须布尔）；404/400/500 语义正确；
  JSON 解析失败单独捕获返回 400；原子写入（先写 tmp 再 rename）。
- 前端：网络错误（TypeError）转为友好提示；非 2xx 展示后端 error 信息；勾选失败回滚状态；
  添加按钮禁用防重复提交；`textContent` 渲染标题，无 XSS 风险；空状态/计数维护完整。
- 代码结构清晰、注释充分、命名规范。

**次要建议（不影响功能，未改动）**
1. `express.json()` 的 413（请求体过大）会落入 500 兜底分支，建议单独映射为 413；
2. `saveTodos()` 若 `writeFileSync` 失败，`.tmp` 临时文件可能残留，可加清理；
3. 前端 `API_BASE` 硬编码 `localhost:3000`，本地开发无碍，部署时建议改为可配置；
4. 后端仅提供 API（`GET /` 为 Express 默认 404），前端页面需以 `file://` 或静态服务器打开——属当前设计；
5. 无鉴权/限流，对本地演示应用可接受。

**依赖安全**：express 4.22.2（含 path-to-regexp 0.1.13，已修复 CVE-2024-29041）、cors 2.8.6，均为当前 4.x 最新版，无已知高危漏洞。

---

## 六、运行方式（验证通过）

```bash
cd F:\deepseekharness\todo-app\server
npm start          # node server.js → http://localhost:3000
```

前端：浏览器直接打开 `F:\deepseekharness\todo-app\client\index.html`。
自动测试：服务器运行期间执行 `node server/smoke-test.js`。
