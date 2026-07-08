/* ---------------- ADMIN PANEL ---------------- */

function renderAdminPanel() {
  const el = document.getElementById('panel-admin');
  el.innerHTML = `
    <div class="subnav">
      ${subnavBtn('admin', 'overview', 'Overview')}
      ${subnavBtn('admin', 'technicians', 'Technicians')}
      ${subnavBtn('admin', 'customers', 'Customers')}
      ${subnavBtn('admin', 'bookings', 'Bookings')}
      ${subnavBtn('admin', 'invoices', 'Invoices')}
      ${subnavBtn('admin', 'transactions', 'Transactions')}
      ${subnavBtn('admin', 'payouts', 'Payouts')}
      ${subnavBtn('admin', 'emergencies', 'Emergencies')}
      ${subnavBtn('admin', 'categories', 'Categories')}
    </div>
    <div id="adminContent"></div>
  `;
  wireSubnav('admin');
  renderAdminSub();
}

async function renderAdminSub() {
  const content = document.getElementById('adminContent');
  content.innerHTML = '<div class="empty">Loading…</div>';
  const map = {
    overview: renderAdminOverview, technicians: renderAdminTechnicians, customers: renderAdminCustomers,
    bookings: renderAdminBookings, invoices: renderAdminInvoices, transactions: renderAdminTransactions,
    payouts: renderAdminPayouts, emergencies: renderAdminEmergencies, categories: renderAdminCategories
  };
  (map[state.adminSub] || renderAdminOverview)(content);
}

/* ---- Overview ---- */

async function renderAdminOverview(content) {
  let customers, technicians, bookings, invoices;
  try {
    [customers, technicians, bookings, invoices] = await Promise.all([
      api('/customer/read'), api('/technician/read'), api('/bookings/read_booking'), api('/invoices')
    ]);
  } catch (e) { content.innerHTML = '<div class="empty">Could not load overview.</div>'; return; }

  const revenue = (invoices || []).filter(i => i.payment_status === 'Paid').reduce((s, i) => s + Number(i.total_amount), 0);
  const pending = (bookings || []).filter(b => b.status === 'Pending').length;
  const activeTechs = (technicians || []).filter(t => t.status === 'Active').length;

  content.innerHTML = `
    <h2>Platform overview</h2>
    <div class="metric-row">
      <div class="metric"><div class="num">${customers?.length ?? 0}</div><div class="lbl">Customers</div></div>
      <div class="metric"><div class="num">${technicians?.length ?? 0}</div><div class="lbl">Technicians</div></div>
      <div class="metric"><div class="num">${activeTechs}</div><div class="lbl">Active technicians</div></div>
      <div class="metric"><div class="num">${bookings?.length ?? 0}</div><div class="lbl">Total bookings</div></div>
      <div class="metric"><div class="num">${pending}</div><div class="lbl">Pending bookings</div></div>
      <div class="metric"><div class="num">${fmtMoney(revenue)}</div><div class="lbl">Revenue collected</div></div>
    </div>
  `;
}

/* ---- Technicians ---- */

async function renderAdminTechnicians(content) {
  let all;
  try { all = await api('/technician/read'); } catch (e) { content.innerHTML = '<div class="empty">Could not load technicians.</div>'; return; }
  content.innerHTML = `
    <h2>Technicians</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Fee</th><th>Status</th><th></th></tr></thead>
      <tbody>${(all || []).map(t => `
        <tr>
          <td class="idcol">#${t.id}</td><td>${esc(t.name)}</td><td>${esc(t.email)}</td>
          <td><input style="width:80px" value="${t.base_service_fee}" id="fee-${t.id}" /></td>
          <td>${badge(t.status)}</td>
          <td style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn ghost small" onclick="saveTechFee(${t.id})">Save fee</button>
            ${t.status !== 'Active' ? `<button class="btn volt small" onclick="setTechStatus(${t.id}, 'Active')">Approve</button>` : `<button class="btn ghost small" onclick="setTechStatus(${t.id}, 'Suspended')">Suspend</button>`}
            <button class="btn danger small" onclick="deleteTech(${t.id})">Delete</button>
          </td>
        </tr>`).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--muted)">No technicians yet</td></tr>`}
      </tbody>
    </table></div>
  `;
}
async function setTechStatus(id, status) {
  try { await api(`/technician/update/status/${id}`, 'PATCH', { status }); toast(`Technician ${status.toLowerCase()}`, 'ok'); renderAdminPanel(); } catch (e) {}
}
async function saveTechFee(id) {
  const fee = Number(document.getElementById(`fee-${id}`).value);
  try { await api(`/technician/update/fee/${id}`, 'PATCH', { base_service_fee: fee }); toast('Fee updated', 'ok'); } catch (e) {}
}
async function deleteTech(id) {
  if (!confirm(`Delete technician #${id}?`)) return;
  try { await api(`/technician/delete/${id}`, 'DELETE'); toast('Technician deleted', 'ok'); renderAdminPanel(); } catch (e) {}
}

/* ---- Customers ---- */

async function renderAdminCustomers(content) {
  let all;
  try { all = await api('/customer/read'); } catch (e) { content.innerHTML = '<div class="empty">Could not load customers.</div>'; return; }
  content.innerHTML = `
    <h2>Customers</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th></th></tr></thead>
      <tbody>${(all || []).map(c => `
        <tr><td class="idcol">#${c.id}</td><td>${esc(c.name)}</td><td>${esc(c.email)}</td><td>${esc(c.phone)}</td><td>${fmtDate(c.joined_date)}</td>
        <td><button class="btn danger small" onclick="deleteCustomer(${c.id})">Delete</button></td></tr>`).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--muted)">No customers yet</td></tr>`}
      </tbody>
    </table></div>
  `;
}
async function deleteCustomer(id) {
  if (!confirm(`Delete customer #${id}?`)) return;
  try { await api(`/customer/delete/${id}`, 'DELETE'); toast('Customer deleted', 'ok'); state.customersCache = null; renderAdminPanel(); } catch (e) {}
}

/* ---- Bookings ---- */

async function renderAdminBookings(content) {
  let all, logs;
  try { [all, logs] = await Promise.all([api('/bookings/read_booking'), api('/bookings/read_booking_logs')]); }
  catch (e) { content.innerHTML = '<div class="empty">Could not load bookings.</div>'; return; }
  window._bookingLogs = logs || [];
  content.innerHTML = `
    <h2>All bookings</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Customer</th><th>Technician</th><th>Skill</th><th>When</th><th>Status</th><th></th></tr></thead>
      <tbody>${(all || []).map(b => `
        <tr>
          <td class="idcol">#${b.id}</td><td>#${b.customer_id}</td><td>${esc(b.book_tech?.name || '#' + b.technician_id)}</td>
          <td>${esc(categoryName(b.category_id))}</td><td>${fmtDate(b.booking_date)} ${fmtTime(b.scheduled_time)}</td>
          <td>${badge(b.status)}</td>
          <td style="display:flex;gap:6px">
            <button class="btn ghost small" onclick="toggleBookingLog(${b.id})">History</button>
            <button class="btn danger small" onclick="deleteBooking(${b.id})">Delete</button>
          </td>
        </tr>
        <tr id="logrow-${b.id}" style="display:none"><td colspan="7">${bookingLogHtml(b.id)}</td></tr>
      `).join('') || `<tr><td colspan="7" style="text-align:center;color:var(--muted)">No bookings yet</td></tr>`}
      </tbody>
    </table></div>
  `;
}
function bookingLogHtml(bookingId) {
  const rows = (window._bookingLogs || []).filter(l => l.booking_id === bookingId);
  if (!rows.length) return '<span style="color:var(--muted);font-size:12.5px">No status history recorded.</span>';
  return rows.map(l => `<div style="font-size:12.5px;padding:3px 0">${esc(l.changed_by)} moved this from <b>${esc(l.old_status)}</b> to <b>${esc(l.new_status)}</b> on ${fmtDate(l.updated_at_date)}</div>`).join('');
}
function toggleBookingLog(id) {
  const row = document.getElementById(`logrow-${id}`);
  row.style.display = row.style.display === 'none' ? 'table-row' : 'none';
}
async function deleteBooking(id) {
  if (!confirm(`Delete booking #${id}?`)) return;
  try { await api(`/bookings/delete_booking/${id}`, 'DELETE'); toast('Booking deleted', 'ok'); renderAdminPanel(); } catch (e) {}
}

/* ---- Invoices ---- */

async function renderAdminInvoices(content) {
  let all;
  try { all = await api('/invoices'); } catch (e) { content.innerHTML = '<div class="empty">Could not load invoices.</div>'; return; }
  content.innerHTML = `
    <h2>Invoices</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Booking</th><th>Amount</th><th>Status</th><th>Issued</th><th></th></tr></thead>
      <tbody>${(all || []).map(i => `
        <tr>
          <td class="idcol">#${i.id}</td><td>#${i.booking_id}</td><td>${fmtMoney(i.total_amount)}</td><td>${badge(i.payment_status)}</td>
          <td>${fmtDate(i.issued_at_date)}</td>
          <td style="display:flex;gap:6px">
            ${i.payment_status !== 'Paid' ? `<button class="btn volt small" onclick="markInvoicePaid(${i.id})">Mark paid</button>` : ''}
            <button class="btn danger small" onclick="deleteInvoice(${i.id})">Delete</button>
          </td>
        </tr>`).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--muted)">No invoices yet</td></tr>`}
      </tbody>
    </table></div>
    <p class="subhead" style="margin-top:10px">Marking an invoice paid also creates the matching transaction and technician payout automatically, per the backend logic.</p>
  `;
}
async function markInvoicePaid(id) {
  try { await api(`/invoices/update/${id}`, 'PATCH', { payment_status: 'Paid' }); toast('Invoice marked paid', 'ok'); renderAdminPanel(); } catch (e) {}
}
async function deleteInvoice(id) {
  if (!confirm(`Delete invoice #${id}?`)) return;
  try { await api(`/invoice/delete/${id}`, 'DELETE'); toast('Invoice deleted', 'ok'); renderAdminPanel(); } catch (e) {}
}

/* ---- Transactions ---- */

async function renderAdminTransactions(content) {
  let all;
  try { all = await api('/transactions'); } catch (e) { content.innerHTML = '<div class="empty">Could not load transactions.</div>'; return; }
  content.innerHTML = `
    <h2>Payment transactions</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Invoice</th><th>Paid on</th></tr></thead>
      <tbody>${(all || []).map(t => `<tr><td class="idcol">#${t.id}</td><td>#${t.invoice_id}</td><td>${fmtDate(t.paid_at_date)} ${fmtTime(t.paid_at_time)}</td></tr>`).join('') || `<tr><td colspan="3" style="text-align:center;color:var(--muted)">No transactions yet</td></tr>`}</tbody>
    </table></div>
  `;
}

/* ---- Payouts (full platform log) ---- */

async function renderAdminPayouts(content) {
  let all;
  try { all = await api('/payouts'); } catch (e) { content.innerHTML = '<div class="empty">Could not load payouts.</div>'; return; }
  content.innerHTML = `
    <h2>Technician payout log</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Technician</th><th>Amount</th><th>Date</th></tr></thead>
      <tbody>${(all || []).map(p => `<tr><td class="idcol">#${p.id}</td><td>#${p.technician_id}</td><td>${fmtMoney(p.amount_paid)}</td><td>${fmtDate(p.payout_date)}</td></tr>`).join('') || `<tr><td colspan="4" style="text-align:center;color:var(--muted)">No payouts yet</td></tr>`}</tbody>
    </table></div>
  `;
}

/* ---- Emergencies ---- */

async function renderAdminEmergencies(content) {
  let all;
  try { all = await api('/emergency'); } catch (e) { content.innerHTML = '<div class="empty">Could not load emergency requests.</div>'; return; }
  content.innerHTML = `
    <h2>Emergency requests</h2>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Customer</th><th>Skill</th><th>Description</th><th>Status</th><th></th></tr></thead>
      <tbody>${(all || []).map(r => `
        <tr>
          <td class="idcol">#${r.id}</td><td>#${r.customer_id}</td><td>${esc(categoryName(r.category_id))}</td><td>${esc(r.description)}</td>
          <td>
            <select id="emerStatus-${r.id}">
              ${['Pending','Confirmed'].map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </td>
          <td style="display:flex;gap:6px">
            <button class="btn ghost small" onclick="saveEmergencyStatus(${r.id})">Save</button>
            <button class="btn danger small" onclick="deleteEmergency(${r.id})">Delete</button>
          </td>
        </tr>`).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--muted)">No emergency requests</td></tr>`}
      </tbody>
    </table></div>
  `;
}
async function saveEmergencyStatus(id) {
  const status = document.getElementById(`emerStatus-${id}`).value;
  try { await api(`/emergency/update/${id}`, 'PATCH', { status }); toast('Status updated', 'ok'); renderAdminPanel(); } catch (e) {}
}
async function deleteEmergency(id) {
  if (!confirm(`Delete emergency request #${id}?`)) return;
  try { await api(`/emergency/delete/${id}`, 'DELETE'); toast('Deleted', 'ok'); renderAdminPanel(); } catch (e) {}
}

/* ---- Categories (client-side mapping — no backend endpoint exists yet) ---- */

function renderAdminCategories(content) {
  content.innerHTML = `
    <h2>Skill categories</h2>
    <div class="banner">Your backend has a <code>Categories</code> table but no router for it yet, so this list only lives in this browser tab and resets on reload. Add a <code>/categories</code> GET/POST router to make this real and shared across everyone using the app.</div>
    <div class="table-wrap"><table class="data">
      <thead><tr><th>ID</th><th>Name</th><th></th></tr></thead>
      <tbody id="catRows">${state.categories.map(c => `
        <tr><td class="idcol">#${c.id}</td><td><input value="${esc(c.name)}" id="catname-${c.id}" /></td>
        <td style="display:flex;gap:6px">
          <button class="btn ghost small" onclick="saveCategoryName(${c.id})">Save</button>
          <button class="btn danger small" onclick="removeCategory(${c.id})">Remove</button>
        </td></tr>`).join('')}</tbody>
    </table></div>
    <div class="card-block" style="margin-top:16px">
      <h3>Add category</h3>
      <div class="form-grid">
        <div class="field"><label>ID (must match your DB row)</label><input type="number" id="newCatId" /></div>
        <div class="field"><label>Name</label><input id="newCatName" placeholder="Carpentry" /></div>
      </div>
      <button class="btn volt" onclick="addCategory()">Add</button>
    </div>
  `;
}
function saveCategoryName(id) {
  const cat = state.categories.find(c => c.id === id);
  cat.name = document.getElementById(`catname-${id}`).value.trim();
  toast('Category updated', 'ok');
}
function removeCategory(id) {
  state.categories = state.categories.filter(c => c.id !== id);
  renderAdminPanel();
}
function addCategory() {
  const id = Number(document.getElementById('newCatId').value);
  const name = document.getElementById('newCatName').value.trim();
  if (!id || !name) return toast('Fill in both fields', 'err');
  if (state.categories.some(c => c.id === id)) return toast('That ID is already used', 'err');
  state.categories.push({ id, name });
  renderAdminPanel();
}
