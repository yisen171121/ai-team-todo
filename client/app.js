/* Todo List 前端逻辑：通过 fetch 调用后端 REST API（http://localhost:3000/api/todos） */
(function () {
  'use strict';

  var API_BASE = 'http://localhost:3000/api/todos';

  // DOM 引用
  var form = document.getElementById('todo-form');
  var input = document.getElementById('todo-input');
  var addBtn = document.getElementById('add-btn');
  var list = document.getElementById('todo-list');
  var statusBar = document.getElementById('status-bar');
  var emptyTip = document.getElementById('empty-tip');
  var countEl = document.getElementById('todo-count');
  var remainingEl = document.getElementById('todo-remaining');

  /**
   * 通用请求封装：自动处理 JSON，非 2xx 或网络错误时抛出友好错误信息。
   * @param {string} url 请求地址
   * @param {object} options fetch 选项（method/body 等）
   * @returns {Promise<object|null>} 解析后的 JSON 响应体
   */
  function request(url, options) {
    options = options || {};
    return fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    }).then(function (res) {
      return res.json().catch(function () {
        return null; // 无 JSON 响应体（如 204）时返回 null
      }).then(function (data) {
        if (!res.ok) {
          var msg = (data && (data.error || data.message)) || ('请求失败（HTTP ' + res.status + '）');
          throw new Error(msg);
        }
        return data;
      });
    }).catch(function (err) {
      if (err instanceof TypeError) {
        // fetch 网络层失败（后端未启动等）
        throw new Error('无法连接到后端服务，请确认服务已在 3000 端口启动');
      }
      throw err;
    });
  }

  /** 在状态栏显示信息；isError 为 true 时用红色强调 */
  function showStatus(text, isError) {
    statusBar.textContent = text;
    statusBar.classList.toggle('info', !isError);
  }

  function clearStatus() {
    statusBar.textContent = '';
    statusBar.classList.remove('info');
  }

  /** 创建单个 todo 的 DOM 节点（使用 textContent 渲染标题，避免 XSS） */
  function createTodoItem(todo) {
    var li = document.createElement('li');
    li.className = 'todo-item' + (todo.completed ? ' completed' : '');
    li.dataset.id = String(todo.id);

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = !!todo.completed;
    checkbox.setAttribute('aria-label', '标记完成');

    var title = document.createElement('span');
    title.className = 'todo-title';
    title.textContent = todo.title;

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'delete-btn';
    del.textContent = '✕';
    del.setAttribute('aria-label', '删除');
    del.title = '删除';

    li.appendChild(checkbox);
    li.appendChild(title);
    li.appendChild(del);

    // 勾选 / 取消完成
    checkbox.addEventListener('change', function () {
      var prevChecked = checkbox.checked;
      li.classList.toggle('completed', prevChecked);
      request(API_BASE + '/' + todo.id, {
        method: 'PUT',
        body: JSON.stringify({ completed: prevChecked })
      }).then(function () {
        updateCounts();
        clearStatus();
      }).catch(function (err) {
        // 请求失败：回滚勾选状态
        checkbox.checked = !prevChecked;
        li.classList.toggle('completed', !prevChecked);
        showStatus(err.message);
      });
    });

    // 删除
    del.addEventListener('click', function () {
      request(API_BASE + '/' + todo.id, { method: 'DELETE' }).then(function () {
        li.remove();
        updateCounts();
        renderEmptyTip();
        showStatus('已删除', false);
      }).catch(function (err) {
        showStatus(err.message);
      });
    });

    return li;
  }

  /** 渲染全部 todo */
  function renderTodos(todos) {
    // 只移除 todo 项，避免 innerHTML='' 把 #empty-tip（空状态提示）节点从 DOM 中一并移除
    list.querySelectorAll('.todo-item').forEach(function (el) {
      el.remove();
    });
    if (Array.isArray(todos)) {
      todos.forEach(function (t) {
        list.appendChild(createTodoItem(t));
      });
    }
    updateCounts();
    renderEmptyTip();
  }

  /** 更新底部计数 */
  function updateCounts() {
    var items = list.querySelectorAll('.todo-item');
    var done = list.querySelectorAll('.todo-item.completed').length;
    countEl.textContent = '共 ' + items.length + ' 项';
    remainingEl.textContent = '未完成 ' + (items.length - done) + ' 项';
  }

  /** 空状态提示（仅在没有任何 todo 时显示） */
  function renderEmptyTip() {
    var hasTodos = list.querySelectorAll('.todo-item').length > 0;
    emptyTip.hidden = hasTodos;
    // 兜底：若提示节点意外脱离 DOM（例如被批量清空），重新挂载回列表
    if (!hasTodos && !emptyTip.parentNode) {
      list.appendChild(emptyTip);
    }
  }

  /** 页面加载时自动从后端拉取列表 */
  function loadTodos() {
    showStatus('加载中…', false);
    request(API_BASE).then(function (todos) {
      renderTodos(todos || []);
      clearStatus();
    }).catch(function (err) {
      renderTodos([]);
      showStatus(err.message);
    });
  }

  // 添加新 todo
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = input.value.trim();
    if (!title) {
      showStatus('请输入待办内容');
      input.focus();
      return;
    }

    addBtn.disabled = true;
    request(API_BASE, {
      method: 'POST',
      body: JSON.stringify({ title: title, completed: false })
    }).then(function (todo) {
      input.value = ''; // 添加成功后清空输入框
      input.focus();
      list.appendChild(createTodoItem(todo));
      updateCounts();
      renderEmptyTip();
      showStatus('添加成功', false);
    }).catch(function (err) {
      showStatus(err.message);
    }).finally(function () {
      addBtn.disabled = false;
    });
  });

  // 启动：页面加载即拉取列表
  loadTodos();
})();
