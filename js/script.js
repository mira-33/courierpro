/* =====================================================
   CourierPro - script.js
   Frontend-only: data lives in JS objects + localStorage.
   ===================================================== */
'use strict';

/* ---------- Constants ---------- */
const STATUSES = ['Pending', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled'];
const FLOW = ['Pending', 'In Transit', 'Out for Delivery', 'Delivered'];
const STATUS_CLASS = { 'Pending': 's-pending', 'In Transit': 's-transit', 'Out for Delivery': 's-out', 'Delivered': 's-delivered', 'Cancelled': 's-cancelled' };
const SERVICES = { 'Standard': 1, 'Express': 1.5, 'Same Day': 2 };
const PERSON_STATUS = ['Available', 'On Delivery', 'Off Duty'];
const GST = 0.18;
const DB_KEY = 'courierpro_db_v1';
const USERS_KEY = 'courierpro_users_v1';
const SESSION_KEY = 'courierpro_session_v1';
const DARK_KEY = 'courierpro_dark_v1';

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable: keep in memory */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const uid = p => p + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const fmtDate = t => new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const daysAgo = d => new Date(Date.now() - d * 864e5).toISOString();
const calcPrice = (weight, service) => Math.round((50 + Number(weight) * 20) * (SERVICES[service] || 1));
const badge = s => `<span class="badge ${STATUS_CLASS[s] || ''}">${esc(s)}</span>`;
const initials = n => String(n).split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const stars = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

/* ---------- Seed data ---------- */
function seed() {
  const customers = [
    { id: 'c1', name: 'Aarav Sharma', phone: '9876543210', email: 'aarav@example.com', address: '12 MG Road, Chennai' },
    { id: 'c2', name: 'Priya Nair', phone: '9123456780', email: 'priya@example.com', address: '45 Anna Nagar, Chennai' },
    { id: 'c3', name: 'Rahul Verma', phone: '9988776655', email: 'rahul@example.com', address: '7 Brigade Road, Bengaluru' },
    { id: 'c4', name: 'Sneha Iyer', phone: '9090909090', email: 'sneha@example.com', address: '88 Banjara Hills, Hyderabad' }
  ];
  const personnel = [
    { id: 'p1', name: 'Karthik R', phone: '9000011111', vehicle: 'Bike - TN09 AB 1234', status: 'Available' },
    { id: 'p2', name: 'Meena S', phone: '9000022222', vehicle: 'Van - TN10 CD 5678', status: 'On Delivery' },
    { id: 'p3', name: 'Imran K', phone: '9000033333', vehicle: 'Bike - KA01 EF 9012', status: 'Available' },
    { id: 'p4', name: 'Divya P', phone: '9000044444', vehicle: 'Scooter - TS07 GH 3456', status: 'Off Duty' }
  ];
  const routes = [
    { id: 'r1', name: 'Chennai Central Loop', from: 'Chennai', to: 'Chennai', distance: 28, personnelId: 'p1' },
    { id: 'r2', name: 'Chennai - Bengaluru Express', from: 'Chennai', to: 'Bengaluru', distance: 346, personnelId: 'p2' },
    { id: 'r3', name: 'Bengaluru - Hyderabad Line', from: 'Bengaluru', to: 'Hyderabad', distance: 569, personnelId: 'p3' }
  ];
  const mk = (n, cid, receiver, phone, from, to, w, svc, pid, flow, ago, paid, rating) => {
    const history = flow.map((s, i) => ({ status: s, time: daysAgo(ago - i * 0.6), note: i === 0 ? 'Booking created' : 'Status updated' }));
    return {
      id: 'b' + n, tracking: 'CP1000' + (1000 + n), customerId: cid, receiver, receiverPhone: phone,
      from, to, weight: w, service: svc, amount: calcPrice(w, svc), personnelId: pid,
      status: flow[flow.length - 1], date: daysAgo(ago), history, paid, rating: rating || 0, notes: ''
    };
  };
  const bookings = [
    mk(1, 'c1', 'Rohit Mehta', '9811122233', 'Chennai', 'Bengaluru', 2.5, 'Express', 'p2', ['Pending', 'In Transit', 'Out for Delivery', 'Delivered'], 6, true, 5),
    mk(2, 'c2', 'Anita Das', '9822233344', 'Chennai', 'Chennai', 1, 'Same Day', 'p1', ['Pending', 'In Transit', 'Out for Delivery'], 1, false),
    mk(3, 'c3', 'Vikram Rao', '9833344455', 'Bengaluru', 'Hyderabad', 5, 'Standard', 'p3', ['Pending', 'In Transit'], 2, false),
    mk(4, 'c4', 'Kavya Reddy', '9844455566', 'Hyderabad', 'Chennai', 3.2, 'Express', null, ['Pending'], 0.2, false),
    mk(5, 'c1', 'Suresh Kumar', '9855566677', 'Chennai', 'Bengaluru', 8, 'Standard', 'p2', ['Pending', 'Cancelled'], 4, false),
    mk(6, 'c2', 'Neha Gupta', '9866677788', 'Chennai', 'Hyderabad', 4, 'Standard', 'p1', ['Pending', 'In Transit', 'Out for Delivery', 'Delivered'], 9, true, 4)
  ];
  return { customers, personnel, routes, bookings };
}

/* ---------- State ---------- */
let db = store.get(DB_KEY, null) || seed();
let session = store.get(SESSION_KEY, null);
let currentView = 'dashboard';
let bookingFilter = { q: '', status: '' };
let lastTracked = '';

const save = () => store.set(DB_KEY, db);
const customerById = id => db.customers.find(c => c.id === id);
const personById = id => db.personnel.find(p => p.id === id);
const bookingById = id => db.bookings.find(b => b.id === id);
const customerName = id => customerById(id)?.name || 'Unknown';
const personName = id => personById(id)?.name || 'Unassigned';
const invoiceNo = b => 'INV-' + b.tracking.replace('CP', '');
const totals = b => { const gst = +(b.amount * GST).toFixed(2); return { sub: b.amount, gst, total: +(b.amount + gst).toFixed(2) }; };

/* ---------- Toast ---------- */
function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

/* ---------- Modal ---------- */
function openModal(title, bodyHTML, opts = {}) {
  const { onSubmit = null, submitLabel = 'Save', small = false, footer = null } = opts;
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHTML;
  $('#modalBox').classList.toggle('sm', small);
  const foot = $('#modalFoot');
  if (footer !== null) foot.innerHTML = footer;
  else if (onSubmit) foot.innerHTML = `<button type="button" class="btn btn-outline" data-act="closeModal">Cancel</button><button type="submit" class="btn btn-primary">${esc(submitLabel)}</button>`;
  else foot.innerHTML = `<button type="button" class="btn btn-outline" data-act="closeModal">Close</button>`;
  $('#modalForm').onsubmit = e => {
    e.preventDefault();
    if (!onSubmit) return;
    const form = e.target;
    let ok = true;
    $$('[required]', form).forEach(f => {
      const bad = !String(f.value).trim();
      f.classList.toggle('invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) return toast('Please fill all required fields', 'error');
    const data = Object.fromEntries(new FormData(form).entries());
    if (onSubmit(data) !== false) closeModal();
  };
  $('#modal').classList.remove('hidden');
  document.body.classList.add('modal-open');
  const first = $('#modalBody input, #modalBody select, #modalBody textarea');
  if (first) setTimeout(() => first.focus(), 30);
}
function closeModal() {
  $('#modal').classList.add('hidden');
  document.body.classList.remove('modal-open');
}

/* ---------- Form field builder ---------- */
function field({ name, label, type = 'text', value = '', options = null, required = false, placeholder = '', full = false, min, step }) {
  const req = required ? ' required' : '';
  let input;
  if (options) {
    input = `<select name="${name}"${req}>` + options.map(o => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`;
    }).join('') + '</select>';
  } else if (type === 'textarea') {
    input = `<textarea name="${name}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
  } else {
    input = `<input type="${type}" name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}"${req}${min !== undefined ? ` min="${min}"` : ''}${step ? ` step="${step}"` : ''}>`;
  }
  return `<label class="${full ? 'full' : ''}">${esc(label)}${required ? ' *' : ''}${input}</label>`;
}
const formGrid = fields => `<div class="form-grid">${fields.map(field).join('')}</div>`;

/* ---------- CSV export ---------- */
function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Exported ' + filename, 'success');
}

/* =====================================================
   AUTH
   ===================================================== */
function getUsers() {
  let users = store.get(USERS_KEY, null);
  if (!users) {
    users = [{ name: 'Admin', email: 'admin@courierpro.com', pass: 'admin123' }];
    store.set(USERS_KEY, users);
  }
  return users;
}
function startApp() {
  $('#auth').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#userName').textContent = session?.name || 'User';
  const hash = location.hash.replace('#', '');
  showView(['dashboard', 'bookings', 'tracking', 'personnel', 'routes', 'billing', 'customers', 'reports'].includes(hash) ? hash : 'dashboard');
}
function logout() {
  session = null;
  store.del(SESSION_KEY);
  $('#app').classList.add('hidden');
  $('#auth').classList.remove('hidden');
  closeSidebar();
}
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const email = $('#loginEmail').value.trim().toLowerCase();
  const pass = $('#loginPass').value;
  const err = $('#loginError');
  if (!validEmail(email) || !pass) { err.textContent = 'Enter a valid email and password.'; return; }
  const user = getUsers().find(u => u.email === email && u.pass === pass);
  if (!user) { err.textContent = 'Incorrect email or password.'; return; }
  err.textContent = '';
  session = { name: user.name, email: user.email };
  store.set(SESSION_KEY, session);
  startApp();
});
$('#registerForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#regName').value.trim();
  const email = $('#regEmail').value.trim().toLowerCase();
  const pass = $('#regPass').value;
  const err = $('#regError');
  if (!name) { err.textContent = 'Please enter your name.'; return; }
  if (!validEmail(email)) { err.textContent = 'Please enter a valid email.'; return; }
  if (pass.length < 6) { err.textContent = 'Password must be at least 6 characters.'; return; }
  const users = getUsers();
  if (users.some(u => u.email === email)) { err.textContent = 'An account with this email already exists.'; return; }
  users.push({ name, email, pass });
  store.set(USERS_KEY, users);
  session = { name, email };
  store.set(SESSION_KEY, session);
  err.textContent = '';
  toast('Account created. Welcome, ' + name + '!', 'success');
  startApp();
});

/* =====================================================
   ROUTER / NAV
   ===================================================== */
const TITLES = {
  dashboard: 'Dashboard', bookings: 'Booking Management', tracking: 'Shipment Tracking',
  personnel: 'Delivery Personnel', routes: 'Route Management', billing: 'Billing & Invoicing',
  customers: 'Customer Management', reports: 'Reports'
};
const RENDER = {
  dashboard: renderDashboard, bookings: renderBookings, tracking: renderTracking,
  personnel: renderPersonnel, routes: renderRoutes, billing: renderBilling,
  customers: renderCustomers, reports: renderReports
};
function showView(name) {
  if (!RENDER[name]) name = 'dashboard';
  currentView = name;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.view === name));
  $('#pageTitle').textContent = TITLES[name];
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
  RENDER[name]();
  closeSidebar();
  window.scrollTo({ top: 0 });
}
const refresh = () => RENDER[currentView]();
function openSidebar() { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); }
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); }

/* =====================================================
   DASHBOARD
   ===================================================== */
function renderDashboard() {
  const b = db.bookings;
  const count = s => b.filter(x => x.status === s).length;
  const revenue = b.filter(x => x.paid).reduce((t, x) => t + totals(x).total, 0);
  const active = b.filter(x => ['In Transit', 'Out for Delivery'].includes(x.status)).length;
  const max = Math.max(1, ...STATUSES.map(count));
  const recent = [...b].sort((x, y) => new Date(y.date) - new Date(x.date)).slice(0, 5);

  $('#view-dashboard').innerHTML = `
    <div class="page-head">
      <div><h2>Welcome back, ${esc(session?.name || 'User')} 👋</h2><p>Here is what is happening with your shipments today.</p></div>
      <div class="actions"><button class="btn btn-primary" data-act="newBooking"><i class="fa-solid fa-plus"></i> New Booking</button></div>
    </div>
    <div class="grid grid-4">
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-boxes-stacked"></i></div><div><div class="stat-label">Total Shipments</div><div class="stat-value">${b.length}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-truck-moving"></i></div><div><div class="stat-label">In Progress</div><div class="stat-value">${active}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-circle-check"></i></div><div><div class="stat-label">Delivered</div><div class="stat-value">${count('Delivered')}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-indian-rupee-sign"></i></div><div><div class="stat-label">Revenue (paid)</div><div class="stat-value">${money(revenue)}</div></div></div>
    </div>
    <div class="grid grid-2 mt">
      <div class="card">
        <h3>Shipments by Status</h3>
        <div class="bars">${STATUSES.map(s => `
          <div class="bar-row"><span>${s}</span><div class="bar-track"><div class="bar-fill" style="width:${(count(s) / max) * 100}%"></div></div><b>${count(s)}</b></div>`).join('')}
        </div>
      </div>
      <div class="card">
        <h3>Quick Overview</h3>
        <div class="bars">
          <div class="bar-row"><span>Customers</span><div class="bar-track"><div class="bar-fill" style="width:100%"></div></div><b>${db.customers.length}</b></div>
          <div class="bar-row"><span>Personnel</span><div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, db.personnel.length * 10)}%"></div></div><b>${db.personnel.length}</b></div>
          <div class="bar-row"><span>Routes</span><div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, db.routes.length * 10)}%"></div></div><b>${db.routes.length}</b></div>
          <div class="bar-row"><span>Unpaid invoices</span><div class="bar-track"><div class="bar-fill" style="width:${b.length ? (b.filter(x => !x.paid && x.status !== 'Cancelled').length / b.length) * 100 : 0}%"></div></div><b>${b.filter(x => !x.paid && x.status !== 'Cancelled').length}</b></div>
        </div>
      </div>
    </div>
    <h3 style="margin:22px 0 12px">Recent Bookings</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>Tracking No</th><th>Customer</th><th>Route</th><th>Amount</th><th>Status</th><th></th></tr></thead>
      <tbody>${recent.map(x => `
        <tr><td><b>${esc(x.tracking)}</b></td><td>${esc(customerName(x.customerId))}</td><td>${esc(x.from)} → ${esc(x.to)}</td><td>${money(x.amount)}</td><td>${badge(x.status)}</td>
        <td><button class="btn btn-ghost btn-sm" data-act="trackBooking" data-id="${x.id}"><i class="fa-solid fa-location-dot"></i> Track</button></td></tr>`).join('')}
      </tbody></table></div>`;
}

/* =====================================================
   BOOKINGS (CRUD)
   ===================================================== */
function renderBookings() {
  const q = bookingFilter.q.toLowerCase();
  const list = db.bookings.filter(b => {
    const hay = `${b.tracking} ${customerName(b.customerId)} ${b.receiver} ${b.from} ${b.to}`.toLowerCase();
    return (!q || hay.includes(q)) && (!bookingFilter.status || b.status === bookingFilter.status);
  }).sort((x, y) => new Date(y.date) - new Date(x.date));

  $('#view-bookings').innerHTML = `
    <div class="page-head">
      <div><h2>Bookings</h2><p>Create, edit, track and manage courier bookings.</p></div>
      <div class="actions"><button class="btn btn-primary" data-act="newBooking"><i class="fa-solid fa-plus"></i> New Booking</button></div>
    </div>
    <div class="toolbar">
      <input type="search" id="bkSearch" placeholder="Search tracking no, customer, city…" value="${esc(bookingFilter.q)}">
      <select id="bkStatus"><option value="">All statuses</option>${STATUSES.map(s => `<option${bookingFilter.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Tracking No</th><th>Customer</th><th>Receiver</th><th>Route</th><th>Service</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${list.length ? list.map(b => `
        <tr>
          <td><b>${esc(b.tracking)}</b><span class="sub">${new Date(b.date).toLocaleDateString('en-IN')}</span></td>
          <td>${esc(customerName(b.customerId))}</td>
          <td>${esc(b.receiver)}<span class="sub">${esc(b.receiverPhone)}</span></td>
          <td>${esc(b.from)} → ${esc(b.to)}<span class="sub">${b.weight} kg · ${esc(personName(b.personnelId))}</span></td>
          <td>${esc(b.service)}</td>
          <td>${money(b.amount)}</td>
          <td>${badge(b.status)}</td>
          <td><div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-act="trackBooking" data-id="${b.id}" title="Track"><i class="fa-solid fa-location-dot"></i></button>
            <button class="btn btn-ghost btn-sm" data-act="statusBooking" data-id="${b.id}" title="Update status"><i class="fa-solid fa-arrows-rotate"></i></button>
            <button class="btn btn-ghost btn-sm" data-act="editBooking" data-id="${b.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-danger btn-sm" data-act="deleteBooking" data-id="${b.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div></td>
        </tr>`).join('') : `<tr><td colspan="8"><div class="empty"><i class="fa-solid fa-box-open"></i>No bookings found.</div></td></tr>`}
      </tbody></table></div>`;

  $('#bkSearch').addEventListener('input', e => { bookingFilter.q = e.target.value; const pos = e.target.selectionStart; renderBookings(); const el = $('#bkSearch'); el.focus(); el.setSelectionRange(pos, pos); });
  $('#bkStatus').addEventListener('change', e => { bookingFilter.status = e.target.value; renderBookings(); });
}

function bookingForm(b = null) {
  if (!db.customers.length) { toast('Add a customer first', 'error'); return showView('customers'); }
  const body = formGrid([
    { name: 'customerId', label: 'Customer (sender)', options: db.customers.map(c => [c.id, c.name]), value: b?.customerId, required: true, full: true },
    { name: 'receiver', label: 'Receiver name', value: b?.receiver, required: true },
    { name: 'receiverPhone', label: 'Receiver phone', type: 'tel', value: b?.receiverPhone, required: true },
    { name: 'from', label: 'Pickup city', value: b?.from, required: true },
    { name: 'to', label: 'Delivery city', value: b?.to, required: true },
    { name: 'weight', label: 'Weight (kg)', type: 'number', min: 0.1, step: '0.1', value: b?.weight ?? 1, required: true },
    { name: 'service', label: 'Service', options: Object.keys(SERVICES), value: b?.service || 'Standard' },
    { name: 'personnelId', label: 'Assign delivery person', options: [['', '— Unassigned —'], ...db.personnel.map(p => [p.id, p.name])], value: b?.personnelId || '', full: true },
    { name: 'notes', label: 'Notes', type: 'textarea', value: b?.notes, full: true }
  ]) + `<p class="muted" style="margin-top:12px;font-size:13px">Price = (₹50 + ₹20/kg) × service multiplier (Standard 1×, Express 1.5×, Same Day 2×). GST 18% added on invoice.</p>`;

  openModal(b ? 'Edit Booking ' + b.tracking : 'New Booking', body, {
    submitLabel: b ? 'Update Booking' : 'Create Booking',
    onSubmit: d => {
      if (Number(d.weight) <= 0) { toast('Weight must be greater than 0', 'error'); return false; }
      if (!/^[0-9+\-\s]{7,15}$/.test(d.receiverPhone)) { toast('Enter a valid phone number', 'error'); return false; }
      const amount = calcPrice(d.weight, d.service);
      if (b) {
        Object.assign(b, { ...d, weight: Number(d.weight), personnelId: d.personnelId || null, amount });
        toast('Booking updated', 'success');
      } else {
        let tracking;
        do { tracking = 'CP' + Math.floor(10000000 + Math.random() * 89999999); } while (db.bookings.some(x => x.tracking === tracking));
        db.bookings.push({
          id: uid('b'), tracking, ...d, weight: Number(d.weight), personnelId: d.personnelId || null, amount,
          status: 'Pending', date: new Date().toISOString(), paid: false, rating: 0,
          history: [{ status: 'Pending', time: new Date().toISOString(), note: 'Booking created' }]
        });
        toast('Booking created. Tracking no: ' + tracking, 'success');
      }
      save(); refresh();
    }
  });
}

function statusForm(b) {
  const body = `<p style="margin-bottom:14px">Tracking: <b>${esc(b.tracking)}</b> · Current: ${badge(b.status)}</p>` + formGrid([
    { name: 'status', label: 'New status', options: STATUSES, value: b.status, full: true },
    { name: 'note', label: 'Note / location (optional)', placeholder: 'e.g. Arrived at Bengaluru hub', full: true },
    { name: 'receivedBy', label: 'Received by (delivery proof, when Delivered)', placeholder: 'Name of person who signed', full: true }
  ]);
  openModal('Update Shipment Status', body, {
    submitLabel: 'Update',
    onSubmit: d => {
      let note = d.note || 'Status updated';
      if (d.status === 'Delivered' && d.receivedBy) note += ` (received by ${d.receivedBy})`;
      if (d.status !== b.status || d.note) {
        b.status = d.status;
        b.history.push({ status: d.status, time: new Date().toISOString(), note });
        save(); refresh();
        toast(`SMS/Email sent to ${b.receiver}: "${b.tracking} is now ${d.status}" (simulated)`, 'success');
      }
    }
  });
}

/* =====================================================
   TRACKING
   ===================================================== */
function renderTracking() {
  const b = lastTracked ? db.bookings.find(x => x.tracking.toLowerCase() === lastTracked.toLowerCase()) : null;
  let result = '';
  if (lastTracked && !b) {
    result = `<div class="card empty"><i class="fa-solid fa-circle-question"></i>No shipment found for <b>${esc(lastTracked)}</b>. Check the number and try again.</div>`;
  } else if (b) {
    const idx = FLOW.indexOf(b.status);
    const cancelled = b.status === 'Cancelled';
    result = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:center">
          <h3 style="margin:0">${esc(b.tracking)}</h3>${badge(b.status)}
        </div>
        ${cancelled ? `<p class="muted" style="margin-top:14px"><i class="fa-solid fa-ban" style="color:var(--c-cancelled)"></i> This booking was cancelled.</p>` : `
        <div class="progress">${FLOW.map((s, i) => `
          <div class="step ${i <= idx ? 'done' : ''}"><div class="dot"><i class="fa-solid ${['fa-clipboard-list', 'fa-truck', 'fa-location-dot', 'fa-check'][i]}"></i></div>${s}</div>`).join('')}
        </div>`}
      </div>
      <div class="grid grid-2 mt">
        <div class="card">
          <h3>Shipment Details</h3>
          <dl class="detail-list">
            <div><dt>Sender</dt><dd>${esc(customerName(b.customerId))}</dd></div>
            <div><dt>Receiver</dt><dd>${esc(b.receiver)}</dd></div>
            <div><dt>From</dt><dd>${esc(b.from)}</dd></div>
            <div><dt>To</dt><dd>${esc(b.to)}</dd></div>
            <div><dt>Weight</dt><dd>${b.weight} kg</dd></div>
            <div><dt>Service</dt><dd>${esc(b.service)}</dd></div>
            <div><dt>Delivery person</dt><dd>${esc(personName(b.personnelId))}</dd></div>
            <div><dt>Booked on</dt><dd>${fmtDate(b.date)}</dd></div>
          </dl>
          ${b.status === 'Delivered' ? `
            <div class="rate" style="margin-top:16px"><dt class="muted" style="font-size:12px;font-weight:600">RATE THIS DELIVERY</dt>
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= b.rating ? 'on' : ''}" data-act="rate" data-id="${b.id}" data-n="${n}" aria-label="${n} star">★</button>`).join('')}</div>` : ''}
        </div>
        <div class="card">
          <h3>Tracking History</h3>
          <ul class="timeline">${[...b.history].reverse().map(h => `
            <li><b>${esc(h.status)}</b> ${h.note ? `<span class="muted">· ${esc(h.note)}</span>` : ''}<small>${fmtDate(h.time)}</small></li>`).join('')}
          </ul>
        </div>
      </div>`;
  }
  $('#view-tracking').innerHTML = `
    <div class="page-head"><div><h2>Track a Shipment</h2><p>Enter a tracking number to see live status updates.</p></div></div>
    <form class="track-form" id="trackForm">
      <input type="text" id="trackInput" placeholder="e.g. CP10001001" value="${esc(lastTracked)}" required>
      <button class="btn btn-primary" type="submit"><i class="fa-solid fa-magnifying-glass"></i> Track</button>
    </form>${result}`;
  $('#trackForm').addEventListener('submit', e => {
    e.preventDefault();
    lastTracked = $('#trackInput').value.trim();
    renderTracking();
  });
}
function goTrack(num) {
  lastTracked = String(num).trim();
  showView('tracking');
}

/* =====================================================
   DELIVERY PERSONNEL
   ===================================================== */
function renderPersonnel() {
  const activeCount = id => db.bookings.filter(b => b.personnelId === id && ['Pending', 'In Transit', 'Out for Delivery'].includes(b.status)).length;
  const ratingOf = id => {
    const r = db.bookings.filter(b => b.personnelId === id && b.rating > 0);
    return r.length ? r.reduce((t, b) => t + b.rating, 0) / r.length : 0;
  };
  const cls = s => s === 'Available' ? 's-available' : s === 'On Delivery' ? 's-busy' : 's-off';
  $('#view-personnel').innerHTML = `
    <div class="page-head">
      <div><h2>Delivery Personnel</h2><p>Manage couriers and assign deliveries.</p></div>
      <div class="actions"><button class="btn btn-primary" data-act="newPerson"><i class="fa-solid fa-plus"></i> Add Personnel</button></div>
    </div>
    <div class="grid grid-3">${db.personnel.length ? db.personnel.map(p => {
      const r = ratingOf(p.id);
      return `<div class="card person">
        <div class="person-head"><div class="avatar">${esc(initials(p.name))}</div><div><b>${esc(p.name)}</b><br><span class="badge ${cls(p.status)}">${esc(p.status)}</span></div></div>
        <div class="person-meta">
          <span><i class="fa-solid fa-phone"></i>${esc(p.phone)}</span>
          <span><i class="fa-solid fa-motorcycle"></i>${esc(p.vehicle)}</span>
          <span><i class="fa-solid fa-box"></i>${activeCount(p.id)} active deliveries</span>
          <span><i class="fa-solid fa-star"></i>${r ? `<span class="stars">${stars(r)}</span> ${r.toFixed(1)}` : 'No ratings yet'}</span>
        </div>
        <div class="row-actions">
          <button class="btn btn-ghost btn-sm" data-act="editPerson" data-id="${p.id}"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="btn btn-danger btn-sm" data-act="deletePerson" data-id="${p.id}"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>`;
    }).join('') : `<div class="card empty" style="grid-column:1/-1"><i class="fa-solid fa-user-tie"></i>No personnel yet.</div>`}
    </div>`;
}
function personForm(p = null) {
  openModal(p ? 'Edit Personnel' : 'Add Delivery Personnel', formGrid([
    { name: 'name', label: 'Full name', value: p?.name, required: true },
    { name: 'phone', label: 'Phone', type: 'tel', value: p?.phone, required: true },
    { name: 'vehicle', label: 'Vehicle', value: p?.vehicle, placeholder: 'Bike - TN01 AB 1234', required: true },
    { name: 'status', label: 'Status', options: PERSON_STATUS, value: p?.status || 'Available' }
  ]), {
    onSubmit: d => {
      if (!/^[0-9+\-\s]{7,15}$/.test(d.phone)) { toast('Enter a valid phone number', 'error'); return false; }
      if (p) Object.assign(p, d); else db.personnel.push({ id: uid('p'), ...d });
      save(); refresh(); toast('Personnel saved', 'success');
    }
  });
}

/* =====================================================
   ROUTES
   ===================================================== */
function renderRoutes() {
  $('#view-routes').innerHTML = `
    <div class="page-head">
      <div><h2>Route Management</h2><p>Plan and optimize delivery routes.</p></div>
      <div class="actions">
        <button class="btn btn-outline" data-act="optimizeRoutes"><i class="fa-solid fa-wand-magic-sparkles"></i> Optimize (shortest first)</button>
        <button class="btn btn-primary" data-act="newRoute"><i class="fa-solid fa-plus"></i> Add Route</button>
      </div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>#</th><th>Route</th><th>From → To</th><th>Distance</th><th>Est. Time</th><th>Assigned To</th><th>Actions</th></tr></thead>
      <tbody>${db.routes.length ? db.routes.map((r, i) => `
        <tr><td>${i + 1}</td><td><b>${esc(r.name)}</b></td><td>${esc(r.from)} → ${esc(r.to)}</td><td>${r.distance} km</td>
        <td>${(r.distance / 40).toFixed(1)} hrs</td><td>${esc(personName(r.personnelId))}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-sm" data-act="editRoute" data-id="${r.id}"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm" data-act="deleteRoute" data-id="${r.id}"><i class="fa-solid fa-trash"></i></button>
        </div></td></tr>`).join('') : `<tr><td colspan="7"><div class="empty"><i class="fa-solid fa-route"></i>No routes yet.</div></td></tr>`}
      </tbody></table></div>
    <p class="muted" style="margin-top:10px;font-size:13px">Estimated time assumes an average speed of 40 km/h.</p>`;
}
function routeForm(r = null) {
  openModal(r ? 'Edit Route' : 'Add Route', formGrid([
    { name: 'name', label: 'Route name', value: r?.name, required: true, full: true },
    { name: 'from', label: 'From', value: r?.from, required: true },
    { name: 'to', label: 'To', value: r?.to, required: true },
    { name: 'distance', label: 'Distance (km)', type: 'number', min: 1, value: r?.distance, required: true },
    { name: 'personnelId', label: 'Assigned person', options: [['', '— Unassigned —'], ...db.personnel.map(p => [p.id, p.name])], value: r?.personnelId || '' }
  ]), {
    onSubmit: d => {
      if (Number(d.distance) <= 0) { toast('Distance must be greater than 0', 'error'); return false; }
      const rec = { ...d, distance: Number(d.distance), personnelId: d.personnelId || null };
      if (r) Object.assign(r, rec); else db.routes.push({ id: uid('r'), ...rec });
      save(); refresh(); toast('Route saved', 'success');
    }
  });
}

/* =====================================================
   BILLING & INVOICING
   ===================================================== */
function renderBilling() {
  const billable = db.bookings.filter(b => b.status !== 'Cancelled');
  const billed = billable.reduce((t, b) => t + totals(b).total, 0);
  const paid = billable.filter(b => b.paid).reduce((t, b) => t + totals(b).total, 0);
  $('#view-billing').innerHTML = `
    <div class="page-head"><div><h2>Billing &amp; Invoicing</h2><p>Generate invoices and track payments (GST 18%).</p></div></div>
    <div class="grid grid-3">
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-file-invoice"></i></div><div><div class="stat-label">Total Billed</div><div class="stat-value">${money(billed)}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-wallet"></i></div><div><div class="stat-label">Collected</div><div class="stat-value">${money(paid)}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-hourglass-half"></i></div><div><div class="stat-label">Outstanding</div><div class="stat-value">${money(billed - paid)}</div></div></div>
    </div>
    <div class="table-wrap mt"><table>
      <thead><tr><th>Invoice</th><th>Tracking</th><th>Customer</th><th>Subtotal</th><th>GST</th><th>Total</th><th>Payment</th><th>Actions</th></tr></thead>
      <tbody>${billable.length ? billable.map(b => { const t = totals(b); return `
        <tr><td><b>${invoiceNo(b)}</b></td><td>${esc(b.tracking)}</td><td>${esc(customerName(b.customerId))}</td>
        <td>${money(t.sub)}</td><td>${money(t.gst)}</td><td><b>${money(t.total)}</b></td>
        <td><span class="badge ${b.paid ? 's-paid' : 's-unpaid'}">${b.paid ? 'Paid' : 'Unpaid'}</span></td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-sm" data-act="viewInvoice" data-id="${b.id}"><i class="fa-solid fa-eye"></i> View</button>
          ${b.paid ? '' : `<button class="btn btn-primary btn-sm" data-act="payNow" data-id="${b.id}"><i class="fa-solid fa-credit-card"></i> Pay</button>`}
        </div></td></tr>`; }).join('') : `<tr><td colspan="8"><div class="empty"><i class="fa-solid fa-file-invoice"></i>No invoices yet.</div></td></tr>`}
      </tbody></table></div>`;
}
function viewInvoice(b) {
  const t = totals(b);
  const c = customerById(b.customerId);
  const body = `<div class="invoice">
    <div class="inv-top">
      <div><h2>CourierPro</h2><p class="muted">Courier Management System</p></div>
      <div style="text-align:right"><b>${invoiceNo(b)}</b><br><span class="muted">${fmtDate(b.date)}</span><br><span class="badge ${b.paid ? 's-paid' : 's-unpaid'}">${b.paid ? 'Paid' : 'Unpaid'}</span></div>
    </div>
    <div class="inv-top">
      <div><span class="muted">Billed to</span><br><b>${esc(c?.name)}</b><br>${esc(c?.address)}<br>${esc(c?.email)}</div>
      <div style="text-align:right"><span class="muted">Shipment</span><br><b>${esc(b.tracking)}</b><br>${esc(b.from)} → ${esc(b.to)}<br>Receiver: ${esc(b.receiver)}</div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Description</th><th>Weight</th><th>Amount</th></tr></thead>
      <tbody><tr><td>${esc(b.service)} delivery</td><td>${b.weight} kg</td><td>${money(t.sub)}</td></tr></tbody>
    </table></div>
    <div class="totals">
      <div><span>Subtotal</span><span>${money(t.sub)}</span></div>
      <div><span>GST (18%)</span><span>${money(t.gst)}</span></div>
      <div class="grand"><span>Total</span><span>${money(t.total)}</span></div>
    </div>
  </div>`;
  openModal('Invoice ' + invoiceNo(b), body, {
    footer: `<button type="button" class="btn btn-outline" data-act="closeModal">Close</button><button type="button" class="btn btn-primary" data-act="print"><i class="fa-solid fa-print"></i> Print / Save PDF</button>`
  });
}
function payNow(b) {
  openModal('Pay Invoice ' + invoiceNo(b), `
    <p style="margin-bottom:14px">Amount due: <b style="color:var(--rose);font-size:20px">${money(totals(b).total)}</b></p>
    ${formGrid([
      { name: 'method', label: 'Payment method', options: ['UPI', 'Credit / Debit Card', 'Net Banking', 'Cash'], full: true }
    ])}
    <p class="muted" style="margin-top:12px;font-size:13px">This is a payment gateway simulation. No real payment is made.</p>`, {
    submitLabel: 'Pay now', small: true,
    onSubmit: d => {
      toast('Processing payment…');
      setTimeout(() => {
        b.paid = true; b.paidVia = d.method; b.paidOn = new Date().toISOString();
        save(); if (currentView === 'billing') refresh();
        toast(`Payment received via ${d.method}`, 'success');
      }, 900);
    }
  });
}

/* =====================================================
   CUSTOMERS
   ===================================================== */
function renderCustomers() {
  $('#view-customers').innerHTML = `
    <div class="page-head">
      <div><h2>Customers</h2><p>Manage customer profiles and delivery history.</p></div>
      <div class="actions"><button class="btn btn-primary" data-act="newCustomer"><i class="fa-solid fa-plus"></i> Add Customer</button></div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Bookings</th><th>Actions</th></tr></thead>
      <tbody>${db.customers.length ? db.customers.map(c => `
        <tr><td><b>${esc(c.name)}</b></td><td>${esc(c.phone)}</td><td>${esc(c.email)}</td><td>${esc(c.address)}</td>
        <td>${db.bookings.filter(b => b.customerId === c.id).length}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-sm" data-act="historyCustomer" data-id="${c.id}" title="History"><i class="fa-solid fa-clock-rotate-left"></i></button>
          <button class="btn btn-ghost btn-sm" data-act="editCustomer" data-id="${c.id}"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm" data-act="deleteCustomer" data-id="${c.id}"><i class="fa-solid fa-trash"></i></button>
        </div></td></tr>`).join('') : `<tr><td colspan="6"><div class="empty"><i class="fa-solid fa-users"></i>No customers yet.</div></td></tr>`}
      </tbody></table></div>`;
}
function customerForm(c = null) {
  openModal(c ? 'Edit Customer' : 'Add Customer', formGrid([
    { name: 'name', label: 'Full name', value: c?.name, required: true },
    { name: 'phone', label: 'Phone', type: 'tel', value: c?.phone, required: true },
    { name: 'email', label: 'Email', type: 'email', value: c?.email, required: true, full: true },
    { name: 'address', label: 'Address', type: 'textarea', value: c?.address, required: true, full: true }
  ]), {
    onSubmit: d => {
      if (!validEmail(d.email)) { toast('Enter a valid email', 'error'); return false; }
      if (!/^[0-9+\-\s]{7,15}$/.test(d.phone)) { toast('Enter a valid phone number', 'error'); return false; }
      if (c) Object.assign(c, d); else db.customers.push({ id: uid('c'), ...d });
      save(); refresh(); toast('Customer saved', 'success');
    }
  });
}
function customerHistory(c) {
  const list = db.bookings.filter(b => b.customerId === c.id).sort((x, y) => new Date(y.date) - new Date(x.date));
  openModal('Delivery history: ' + c.name, list.length ? `<div class="table-wrap"><table>
    <thead><tr><th>Tracking</th><th>Route</th><th>Amount</th><th>Status</th></tr></thead>
    <tbody>${list.map(b => `<tr><td><b>${esc(b.tracking)}</b></td><td>${esc(b.from)} → ${esc(b.to)}</td><td>${money(b.amount)}</td><td>${badge(b.status)}</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="empty"><i class="fa-solid fa-box-open"></i>No bookings for this customer yet.</div>`);
}

/* =====================================================
   REPORTS
   ===================================================== */
function renderReports() {
  const b = db.bookings;
  const valid = b.filter(x => x.status !== 'Cancelled');
  const rev = valid.filter(x => x.paid).reduce((t, x) => t + totals(x).total, 0);
  const pending = valid.filter(x => !x.paid).reduce((t, x) => t + totals(x).total, 0);
  const delivered = b.filter(x => x.status === 'Delivered').length;
  const rate = b.length ? Math.round((delivered / b.length) * 100) : 0;
  const bySvc = Object.keys(SERVICES).map(s => ({ s, n: valid.filter(x => x.service === s).length, r: valid.filter(x => x.service === s).reduce((t, x) => t + x.amount, 0) }));
  const maxSvc = Math.max(1, ...bySvc.map(x => x.r));
  const perf = db.personnel.map(p => {
    const mine = b.filter(x => x.personnelId === p.id);
    const rated = mine.filter(x => x.rating > 0);
    return { name: p.name, total: mine.length, done: mine.filter(x => x.status === 'Delivered').length, rating: rated.length ? rated.reduce((t, x) => t + x.rating, 0) / rated.length : 0 };
  });
  const topCust = db.customers.map(c => ({ name: c.name, n: b.filter(x => x.customerId === c.id).length, r: valid.filter(x => x.customerId === c.id).reduce((t, x) => t + x.amount, 0) }))
    .sort((x, y) => y.r - x.r).slice(0, 5);

  $('#view-reports').innerHTML = `
    <div class="page-head">
      <div><h2>Reports &amp; Analytics</h2><p>Courier, revenue and performance summaries.</p></div>
      <div class="actions no-print">
        <button class="btn btn-outline" data-act="exportBookings"><i class="fa-solid fa-file-csv"></i> Bookings CSV</button>
        <button class="btn btn-outline" data-act="exportRevenue"><i class="fa-solid fa-file-csv"></i> Revenue CSV</button>
        <button class="btn btn-primary" data-act="print"><i class="fa-solid fa-print"></i> Print / PDF</button>
      </div>
    </div>
    <div class="grid grid-4">
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-boxes-stacked"></i></div><div><div class="stat-label">Total Bookings</div><div class="stat-value">${b.length}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-percent"></i></div><div><div class="stat-label">Delivery Rate</div><div class="stat-value">${rate}%</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-indian-rupee-sign"></i></div><div><div class="stat-label">Revenue Collected</div><div class="stat-value">${money(rev)}</div></div></div>
      <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-clock"></i></div><div><div class="stat-label">Pending Payments</div><div class="stat-value">${money(pending)}</div></div></div>
    </div>
    <div class="grid grid-2 mt">
      <div class="card"><h3>Revenue by Service (before GST)</h3><div class="bars">${bySvc.map(x => `
        <div class="bar-row"><span>${x.s}</span><div class="bar-track"><div class="bar-fill" style="width:${(x.r / maxSvc) * 100}%"></div></div><b title="${x.n} bookings">${x.n}</b></div>`).join('')}
        </div>
        <p class="muted" style="font-size:12.5px;margin-top:10px">${bySvc.map(x => `${x.s}: ${money(x.r)}`).join(' · ')}</p>
      </div>
      <div class="card"><h3>Top Customers</h3>
        ${topCust.length ? `<table style="min-width:0"><tbody>${topCust.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${c.n} bookings</td><td style="text-align:right">${money(c.r)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No data.</p>'}
      </div>
    </div>
    <h3 style="margin:22px 0 12px">Delivery Personnel Performance</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Assigned</th><th>Delivered</th><th>Avg. Rating</th></tr></thead>
      <tbody>${perf.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${p.total}</td><td>${p.done}</td><td>${p.rating ? `<span class="stars">${stars(p.rating)}</span> ${p.rating.toFixed(1)}` : '—'}</td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">No personnel.</div></td></tr>'}</tbody>
    </table></div>`;
}

/* =====================================================
   GLOBAL EVENT DELEGATION
   ===================================================== */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  const A = {
    authTab() {
      $$('.tab').forEach(t => t.classList.toggle('active', t === el));
      $('#loginForm').classList.toggle('hidden', el.dataset.tab !== 'login');
      $('#registerForm').classList.toggle('hidden', el.dataset.tab !== 'register');
    },
    logout, closeModal, closeSidebar,
    toggleSidebar() { $('#sidebar').classList.contains('open') ? closeSidebar() : openSidebar(); },
    toggleDark() { applyDark(!document.body.classList.contains('dark')); },
    print() { window.print(); },

    newBooking() { bookingForm(); },
    editBooking() { bookingForm(bookingById(id)); },
    statusBooking() { statusForm(bookingById(id)); },
    deleteBooking() {
      const b = bookingById(id);
      if (confirm(`Delete booking ${b.tracking}? This cannot be undone.`)) {
        db.bookings = db.bookings.filter(x => x.id !== id); save(); refresh(); toast('Booking deleted');
      }
    },
    trackBooking() { goTrack(bookingById(id).tracking); },
    rate() { const b = bookingById(id); b.rating = Number(el.dataset.n); save(); renderTracking(); toast('Thanks for your rating!', 'success'); },

    newPerson() { personForm(); },
    editPerson() { personForm(personById(id)); },
    deletePerson() {
      const p = personById(id);
      if (confirm(`Remove ${p.name}? Their deliveries will become unassigned.`)) {
        db.personnel = db.personnel.filter(x => x.id !== id);
        db.bookings.forEach(b => { if (b.personnelId === id) b.personnelId = null; });
        db.routes.forEach(r => { if (r.personnelId === id) r.personnelId = null; });
        save(); refresh(); toast('Personnel removed');
      }
    },

    newRoute() { routeForm(); },
    editRoute() { routeForm(db.routes.find(r => r.id === id)); },
    deleteRoute() {
      if (confirm('Delete this route?')) { db.routes = db.routes.filter(r => r.id !== id); save(); refresh(); toast('Route deleted'); }
    },
    optimizeRoutes() { db.routes.sort((a, b) => a.distance - b.distance); save(); refresh(); toast('Routes sorted by shortest distance', 'success'); },

    viewInvoice() { viewInvoice(bookingById(id)); },
    payNow() { payNow(bookingById(id)); },

    newCustomer() { customerForm(); },
    editCustomer() { customerForm(customerById(id)); },
    historyCustomer() { customerHistory(customerById(id)); },
    deleteCustomer() {
      const c = customerById(id);
      if (db.bookings.some(b => b.customerId === id)) return toast('Cannot delete: this customer has bookings', 'error');
      if (confirm(`Delete customer ${c.name}?`)) { db.customers = db.customers.filter(x => x.id !== id); save(); refresh(); toast('Customer deleted'); }
    },

    exportBookings() {
      downloadCSV('courierpro-bookings.csv', [
        ['Tracking', 'Customer', 'Receiver', 'From', 'To', 'Weight (kg)', 'Service', 'Amount', 'Status', 'Delivery Person', 'Paid', 'Date'],
        ...db.bookings.map(b => [b.tracking, customerName(b.customerId), b.receiver, b.from, b.to, b.weight, b.service, b.amount, b.status, personName(b.personnelId), b.paid ? 'Yes' : 'No', new Date(b.date).toLocaleDateString('en-IN')])
      ]);
    },
    exportRevenue() {
      downloadCSV('courierpro-revenue.csv', [
        ['Invoice', 'Tracking', 'Customer', 'Subtotal', 'GST', 'Total', 'Payment'],
        ...db.bookings.filter(b => b.status !== 'Cancelled').map(b => { const t = totals(b); return [invoiceNo(b), b.tracking, customerName(b.customerId), t.sub, t.gst, t.total, b.paid ? 'Paid' : 'Unpaid']; })
      ]);
    }
  };
  if (A[act]) A[act]();
});

// Sidebar navigation
$('#nav').addEventListener('click', e => {
  const a = e.target.closest('a[data-view]');
  if (!a) return;
  e.preventDefault();
  showView(a.dataset.view);
});
// Top-bar quick tracking
$('#quickTrack').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#quickTrackInput').value.trim();
  if (v) { goTrack(v); $('#quickTrackInput').value = ''; }
});
// Close modal on backdrop click / Escape
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeSidebar(); } });
window.addEventListener('hashchange', () => { if (session) showView(location.hash.replace('#', '')); });
window.addEventListener('resize', () => { if (window.innerWidth > 860) closeSidebar(); });

/* ---------- Dark mode ---------- */
function applyDark(on) {
  document.body.classList.toggle('dark', on);
  $('#darkBtn').innerHTML = `<i class="fa-solid ${on ? 'fa-sun' : 'fa-moon'}"></i>`;
  store.set(DARK_KEY, on);
}

/* ---------- Init ---------- */
(function init() {
  getUsers();
  applyDark(!!store.get(DARK_KEY, false));
  if (!store.get(DB_KEY, null)) save();
  if (session) startApp();
})();
