/* ============================================================
   RENT-A-TEC — frontend showcase for the FastAPI backend
   Talks to: customer_router, technician_router, bookings_router,
   and the un-prefixed "Others" routes (reviews/invoices/etc).
   ============================================================ */

const state = {
  apiBase: localStorageSafe('rentatec_api') || 'http://localhost:8000',
  role: 'customer',
  customerId: null,
  technicianId: null,
  customerSub: 'browse',
  technicianSub: 'dashboard',
  adminSub: 'overview',
  categories: [
    { id: 1, name: 'Electrical' },
    { id: 2, name: 'Plumbing' },
    { id: 3, name: 'HVAC' },
    { id: 4, name: 'Appliance Repair' },
    { id: 5, name: 'IT & Electronics' }
  ],
  customersCache: null
};

// claude.ai artifacts can't use real localStorage — guard so this also
// runs fine if you open this file directly outside that sandbox.
function localStorageSafe(key) {
  try { return window.localStorage ? window.localStorage.getItem(key) : null; }
  catch (e) { return null; }
}
function localStorageSaveSafe(key, val) {
  try { if (window.localStorage) window.localStorage.setItem(key, val); }
  catch (e) { /* ignore */ }
}

function categoryName(id) {
  const c = state.categories.find(c => String(c.id) === String(id));
  return c ? c.name : `Category #${id}`;
}

/* ---------------- API layer ---------------- */

async function api(path, method = 'GET', body = null) {
  const opts = { method, headers: {} };
  if (body !== null) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(state.apiBase + path, opts);
  } catch (e) {
    toast(`Can't reach the API at ${state.apiBase}. Is your FastAPI server running?`, 'err');
    setApiDot(false);
    throw e;
  }
  setApiDot(true);
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      if (Array.isArray(j.detail)) {
        detail = j.detail.map(d => {
          const field = (d.loc || []).filter(p => p !== 'body').join('.');
          return field ? `${field} — ${d.msg}` : d.msg;
        }).join('; ');
      } else if (j.detail) {
        detail = j.detail;
      } else {
        detail = JSON.stringify(j);
      }
    } catch (e) {}
    toast(`${method} ${path} failed — ${detail}`, 'err');
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function setApiDot(ok) {
  const dot = document.getElementById('apiDot');
  if (dot) dot.className = 'api-dot ' + (ok ? 'ok' : 'bad');
}

/* ---------------- toast ---------------- */

function toast(msg, type = '') {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

/* ---------------- small render helpers ---------------- */

function badge(status) {
  const cls = (status || '').toLowerCase().replace(/\s+/g, '-');
  return `<span class="badge ${cls}">${status}</span>`;
}

function fmtDate(d) { return d || '—'; }
function fmtTime(t) { return t ? String(t).slice(0, 5) : '—'; }
function fmtMoney(n) { return `$${Number(n).toLocaleString()}`; }
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function getCustomersMap() {
  if (state.customersCache) return state.customersCache;
  const list = await api('/customer/read');
  const map = {};
  (list || []).forEach(c => map[c.id] = c.name);
  state.customersCache = map;
  return map;
}

/* ---------------- top-level nav wiring ---------------- */

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('apiInput').value = state.apiBase;
  document.getElementById('apiInput').addEventListener('change', (e) => {
    state.apiBase = e.target.value.replace(/\/$/, '');
    localStorageSaveSafe('rentatec_api', state.apiBase);
    toast('API base updated', 'ok');
  });

  document.querySelectorAll('.role-switch button').forEach(btn => {
    btn.addEventListener('click', () => switchRole(btn.dataset.role));
  });

  switchRole('customer');
});

function switchRole(role) {
  state.role = role;
  document.querySelectorAll('.role-switch button').forEach(b => b.classList.toggle('active', b.dataset.role === role));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + role));
  if (role === 'customer') renderCustomerPanel();
  if (role === 'technician') renderTechnicianPanel();
  if (role === 'admin') renderAdminPanel();
}
