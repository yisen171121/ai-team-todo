// Todo API 冒烟测试脚本（Node 18+，使用内置 fetch）
const BASE = 'http://localhost:3000/api/todos';
let passed = 0, failed = 0;

function check(name, cond, extra) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name} ${extra ? '-> ' + JSON.stringify(extra) : ''}`); }
}

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}

(async () => {
  console.log('== 1. GET 空列表 ==');
  let r = await req('GET', '');
  check('GET /api/todos 返回 200 且为空数组', r.status === 200 && Array.isArray(r.data) && r.data.length === 0, r);

  console.log('== 2. POST 新建（含中文） ==');
  r = await req('POST', '', { title: '写周报并提交', completed: false });
  check('POST 返回 201', r.status === 201, r);
  check('title 中文正确', r.data && r.data.title === '写周报并提交', r);
  check('completed 默认 false', r.data && r.data.completed === false, r);
  check('含 id 与 createdAt', r.data && !!r.data.id && !!r.data.createdAt, r);
  const id1 = r.data.id;

  r = await req('POST', '', { title: '  买牛奶  ' });
  check('POST 自动 trim', r.status === 201 && r.data.title === '买牛奶', r);
  const id2 = r.data.id;

  console.log('== 3. 输入校验 ==');
  r = await req('POST', '', { title: '   ' });
  check('POST 空 title -> 400', r.status === 400, r);
  r = await req('POST', '', {});
  check('POST 缺 title -> 400', r.status === 400, r);

  console.log('== 4. PUT 更新 ==');
  r = await req('PUT', '/' + id1, { completed: true });
  check('PUT 切换 completed -> 200 且 completed=true', r.status === 200 && r.data.completed === true, r);
  r = await req('PUT', '/' + id1, { title: '写周报（已更新）' });
  check('PUT 更新标题 -> 200', r.status === 200 && r.data.title === '写周报（已更新）', r);
  r = await req('PUT', '/' + id1, {});
  check('PUT 空请求体 -> 400', r.status === 400, r);
  r = await req('PUT', '/no-such-id', { completed: true });
  check('PUT 不存在 id -> 404', r.status === 404, r);

  console.log('== 5. GET 列表状态 ==');
  r = await req('GET', '');
  check('GET 返回 2 条', r.status === 200 && r.data.length === 2, r);
  check('排序稳定（先创建在前）', r.data[0].id === id1 && r.data[1].id === id2, r);

  console.log('== 6. DELETE ==');
  r = await req('DELETE', '/' + id1);
  check('DELETE 返回 204', r.status === 204, r);
  r = await req('DELETE', '/' + id1);
  check('DELETE 已删除 id -> 404', r.status === 404, r);
  r = await req('DELETE', '/' + id2);
  check('DELETE 第二条 -> 204', r.status === 204, r);

  console.log('== 7. CORS 头 ==');
  const res = await fetch(BASE, { method: 'GET' });
  check('Access-Control-Allow-Origin: *', res.headers.get('access-control-allow-origin') === '*', res.headers.get('access-control-allow-origin'));

  console.log(`\n结果: ${passed} 通过, ${failed} 失败`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((e) => { console.error('测试脚本异常:', e); process.exit(1); });
