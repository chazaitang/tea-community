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
  const { password, name, category, year, origin, description, image, official_review } = req.body;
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
    category,
    year: year || new Date().getFullYear(),
    origin: origin || '',
    description: description || '',
    image: image || '',
    official_review: official_review || '',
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
  const allowedFields = ['name', 'category', 'year', 'origin', 'description', 'image', 'official_review'];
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

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🍵 茶社区服务器已启动: http://localhost:${PORT}`);
});
