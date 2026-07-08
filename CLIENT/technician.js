/* ---------------- TECHNICIAN PANEL ---------------- */

function renderTechnicianPanel() {
  const el = document.getElementById('panel-technician');
  if (!state.technicianId) {
    el.innerHTML = technicianGateHtml();
    wireTechnicianGate();
    return;
  }
  const p = state.technicianProfile;
  el.innerHTML = `
    <div class="active-session">
      <span>Signed in as <b>${p ? esc(p.name) : 'technician #' + state.technicianId}</b> <span style="color:#9A98A8">(#${state.technicianId})</span></span>
      <button onclick="technicianLogout()">Switch technician</button>
    </div>
    <div class="subnav">
      ${subnavBtn('technician', 'dashboard', 'Dashboard')}
      ${subnavBtn('technician', 'skills', 'Skills')}
      ${subnavBtn('technician', 'availability', 'Availability')}
      ${subnavBtn('technician', 'equipment', 'Equipment')}
      ${subnavBtn('technician', 'payouts', 'Payouts')}
      ${subnavBtn('technician', 'reviews', 'Reviews')}
    </div>
    <div id="techContent"></div>
  `;
  wireSubnav('technician');
  renderTechnicianSub();
  if (!p) refreshTechnicianProfile();
}

async function refreshTechnicianProfile() {
  try {
    const rows = await api(`/technician/read/${state.technicianId}`);
    if (rows && rows.length) {
      state.technicianProfile = rows[0];
      const span = document.querySelector('#panel-technician .active-session b');
      if (span) span.textContent = rows[0].name;
      const card = document.getElementById('techProfileCard');
      if (card) card.outerHTML = techProfileCardHtml(rows[0]);
    }
  } catch (e) {}
}

function technicianGateHtml() {
  return `
    <div class="gate">
      <h1>Technician sign-in</h1>
      <p class="subhead">Enter your technician ID, or apply to join the platform.</p>
      <div id="gateLogin">
        <div class="gate-row">
          <input type="number" id="techIdInput" placeholder="Technician ID" />
          <button class="btn volt" id="techLoginBtn">Continue</button>
        </div>
        <div class="gate-toggle">New technician? <a id="showRegister">Apply here</a></div>
      </div>
      <div id="gateRegister" style="display:none">
        <div class="field"><label>Full name</label><input id="tregName" placeholder="Sam Okafor" /></div>
        <div class="field"><label>Email</label><input id="tregEmail" type="email" placeholder="sam@email.com" /></div>
        <div class="field"><label>Phone</label><input id="tregPhone" type="number" placeholder="15551234567" /></div>
        <div class="field"><label>Base service fee</label><input id="tregFee" type="number" placeholder="50" /></div>
        <button class="btn volt" id="techRegisterBtn" style="width:100%">Submit application</button>
        <div class="gate-toggle"><a id="showLogin">Back to sign in</a></div>
      </div>
    </div>
  `;
}

function wireTechnicianGate() {
  document.getElementById('techLoginBtn').onclick = async () => {
    const id = document.getElementById('techIdInput').value;
    if (!id) return toast('Enter a technician ID', 'err');
    try {
      const rows = await api(`/technician/read/${id}`);
      if (!rows || !rows.length) return toast('No technician found with that ID', 'err');
      state.technicianId = rows[0].id;
      state.technicianProfile = rows[0];
      renderTechnicianPanel();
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
  document.getElementById('techRegisterBtn').onclick = async () => {
    const name = document.getElementById('tregName').value.trim();
    const email = document.getElementById('tregEmail').value.trim();
    const phone = document.getElementById('tregPhone').value;
    const fee = document.getElementById('tregFee').value;
    if (!name || !email || !phone || !fee) return toast('Fill in all fields', 'err');
    try {
      const tech = await api('/technician/create', 'POST', {
        name, email, phone: Number(phone), base_service_fee: Number(fee), status: 'Pending Approval'
      });
      toast(`Application submitted — you're technician #${tech.id}. An admin needs to approve you before you appear to customers.`, 'ok');
      state.technicianId = tech.id;
      state.technicianProfile = tech;
      renderTechnicianPanel();
    } catch (e) {}
  };
}

function technicianLogout() { state.technicianId = null; state.technicianProfile = null; renderTechnicianPanel(); }

async function renderTechnicianSub() {
  const content = document.getElementById('techContent');
  content.innerHTML = '<div class="empty">Loading…</div>';
  if (state.technicianSub === 'dashboard') return renderTechDashboard(content);
  if (state.technicianSub === 'skills') return renderTechSkills(content);
  if (state.technicianSub === 'availability') return renderTechAvailability(content);
  if (state.technicianSub === 'equipment') return renderTechEquipment(content);
  if (state.technicianSub === 'payouts') return renderTechPayouts(content);
  if (state.technicianSub === 'reviews') return renderTechReviews(content);
}

/* ---- Dashboard ---- */

const NEXT_STATUS = {
  'Pending': [['Confirmed', 'volt', 'Confirm'], ['Cancelled', 'ghost', 'Decline']],
  'Confirmed': [['Completed', 'volt', 'Mark completed'], ['Cancelled', 'ghost', 'Cancel']],
  'Completed': [], 'Cancelled': []
};

function techProfileCardHtml(p) {
  if (!p) return '<div id="techProfileCard"></div>';
  return `
    <div class="card-block" id="techProfileCard" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <div>
        <h3 style="margin:0 0 4px">${esc(p.name)}</h3>
        <div class="meta" style="color:var(--muted)">${esc(p.email)} · ${esc(p.phone)}</div>
      </div>
      <div style="display:flex;gap:16px;align-items:center">
        <div><div class="fee">${fmtMoney(p.base_service_fee)}</div><div class="lbl" style="font-size:11px;color:var(--muted);text-transform:uppercase">Base fee</div></div>
        ${badge(p.status)}
      </div>
    </div>`;
}

async function renderTechDashboard(content) {
  let allBookings, customersMap;
  try { [allBookings, customersMap] = await Promise.all([api('/bookings/read_booking'), getCustomersMap()]); }
  catch (e) { content.innerHTML = '<div class="empty">Could not load bookings.</div>'; return; }

  const mine = (allBookings || []).filter(b => b.technician_id === state.technicianId);
  content.innerHTML = `<h2>My bookings</h2>${techProfileCardHtml(state.technicianProfile)}<div id="techBookingList"></div>`;
  const list = document.getElementById('techBookingList');
  if (!mine.length) { list.innerHTML = '<div class="empty">No bookings assigned yet.</div>'; return; }

  list.innerHTML = mine.map(b => {
    const actions = (NEXT_STATUS[b.status] || []).map(([status, style, label]) =>
      `<button class="btn ${style} small" onclick="updateBookingStatus(${b.id}, '${status}')">${label}</button>`
    ).join('');
    return `
      <div class="ticket">
        <div class="stub"><span class="code">BOOKING #${String(b.id).padStart(4, '0')}</span><span class="stamp">${badge(b.status)}</span></div>
        <div class="meta">
          <div><b>${esc(customersMap[b.customer_id] || 'Customer #' + b.customer_id)}</b> · ${esc(categoryName(b.category_id))}</div>
          <div>${fmtDate(b.booking_date)} at ${fmtTime(b.scheduled_time)}</div>
        </div>
        <div class="actions">${actions || '<span style="color:var(--muted);font-size:12.5px">No guided action for this status</span>'}</div>
        <div class="actions" style="margin-top:6px">
          <select id="manualStatus-${b.id}" style="width:auto;font-size:12px;padding:6px 8px">
            ${['Pending','Confirmed','Completed','Cancelled'].map(s => `<option ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <button class="btn ghost small" onclick="updateBookingStatus(${b.id}, document.getElementById('manualStatus-${b.id}').value)">Set status manually</button>
        </div>
      </div>`;
  }).join('');
}

async function updateBookingStatus(id, status) {
  try {
    await api(`/bookings/update_booking/${id}`, 'PATCH', { status });
    toast(`Booking marked ${status}`, 'ok');
    renderTechnicianPanel();
  } catch (e) {}
}

/* ---- Skills ---- */

async function renderTechSkills(content) {
  let all;
  try { all = await api('/technician/technician_skill'); } catch (e) { content.innerHTML = '<div class="empty">Could not load skills.</div>'; return; }
  const mine = (all || []).find(t => t.id === state.technicianId);
  const skills = mine ? mine.tech_skill.map(s => s.cat) : [];
  content.innerHTML = `
    <h2>My skills</h2>
    <div class="chips" style="margin-bottom:18px">
      ${skills.length ? skills.map(s => `<span class="chip">${esc(s.category_name)}</span>`).join('') : '<span class="empty" style="padding:10px">No skills added yet — customers can\'t book you until you add at least one.</span>'}
    </div>
    <div class="card-block">
      <h3>Add a skill</h3>
      <div class="field"><label>Category</label>
        <select id="newSkillCat">${state.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      </div>
      <p class="subhead" style="margin:0 0 10px">Categories come from the admin's category list. If yours isn't listed, ask an admin to add it.</p>
      <button class="btn volt" onclick="addSkill()">Add skill</button>
    </div>
  `;
}

async function addSkill() {
  const category_id = Number(document.getElementById('newSkillCat').value);
  try {
    await api('/technician/assignskill', 'POST', { technician_id: state.technicianId, category_id });
    toast('Skill added', 'ok');
    renderTechnicianPanel();
  } catch (e) {}
}

/* ---- Availability ---- */

async function renderTechAvailability(content) {
  let all;
  try { all = await api('/technician/availability'); } catch (e) { content.innerHTML = '<div class="empty">Could not load availability.</div>'; return; }
  const mine = (all || []).find(t => t.id === state.technicianId);
  const slots = mine ? mine.avail : [];
  content.innerHTML = `
    <h2>My availability</h2>
    <div class="table-wrap" style="margin-bottom:18px">
      <table class="data"><thead><tr><th>Day</th><th>Start</th><th>End</th></tr></thead>
      <tbody>${slots.length ? slots.map(s => `<tr><td>${esc(s.day_of_week)}</td><td>${fmtTime(s.start_time)}</td><td>${fmtTime(s.end_time)}</td></tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--muted)">No slots added yet</td></tr>'}</tbody></table>
    </div>
    <div class="card-block">
      <h3>Add a time slot</h3>
      <div class="form-grid">
        <div class="field"><label>Day</label>
          <select id="slotDay">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d => `<option>${d}</option>`).join('')}</select>
        </div>
        <div></div>
        <div class="field"><label>Start time</label><input type="time" id="slotStart" /></div>
        <div class="field"><label>End time</label><input type="time" id="slotEnd" /></div>
      </div>
      <button class="btn volt" onclick="addSlot()">Add slot</button>
    </div>
  `;
}

async function addSlot() {
  const day_of_week = document.getElementById('slotDay').value;
  const start_time = document.getElementById('slotStart').value;
  const end_time = document.getElementById('slotEnd').value;
  if (!start_time || !end_time) return toast('Pick a start and end time', 'err');
  try {
    await api('/technician/createslot', 'POST', { technician_id: state.technicianId, day_of_week, start_time: start_time + ':00', end_time: end_time + ':00' });
    toast('Availability slot added', 'ok');
    renderTechnicianPanel();
  } catch (e) {}
}

/* ---- Equipment ---- */

async function renderTechEquipment(content) {
  let all;
  try { all = await api('/technician/equpiment'); } catch (e) { content.innerHTML = '<div class="empty">Could not load equipment.</div>'; return; }
  const mine = (all || []).filter(e => e.technician_id === state.technicianId);
  content.innerHTML = `
    <h2>My equipment</h2>
    <div class="chips" style="margin-bottom:18px">
      ${mine.length ? mine.map(e => `<span class="chip">${esc(e.tool_name)}</span>`).join('') : '<span class="empty" style="padding:10px">No equipment listed yet.</span>'}
    </div>
    <div class="card-block">
      <h3>Add equipment</h3>
      <div class="field"><label>Tool name</label><input id="newToolName" placeholder="Pipe wrench" /></div>
      <button class="btn volt" onclick="addEquipment()">Add tool</button>
    </div>
  `;
}

async function addEquipment() {
  const tool_name = document.getElementById('newToolName').value.trim();
  if (!tool_name) return toast('Name the tool', 'err');
  try {
    await api('/technician/equipment/create', 'POST', { technician_id: state.technicianId, tool_name });
    toast('Equipment added', 'ok');
    renderTechnicianPanel();
  } catch (e) {}
}

/* ---- Payouts (monthly log) ---- */

async function renderTechPayouts(content) {
  let all;
  try { all = await api('/technician/payout'); } catch (e) { content.innerHTML = '<div class="empty">Could not load payouts.</div>'; return; }
  const mine = (all || []).find(t => t.id === state.technicianId);
  const payouts = mine ? mine.tech_pay : [];
  if (!payouts.length) { content.innerHTML = '<h2>Monthly payout log</h2><div class="empty">No payouts recorded yet.</div>'; return; }

  const byMonth = {};
  payouts.forEach(p => {
    const key = (p.payout_date || '').slice(0, 7);
    byMonth[key] = byMonth[key] || [];
    byMonth[key].push(p);
  });
  const months = Object.keys(byMonth).sort().reverse();

  content.innerHTML = `
    <h2>Monthly payout log</h2>
    ${months.map(m => {
      const rows = byMonth[m];
      const total = rows.reduce((s, r) => s + Number(r.amount_paid), 0);
      return `
        <div class="card-block">
          <div class="body-row"><h3 style="margin:0">${m}</h3><b class="fee" style="font-family:var(--font-mono)">${fmtMoney(total)}</b></div>
          <table class="data" style="margin-top:10px"><thead><tr><th>Date</th><th>Amount</th></tr></thead>
          <tbody>${rows.map(r => `<tr><td>${fmtDate(r.payout_date)}</td><td>${fmtMoney(r.amount_paid)}</td></tr>`).join('')}</tbody></table>
        </div>`;
    }).join('')}
  `;
}

/* ---- Reviews received ---- */

async function renderTechReviews(content) {
  let all;
  try { all = await api('/technician/review'); } catch (e) { content.innerHTML = '<div class="empty">Could not load reviews.</div>'; return; }
  const mine = (all || []).find(t => t.id === state.technicianId);
  const reviews = mine ? mine.tech_book.map(b => b.book_rev).filter(Boolean) : [];
  content.innerHTML = `
    <h2>Reviews received</h2>
    ${reviews.length ? reviews.map(r => `
      <div class="ticket">
        <div class="stub"><span class="code">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span></div>
        <div class="meta">${esc(r.review_text)}</div>
      </div>`).join('') : '<div class="empty">No reviews yet.</div>'}
  `;
}