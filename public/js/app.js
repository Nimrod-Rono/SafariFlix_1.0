/* =============================================
   SAFARIFLIX — app.js
   Frontend logic: auth state, nav, modals,
   toast, category filter, UI helpers
============================================= */

'use strict';

// ── Helpers ───────────────────────────────────
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

function escHTML(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ── Auth State ────────────────────────────────
const Auth = {
  get user() {
    try { return JSON.parse(localStorage.getItem('sf_user')) || null; }
    catch { return null; }
  },
  set user(u) {
    if (u) localStorage.setItem('sf_user', JSON.stringify(u));
    else    localStorage.removeItem('sf_user');
  },
  get token() { return localStorage.getItem('sf_token') || null; },
  set token(t) {
    if (t) localStorage.setItem('sf_token', t);
    else   localStorage.removeItem('sf_token');
  },
  logout() {
    this.user  = null;
    this.token = null;
    window.location.href = '/login.html';
  },
  isLoggedIn() { return !!this.token; }
};

// ── Toast ─────────────────────────────────────
const Toast = {
  container: null,
  init() {
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  },
  show(msg, type = 'success', duration = 3500) {
    if (!this.container) this.init();
    const icons = { success: '✓', error: '✕', warning: '⚠' };
    const t = document.createElement('div');
    t.className = `toast ${type === 'error' ? 'error' : type === 'warning' ? 'warning' : ''}`;
    t.innerHTML = `<span style="font-size:16px">${icons[type] || '✓'}</span> ${escHTML(msg)}`;
    this.container.appendChild(t);
    setTimeout(() => {
      t.style.animation = 'slideOut 0.3s ease forwards';
      setTimeout(() => t.remove(), 300);
    }, duration);
  }
};

// ── Modal ─────────────────────────────────────
const Modal = {
  open(id)  { const m = $(`#${id}`); if (m) m.classList.add('open'); },
  close(id) { const m = $(`#${id}`); if (m) m.classList.remove('open'); },
  closeAll() { $$('.modal-overlay').forEach(m => m.classList.remove('open')); }
};

// ── Navbar ────────────────────────────────────
function initNavbar() {
  const burger   = $('.hamburger');
  const mobileMenu = $('.mobile-menu');
  const navLinks = $$('.nav-links a, .mobile-menu a');

  // Hamburger toggle
  on(burger, 'click', () => {
    mobileMenu && mobileMenu.classList.toggle('open');
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (mobileMenu && mobileMenu.classList.contains('open')) {
      if (!burger.contains(e.target) && !mobileMenu.contains(e.target)) {
        mobileMenu.classList.remove('open');
      }
    }
  });

  // Active link highlight
  const path = window.location.pathname.split('/').pop() || 'index.html';
  navLinks.forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href === path || href === `./${path}`) a.classList.add('active');
  });

  // Auth-aware nav buttons
  renderNavAuth();

  // Search submit
  const searchForms = $$('.nav-search, .big-search');
  searchForms.forEach(form => {
    const input = form.querySelector('input');
    const btn   = form.querySelector('button');
    const submit = () => {
      const q = input?.value?.trim();
      if (q) window.location.href = `search.html?q=${encodeURIComponent(q)}`;
    };
    on(btn, 'click', submit);
    on(input, 'keydown', e => { if (e.key === 'Enter') submit(); });
  });
}

function renderNavAuth() {
  const actions = $('.nav-actions');
  if (!actions) return;
  const user = Auth.user;
  if (user) {
    actions.innerHTML = `
      <a href="upload.html" class="btn btn-outline btn-sm">
        <span>⬆</span> Upload
      </a>
      <div class="nav-user" style="position:relative">
        <button class="btn btn-ghost btn-sm" id="userMenuBtn" style="gap:8px">
          <span style="width:28px;height:28px;border-radius:50%;background:var(--green-d);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px">
            ${escHTML(user.username?.[0]?.toUpperCase() || 'U')}
          </span>
          ${escHTML(user.username || 'User')}
        </button>
        <div id="userDropdown" style="display:none;position:absolute;top:42px;right:0;background:var(--card);border:1px solid var(--border);border-radius:var(--radius-lg);min-width:180px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.6)">
          <a href="profile.html" style="display:block;padding:12px 16px;font-family:var(--font-ui);font-size:14px;border-bottom:1px solid var(--border)">👤 My Profile</a>
          <a href="upload.html"  style="display:block;padding:12px 16px;font-family:var(--font-ui);font-size:14px;border-bottom:1px solid var(--border)">🎬 My Movies</a>
          <button id="logoutBtn"  style="width:100%;text-align:left;padding:12px 16px;font-family:var(--font-ui);font-size:14px;background:none;border:none;color:var(--red);cursor:pointer">⏏ Logout</button>
        </div>
      </div>`;

    const menuBtn = $('#userMenuBtn');
    const dropdown = $('#userDropdown');
    on(menuBtn, 'click', e => {
      e.stopPropagation();
      dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    });
    document.addEventListener('click', () => { if (dropdown) dropdown.style.display = 'none'; });
    on($('#logoutBtn'), 'click', () => Auth.logout());
  } else {
    actions.innerHTML = `
      <a href="login.html"    class="btn btn-outline btn-sm">Log in</a>
      <a href="register.html" class="btn btn-primary btn-sm">Sign up</a>`;
  }
}

// ── Category Filter ───────────────────────────
function initCategoryFilter() {
  const pills  = $$('.cat-pill');
  const cards  = $$('.movie-card[data-category]');
  if (!pills.length) return;

  pills.forEach(pill => {
    on(pill, 'click', () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const cat = pill.dataset.cat;
      cards.forEach(c => {
        const show = cat === 'all' || c.dataset.category === cat;
        c.style.display = show ? '' : 'none';
        c.style.animation = show ? 'fadeIn 0.3s ease' : '';
      });
    });
  });
}

// ── Star Ratings (interactive) ─────────────────
function initStarRating() {
  $$('.star-input').forEach(container => {
    const stars  = $$('.star', container);
    const hidden = container.nextElementSibling;
    stars.forEach((s, i) => {
      on(s, 'mouseenter', () => stars.forEach((x, j) => x.style.color = j <= i ? '#ffd700' : '#444'));
      on(s, 'mouseleave', () => highlightStars(stars, parseInt(hidden?.value || 0)));
      on(s, 'click', () => {
        const val = i + 1;
        if (hidden) hidden.value = val;
        highlightStars(stars, val);
      });
    });
  });
}
function highlightStars(stars, val) {
  stars.forEach((s, i) => s.style.color = i < val ? '#ffd700' : '#444');
}

// ── Drag & Drop Upload Zone ────────────────────
function initUploadZone() {
  const zone  = $('.upload-zone');
  const input = $('#fileInput');
  if (!zone) return;

  on(zone, 'click', () => input?.click());
  on(zone, 'dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  on(zone, 'dragleave', () => zone.classList.remove('drag-over'));
  on(zone, 'drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length) handleFileSelect(files);
  });
  on(input, 'change', e => { if (e.target.files.length) handleFileSelect(e.target.files); });
}

function handleFileSelect(files) {
  const file = files[0];
  if (!file) return;
  const allowed = ['video/mp4', 'video/webm', 'video/avi', 'video/mov', 'video/mkv'];
  if (!allowed.includes(file.type) && !file.name.match(/\.(mp4|webm|avi|mov|mkv)$/i)) {
    Toast.show('Please upload a valid video file.', 'error');
    return;
  }
  const zone = $('.upload-zone');
  zone.innerHTML = `
    <div class="upload-icon">🎬</div>
    <h3>${escHTML(file.name)}</h3>
    <p>${(file.size / 1024 / 1024).toFixed(1)} MB — Ready to upload</p>`;
  Toast.show('File selected! Fill in the details below.', 'success');
}

// ── Follow Button ──────────────────────────────
function initFollowButtons() {
  $$('.follow-btn').forEach(btn => {
    on(btn, 'click', async () => {
      if (!Auth.isLoggedIn()) { Toast.show('Please log in to follow users.', 'warning'); return; }
      const userId = btn.dataset.userId;
      const isFollowing = btn.dataset.following === 'true';
      btn.disabled = true;
      try {
        const res = await apiFetch(`/api/users/${userId}/follow`, { method: isFollowing ? 'DELETE' : 'POST' });
        if (res.ok) {
          btn.dataset.following = String(!isFollowing);
          btn.textContent = isFollowing ? 'Follow' : 'Following';
          btn.classList.toggle('btn-outline',  isFollowing);
          btn.classList.toggle('btn-primary', !isFollowing);
          const counter = $(`[data-followers="${userId}"]`);
          if (counter) counter.textContent = parseInt(counter.textContent) + (isFollowing ? -1 : 1);
        }
      } catch { Toast.show('Could not update follow status.', 'error'); }
      finally  { btn.disabled = false; }
    });
  });
}

// ── Like / Rating buttons ──────────────────────
function initReactionButtons() {
  $$('.reaction-btn').forEach(btn => {
    on(btn, 'click', () => {
      if (!Auth.isLoggedIn()) { Toast.show('Please log in to react.', 'warning'); return; }
      btn.classList.toggle('active');
      const count = btn.querySelector('.count');
      if (count) count.textContent = parseInt(count.textContent) + (btn.classList.contains('active') ? 1 : -1);
    });
  });
}

// ── Comment Form ───────────────────────────────
function initCommentForm() {
  const form = $('#commentForm');
  if (!form) return;
  on(form, 'submit', async e => {
    e.preventDefault();
    if (!Auth.isLoggedIn()) { Toast.show('Please log in to comment.', 'warning'); return; }
    const input = form.querySelector('textarea');
    const text  = input?.value?.trim();
    if (!text) { Toast.show('Comment cannot be empty.', 'warning'); return; }
    const movieId = form.dataset.movieId;
    try {
      const res = await apiFetch(`/api/comments`, {
        method: 'POST',
        body: JSON.stringify({ movieId, text })
      });
      if (res.ok) {
        const data = await res.json();
        prependComment(data);
        input.value = '';
        Toast.show('Comment posted!', 'success');
      }
    } catch { Toast.show('Failed to post comment.', 'error'); }
  });
}

function prependComment(comment) {
  const list = $('#commentList');
  if (!list) return;
  const user = Auth.user;
  const el = document.createElement('div');
  el.className = 'comment-card';
  el.innerHTML = `
    <div class="avatar">${escHTML(user?.username?.[0]?.toUpperCase() || 'U')}</div>
    <div class="comment-body">
      <div class="comment-header">
        <span class="comment-author">${escHTML(user?.username || 'You')}</span>
        <span class="comment-time">Just now</span>
      </div>
      <p class="comment-text">${escHTML(comment.text)}</p>
    </div>`;
  list.insertBefore(el, list.firstChild);
}

// ── Review Form ────────────────────────────────
function initReviewForm() {
  const form = $('#reviewForm');
  if (!form) return;
  on(form, 'submit', async e => {
    e.preventDefault();
    if (!Auth.isLoggedIn()) { Toast.show('Please log in to review.', 'warning'); return; }
    const rating  = parseInt($('#ratingInput')?.value || 0);
    const text    = $('#reviewText')?.value?.trim();
    const movieId = form.dataset.movieId;
    if (!rating) { Toast.show('Please select a rating.', 'warning'); return; }
    if (!text)   { Toast.show('Please write a review.', 'warning'); return; }
    try {
      const res = await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ movieId, rating, text })
      });
      if (res.ok) { Toast.show('Review submitted!', 'success'); form.reset(); highlightStars($$('.star', form), 0); }
      else { const d = await res.json(); Toast.show(d.message || 'Failed.', 'error'); }
    } catch { Toast.show('Failed to submit review.', 'error'); }
  });
}

// ── API Helper ─────────────────────────────────
async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Auth.token) headers['Authorization'] = `Bearer ${Auth.token}`;
  return fetch(url, { ...options, headers: { ...headers, ...options.headers } });
}

// ── Auth Forms ─────────────────────────────────
function initLoginForm() {
  const form = $('#loginForm');
  if (!form) return;
  on(form, 'submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    const email    = $('#loginEmail')?.value?.trim();
    const password = $('#loginPassword')?.value;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        Auth.token = data.token;
        Auth.user  = data.user;
        Toast.show(`Welcome back, ${data.user.username}!`, 'success');
        setTimeout(() => window.location.href = 'index.html', 1000);
      } else {
        Toast.show(data.message || 'Login failed.', 'error');
        btn.disabled = false;
        btn.textContent = 'Sign In';
      }
    } catch {
      Toast.show('Server error. Try again.', 'error');
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });
}

function initRegisterForm() {
  const form = $('#registerForm');
  if (!form) return;
  on(form, 'submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Creating account…';
    const username = $('#regUsername')?.value?.trim();
    const email    = $('#regEmail')?.value?.trim();
    const password = $('#regPassword')?.value;
    const confirm  = $('#regConfirm')?.value;
    if (password !== confirm) {
      Toast.show('Passwords do not match.', 'error');
      btn.disabled = false; btn.textContent = 'Create Account'; return;
    }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });
      const data = await res.json();
      if (res.ok) {
        Auth.token = data.token;
        Auth.user  = data.user;
        Toast.show('Account created! Welcome to SafariFlix!', 'success');
        setTimeout(() => window.location.href = 'index.html', 1200);
      } else {
        Toast.show(data.message || 'Registration failed.', 'error');
        btn.disabled = false; btn.textContent = 'Create Account';
      }
    } catch {
      Toast.show('Server error. Try again.', 'error');
      btn.disabled = false; btn.textContent = 'Create Account';
    }
  });
}

// ── Search Page ────────────────────────────────
function initSearchPage() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') || '';
  const qEl = $('#searchQuery');
  if (qEl) qEl.value = q;
  const titleEl = $('.search-result-title');
  if (titleEl && q) titleEl.textContent = `Results for "${q}"`;
}

// ── Profile Tabs ───────────────────────────────
function initProfileTabs() {
  const tabs   = $$('.profile-tab');
  const panels = $$('.profile-panel');
  tabs.forEach(tab => {
    on(tab, 'click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.style.display = 'none');
      tab.classList.add('active');
      const panel = $(`#panel-${tab.dataset.tab}`);
      if (panel) panel.style.display = '';
    });
  });
  if (tabs[0]) tabs[0].click();
}

// ── Rating Bar Animations ──────────────────────
function initRatingBars() {
  const bars = $$('.bar-fill');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el  = entry.target;
        const pct = el.dataset.width;
        el.style.width = pct + '%';
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.3 });
  bars.forEach(b => { b.style.width = '0'; observer.observe(b); });
}

// ── Download Button ────────────────────────────
function initDownloadButtons() {
  $$('.download-btn').forEach(btn => {
    on(btn, 'click', async () => {
      if (!Auth.isLoggedIn()) { Toast.show('Please log in to download.', 'warning'); return; }
      const movieId = btn.dataset.movieId;
      Toast.show('Preparing download…', 'success');
      try {
        const res = await apiFetch(`/api/movies/${movieId}/download`);
        if (res.ok) {
          const data = await res.json();
          const a = document.createElement('a');
          a.href = data.url;
          a.download = data.filename || 'movie.mp4';
          a.click();
        } else Toast.show('Download not available.', 'error');
      } catch { Toast.show('Download failed. Try again.', 'error'); }
    });
  });
}

// ── Modal close on overlay click ──────────────
function initModals() {
  $$('.modal-overlay').forEach(overlay => {
    on(overlay, 'click', e => { if (e.target === overlay) Modal.closeAll(); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') Modal.closeAll(); });
}

// ── Video player (YouTube embed) ──────────────
function initVideoPlayer() {
  const params = new URLSearchParams(window.location.search);
  const ytId   = params.get('yt');
  const container = $('#videoPlayer');
  if (!container || !ytId) return;
  container.innerHTML = `
    <iframe
      src="https://www.youtube.com/embed/${escHTML(ytId)}?autoplay=1&rel=0"
      title="Movie Trailer"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen>
    </iframe>`;
}

// ── Scroll-to-top button ───────────────────────
function initScrollTop() {
  const btn = document.createElement('button');
  btn.id = 'scrollTopBtn';
  btn.innerHTML = '↑';
  btn.title = 'Back to top';
  Object.assign(btn.style, {
    position: 'fixed', bottom: '80px', right: '24px',
    width: '42px', height: '42px', borderRadius: '50%',
    background: 'var(--green)', border: 'none',
    color: 'white', fontSize: '18px', cursor: 'pointer',
    display: 'none', zIndex: '999',
    boxShadow: '0 4px 16px rgba(0,128,0,0.4)',
    transition: 'var(--transition)', fontWeight: '700'
  });
  document.body.appendChild(btn);
  window.addEventListener('scroll', () => {
    btn.style.display = window.scrollY > 400 ? 'flex' : 'none';
  });
  on(btn, 'click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ── Init everything on DOM ready ───────────────
document.addEventListener('DOMContentLoaded', () => {
  Toast.init();
  initNavbar();
  initCategoryFilter();
  initStarRating();
  initUploadZone();
  initFollowButtons();
  initReactionButtons();
  initCommentForm();
  initReviewForm();
  initLoginForm();
  initRegisterForm();
  initSearchPage();
  initProfileTabs();
  initRatingBars();
  initDownloadButtons();
  initModals();
  initVideoPlayer();
  initScrollTop();

  // Fade-in page
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.4s ease';
  requestAnimationFrame(() => { document.body.style.opacity = '1'; });
});

// Expose globally for inline handlers
window.Modal  = Modal;
window.Toast  = Toast;
window.Auth   = Auth;
