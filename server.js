const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Data file paths
const TEAS_FILE = path.join(__dirname, 'data', 'teas.json');
const COMMENTS_FILE = path.join(__dirname, 'data', 'comments.json');
const ARTICLES_FILE = path.join(__dirname, 'data', 'articles.json');
const TEA_REQUESTS_FILE = path.join(__dirname, 'data', 'tea_requests.json');
const KNOWLEDGE_FILE = path.join(__dirname, 'data', 'knowledge.json');

// Admin password (simple for MVP)
const ADMIN_PASSWORD = 'chadao2026';

// Helpers: read/write JSON
function readJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// ==================== API Routes ====================

// Get all teas (with comment counts)
app.get('/api/teas', (req, res) => {
  const teas = readJSON(TEAS_FILE);
  const comments = readJSON(COMMENTS_FILE);
  const teasWithCounts = teas.map(tea => ({
    ...tea,
    comment_count: comments.filter(c => c.tea_id === tea.id).length
  }));
  res.json(teasWithCounts);
});

// Get single tea with its comments (threaded)
app.get('/api/teas/:id', (req, res) => {
  const teas = readJSON(TEAS_FILE);
  const tea = teas.find(t => t.id === req.params.id);
  if (!tea) return res.status(404).json({ error: '茶品不存在' });

  const comments = readJSON(COMMENTS_FILE)
    .filter(c => c.tea_id === req.params.id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  // Build threaded structure
  const topLevel = comments.filter(c => !c.parent_id);
  const replies = comments.filter(c => c.parent_id);
  const threaded = topLevel.map(c => ({
    ...c,
    replies: replies.filter(r => r.parent_id === c.id)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  }));

  res.json({ ...tea, comments: threaded });
});

// Add a new tea (requires admin password)
app.post('/api/teas', (req, res) => {
  const { password, name, brand, category, year, origin, description, image, official_review, scores } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '密码不正确' });
  }
  if (!name || !category) {
    return res.status(400).json({ error: '茶品名称和分类为必填项' });
  }

  const teas = readJSON(TEAS_FILE);
  const newTea = {
    id: String(Date.now()),
    name,
    brand: brand || '',
    category,
    year: year || new Date().getFullYear(),
    origin: origin || '',
    description: description || '',
    image: image || '',
    official_review: official_review || '',
    scores: scores || null,
    created_at: new Date().toISOString()
  };
  teas.push(newTea);
  writeJSON(TEAS_FILE, teas);
  res.status(201).json(newTea);
});

// Update tea (edit official review etc.)
app.put('/api/teas/:id', (req, res) => {
  const { password, ...updates } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '密码不正确' });
  }

  const teas = readJSON(TEAS_FILE);
  const index = teas.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: '茶品不存在' });

  // Only allow updating certain fields
  const allowedFields = ['name', 'brand', 'category', 'year', 'origin', 'description', 'image', 'official_review', 'scores'];
  for (const key of Object.keys(updates)) {
    if (allowedFields.includes(key)) {
      teas[index][key] = updates[key];
    }
  }
  writeJSON(TEAS_FILE, teas);
  res.json(teas[index]);
});

// Add a comment
app.post('/api/comments', (req, res) => {
  const { tea_id, parent_id, author, content } = req.body;
  if (!tea_id || !author || !content) {
    return res.status(400).json({ error: '茶品ID、昵称和内容为必填项' });
  }
  if (!author.trim() || !content.trim()) {
    return res.status(400).json({ error: '昵称和内容不能为空' });
  }

  const comments = readJSON(COMMENTS_FILE);
  const newComment = {
    id: String(Date.now()),
    tea_id,
    parent_id: parent_id || null,
    author: author.trim(),
    content: content.trim(),
    created_at: new Date().toISOString()
  };
  comments.push(newComment);
  writeJSON(COMMENTS_FILE, comments);
  res.status(201).json(newComment);
});

// Verify admin password
app.post('/api/admin/verify', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(403).json({ error: '密码不正确', success: false });
  }
});

// ==================== Articles API ====================

// Get all articles (list, without full content)
app.get('/api/articles', (req, res) => {
  const articles = readJSON(ARTICLES_FILE);
  // Return list without full content for list view
  const list = articles.map(({ id, title, author, summary, cover, source, source_url, created_at }) => ({
    id, title, author, summary, cover, source, source_url, created_at
  }));
  res.json(list);
});

// Get single article with full content
app.get('/api/articles/:id', (req, res) => {
  const articles = readJSON(ARTICLES_FILE);
  const article = articles.find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: '文章不存在' });
  res.json(article);
});

// ==================== Tea Requests API ====================

// Submit a tea request (no auth needed)
app.post('/api/tea-requests', (req, res) => {
  const { requester, name, brand, category, year, origin, description } = req.body;
  if (!requester || !name || !category) {
    return res.status(400).json({ error: '昵称、茶品名称和分类为必填项' });
  }
  if (!requester.trim() || !name.trim() || !category.trim()) {
    return res.status(400).json({ error: '昵称、茶品名称和分类不能为空' });
  }

  const requests = readJSON(TEA_REQUESTS_FILE);
  const newRequest = {
    id: String(Date.now()),
    requester: requester.trim(),
    name: name.trim(),
    brand: (brand || '').trim(),
    category: category.trim(),
    year: year || new Date().getFullYear(),
    origin: (origin || '').trim(),
    description: (description || '').trim(),
    status: 'pending',
    created_at: new Date().toISOString()
  };
  requests.push(newRequest);
  writeJSON(TEA_REQUESTS_FILE, requests);
  res.status(201).json({ success: true, message: '申请已提交，等待管理员审核' });
});

// Get all tea requests (admin only)
app.get('/api/tea-requests', (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  const requests = readJSON(TEA_REQUESTS_FILE);
  const sorted = requests.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json(sorted);
});

// Approve a tea request (admin only) - creates a tea from the request
app.post('/api/tea-requests/:id/approve', (req, res) => {
  const { password, official_review, scores } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '需要管理员权限' });
  }

  const requests = readJSON(TEA_REQUESTS_FILE);
  const reqIndex = requests.findIndex(r => r.id === req.params.id);
  if (reqIndex === -1) return res.status(404).json({ error: '申请不存在' });

  const teaRequest = requests[reqIndex];
  if (teaRequest.status !== 'pending') {
    return res.status(400).json({ error: '该申请已处理' });
  }

  // Create the tea
  const teas = readJSON(TEAS_FILE);
  const newTea = {
    id: String(Date.now()),
    name: teaRequest.name,
    brand: teaRequest.brand || '',
    category: teaRequest.category,
    year: parseInt(teaRequest.year) || new Date().getFullYear(),
    origin: teaRequest.origin,
    description: teaRequest.description,
    image: '',
    official_review: official_review || '',
    scores: scores || null,
    created_at: new Date().toISOString()
  };
  teas.push(newTea);
  writeJSON(TEAS_FILE, teas);

  // Update request status
  requests[reqIndex].status = 'approved';
  requests[reqIndex].processed_at = new Date().toISOString();
  writeJSON(TEA_REQUESTS_FILE, requests);

  res.json({ success: true, tea: newTea });
});

// Reject a tea request (admin only)
app.post('/api/tea-requests/:id/reject', (req, res) => {
  const { password } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '需要管理员权限' });
  }

  const requests = readJSON(TEA_REQUESTS_FILE);
  const reqIndex = requests.findIndex(r => r.id === req.params.id);
  if (reqIndex === -1) return res.status(404).json({ error: '申请不存在' });

  if (requests[reqIndex].status !== 'pending') {
    return res.status(400).json({ error: '该申请已处理' });
  }

  requests[reqIndex].status = 'rejected';
  requests[reqIndex].processed_at = new Date().toISOString();
  writeJSON(TEA_REQUESTS_FILE, requests);

  res.json({ success: true });
});

// ==================== Knowledge Base API ====================

// Get all knowledge entries (list view, without full content)
app.get('/api/knowledge', (req, res) => {
  const entries = readJSON(KNOWLEDGE_FILE);
  const category = req.query.category;
  const search = req.query.search;

  let result = entries;

  if (category && category !== '全部') {
    result = result.filter(e => e.category === category);
  }
  if (search) {
    const s = search.toLowerCase();
    result = result.filter(e =>
      e.name.toLowerCase().includes(s) ||
      (e.brand && e.brand.toLowerCase().includes(s)) ||
      (e.origin && e.origin.toLowerCase().includes(s)) ||
      (e.summary && e.summary.toLowerCase().includes(s)) ||
      (e.tags && e.tags.some(t => t.toLowerCase().includes(s)))
    );
  }

  // Return without full content for list
  const list = result.map(({ id, name, brand, category, year, origin, summary, tags, created_at, updated_at }) => ({
    id, name, brand, category, year, origin, summary, tags, created_at, updated_at
  }));
  res.json(list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
});

// Get single knowledge entry with full content
app.get('/api/knowledge/:id', (req, res) => {
  const entries = readJSON(KNOWLEDGE_FILE);
  const entry = entries.find(e => e.id === req.params.id);
  if (!entry) return res.status(404).json({ error: '条目不存在' });
  res.json(entry);
});

// Create knowledge entry (admin only)
app.post('/api/knowledge', (req, res) => {
  const { password, name, brand, category, year, origin, summary, content, brewing, storage, tags } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '密码不正确' });
  }
  if (!name || !category) {
    return res.status(400).json({ error: '茶品名称和分类为必填项' });
  }

  const entries = readJSON(KNOWLEDGE_FILE);
  const now = new Date().toISOString();
  const newEntry = {
    id: String(Date.now()),
    name: name.trim(),
    brand: (brand || '').trim(),
    category: category.trim(),
    year: year || new Date().getFullYear(),
    origin: (origin || '').trim(),
    summary: (summary || '').trim(),
    content: (content || '').trim(),
    brewing: (brewing || '').trim(),
    storage: (storage || '').trim(),
    tags: tags || [],
    created_at: now,
    updated_at: now
  };
  entries.push(newEntry);
  writeJSON(KNOWLEDGE_FILE, entries);
  res.status(201).json(newEntry);
});

// Update knowledge entry (admin only)
app.put('/api/knowledge/:id', (req, res) => {
  const { password, ...updates } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '密码不正确' });
  }

  const entries = readJSON(KNOWLEDGE_FILE);
  const index = entries.findIndex(e => e.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: '条目不存在' });

  const allowedFields = ['name', 'brand', 'category', 'year', 'origin', 'summary', 'content', 'brewing', 'storage', 'tags'];
  for (const key of Object.keys(updates)) {
    if (allowedFields.includes(key)) {
      entries[index][key] = updates[key];
    }
  }
  entries[index].updated_at = new Date().toISOString();
  writeJSON(KNOWLEDGE_FILE, entries);
  res.json(entries[index]);
});

// Delete knowledge entry (admin only)
app.delete('/api/knowledge/:id', (req, res) => {
  const { password } = req.body;
  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: '密码不正确' });
  }

  let entries = readJSON(KNOWLEDGE_FILE);
  const before = entries.length;
  entries = entries.filter(e => e.id !== req.params.id);
  if (entries.length === before) return res.status(404).json({ error: '条目不存在' });

  writeJSON(KNOWLEDGE_FILE, entries);
  res.json({ success: true });
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🍵 茶社区服务器已启动: http://localhost:${PORT}`);
});
