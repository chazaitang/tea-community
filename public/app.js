/* ==================== Tea Community App ==================== */

// ---- State ----
const urlParams = new URLSearchParams(window.location.search);
const wechatNickname = urlParams.get('nickname') || '';
const savedNickname = localStorage.getItem('tea_nickname') || '';
const state = {
  teas: [],
  currentTea: null,
  currentCategory: '全部',
  adminAuthed: false,
  nickname: wechatNickname || savedNickname || '',
  nicknameLocked: !!savedNickname, // 填过一次就锁定，防乱改
  history: [],
};
if (wechatNickname && wechatNickname !== savedNickname) {
  localStorage.setItem('tea_nickname', wechatNickname);
  state.nicknameLocked = true;
}

// ---- Score Frameworks (茶在堂杯测标准) ----
const SCORE_FRAMEWORKS = {
  shengpu: {
    label: '生普',
    dims: [
      { key: 'appearance',   label: '外形',       weight: 5,  hint: '条索完整度、色泽、净度' },
      { key: 'aroma',        label: '香气',       weight: 12, hint: '干香湿香品质、香型辨识度、持久度' },
      { key: 'taste',        label: '滋味',       weight: 15, hint: '风味丰富度、苦涩化甘、辨识度' },
      { key: 'thickness',    label: '滋味厚度',   weight: 15, hint: '汤感厚实饱满度、内容感、压舌感' },
      { key: 'huigan',       label: '回甘生津',   weight: 10, hint: '回甘速度强度持久度、生津程度' },
      { key: 'change',       label: '滋味变化与持久度', weight: 10, hint: '口腔延展性、变化感、香气萦绕' },
      { key: 'harmony',      label: '协调性',     weight: 7,  hint: '各维度均衡度、有无短板' },
      { key: 'aftertaste',   label: '余韵',       weight: 7,  hint: '咽下30秒后滋味变化与停留' },
      { key: 'durability',   label: '耐泡度',     weight: 4,  hint: '风味衰减速度、稳定泡数' },
      { key: 'cleanliness',  label: '干净度',     weight: 5,  hint: '无异杂味、汤感通透' },
      { key: 'aging',        label: '陈化潜力',   weight: 5,  hint: '内质丰富度、转化空间预判' },
      { key: 'leaf',         label: '叶底',       weight: 5,  hint: '嫩度、色泽、匀度、活性' },
    ]
  },
  shupu: {
    label: '熟普',
    dims: [
      { key: 'appearance',   label: '外形',       weight: 5,  hint: '条索完整度、色泽褐红均匀、净度' },
      { key: 'aroma',        label: '香气',       weight: 10, hint: '陈香糯香枣香、香型辨识度、持久度' },
      { key: 'taste',        label: '滋味',       weight: 15, hint: '醇厚度、甜润度、层次感' },
      { key: 'smoothness',   label: '顺滑度/融合感', weight: 15, hint: '茶水融合程度、入口顺滑丝绸感' },
      { key: 'sweetness',    label: '甜度',       weight: 12, hint: '甜感强度持久度、糖类释放程度' },
      { key: 'change',       label: '滋味变化与持久度', weight: 8,  hint: '口腔延展性、变化感' },
      { key: 'harmony',      label: '协调性',     weight: 6,  hint: '各维度均衡度、有无短板' },
      { key: 'aftertaste',   label: '余韵',       weight: 4,  hint: '咽下30秒后滋味停留' },
      { key: 'durability',   label: '耐泡度',     weight: 10, hint: '风味衰减速度、稳定泡数' },
      { key: 'cleanliness',  label: '干净度',     weight: 5,  hint: '无异杂味、渥堆味轻重' },
      { key: 'aging',        label: '陈化潜力',   weight: 5,  hint: '内质丰富度、转化空间预判' },
      { key: 'leaf',         label: '叶底',       weight: 4,  hint: '嫩度、发酵程度、色泽活性' },
    ]
  }
};

function getScoreFramework(category) {
  if (category === '生普') return SCORE_FRAMEWORKS.shengpu;
  if (category === '熟普') return SCORE_FRAMEWORKS.shupu;
  return null;
}

// ---- API ----
const API = {
  async getTeas() {
    const res = await fetch('/api/teas');
    return res.json();
  },
  async getTea(id) {
    const res = await fetch(`/api/teas/${id}`);
    if (!res.ok) throw new Error('茶品不存在');
    return res.json();
  },
  async addTea(data) {
    const res = await fetch('/api/teas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },
  async addComment(data) {
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },
  async verifyAdmin(password) {
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return res.json();
  },
  async updateTea(id, data) {
    const res = await fetch(`/api/teas/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },
  async getArticles() {
    const res = await fetch('/api/articles');
    return res.json();
  },
  async getArticle(id) {
    const res = await fetch(`/api/articles/${id}`);
    if (!res.ok) throw new Error('文章不存在');
    return res.json();
  },
  async submitTeaRequest(data) {
    const res = await fetch('/api/tea-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },
  async getTeaRequests(password) {
    const res = await fetch(`/api/tea-requests?password=${encodeURIComponent(password)}`);
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },
  async approveTeaRequest(id, password, official_review) {
    const res = await fetch(`/api/tea-requests/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, official_review }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },
  async rejectTeaRequest(id, password) {
    const res = await fetch(`/api/tea-requests/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }
    return res.json();
  },

  // Knowledge Base
  async getKnowledgeList(params = {}) {
    let url = '/api/knowledge';
    const qs = [];
    if (params.category && params.category !== '全部') qs.push('category=' + encodeURIComponent(params.category));
    if (params.search) qs.push('search=' + encodeURIComponent(params.search));
    if (qs.length) url += '?' + qs.join('&');
    const res = await fetch(url);
    return res.json();
  },
  async getKnowledge(id) {
    const res = await fetch('/api/knowledge/' + id);
    if (!res.ok) throw new Error('条目不存在');
    return res.json();
  },
  async addKnowledge(data) {
    const res = await fetch('/api/knowledge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
    return res.json();
  },
  async updateKnowledge(id, data) {
    const res = await fetch('/api/knowledge/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
    return res.json();
  },
  async deleteKnowledge(id, password) {
    const res = await fetch('/api/knowledge/' + id, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
    return res.json();
  },
};

// ---- Router ----
function navigate(page, params) {
  if (page === 'list') {
    window.location.hash = '#/';
  } else if (page === 'detail') {
    window.location.hash = `#/tea/${params.id}`;
  } else if (page === 'articles') {
    window.location.hash = '#/articles';
  } else if (page === 'article') {
    window.location.hash = `#/article/${params.id}`;
  } else if (page === 'knowledge-list') {
    window.location.hash = '#/knowledge';
  } else if (page === 'knowledge-detail') {
    window.location.hash = `#/knowledge/${params.id}`;
  }
  if (params && params.pushHistory !== false) {
    state.history.push({ page, params });
  }
}

function goBack() {
  if (state.history.length > 1) {
    state.history.pop();
    const prev = state.history.pop();
    if (prev) {
      if (prev.page === 'list') {
        showListPage(false);
      } else if (prev.page === 'detail') {
        showDetailPage(prev.params.id, false);
      } else if (prev.page === 'articles') {
        showArticlesPage(false);
      } else if (prev.page === 'article') {
        showArticlePage(prev.params.id, false);
      } else if (prev.page === 'knowledge-list') {
        showKnowledgeListPage(false);
      } else if (prev.page === 'knowledge-detail') {
        showKnowledgeDetailPage(prev.params.id, false);
      }
      return;
    }
  }
  showListPage(false);
}

function goHome() {
  showListPage(false);
}

function handleRoute() {
  const hash = window.location.hash;
  state.history = [];
  if (hash.startsWith('#/tea/')) {
    const id = hash.replace('#/tea/', '');
    showDetailPage(id, false);
  } else if (hash.startsWith('#/article/')) {
    const id = hash.replace('#/article/', '');
    showArticlePage(id, false);
  } else if (hash === '#/articles') {
    showArticlesPage(false);
  } else if (hash.startsWith('#/knowledge/')) {
    const id = hash.replace('#/knowledge/', '');
    showKnowledgeDetailPage(id, false);
  } else if (hash === '#/knowledge') {
    showKnowledgeListPage(false);
  } else {
    showListPage(false);
  }
}

// ---- Page Navigation ----
function showListPage(pushHistory = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-list').classList.add('active');
  document.getElementById('btn-back').style.display = 'none';
  document.getElementById('btn-admin').style.display = 'block';
  document.getElementById('nav-links').style.display = 'block';
  document.querySelector('.header-title').textContent = '🍵 茶社区';
  if (pushHistory) {
    state.history.push({ page: 'list' });
  }
  window.location.hash = '#/';
  renderTeaList();
}

async function showDetailPage(teaId, pushHistory = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-detail').classList.add('active');
  document.getElementById('btn-back').style.display = 'flex';
  document.getElementById('btn-admin').style.display = 'block';
  document.getElementById('nav-links').style.display = 'none';
  document.querySelector('.header-title').textContent = '茶品详情';
  if (pushHistory) {
    state.history.push({ page: 'detail', params: { id: teaId } });
  }
  window.location.hash = `#/tea/${teaId}`;
  await renderTeaDetail(teaId);
}

// ---- Page Navigation: Articles ----
async function showArticlesPage(pushHistory = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-articles').classList.add('active');
  document.getElementById('btn-back').style.display = 'flex';
  document.getElementById('btn-admin').style.display = 'none';
  document.getElementById('nav-links').style.display = 'none';
  document.querySelector('.header-title').textContent = '📖 茶在堂杯测标准';
  if (pushHistory) {
    state.history.push({ page: 'articles' });
  }
  window.location.hash = '#/articles';
  await renderArticlesList();
}

async function showArticlePage(articleId, pushHistory = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-article').classList.add('active');
  document.getElementById('btn-back').style.display = 'flex';
  document.getElementById('btn-admin').style.display = 'none';
  document.getElementById('nav-links').style.display = 'none';
  document.querySelector('.header-title').textContent = '茶在堂杯测标准';
  if (pushHistory) {
    state.history.push({ page: 'article', params: { id: articleId } });
  }
  window.location.hash = `#/article/${articleId}`;
  await renderArticleDetail(articleId);
}

async function renderArticlesList() {
  const container = document.getElementById('articles-list');
  container.innerHTML = '<div class="loading">加载中...</div>';

  let articles;
  try {
    articles = await API.getArticles();
  } catch (e) {
    container.innerHTML = '<div class="empty-state">加载失败，请刷新重试</div>';
    return;
  }

  if (articles.length === 0) {
    container.innerHTML = '<div class="empty-state" style="padding:60px 20px;"><p>暂无内容</p></div>';
    return;
  }

  container.innerHTML = articles.map(a => `
    <div class="article-card" onclick="showArticlePage('${a.id}')">
      <div class="article-card-title">${escapeHtml(a.title)}</div>
      <div class="article-card-summary">${escapeHtml(a.summary)}</div>
      <div class="article-card-footer">
        <span>${escapeHtml(a.author)}</span>
        <span>${formatTime(a.created_at)}</span>
      </div>
    </div>
  `).join('');
}

async function renderArticleDetail(articleId) {
  const container = document.getElementById('article-content');
  container.innerHTML = '<div class="loading">加载中...</div>';

  let article;
  try {
    article = await API.getArticle(articleId);
  } catch (e) {
    container.innerHTML = '<div class="empty-state">文章不存在</div>';
    return;
  }

  container.innerHTML = `
    <div class="article-hero">
      <h2>${escapeHtml(article.title)}</h2>
      <div class="article-meta">
        <span>${escapeHtml(article.author)}</span>
        <span>${formatTime(article.created_at)}</span>
        ${article.source ? `<span>来源：${escapeHtml(article.source)}</span>` : ''}
      </div>
    </div>
    <div class="article-body">
      ${article.content}
    </div>
  `;

  document.getElementById('main-content').scrollTop = 0;
  window.scrollTo(0, 0);
}

// ---- Page Navigation: Knowledge Base ----
async function showKnowledgeListPage(pushHistory = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-knowledge-list').classList.add('active');
  document.getElementById('btn-back').style.display = 'none';
  document.getElementById('btn-admin').style.display = 'block';
  document.getElementById('nav-links').style.display = 'none';
  document.querySelector('.header-title').textContent = '📚 茶品知识库';
  if (pushHistory) {
    state.history.push({ page: 'knowledge-list' });
  }
  window.location.hash = '#/knowledge';
  await renderKnowledgeList();
}

async function showKnowledgeDetailPage(id, pushHistory = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-knowledge-detail').classList.add('active');
  document.getElementById('btn-back').style.display = 'flex';
  document.getElementById('btn-admin').style.display = 'block';
  document.getElementById('nav-links').style.display = 'none';
  document.querySelector('.header-title').textContent = '茶品知识';
  if (pushHistory) {
    state.history.push({ page: 'knowledge-detail', params: { id } });
  }
  window.location.hash = '#/knowledge/' + id;
  await renderKnowledgeDetail(id);
}

async function renderKnowledgeList(category = '全部', search = '') {
  const container = document.getElementById('knowledge-list-content');
  container.innerHTML = '<div class="loading">加载中...</div>';

  const cats = ['全部', '生普', '熟普', '白茶', '红茶', '乌龙茶', '绿茶', '花茶', '其他'];
  let catTabsHtml = '<div class="category-tabs">';
  cats.forEach(c => {
    const active = c === category ? ' active' : '';
    catTabsHtml += `<button class="category-tab${active}" onclick="renderKnowledgeList('${c}')">${c}</button>`;
  });
  catTabsHtml += '</div>';

  const searchHtml = `<div class="kb-search-wrap">
    <input type="text" class="kb-search-input" id="kb-search" placeholder="搜索茶品、品牌、产地…" value="${escapeAttr(search)}" onkeydown="if(event.key==='Enter')renderKnowledgeList('${category}', this.value)">
    <button class="kb-search-btn" onclick="renderKnowledgeList('${category}', document.getElementById('kb-search').value)">搜索</button>
  </div>`;

  let entries;
  try {
    entries = await API.getKnowledgeList({ category, search });
  } catch (e) {
    container.innerHTML = catTabsHtml + searchHtml + '<div class="empty-state">加载失败，请刷新重试</div>';
    return;
  }

  if (entries.length === 0) {
    container.innerHTML = catTabsHtml + searchHtml + '<div class="empty-state">暂无知识条目</div>';
    return;
  }

  const cardsHtml = entries.map(e => `
    <div class="kb-card" onclick="showKnowledgeDetailPage('${e.id}')">
      <div class="kb-card-header">
        <span class="kb-card-name">${escapeHtml(e.name)}</span>
        <span class="kb-card-cat">${escapeHtml(e.category)}</span>
      </div>
      <div class="kb-card-meta">
        ${e.brand ? '<span>' + escapeHtml(e.brand) + '</span>' : ''}
        ${e.brand ? '<span class="kb-card-dot">·</span>' : ''}
        <span>${e.year}年</span>
        <span class="kb-card-dot">·</span>
        <span>${escapeHtml(e.origin || '')}</span>
      </div>
      <div class="kb-card-summary">${escapeHtml(e.summary || '暂无概述')}</div>
      ${e.tags && e.tags.length ? '<div class="kb-card-tags">' + e.tags.map(t => '<span class="kb-tag">' + escapeHtml(t) + '</span>').join('') + '</div>' : ''}
    </div>
  `).join('');

  container.innerHTML = catTabsHtml + searchHtml + cardsHtml;
}

async function renderKnowledgeDetail(id) {
  const container = document.getElementById('knowledge-detail-content');
  container.innerHTML = '<div class="loading">加载中...</div>';

  let entry;
  try {
    entry = await API.getKnowledge(id);
  } catch (e) {
    container.innerHTML = '<div class="empty-state">条目不存在或加载失败</div>';
    return;
  }

  const sections = [
    { label: '概述', content: entry.summary },
    { label: '详细讲解', content: entry.content },
    { label: '冲泡建议', content: entry.brewing },
    { label: '存储建议', content: entry.storage },
  ].filter(s => s.content);

  container.innerHTML = `
    <div class="kb-detail">
      <h1 class="kb-detail-title">${escapeHtml(entry.name)}</h1>
      <div class="kb-detail-meta">
        ${entry.brand ? '<span class="kb-card-cat">' + escapeHtml(entry.brand) + '</span>' : ''}
        <span class="kb-card-cat">${escapeHtml(entry.category)}</span>
        <span>${entry.year}年</span>
        <span>${escapeHtml(entry.origin || '')}</span>
      </div>
      ${entry.tags && entry.tags.length ? '<div class="kb-card-tags" style="margin-bottom:16px;">' + entry.tags.map(t => '<span class="kb-tag">' + escapeHtml(t) + '</span>').join('') + '</div>' : ''}
      ${sections.map(s => `
        <div class="kb-section">
          <h2 class="kb-section-title">${s.label}</h2>
          <div class="kb-section-body">${s.content.replace(/\\n/g, '<br>')}</div>
        </div>
      `).join('')}
      <div class="kb-detail-footer">
        <button class="btn-admin-edit" onclick="editKnowledgeEntry('${entry.id}')" style="margin-right:8px;">✏️ 编辑</button>
        <span style="font-size:12px;color:var(--color-text-light);">更新于 ${formatTime(entry.updated_at)}</span>
      </div>
    </div>
  `;
}

// ---- Knowledge Base Admin ----
async function editKnowledgeEntry(id) {
  document.getElementById('modal-admin').style.display = 'flex';
  if (!state.adminAuthed) {
    renderAdminAuth();
    return;
  }

  let entry = null;
  if (id) {
    try { entry = await API.getKnowledge(id); } catch (e) {}
  }

  renderKnowledgeForm(entry);
}

function renderKnowledgeForm(entry) {
  const isEdit = !!entry;
  const name = entry ? entry.name : '';
  const brand = entry ? entry.brand : '';
  const category = entry ? entry.category : '';
  const year = entry ? entry.year : new Date().getFullYear();
  const origin = entry ? entry.origin : '';
  const summary = entry ? entry.summary : '';
  const content = entry ? entry.content : '';
  const brewing = entry ? entry.brewing : '';
  const storage = entry ? entry.storage : '';
  const tags = entry && entry.tags ? entry.tags.join('、') : '';

  document.getElementById('admin-body').innerHTML = `
    <div class="admin-panel">
      <div class="admin-tabs">
        <button class="admin-tab" onclick="switchAdminTab('add')">➕ 添加茶品</button>
        <button class="admin-tab" onclick="switchAdminTab('edit')">✏️ 编辑茶品</button>
        <button class="admin-tab" onclick="switchAdminTab('review')">📋 审核申请</button>
        <button class="admin-tab active">📚 知识库</button>
      </div>
      <div class="form-group">
        <label>茶品名称 *</label>
        <input type="text" id="kb-name" value="${escapeAttr(name)}" placeholder="例如：冰岛古树生普" maxlength="50">
      </div>
      <div class="form-group">
        <label>品牌</label>
        <input type="text" id="kb-brand" value="${escapeAttr(brand)}" placeholder="例如：今大福" maxlength="50">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>分类 *</label>
          <select id="kb-category">
            <option value="">选择分类</option>
            <option value="生普"${category==='生普'?' selected':''}>生普</option>
            <option value="熟普"${category==='熟普'?' selected':''}>熟普</option>
            <option value="白茶"${category==='白茶'?' selected':''}>白茶</option>
            <option value="红茶"${category==='红茶'?' selected':''}>红茶</option>
            <option value="乌龙茶"${category==='乌龙茶'?' selected':''}>乌龙茶</option>
            <option value="绿茶"${category==='绿茶'?' selected':''}>绿茶</option>
            <option value="花茶"${category==='花茶'?' selected':''}>花茶</option>
            <option value="其他"${category==='其他'?' selected':''}>其他</option>
          </select>
        </div>
        <div class="form-group">
          <label>年份</label>
          <input type="number" id="kb-year" value="${year}" placeholder="2026">
        </div>
      </div>
      <div class="form-group">
        <label>产地</label>
        <input type="text" id="kb-origin" value="${escapeAttr(origin)}" placeholder="例如：云南临沧冰岛老寨" maxlength="100">
      </div>
      <div class="form-group">
        <label>标签（用、隔开）</label>
        <input type="text" id="kb-tags" value="${escapeAttr(tags)}" placeholder="例如：古树、冰岛、冰糖甜" maxlength="200">
      </div>
      <div class="form-group">
        <label>概述（列表页显示）</label>
        <textarea id="kb-summary" placeholder="一句话概括这个茶的特点…" maxlength="300">${escapeHtml(summary)}</textarea>
      </div>
      <div class="form-group">
        <label>详细讲解</label>
        <textarea id="kb-content" rows="8" placeholder="详细的茶品知识、品鉴体验、茶叶故事…" maxlength="5000">${escapeHtml(content)}</textarea>
      </div>
      <div class="form-group">
        <label>冲泡建议</label>
        <textarea id="kb-brewing" rows="4" placeholder="建议水温、投茶量、泡法…" maxlength="2000">${escapeHtml(brewing)}</textarea>
      </div>
      <div class="form-group">
        <label>存储建议</label>
        <textarea id="kb-storage" rows="3" placeholder="存储条件、注意事项…" maxlength="1000">${escapeHtml(storage)}</textarea>
      </div>
      <button class="btn-submit" onclick="saveKnowledgeEntry('${isEdit ? entry.id : ''}')" style="width:100%;">${isEdit ? '保存修改' : '添加到知识库'}</button>
      ${isEdit ? '<button class="btn-submit" onclick="deleteKnowledgeEntry(\'' + entry.id + '\')" style="width:100%;margin-top:8px;background:#C0392B;color:#fff;">🗑️ 删除此条目</button>' : ''}
      <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--color-border);">
        <button class="btn-submit" style="width:100%;background:#ccc;color:#666;" onclick="state.adminAuthed=false;renderAdminAuth();">退出管理</button>
      </div>
    </div>
  `;
}

async function saveKnowledgeEntry(id) {
  const name = document.getElementById('kb-name').value.trim();
  const brand = document.getElementById('kb-brand').value.trim();
  const category = document.getElementById('kb-category').value;
  const year = parseInt(document.getElementById('kb-year').value) || new Date().getFullYear();
  const origin = document.getElementById('kb-origin').value.trim();
  const summary = document.getElementById('kb-summary').value.trim();
  const content = document.getElementById('kb-content').value.trim();
  const brewing = document.getElementById('kb-brewing').value.trim();
  const storage = document.getElementById('kb-storage').value.trim();
  const tagsRaw = document.getElementById('kb-tags').value.trim();
  const tags = tagsRaw ? tagsRaw.split(/[、,，]/).map(t => t.trim()).filter(Boolean) : [];

  if (!name) return showToast('请输入茶品名称');
  if (!category) return showToast('请选择分类');

  const data = { password: 'chadao2026', name, brand, category, year, origin, summary, content, brewing, storage, tags };

  try {
    if (id) {
      await API.updateKnowledge(id, data);
      showToast('已更新');
    } else {
      await API.addKnowledge(data);
      showToast('已添加');
    }
    closeModal('modal-admin');
    showKnowledgeListPage();
  } catch (e) {
    showToast(e.message);
  }
}

async function deleteKnowledgeEntry(id) {
  if (!confirm('确定要删除这个知识条目吗？此操作不可恢复。')) return;
  try {
    await API.deleteKnowledge(id, 'chadao2026');
    showToast('已删除');
    closeModal('modal-admin');
    showKnowledgeListPage();
  } catch (e) {
    showToast(e.message);
  }
}

// ---- Rendering: Tea List ----
async function renderTeaList() {
  const listEl = document.getElementById('tea-list');
  const emptyEl = document.getElementById('list-empty');
  listEl.innerHTML = '<div class="loading">加载中...</div>';

  try {
    state.teas = await API.getTeas();
    renderCategoryTabs();
  } catch (e) {
    listEl.innerHTML = '<div class="empty-state">加载失败，请刷新重试</div>';
    return;
  }

  if (state.teas.length === 0) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }

  emptyEl.style.display = 'none';
  const filtered = state.currentCategory === '全部'
    ? state.teas
    : state.teas.filter(t => t.category === state.currentCategory);

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="empty-state">该分类下暂无茶品</div>';
    return;
  }

  listEl.innerHTML = filtered.map(tea => `
    <div class="tea-card" onclick="showDetailPage('${tea.id}')">
      <div class="tea-card-header">
        <div class="tea-card-name">${escapeHtml(tea.name)}</div>
        <div class="tea-card-tag">${escapeHtml(tea.category)}</div>
      </div>
      <div class="tea-card-meta">
        <span>${tea.year}年</span>
        <span>${escapeHtml(tea.origin || '')}</span>
      </div>
      <div class="tea-card-desc">${escapeHtml(tea.description || '暂无简介')}</div>
      <div class="tea-card-footer">
        <span class="icon">💬 ${tea.comment_count || 0} 条讨论</span>
      </div>
    </div>
  `).join('');
}

function renderCategoryTabs() {
  const categories = ['全部', ...new Set(state.teas.map(t => t.category))];
  const tabsEl = document.getElementById('category-tabs');
  tabsEl.innerHTML = categories.map(cat => `
    <div class="cat-tab${cat === state.currentCategory ? ' active' : ''}" onclick="filterByCategory('${cat}')">${cat}</div>
  `).join('');
}

function filterByCategory(cat) {
  state.currentCategory = cat;
  renderCategoryTabs();
  const filtered = cat === '全部'
    ? state.teas
    : state.teas.filter(t => t.category === cat);
  const listEl = document.getElementById('tea-list');
  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="empty-state">该分类下暂无茶品</div>';
  } else {
    renderTeaList();
  }
}

// ---- Rendering: Tea Detail ----
async function renderTeaDetail(teaId) {
  const container = document.getElementById('detail-content');
  container.innerHTML = '<div class="loading">加载中...</div>';

  let tea;
  try {
    tea = await API.getTea(teaId);
    state.currentTea = tea;
  } catch (e) {
    container.innerHTML = '<div class="empty-state">茶品不存在或已下架</div>';
    return;
  }

  const age = new Date().getFullYear() - tea.year;

  container.innerHTML = `
    <div class="detail-hero">
      <div class="tag">${escapeHtml(tea.category)}</div>
      <h2>${escapeHtml(tea.name)}</h2>
      <div class="meta">${tea.brand ? escapeHtml(tea.brand) + ' · ' : ''}${tea.year}年 · ${age}年陈化 · ${escapeHtml(tea.origin || '')}</div>
      <div class="desc-text">${escapeHtml(tea.description || '暂无简介')}</div>
    </div>

    ${tea.official_review ? `
    <div class="review-section">
      <h3>📝 店主评测</h3>
      <div class="review-text">${escapeHtml(tea.official_review)}</div>
    </div>
    ` : ''}

    ${tea.scores ? renderScoreDisplay(tea.scores, tea.category) : ''}

    <div class="comments-section">
      <h3>💬 茶友讨论 (${tea.comments ? tea.comments.length : 0})</h3>
      <div id="comments-list">
        ${renderComments(tea.comments || [])}
      </div>
    </div>

    <div class="comment-form" id="comment-form-main">
      <div style="font-size:15px;font-weight:600;margin-bottom:10px;color:var(--color-text);">发表你的感受</div>
      <div class="form-row">
        <input type="text" id="input-nickname" placeholder="请填写你的真实姓名或会员名" value="${escapeHtml(state.nickname)}" maxlength="20" ${state.nicknameLocked ? 'readonly style="background:#f5f0e8;cursor:default;"' : ''}>
        ${state.nicknameLocked ? '<button type="button" onclick="unlockNickname()" style="font-size:12px;color:#999;background:none;border:none;padding:4px 8px;cursor:pointer;">修改</button>' : ''}
      </div>
      <textarea id="input-content" placeholder="分享你对这款茶的感受..." maxlength="500"></textarea>
      <div class="form-meta" style="margin-top:8px;">
        <span class="char-count" id="char-count">0/500</span>
        <button class="btn-submit" onclick="submitComment('${tea.id}', null)">发布</button>
      </div>
    </div>
  `;

  // Char count
  const textarea = document.getElementById('input-content');
  const charCount = document.getElementById('char-count');
  textarea.addEventListener('input', () => {
    charCount.textContent = `${textarea.value.length}/500`;
  });

  // Scroll to top
  document.getElementById('main-content').scrollTop = 0;
  window.scrollTo(0, 0);
}

function renderComments(comments) {
  if (!comments || comments.length === 0) {
    return '<div class="empty-comments">还没有讨论，来第一个分享感受吧</div>';
  }

  return comments.map(c => `
    <div class="comment-card">
      <div class="comment-header">
        <span class="comment-author">${escapeHtml(c.author)}</span>
        <span class="comment-time">${formatTime(c.created_at)}</span>
      </div>
      <div class="comment-body">${escapeHtml(c.content)}</div>
      <button class="comment-reply-btn" onclick="showReplyForm('${c.id}', '${escapeAttr(c.author)}')">↩ 回复</button>
      <div id="reply-form-${c.id}"></div>
      ${c.replies && c.replies.length > 0 ? `
        <div class="reply-list">
          ${c.replies.map(r => `
            <div class="reply-card">
              <div class="comment-header">
                <span class="comment-author">${escapeHtml(r.author)}</span>
                <span class="comment-time">${formatTime(r.created_at)}</span>
              </div>
              <div class="comment-body">${escapeHtml(r.content)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `).join('');
}

function showReplyForm(parentId, parentAuthor) {
  const formEl = document.getElementById(`reply-form-${parentId}`);
  if (formEl.innerHTML) {
    formEl.innerHTML = '';
    return;
  }

  formEl.innerHTML = `
    <div class="reply-form-inline" style="margin-top:10px;">
      <div class="form-row" style="margin-bottom:6px;">
        <input type="text" id="reply-nickname-${parentId}" placeholder="你的名字" value="${escapeHtml(state.nickname)}" maxlength="20" style="flex:1;" ${state.nicknameLocked ? 'readonly' : ''}>
      </div>
      <textarea id="reply-content-${parentId}" placeholder="回复 ${escapeHtml(parentAuthor)}..." maxlength="500" style="width:100%;min-height:60px;margin-bottom:8px;padding:10px 14px;border:1px solid var(--color-border);border-radius:8px;font-size:14px;font-family:inherit;background:#FBF8F3;"></textarea>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn-submit" style="background:#ccc;color:#666;" onclick="document.getElementById('reply-form-${parentId}').innerHTML='';">取消</button>
        <button class="btn-submit" onclick="submitReply('${parentId}', '${state.currentTea.id}')">回复</button>
      </div>
    </div>
  `;
}

// ---- Comment Submission ----
function unlockNickname() {
  if (confirm('确定要修改名字吗？修改后将影响你之前所有评论的署名。')) {
    state.nicknameLocked = false;
    state.nickname = '';
    localStorage.removeItem('tea_nickname');
    // 刷新当前页面
    if (state.currentTea) showDetailPage(state.currentTea.id, false);
    else showTeaRequestForm(false);
  }
}

async function submitComment(teaId, parentId) {
  const nickname = document.getElementById('input-nickname').value.trim();
  const content = document.getElementById('input-content').value.trim();

  if (!nickname) return showToast('请输入昵称');
  if (!content) return showToast('请输入内容');

  state.nickname = nickname;
  localStorage.setItem('tea_nickname', nickname);

  try {
    await API.addComment({ tea_id: teaId, parent_id: parentId, author: nickname, content });
    showToast('发布成功！');
    await renderTeaDetail(teaId);
  } catch (e) {
    showToast(e.message || '发布失败');
  }
}

async function submitReply(parentId, teaId) {
  const nickname = document.getElementById(`reply-nickname-${parentId}`).value.trim();
  const content = document.getElementById(`reply-content-${parentId}`).value.trim();

  if (!nickname) return showToast('请输入昵称');
  if (!content) return showToast('请输入内容');

  state.nickname = nickname;
  localStorage.setItem('tea_nickname', nickname);

  try {
    await API.addComment({ tea_id: teaId, parent_id: parentId, author: nickname, content });
    showToast('回复成功！');
    await renderTeaDetail(teaId);
  } catch (e) {
    showToast(e.message || '回复失败');
  }
}

// ---- Admin ----
function showAdminPanel() {
  document.getElementById('modal-admin').style.display = 'flex';
  if (state.adminAuthed) {
    renderAdminPanel();
  } else {
    renderAdminAuth();
  }
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

function renderAdminAuth() {
  document.getElementById('admin-body').innerHTML = `
    <div class="admin-auth">
      <p>请输入管理员密码</p>
      <input type="password" id="admin-password" placeholder="管理员密码">
      <button class="btn-submit" onclick="doAdminLogin()">验证</button>
      <p id="admin-error" style="color:var(--color-danger);font-size:13px;margin-top:8px;display:none;"></p>
    </div>
  `;

  document.getElementById('admin-password').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doAdminLogin();
  });
}

async function doAdminLogin() {
  const password = document.getElementById('admin-password').value;
  try {
    const result = await API.verifyAdmin(password);
    if (result.success) {
      state.adminAuthed = true;
      renderAdminPanel();
    }
  } catch (e) {
    const errEl = document.getElementById('admin-error');
    errEl.textContent = '密码不正确';
    errEl.style.display = 'block';
  }
}

function renderAdminPanel() {
  document.getElementById('admin-body').innerHTML = `
    <div class="admin-panel">
      <div class="admin-tabs">
        <button class="admin-tab active" id="tab-add" onclick="switchAdminTab('add')">➕ 添加茶品</button>
        <button class="admin-tab" id="tab-edit" onclick="switchAdminTab('edit')">✏️ 编辑茶品</button>
        <button class="admin-tab" id="tab-review" onclick="switchAdminTab('review')">📋 审核申请 <span id="req-badge" class="req-badge" style="display:none;"></span></button>
        <button class="admin-tab" id="tab-knowledge" onclick="editKnowledgeEntry()">📚 知识库</button>
      </div>
      <div id="admin-tab-content"></div>
      <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--color-border);">
        <button class="btn-submit" style="width:100%;background:#ccc;color:#666;" onclick="state.adminAuthed=false;renderAdminAuth();">退出管理</button>
      </div>
    </div>
  `;
  switchAdminTab('add');
}

function switchAdminTab(tab) {
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  const content = document.getElementById('admin-tab-content');
  if (tab === 'add') {
    content.innerHTML = `
      <div class="form-group">
        <label>茶品名称 *</label>
        <input type="text" id="new-tea-name" placeholder="例如：冰岛古树生普" maxlength="50">
      </div>
      <div class="form-group">
        <label>品牌</label>
        <input type="text" id="new-tea-brand" placeholder="例如：今大福、祥源茶" maxlength="50">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>分类 *</label>
          <select id="new-tea-category">
            <option value="">选择分类</option>
            <option value="生普">生普</option>
            <option value="熟普">熟普</option>
            <option value="白茶">白茶</option>
            <option value="红茶">红茶</option>
            <option value="乌龙茶">乌龙茶</option>
            <option value="绿茶">绿茶</option>
            <option value="花茶">花茶</option>
            <option value="其他">其他</option>
          </select>
        </div>
        <div class="form-group">
          <label>年份</label>
          <input type="number" id="new-tea-year" placeholder="2026" value="${new Date().getFullYear()}">
        </div>
      </div>
      <div class="form-group">
        <label>产地</label>
        <input type="text" id="new-tea-origin" placeholder="例如：云南临沧冰岛老寨" maxlength="100">
      </div>
      <div class="form-group">
        <label>简介（列表页显示）</label>
        <textarea id="new-tea-desc" placeholder="简短描述茶品特点..." maxlength="200"></textarea>
      </div>
      <div class="form-group">
        <label>店主评测（详情页显示）</label>
        <textarea id="new-tea-review" placeholder="详细的品鉴评测..." maxlength="2000"></textarea>
      </div>
      <div id="score-form-container">${renderScoreForm(null)}</div>
      <div id="score-form-total" style="text-align:right;font-size:16px;font-weight:700;color:var(--color-primary);margin-top:8px;min-height:24px;"></div>
      <button class="btn-submit" onclick="addNewTea()" style="width:100%;">添加茶品</button>
    `;
    // Bind category change to re-render score form
    setTimeout(() => {
      const catSelect = document.getElementById('new-tea-category');
      if (catSelect) {
        catSelect.addEventListener('change', function() {
          const container = document.getElementById('score-form-container');
          if (container) {
            container.innerHTML = renderScoreForm(null, this.value);
          }
          updateScoreTotal();
        });
      }
    }, 50);
  } else if (tab === 'edit') {
    renderEditTeaList();
  } else if (tab === 'review') {
    renderAdminRequests();
  }
}

async function renderAdminRequests() {
  const content = document.getElementById('admin-tab-content');
  content.innerHTML = '<div class="loading">加载中...</div>';

  let requests;
  try {
    requests = await API.getTeaRequests('chadao2026');
  } catch (e) {
    content.innerHTML = '<div class="empty-state">加载失败</div>';
    return;
  }

  const pending = requests.filter(r => r.status === 'pending');
  const processed = requests.filter(r => r.status !== 'pending');

  // Update badge
  const badge = document.getElementById('req-badge');
  if (pending.length > 0) {
    badge.textContent = pending.length;
    badge.style.display = 'inline-flex';
  } else {
    badge.style.display = 'none';
  }

  if (requests.length === 0) {
    content.innerHTML = '<div class="empty-state">暂无申请</div>';
    return;
  }

  let html = '';

  if (pending.length > 0) {
    html += '<div class="req-section-title">待审核</div>';
    html += pending.map(r => renderRequestCard(r)).join('');
  }

  if (processed.length > 0) {
    html += '<div class="req-section-title req-section-done">已处理</div>';
    html += processed.slice(0, 10).map(r => renderRequestCard(r)).join('');
  }

  content.innerHTML = html;
}

function renderRequestCard(r) {
  const statusLabel = r.status === 'approved' ? '<span class="req-status req-status-approved">已通过</span>'
    : r.status === 'rejected' ? '<span class="req-status req-status-rejected">已拒绝</span>'
    : '';
  const age = new Date().getFullYear() - parseInt(r.year);

  let actions = '';
  if (r.status === 'pending') {
    actions = `
      <div class="req-actions">
        <button class="btn-submit" style="background:var(--color-accent);" onclick="approveRequest('${r.id}')">通过</button>
        <button class="btn-submit" style="background:#ccc;color:#666;" onclick="rejectRequest('${r.id}')">拒绝</button>
      </div>
      <div id="approve-form-${r.id}" style="display:none;margin-top:10px;">
        <textarea id="approve-review-${r.id}" placeholder="可补充店主评测（可选）" maxlength="2000" style="width:100%;min-height:80px;padding:10px 14px;border:1px solid var(--color-border);border-radius:8px;font-size:14px;font-family:inherit;background:#FBF8F3;"></textarea>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button class="btn-submit" style="background:#ccc;color:#666;" onclick="document.getElementById('approve-form-${r.id}').style.display='none';">取消</button>
          <button class="btn-submit" onclick="confirmApprove('${r.id}')">确认上架</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="req-card">
      <div class="req-card-header">
        <span class="req-card-name">${escapeHtml(r.name)}</span>
        ${statusLabel}
      </div>
      <div class="req-card-meta">
        <span>${escapeHtml(r.category)}</span>
        <span>${r.year}年 · ${age}年陈</span>
        ${r.brand ? `<span>${escapeHtml(r.brand)}</span>` : ''}
        ${r.origin ? `<span>${escapeHtml(r.origin)}</span>` : ''}
      </div>
      ${r.description ? `<div class="req-card-desc">${escapeHtml(r.description)}</div>` : ''}
      <div class="req-card-footer">
        <span>申请人：${escapeHtml(r.requester)}</span>
        <span>${formatTime(r.created_at)}</span>
      </div>
      ${actions}
    </div>
  `;
}

function approveRequest(id) {
  document.getElementById('approve-form-' + id).style.display = 'block';
}

async function confirmApprove(id) {
  const review = document.getElementById('approve-review-' + id).value.trim();
  try {
    await API.approveTeaRequest(id, 'chadao2026', review);
    showToast('已通过，茶品已上架！');
    await renderAdminRequests();
    await renderTeaList();
  } catch (e) {
    showToast(e.message || '操作失败');
  }
}

async function rejectRequest(id) {
  try {
    await API.rejectTeaRequest(id, 'chadao2026');
    showToast('已拒绝');
    await renderAdminRequests();
  } catch (e) {
    showToast(e.message || '操作失败');
  }
}

async function addNewTea() {
  const name = document.getElementById('new-tea-name').value.trim();
  const brand = document.getElementById('new-tea-brand').value.trim();
  const category = document.getElementById('new-tea-category').value;
  const year = parseInt(document.getElementById('new-tea-year').value) || new Date().getFullYear();
  const origin = document.getElementById('new-tea-origin').value.trim();
  const description = document.getElementById('new-tea-desc').value.trim();
  const official_review = document.getElementById('new-tea-review').value.trim();
  const scores = collectScores(category);

  if (!name) return showToast('请输入茶品名称');
  if (!category) return showToast('请选择分类');

  try {
    await API.addTea({
      password: 'chadao2026',
      name, brand, category, year, origin, description, official_review, scores,
    });
    showToast('添加成功！');
    closeModal('modal-admin');
    await renderTeaList();
  } catch (e) {
    showToast(e.message || '添加失败');
  }
}

// ---- Score Display (detail page) ----
function renderScoreDisplay(scores, category) {
  const fw = getScoreFramework(category);
  if (!fw || !scores) return '';

  // Calculate weighted total
  let total = 0;
  let ratedCount = 0;
  fw.dims.forEach(d => {
    const raw = scores[d.key];
    if (raw && raw >= 6) {
      total += raw * d.weight / 100;
      ratedCount++;
    }
  });

  const gradeLabel = total >= 90 ? '收藏级' : total >= 80 ? '鉴赏级' : total >= 70 ? '口粮级' : '';
  const gradeClass = total >= 90 ? 'grade-collect' : total >= 80 ? 'grade-premium' : 'grade-daily';

  return `
    <div class="score-section">
      <div class="score-section-title">
        📊 杯测评测（${fw.label}标准）
        <span class="score-total">
          ${total.toFixed(1)}
          ${gradeLabel ? `<span class="score-grade ${gradeClass}">${gradeLabel}</span>` : ''}
        </span>
      </div>
      <div class="score-dims-grid">
        ${fw.dims.map(d => {
          const raw = scores[d.key];
          const isRated = raw && raw >= 6;
          const val = isRated ? raw : 0;
          const pct = isRated ? Math.round(((val - 6) / 4) * 100) : 0;
          const weighted = isRated ? (val * d.weight / 100).toFixed(1) : '—';
          const colorClass = val >= 9 ? 'score-high' : val >= 8 ? 'score-mid' : val >= 7 ? 'score-low' : '';
          return `
            <div class="score-dim-item">
              <div class="score-dim-header">
                <span class="score-dim-label">${d.label}</span>
                <span class="score-dim-weight">${d.weight}%</span>
              </div>
              <div class="score-dim-bar-row">
                <div class="score-bar-track score-bar-track-sm">
                  <div class="score-bar-fill ${colorClass}" style="width:${pct}%;"></div>
                  ${!isRated ? '<div class="score-bar-na">未评</div>' : ''}
                </div>
                <span class="score-dim-val">${isRated ? val.toFixed(1) : '—'}</span>
                <span class="score-dim-weighted">${weighted}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="score-legend">
        <span>6分合格</span><span>7分良好</span><span>8分优秀</span><span>9分超凡</span><span>10分完美</span>
      </div>
    </div>
  `;
}

// ---- Score Form (admin add/edit) ----
function renderScoreForm(scores, category) {
  const fw = getScoreFramework(category);
  if (!fw) {
    return `<div class="score-section"><div class="score-section-title">📊 杯测评测</div><p style="font-size:13px;color:var(--color-text-light);padding:8px 0;">评分体系仅适用于生普和熟普</p></div>`;
  }

  return `
    <div class="score-section">
      <div class="score-section-title">📊 杯测评测（${fw.label}标准，可选）</div>
      <div class="score-notice">6-10分制，0.5分一档，未评分项留0</div>
      ${fw.dims.map(d => {
        const existingVal = (scores && scores[d.key] && scores[d.key] >= 6) ? scores[d.key] : 0;
        return `
        <div class="score-row">
          <div class="score-label">
            <span>${d.label}</span>
            <span class="score-weight">权重 ${d.weight}%</span>
          </div>
          <div class="score-hint">${d.hint}</div>
          <div class="score-slider-row">
            <input type="range" id="score-${d.key}" class="score-slider" min="0" max="10" step="0.5" value="${existingVal}"
              oninput="updateScoreVal('${d.key}', this.value)">
            <span class="score-val" id="score-val-${d.key}">${existingVal || '—'}</span>
            <span class="score-weighted-preview" id="score-w-${d.key}">${existingVal >= 6 ? (existingVal * d.weight / 100).toFixed(1) : ''}</span>
          </div>
        </div>
        `;
      }).join('')}
    </div>
  `;
}

// Helper: update score value display + weighted preview
function updateScoreVal(key, value) {
  const val = parseFloat(value);
  const valEl = document.getElementById('score-val-' + key);
  const wEl = document.getElementById('score-w-' + key);
  valEl.textContent = val > 0 ? val.toFixed(1) : '—';
  // Find weight from current framework
  if (wEl) {
    const catEl = document.getElementById('new-tea-category') || document.getElementById('edit-tea-category');
    const cat = catEl ? catEl.value : '';
    const fw = getScoreFramework(cat);
    if (fw && val >= 6) {
      const dim = fw.dims.find(d => d.key === key);
      if (dim) wEl.textContent = (val * dim.weight / 100).toFixed(1);
      else wEl.textContent = '';
    } else {
      wEl.textContent = '';
    }
  }
  // Update total preview
  updateScoreTotal();
}

function updateScoreTotal() {
  const totalEl = document.getElementById('score-form-total');
  if (!totalEl) return;
  const catEl = document.getElementById('new-tea-category') || document.getElementById('edit-tea-category');
  const cat = catEl ? catEl.value : '';
  const fw = getScoreFramework(cat);
  if (!fw) { totalEl.textContent = ''; return; }
  let total = 0;
  fw.dims.forEach(d => {
    const el = document.getElementById('score-' + d.key);
    if (el) {
      const val = parseFloat(el.value);
      if (val >= 6) total += val * d.weight / 100;
    }
  });
  totalEl.textContent = total > 0 ? `预估总分：${total.toFixed(1)}` : '';
}

function collectScores(category) {
  const fw = getScoreFramework(category);
  if (!fw) return null;
  const scores = {};
  let hasAny = false;
  fw.dims.forEach(d => {
    const el = document.getElementById('score-' + d.key);
    if (el) {
      const val = parseFloat(el.value);
      if (val >= 6) {
        scores[d.key] = val;
        hasAny = true;
      }
    }
  });
  return hasAny ? scores : null;
}

// ---- Edit Tea ----
async function renderEditTeaList() {
  const content = document.getElementById('admin-tab-content');
  const teas = state.teas.length > 0 ? state.teas : await API.getTeas();
  state.teas = teas;

  if (teas.length === 0) {
    content.innerHTML = '<div class="empty-state">暂无茶品</div>';
    return;
  }

  content.innerHTML = `
    <div class="req-section-title">选择要编辑的茶品</div>
    ${teas.map(tea => `
      <div class="edit-tea-row">
        <div class="edit-tea-info">
          <div class="edit-tea-name">${escapeHtml(tea.name)}</div>
          <div class="edit-tea-meta">${escapeHtml(tea.category)} · ${tea.year}年</div>
        </div>
        <button class="btn-submit" style="padding:6px 16px;font-size:13px;" onclick="showEditTeaForm('${tea.id}')">编辑</button>
      </div>
    `).join('')}
  `;
}

async function showEditTeaForm(teaId) {
  const tea = state.teas.find(t => t.id === teaId) || await API.getTea(teaId);
  if (!tea) return showToast('茶品不存在');

  const categories = ['生普', '熟普', '白茶', '红茶', '乌龙茶', '绿茶', '花茶', '其他'];
  const content = document.getElementById('admin-tab-content');

  content.innerHTML = `
    <button class="btn-submit" style="background:#ccc;color:#666;margin-bottom:12px;padding:6px 16px;font-size:13px;" onclick="renderEditTeaList()">← 返回列表</button>
    <div class="form-group">
      <label>茶品名称 *</label>
      <input type="text" id="edit-tea-name" value="${escapeHtml(tea.name)}" maxlength="50">
    </div>
    <div class="form-group">
      <label>品牌</label>
      <input type="text" id="edit-tea-brand" value="${escapeHtml(tea.brand || '')}" maxlength="50">
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>分类 *</label>
        <select id="edit-tea-category">
          ${categories.map(c => `<option value="${c}"${tea.category === c ? ' selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>年份</label>
        <input type="number" id="edit-tea-year" value="${tea.year}">
      </div>
    </div>
    <div class="form-group">
      <label>产地</label>
      <input type="text" id="edit-tea-origin" value="${escapeHtml(tea.origin || '')}" maxlength="100">
    </div>
    <div class="form-group">
      <label>简介（列表页显示）</label>
      <textarea id="edit-tea-desc" maxlength="200">${escapeHtml(tea.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>店主评测（详情页显示）</label>
      <textarea id="edit-tea-review" maxlength="2000">${escapeHtml(tea.official_review || '')}</textarea>
    </div>
    <div id="score-form-container">${renderScoreForm(tea.scores, tea.category)}</div>
    <div id="score-form-total" style="text-align:right;font-size:16px;font-weight:700;color:var(--color-primary);margin-top:8px;min-height:24px;"></div>
    <button class="btn-submit" onclick="saveEditTea('${tea.id}')" style="width:100%;">保存修改</button>
  `;
  // Bind category change to re-render score form
  setTimeout(() => {
    const catSelect = document.getElementById('edit-tea-category');
    if (catSelect) {
      catSelect.addEventListener('change', function() {
        const container = document.getElementById('score-form-container');
        if (container) {
          container.innerHTML = renderScoreForm(null, this.value);
        }
        updateScoreTotal();
      });
    }
  }, 50);
}

async function saveEditTea(teaId) {
  const name = document.getElementById('edit-tea-name').value.trim();
  const brand = document.getElementById('edit-tea-brand').value.trim();
  const category = document.getElementById('edit-tea-category').value;
  const year = parseInt(document.getElementById('edit-tea-year').value) || new Date().getFullYear();
  const origin = document.getElementById('edit-tea-origin').value.trim();
  const description = document.getElementById('edit-tea-desc').value.trim();
  const official_review = document.getElementById('edit-tea-review').value.trim();
  const scores = collectScores(category);

  if (!name) return showToast('请输入茶品名称');
  if (!category) return showToast('请选择分类');

  try {
    await API.updateTea(teaId, {
      password: 'chadao2026',
      name, brand, category, year, origin, description, official_review, scores,
    });
    showToast('保存成功！');
    closeModal('modal-admin');
    await renderTeaList();
    if (state.currentTea && state.currentTea.id === teaId) {
      await renderTeaDetail(teaId);
    }
  } catch (e) {
    showToast(e.message || '保存失败');
  }
}

// ---- Tea Request (茶友申请添加茶品) ----
function showTeaRequestForm() {
  document.getElementById('modal-tea-request').style.display = 'flex';
  document.getElementById('tea-request-body').innerHTML = `
    <div class="admin-panel">
      <div class="request-notice">
        填写你想添加的茶品信息，提交后等待店主审核通过即可上架。
      </div>
      <div class="form-group">
        <label>你的昵称 *</label>
        <input type="text" id="req-nickname" placeholder="你的真实姓名或会员名" value="${escapeHtml(state.nickname)}" maxlength="20" ${state.nicknameLocked ? 'readonly style="background:#f5f0e8;cursor:default;"' : ''}>
        ${state.nicknameLocked ? '<button type="button" onclick="unlockNickname()" style="font-size:12px;color:#999;background:none;border:none;padding:4px 8px;cursor:pointer;">修改</button>' : ''}
      </div>
      <div class="form-group">
        <label>茶品名称 *</label>
        <input type="text" id="req-name" placeholder="例如：2019年下关沱茶" maxlength="50">
      </div>
      <div class="form-group">
        <label>品牌</label>
        <input type="text" id="req-brand" placeholder="例如：下关、今大福、祥源茶" maxlength="50">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>分类 *</label>
          <select id="req-category">
            <option value="">选择分类</option>
            <option value="生普">生普</option>
            <option value="熟普">熟普</option>
            <option value="白茶">白茶</option>
            <option value="红茶">红茶</option>
            <option value="乌龙茶">乌龙茶</option>
            <option value="绿茶">绿茶</option>
            <option value="花茶">花茶</option>
            <option value="其他">其他</option>
          </select>
        </div>
        <div class="form-group">
          <label>年份</label>
          <input type="number" id="req-year" placeholder="2026" value="${new Date().getFullYear()}">
        </div>
      </div>
      <div class="form-group">
        <label>产地</label>
        <input type="text" id="req-origin" placeholder="例如：云南大理下关" maxlength="100">
      </div>
      <div class="form-group">
        <label>简介</label>
        <textarea id="req-desc" placeholder="简单描述这款茶的特点..." maxlength="200"></textarea>
      </div>
      <button class="btn-submit" onclick="submitTeaRequest()" style="width:100%;">提交申请</button>
    </div>
  `;
}

async function submitTeaRequest() {
  const requester = document.getElementById('req-nickname').value.trim();
  const name = document.getElementById('req-name').value.trim();
  const brand = document.getElementById('req-brand').value.trim();
  const category = document.getElementById('req-category').value;
  const year = parseInt(document.getElementById('req-year').value) || new Date().getFullYear();
  const origin = document.getElementById('req-origin').value.trim();
  const description = document.getElementById('req-desc').value.trim();

  if (!requester) return showToast('请输入昵称');
  if (!name) return showToast('请输入茶品名称');
  if (!category) return showToast('请选择分类');

  state.nickname = requester;
  localStorage.setItem('tea_nickname', requester);

  try {
    await API.submitTeaRequest({ requester, name, brand, category, year, origin, description });
    showToast('申请已提交，等待审核！');
    closeModal('modal-tea-request');
  } catch (e) {
    showToast(e.message || '提交失败');
  }
}

// ---- Toast ----
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
}

// ---- Helpers ----
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---- Init ----
window.addEventListener('hashchange', handleRoute);
window.addEventListener('DOMContentLoaded', () => {
  handleRoute();
});

// Close modal on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal('modal-admin');
    closeModal('modal-tea-request');
  }
});
