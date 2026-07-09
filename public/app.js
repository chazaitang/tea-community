/* ==================== Tea Community App ==================== */

// ---- State ----
const state = {
  teas: [],
  currentTea: null,
  currentCategory: '全部',
  adminAuthed: false,
  nickname: localStorage.getItem('tea_nickname') || '',
  history: [],
};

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
  }
  // Also push to history
  if (params && params.pushHistory !== false) {
    state.history.push({ page, params });
  }
}

function goBack() {
  if (state.history.length > 1) {
    state.history.pop(); // remove current
    const prev = state.history.pop(); // get previous
    if (prev) {
      if (prev.page === 'list') {
        showListPage(false);
      } else if (prev.page === 'detail') {
        showDetailPage(prev.params.id, false);
      } else if (prev.page === 'articles') {
        showArticlesPage(false);
      } else if (prev.page === 'article') {
        showArticlePage(prev.params.id, false);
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
  } else {
    showListPage(false);
  }
}

// ---- Page Navigation ----
function showListPage(pushHistory = true) {
  document.getElementById('page-list').classList.add('active');
  document.getElementById('page-detail').classList.remove('active');
  document.getElementById('page-articles').classList.remove('active');
  document.getElementById('page-article').classList.remove('active');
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
  document.getElementById('page-list').classList.remove('active');
  document.getElementById('page-detail').classList.add('active');
  document.getElementById('page-articles').classList.remove('active');
  document.getElementById('page-article').classList.remove('active');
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
  document.getElementById('page-list').classList.remove('active');
  document.getElementById('page-detail').classList.remove('active');
  document.getElementById('page-articles').classList.add('active');
  document.getElementById('page-article').classList.remove('active');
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
  document.getElementById('page-list').classList.remove('active');
  document.getElementById('page-detail').classList.remove('active');
  document.getElementById('page-articles').classList.remove('active');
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

    ${tea.scores ? renderScoreDisplay(tea.scores) : ''}

    <div class="comments-section">
      <h3>💬 茶友讨论 (${tea.comments ? tea.comments.length : 0})</h3>
      <div id="comments-list">
        ${renderComments(tea.comments || [])}
      </div>
    </div>

    <div class="comment-form" id="comment-form-main">
      <div style="font-size:15px;font-weight:600;margin-bottom:10px;color:var(--color-text);">发表你的感受</div>
      <div class="form-row">
        <input type="text" id="input-nickname" placeholder="你的昵称" value="${escapeHtml(state.nickname)}" maxlength="20">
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
        <input type="text" id="reply-nickname-${parentId}" placeholder="你的昵称" value="${escapeHtml(state.nickname)}" maxlength="20" style="flex:1;">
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
      ${renderScoreForm()}
      <button class="btn-submit" onclick="addNewTea()" style="width:100%;">添加茶品</button>
    `;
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
  const scores = collectScores();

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

// ---- Score Form Helpers ----
function renderScoreDisplay(scores) {
  if (!scores) return '';
  const dims = [
    { key: 'appearance', label: '外形', weight: 20 },
    { key: 'liquor_color', label: '汤色', weight: 15 },
    { key: 'aroma', label: '香气', weight: 25 },
    { key: 'taste', label: '滋味', weight: 30 },
    { key: 'leaf', label: '叶底', weight: 10 },
  ];

  const total = dims.reduce((sum, d) => sum + (scores[d.key] || 0), 0);

  return `
    <div class="score-section">
      <div class="score-section-title">📊 杯测评测 <span class="score-total">${total.toFixed(1)} / 100</span></div>
      <div class="score-bar-group">
        ${dims.map(d => {
          const val = scores[d.key] || 0;
          const pct = Math.round((val / d.weight) * 100);
          return `
            <div class="score-bar-row">
              <div class="score-bar-label">${d.label}</div>
              <div class="score-bar-track">
                <div class="score-bar-fill" style="width:${pct}%;"></div>
              </div>
              <div class="score-bar-num">${val} / ${d.weight}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderScoreForm(scores) {
  const dims = [
    { key: 'appearance', label: '外形', weight: 20, hint: '条索、色泽、匀整度' },
    { key: 'liquor_color', label: '汤色', weight: 15, hint: '颜色、透亮度' },
    { key: 'aroma', label: '香气', weight: 25, hint: '干茶香、杯底香、水香' },
    { key: 'taste', label: '滋味', weight: 30, hint: '厚度、甜度、回甘、苦涩' },
    { key: 'leaf', label: '叶底', weight: 10, hint: '匀整、活性、色泽' },
  ];

  return `
    <div class="score-section">
      <div class="score-section-title">📊 杯测评测（可选）</div>
      ${dims.map(d => `
        <div class="score-row">
          <div class="score-label">
            <span>${d.label}</span>
            <span class="score-weight">${d.weight}分</span>
          </div>
          <div class="score-hint">${d.hint}</div>
          <div class="score-slider-row">
            <input type="range" id="score-${d.key}" class="score-slider" min="0" max="${d.weight}" step="0.5" value="${scores && scores[d.key] ? scores[d.key] : 0}" oninput="document.getElementById('score-val-${d.key}').textContent=this.value">
            <span class="score-val" id="score-val-${d.key}">${scores && scores[d.key] ? scores[d.key] : 0}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function collectScores() {
  const dims = ['appearance', 'liquor_color', 'aroma', 'taste', 'leaf'];
  const scores = {};
  let hasAny = false;
  dims.forEach(key => {
    const el = document.getElementById('score-' + key);
    if (el && parseFloat(el.value) > 0) {
      scores[key] = parseFloat(el.value);
      hasAny = true;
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
    ${renderScoreForm(tea.scores)}
    <button class="btn-submit" onclick="saveEditTea('${tea.id}')" style="width:100%;">保存修改</button>
  `;
}

async function saveEditTea(teaId) {
  const name = document.getElementById('edit-tea-name').value.trim();
  const brand = document.getElementById('edit-tea-brand').value.trim();
  const category = document.getElementById('edit-tea-category').value;
  const year = parseInt(document.getElementById('edit-tea-year').value) || new Date().getFullYear();
  const origin = document.getElementById('edit-tea-origin').value.trim();
  const description = document.getElementById('edit-tea-desc').value.trim();
  const official_review = document.getElementById('edit-tea-review').value.trim();
  const scores = collectScores();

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
        <input type="text" id="req-nickname" placeholder="你的昵称" value="${escapeHtml(state.nickname)}" maxlength="20">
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
