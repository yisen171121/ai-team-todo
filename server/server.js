/**
 * Todo List 后端 REST API
 *
 * 技术栈: Node.js + Express + cors
 * 数据持久化: 本地 JSON 文件 (todos.json)，服务器重启不丢失
 *
 * 接口:
 *   GET    /api/todos       获取全部 todo
 *   POST   /api/todos       新建 todo   body: { title: string, completed?: boolean }
 *   PUT    /api/todos/:id   更新 todo   body: { title?: string, completed?: boolean }
 *   DELETE /api/todos/:id   删除 todo
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'todos.json');

const app = express();

// ---------- 中间件 ----------
app.use(cors()); // 允许跨域，方便前端页面调用
app.use(express.json()); // 解析 JSON 请求体

// ---------- 数据存取 ----------
let todos = [];

/** 从磁盘加载数据；文件不存在或损坏时回退为空列表 */
function loadTodos() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      todos = [];
      return;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    todos = Array.isArray(parsed) ? parsed : Array.isArray(parsed.todos) ? parsed.todos : [];
  } catch (err) {
    console.error('[loadTodos] 读取数据文件失败，使用空列表:', err.message);
    todos = [];
  }
}

/** 将内存中的 todo 列表原子写入磁盘（先写临时文件再重命名） */
function saveTodos() {
  const tmpFile = DATA_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(todos, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

loadTodos();

// ---------- 工具函数 ----------
/** 校验 title 是否为合法字符串 */
function isValidTitle(title) {
  return typeof title === 'string' && title.trim().length > 0 && title.trim().length <= 200;
}

/** 校验 completed 是否为布尔值 */
function isValidCompleted(completed) {
  return typeof completed === 'boolean';
}

function findTodo(id) {
  return todos.find((t) => t.id === id);
}

// ---------- 路由 ----------

/** GET /api/todos — 获取全部 todo */
app.get('/api/todos', (req, res) => {
  res.json(todos);
});

/** POST /api/todos — 新建 todo */
app.post('/api/todos', (req, res) => {
  const { title, completed } = req.body || {};

  if (!isValidTitle(title)) {
    return res.status(400).json({
      error: 'title 必须是非空字符串（1-200 字符）',
    });
  }

  const newTodo = {
    id: crypto.randomUUID(),
    title: title.trim(),
    completed: isValidCompleted(completed) ? completed : false,
    createdAt: new Date().toISOString(),
  };

  todos.push(newTodo);
  try {
    saveTodos();
  } catch (err) {
    console.error('[POST] 保存数据失败:', err.message);
    return res.status(500).json({ error: '服务器保存数据失败' });
  }

  res.status(201).json(newTodo);
});

/** PUT /api/todos/:id — 更新 todo（标题或完成状态） */
app.put('/api/todos/:id', (req, res) => {
  const { id } = req.params;
  const { title, completed } = req.body || {};

  const todo = findTodo(id);
  if (!todo) {
    return res.status(404).json({ error: '未找到该 todo' });
  }

  // 至少需要提供一个可更新字段
  if (title === undefined && completed === undefined) {
    return res.status(400).json({
      error: '请求体需包含 title 或 completed 字段',
    });
  }

  if (title !== undefined) {
    if (!isValidTitle(title)) {
      return res.status(400).json({
        error: 'title 必须是非空字符串（1-200 字符）',
      });
    }
    todo.title = title.trim();
  }

  if (completed !== undefined) {
    if (!isValidCompleted(completed)) {
      return res.status(400).json({ error: 'completed 必须是布尔值' });
    }
    todo.completed = completed;
  }

  try {
    saveTodos();
  } catch (err) {
    console.error('[PUT] 保存数据失败:', err.message);
    return res.status(500).json({ error: '服务器保存数据失败' });
  }

  res.json(todo);
});

/** DELETE /api/todos/:id — 删除 todo */
app.delete('/api/todos/:id', (req, res) => {
  const { id } = req.params;
  const index = todos.findIndex((t) => t.id === id);

  if (index === -1) {
    return res.status(404).json({ error: '未找到该 todo' });
  }

  todos.splice(index, 1);
  try {
    saveTodos();
  } catch (err) {
    console.error('[DELETE] 保存数据失败:', err.message);
    return res.status(500).json({ error: '服务器保存数据失败' });
  }

  res.status(204).end();
});

// ---------- 兜底路由 ----------

/** 未知 API 路径返回 404 JSON */
app.use('/api', (req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

/** 统一错误处理 */
app.use((err, req, res, next) => {
  console.error('[error]', err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: '请求体不是合法的 JSON' });
  }
  res.status(500).json({ error: '服务器内部错误' });
});

// ---------- 启动 ----------
app.listen(PORT, () => {
  console.log(`Todo API 已启动: http://localhost:${PORT}`);
  console.log(`当前共 ${todos.length} 条 todo`);
});
