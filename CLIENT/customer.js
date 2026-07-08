function renderCustomerPanel() {
  const el = document.getElementById('panel-customer');
  if (!state.customerId) {
    el.innerHTML = customerGateHtml();
    wireCustomerGate();
    return;
  }
  el.innerHTML = `
    <div class="active-session">
      <span>Signed in as customer <b>#${state.customerId}</b></span>
      <button onclick="customerLogout()">Switch customer</button>
    </div>
    <div class="subnav" id="custSubnav">
      ${subnavBtn('customer', 'browse', 'Browse & book')}
      ${subnavBtn('customer', 'bookings', 'My bookings')}
      ${subnavBtn('customer', 'support', 'Support')}
      ${subnavBtn('customer', 'emergency', 'Emergency')}
    </div>
    <div id="custContent"></div>
  `;
  wireSubnav('customer');
  renderCustomerSub();
}

function subnavBtn(scope, key, label) {
  return `<button data-sub="${key}" class="${state[scope + 'Sub'] === key ? 'active' : ''}">${label}</button>`;
}
function wireSubnav(scope) {
  document.querySelectorAll(`#panel-${scope} .subnav button`).forEach(b => {
    b.addEventListener('click', () => {
      state[scope + 'Sub'] = b.dataset.sub;
      if (scope === 'customer') { renderCustomerPanel(); }
      if (scope === 'technician') { renderTechnicianPanel(); }
      if (scope === 'admin') { renderAdminPanel(); }
    });
  });
}

function customerGateHtml() {
  return `
    <div class="gate">
      <h1>Find a technician</h1>
      <p class="subhead">Enter your customer ID to continue, or register as a new customer.</p>
      <div id="gateLogin">
        <div class="gate-row">
          <input type="number" id="custIdInput" placeholder="Customer ID" />
          <button class="btn volt" id="custLoginBtn">Continue</button>
        </div>
        <div class="gate-toggle">New here? <a id="showRegister">Register as a customer</a></div>
      </div>
      <div id="gateRegister" style="display:none">
        <div class="field"><label>Full name</label><input id="regName" placeholder="Jordan Alvarez" /></div>
        <div class="field"><label>Email</label><input id="regEmail" type="email" placeholder="jordan@email.com" /></div>
        <div class="field"><label>Phone</label><input id="regPhone" type="number" placeholder="15551234567" /></div>
        <button class="btn volt" id="custRegisterBtn" style="width:100%">Create account</button>
        <div class="gate-toggle"><a id="showLogin">Back to sign in</a></div>
      </div>
    </div>
  `;
}

function wireCustomerGate() {
  document.getElementById('custLoginBtn').onclick = async () => {
    const id = document.getElementById('custIdInput').value;
    if (!id) return toast('Enter a customer ID', 'err');
    try {
      const rows = await api(`/customer/read/${id}`);
      if (!rows || !rows.length) return toast('No customer found with that ID', 'err');
      state.customerId = rows[0].id;
      renderCustomerPanel();
    } catch (e) {}
  };
  document.getElementById('showRegister').onclick = () => {
    document.getElementById('gateLogin').style.display = 'none';
    document.getElementById('gateRegister').style.display = 'block';
  };
  document.getElementById('showLogin').onclick = () => {
    document.getElementById('gateRegister').style.display = 'none';
    document.getElementById('gateLogin').style.display = 'block';
  };
  document.getElementById('custRegisterBtn').onclick = async () => {
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value;
    if (!name || !email || !phone) return toast('Fill in all fields', 'err');
    try {
      const cust = await api('/customer/create', 'POST', {
        name, email, phone: Number(phone), joined_date: new Date().toISOString().slice(0, 10)
      });
      toast(`Account created — you're customer #${cust.id}`, 'ok');
      state.customerId = cust.id;
      state.customersCache = null;
      renderCustomerPanel();
    } catch (e) {}
  };
}

function customerLogout() {
  state.customerId = null;
  renderCustomerPanel();
}

async function renderCustomerSub() {
  const content = document.getElementById('custContent');
  content.innerHTML = '<div class="empty">Loading…</div>';
  if (state.customerSub === 'browse') return renderBrowseTechnicians(content);
  if (state.customerSub === 'bookings') return renderMyBookings(content);
  if (state.customerSub === 'support') return renderSupport(content);
  if (state.customerSub === 'emergency') return renderEmergency(content);
}

/* ---- Browse & book ---- */

async function renderBrowseTechnicians(content) {
  let techs, skillRows, availRows;
  try {
    [techs, skillRows, availRows] = await Promise.all([
      api('/technician/read'),
      api('/technician/technician_skill'),
      api('/technician/availability')
    ]);
  } catch (e) { content.innerHTML = '<div class="empty">Could not load technicians.</div>'; return; }

  const skillsByTech = {};
  const liveCategories = new Map();
  (skillRows || []).forEach(row => {
    skillsByTech[row.id] = (row.tech_skill || []).map(s => s.cat).filter(Boolean);
    (row.tech_skill || []).forEach(s => { if (s.cat) liveCategories.set(s.cat.id, s.cat.category_name); });
  });

  const availByTech = {};
  (availRows || []).forEach(row => { availByTech[row.id] = row.avail || []; });

  const filterOptions = [`<option value="">All skills</option>`]
    .concat([...liveCategories.entries()].map(([id, name]) => `<option value="${id}">${esc(name)}</option>`));

  content.innerHTML = `
    <h2>Browse technicians</h2>
    <div class="field" style="max-width:280px">
      <label>Filter by skill</label>
      <select id="skillFilter">${filterOptions.join('')}</select>
    </div>
    <div class="grid" id="techGrid" style="margin-top:14px"></div>
  `;

  function draw() {
    const filter = document.getElementById('skillFilter').value;
    const grid = document.getElementById('techGrid');
    const visible = (techs || []).filter(t => {
      if (!filter) return true;
      return (skillsByTech[t.id] || []).some(c => String(c.id) === String(filter));
    });
    if (!visible.length) { grid.innerHTML = '<div class="empty">No technicians match that skill.</div>'; return; }
    grid.innerHTML = visible.map(t => {
      const skills = skillsByTech[t.id] || [];
      const days = [...new Set((availByTech[t.id] || []).map(a => a.day_of_week))];
      const suspended = t.status !== 'Active';
      const bookable = !suspended && skills.length && days.length;
      return `
        <div class="tech-card">
          <div class="body-row"><span class="name">${esc(t.name)}</span>${badge(t.status)}</div>
          <div class="chips">${skills.length ? skills.map(s => `<span class="chip">${esc(s.category_name)}</span>`).join('') : '<span class="chip" style="opacity:.6">No skills listed</span>'}</div>
          <div style="font-size:12px;color:var(--muted)">Available: ${days.length ? esc(days.join(', ')) : 'Not set yet'}</div>
          <div class="fee">${fmtMoney(t.base_service_fee)} base fee</div>
          <button class="btn volt" ${bookable ? '' : 'disabled'} onclick="openBookingForm(${t.id})">
            ${suspended ? 'Not currently active' : (!skills.length ? 'No bookable skills' : (!days.length ? 'No availability set' : 'Book this technician'))}
          </button>
          <div id="bookForm-${t.id}"></div>
        </div>`;
    }).join('');
  }
  window._skillsByTech = skillsByTech;
  window._availByTech = availByTech;
  document.getElementById('skillFilter').addEventListener('change', draw);
  draw();
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function availableDatesForTech(techId) {
  const slots = window._availByTech[techId] || [];
  const availableDays = new Set(slots.map(s => s.day_of_week));
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 30 && dates.length < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dayName = WEEKDAY_NAMES[d.getDay()];
    if (availableDays.has(dayName)) {
      dates.push({
        iso: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        dayName
      });
    }
  }
  return dates;
}

function timeOptionsForDay(techId, dayName) {
  const slots = (window._availByTech[techId] || []).filter(s => s.day_of_week === dayName);
  const times = [];
  slots.forEach(s => {
    let [h, m] = String(s.start_time).slice(0, 5).split(':').map(Number);
    const [eh, em] = String(s.end_time).slice(0, 5).split(':').map(Number);
    while (h < eh || (h === eh && m < em)) {
      times.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      m += 30;
      if (m >= 60) { m -= 60; h += 1; }
    }
  });
  return times;
}

function refreshBookingTimes(techId) {
  const dateSel = document.getElementById(`bookDate-${techId}`);
  const dayName = dateSel.options[dateSel.selectedIndex].dataset.day;
  const times = timeOptionsForDay(techId, dayName);
  document.getElementById(`bookTime-${techId}`).innerHTML =
    times.length ? times.map(t => `<option value="${t}">${t}</option>`).join('') : '<option value="">No times in this slot</option>';
}

function openBookingForm(techId) {
  const cats = window._skillsByTech[techId] || [];
  const el = document.getElementById(`bookForm-${techId}`);
  if (el.dataset.open) { el.innerHTML = ''; el.dataset.open = ''; return; }
  el.dataset.open = '1';
  const dates = availableDatesForTech(techId);
  if (!dates.length) {
    el.innerHTML = `<div class="card-block" style="margin-top:10px;padding:12px"><div class="empty">This technician hasn't set any availability yet.</div></div>`;
    return;
  }
  el.innerHTML = `
    <div class="card-block" style="margin-top:10px;padding:12px">
      <div class="field"><label>Skill needed</label>
        <select id="bookCat-${techId}">${cats.map(c => `<option value="${c.id}">${esc(c.category_name)}</option>`).join('')}</select>
      </div>
      <div class="form-grid">
        <div class="field"><label>Available date</label>
          <select id="bookDate-${techId}" onchange="refreshBookingTimes(${techId})">
            ${dates.map(d => `<option value="${d.iso}" data-day="${d.dayName}">${d.label}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Available time</label><select id="bookTime-${techId}"></select></div>
      </div>
      <div class="field"><label>Street address</label><input id="bookStreet-${techId}" placeholder="221B Baker Street" /></div>
      <div class="form-grid">
        <div class="field"><label>City</label><input id="bookCity-${techId}" placeholder="Karachi" /></div>
        <div class="field"><label>Postal code</label><input id="bookPostal-${techId}" placeholder="74200" /></div>
      </div>
      <button class="btn volt" style="width:100%" onclick="submitBooking(${techId})">Confirm booking</button>
    </div>
  `;
  refreshBookingTimes(techId);
}

async function submitBooking(techId) {
  const category_id = Number(document.getElementById(`bookCat-${techId}`).value);
  const booking_date = document.getElementById(`bookDate-${techId}`).value;
  const rawTime = document.getElementById(`bookTime-${techId}`).value;
  const street = String(document.getElementById(`bookStreet-${techId}`).value).trim();
  const city = String(document.getElementById(`bookCity-${techId}`).value).trim();
  const postal = String(document.getElementById(`bookPostal-${techId}`).value).trim();
  if (!booking_date || !rawTime || !street || !city || !postal) return toast('Fill in all booking fields (pick a date with an available time)', 'err');
  const scheduled_time = rawTime.length === 5 ? rawTime + ':00' : rawTime;
  try {
    const booking = await api('/bookings/create_booking', 'POST', {
      customer_id: Number(state.customerId), technician_id: Number(techId), category_id,
      booking_date: String(booking_date), scheduled_time, status: 'Pending'
    });
    await api('/bookings/add_address', 'POST', {
      booking_id: Number(booking.id), street_address: street, city, postal_code: postal
    });
    toast(`Booking #${booking.id} created`, 'ok');
    state.customerSub = 'bookings';
    renderCustomerPanel();
  } catch (e) {}
}

/* ---- My bookings ---- */

async function renderMyBookings(content) {
  let allBookings, allInvoices, allReviews;
  try {
    [allBookings, allInvoices, allReviews] = await Promise.all([
      api('/bookings/read_booking'), api('/invoices'), api('/reviews')
    ]);
  } catch (e) { content.innerHTML = '<div class="empty">Could not load bookings.</div>'; return; }

  const mine = (allBookings || []).filter(b => b.customer_id === state.customerId);
  if (!mine.length) { content.innerHTML = '<h2>My bookings</h2><div class="empty">No bookings yet — browse technicians to get started.</div>'; return; }

  content.innerHTML = `<h2>My bookings</h2><div id="bookingsList"></div>`;
  const listEl = document.getElementById('bookingsList');
  listEl.innerHTML = mine.map(b => {
    const invoice = (allInvoices || []).find(i => i.booking_id === b.id);
    const review = (allReviews || []).find(r => r.booking_id === b.id);
    return `
      <div class="ticket">
        <div class="stub">
          <span class="code">BOOKING #${String(b.id).padStart(4, '0')}</span>
          <span class="stamp">${badge(b.status)}</span>
        </div>
        <div class="body-row">
          <div class="meta">
            <div><b>${esc(b.book_tech?.name || 'Technician')}</b> · ${esc(categoryName(b.category_id))}</div>
            <div>${fmtDate(b.booking_date)} at ${fmtTime(b.scheduled_time)}</div>
            ${invoice ? `<div>Invoice: ${fmtMoney(invoice.total_amount)} — ${badge(invoice.payment_status)}</div>` : ''}
          </div>
        </div>
        <div class="actions">
          ${b.status === 'Pending' ? `<button class="btn ghost small" onclick="cancelBooking(${b.id})">Cancel</button>` : ''}
          ${b.status === 'Completed' && !review ? `<button class="btn volt small" onclick="openReviewForm(${b.id})">Leave a review</button>` : ''}
          ${review ? `<span class="chip">Rated ${review.rating}/5</span>` : ''}
        </div>
        <div id="reviewForm-${b.id}"></div>
      </div>`;
  }).join('');
}

async function cancelBooking(id) {
  try { await api(`/bookings/update_booking/${id}`, 'PATCH', { status: 'Cancelled' }); toast('Booking cancelled', 'ok'); renderCustomerPanel(); }
  catch (e) {}
}

function openReviewForm(bookingId) {
  const el = document.getElementById(`reviewForm-${bookingId}`);
  el.innerHTML = `
    <div class="card-block" style="margin-top:10px;padding:12px">
      <div class="field"><label>Rating</label>
        <select id="revRating-${bookingId}">
          <option value="5">5 — Excellent</option>
          <option value="4">4 — Good</option>
          <option value="3">3 — Okay</option>
          <option value="2">2 — Not great</option>
          <option value="1">1 — Poor</option>
        </select>
      </div>
      <div class="field"><label>Review</label><textarea id="revText-${bookingId}" rows="2" placeholder="How did it go?"></textarea></div>
      <button class="btn volt" onclick="submitReview(${bookingId})">Submit review</button>
    </div>`;
}

async function submitReview(bookingId) {
  const rating = Number(document.getElementById(`revRating-${bookingId}`).value);
  const review_text = document.getElementById(`revText-${bookingId}`).value.trim();
  if (!review_text) return toast('Add a short review', 'err');
  try {
    await api('/reviews/create', 'POST', { booking_id: bookingId, rating, review_text, created_at: new Date().toISOString() });
    toast('Review submitted', 'ok');
    renderCustomerPanel();
  } catch (e) {}
}

/* ---- Support ---- */

async function renderSupport(content) {
  let allCustomers, allBookings;
  try {
    [allCustomers, allBookings] = await Promise.all([api('/customer/support'), api('/bookings/read_booking')]);
  } catch (e) { content.innerHTML = '<div class="empty">Could not load support tickets.</div>'; return; }

  const me = (allCustomers || []).find(c => c.id === state.customerId);
  const tickets = me ? me.cust_sup : [];
  const myBookings = (allBookings || []).filter(b => b.customer_id === state.customerId);

  content.innerHTML = `
    <h2>Support tickets</h2>
    <div class="card-block">
      <h3>New ticket</h3>
      <div class="field"><label>Related booking</label>
        <select id="ticketBooking">${myBookings.map(b => `<option value="${b.id}">Booking #${b.id} — ${esc(b.status)}</option>`).join('') || '<option value="">No bookings yet</option>'}</select>
      </div>
      <div class="field"><label>What's going on?</label><textarea id="ticketDesc" rows="2" placeholder="Describe the issue"></textarea></div>
      <button class="btn volt" onclick="submitTicket()">Submit ticket</button>
    </div>
    <div id="ticketList">
      ${(tickets && tickets.length) ? tickets.map(t => `
        <div class="ticket">
          <div class="stub"><span class="code">TICKET #${t.id}</span></div>
          <div class="meta">${esc(t.description)}</div>
          <div class="actions"><button class="btn ghost small" onclick="deleteTicket(${t.id})">Close ticket</button></div>
        </div>`).join('') : '<div class="empty">No support tickets on file.</div>'}
    </div>
  `;
}

async function submitTicket() {
  const booking_id = Number(document.getElementById('ticketBooking').value);
  const description = document.getElementById('ticketDesc').value.trim();
  if (!booking_id || !description) return toast('Pick a booking and describe the issue', 'err');
  try {
    await api('/customer/support/create', 'POST', { customer_id: state.customerId, booking_id, description, issued_at: new Date().toISOString() });
    toast('Ticket submitted', 'ok');
    renderCustomerPanel();
  } catch (e) {}
}
async function deleteTicket(id) {
  try { await api(`/customer/support/delete/${id}`, 'DELETE'); toast('Ticket closed', 'ok'); renderCustomerPanel(); } catch (e) {}
}

/* ---- Emergency ---- */

async function renderEmergency(content) {
  let all;
  try { all = await api('/emergency'); } catch (e) { content.innerHTML = '<div class="empty">Could not load requests.</div>'; return; }
  const mine = (all || []).filter(r => r.customer_id === state.customerId);
  content.innerHTML = `
    <h2>Emergency request</h2>
    <div class="card-block">
      <div class="field"><label>Skill needed</label>
        <select id="emerCat">${state.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Describe the emergency</label><textarea id="emerDesc" rows="2" placeholder="Burst pipe, no power, etc."></textarea></div>
      <button class="btn danger" onclick="submitEmergency()">Send emergency request</button>
    </div>
    ${mine.length ? mine.map(r => `
      <div class="ticket">
        <div class="stub"><span class="code">EMERGENCY #${r.id}</span><span class="stamp">${badge(r.status)}</span></div>
        <div class="meta">${esc(categoryName(r.category_id))} — ${esc(r.description)}</div>
      </div>`).join('') : '<div class="empty">No emergency requests on file.</div>'}
  `;
}

async function submitEmergency() {
  const category_id = Number(document.getElementById('emerCat').value);
  const description = document.getElementById('emerDesc').value.trim();
  if (!description) return toast('Describe the emergency', 'err');
  try {
    await api('/emergency/create', 'POST', { customer_id: state.customerId, category_id, description, status: 'Pending' });
    toast('Emergency request sent', 'ok');
    renderCustomerPanel();
  } catch (e) {}
}