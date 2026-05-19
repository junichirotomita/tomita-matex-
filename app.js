const CUSTOMER_KEY = 'tomita_customers';
const CONTRACT_KEY = 'tomita_contracts';

// ========== ユーティリティ ==========

function getCustomers() {
  return JSON.parse(localStorage.getItem(CUSTOMER_KEY) || '[]');
}

function saveCustomers(data) {
  localStorage.setItem(CUSTOMER_KEY, JSON.stringify(data));
}

function getContracts() {
  return JSON.parse(localStorage.getItem(CONTRACT_KEY) || '[]');
}

function saveContracts(data) {
  localStorage.setItem(CONTRACT_KEY, JSON.stringify(data));
}

function esc(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function daysDiff(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  return Math.floor((target - today) / (1000 * 60 * 60 * 24));
}

function statusBadge(endDate, renewalDate) {
  const checkDate = renewalDate || endDate;
  if (!checkDate) return '<span class="badge badge-ok">-</span>';
  const diff = daysDiff(checkDate);
  if (diff < 0)  return `<span class="badge badge-danger">期限切れ</span>`;
  if (diff <= 30) return `<span class="badge badge-warning">あと${diff}日</span>`;
  return `<span class="badge badge-ok">正常</span>`;
}

// ========== タブ切り替え ==========

function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-customers').style.display = 'none';
  document.getElementById('tab-contracts').style.display = 'none';

  if (tab === 'customers') {
    document.querySelectorAll('.tab')[0].classList.add('active');
    document.getElementById('tab-customers').style.display = 'block';
    renderCustomers();
  } else {
    document.querySelectorAll('.tab')[1].classList.add('active');
    document.getElementById('tab-contracts').style.display = 'block';
    renderContracts();
  }
}

// ========== 顧客管理 ==========

function renderCustomers() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const customers = getCustomers().filter(c =>
    c.company.toLowerCase().includes(query) ||
    c.contact.toLowerCase().includes(query)
  );
  const tbody = document.getElementById('customerTableBody');
  const empty = document.getElementById('emptyCustomers');
  tbody.innerHTML = '';

  if (customers.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  customers.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(c.company)}</td>
      <td>${esc(c.contact)}</td>
      <td>${esc(c.phone)}</td>
      <td>${esc(c.email)}</td>
      <td>${esc(c.notes)}</td>
      <td>
        <button class="btn-edit" onclick="openCustomerModal('${c.id}')">編集</button>
        <button class="btn-delete" onclick="deleteCustomer('${c.id}')">削除</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function openCustomerModal(id) {
  document.getElementById('customerModal').classList.remove('hidden');
  document.getElementById('customerForm').reset();
  document.getElementById('editCustomerId').value = '';

  if (id) {
    const c = getCustomers().find(c => c.id === id);
    if (!c) return;
    document.getElementById('customerModalTitle').textContent = '顧客編集';
    document.getElementById('editCustomerId').value = c.id;
    document.getElementById('company').value = c.company;
    document.getElementById('contact').value = c.contact;
    document.getElementById('phone').value = c.phone;
    document.getElementById('email').value = c.email;
    document.getElementById('notes').value = c.notes;
  } else {
    document.getElementById('customerModalTitle').textContent = '顧客登録';
  }
}

function closeCustomerModal() {
  document.getElementById('customerModal').classList.add('hidden');
}

function saveCustomer(event) {
  event.preventDefault();
  const customers = getCustomers();
  const editId = document.getElementById('editCustomerId').value;
  const data = {
    company: document.getElementById('company').value.trim(),
    contact: document.getElementById('contact').value.trim(),
    phone:   document.getElementById('phone').value.trim(),
    email:   document.getElementById('email').value.trim(),
    notes:   document.getElementById('notes').value.trim(),
  };
  if (editId) {
    const i = customers.findIndex(c => c.id === editId);
    if (i !== -1) customers[i] = { ...customers[i], ...data };
  } else {
    data.id = Date.now().toString();
    customers.push(data);
  }
  saveCustomers(customers);
  closeCustomerModal();
  renderCustomers();
}

function deleteCustomer(id) {
  if (!confirm('この顧客を削除しますか？')) return;
  saveCustomers(getCustomers().filter(c => c.id !== id));
  renderCustomers();
}

document.getElementById('customerModal').addEventListener('click', function(e) {
  if (e.target === this) closeCustomerModal();
});

// ========== 契約管理 ==========

function renderContracts() {
  const query = document.getElementById('contractSearchInput').value.toLowerCase();
  const customers = getCustomers();
  const contracts = getContracts().filter(c => {
    const customer = customers.find(cu => cu.id === c.customerId);
    const companyName = customer ? customer.company.toLowerCase() : '';
    return companyName.includes(query) || c.contractName.toLowerCase().includes(query);
  });

  const tbody = document.getElementById('contractTableBody');
  const empty = document.getElementById('emptyContracts');
  tbody.innerHTML = '';

  // アラートバナー
  const alerts = getContracts().filter(c => {
    const checkDate = c.renewalDate || c.endDate;
    if (!checkDate) return false;
    return daysDiff(checkDate) <= 30;
  });
  const banner = document.getElementById('alertBanner');
  if (alerts.length > 0) {
    banner.style.display = 'block';
    banner.innerHTML = `⚠️ 更新期限が近い契約が <strong>${alerts.length}件</strong> あります。確認してください。`;
  } else {
    banner.style.display = 'none';
  }

  if (contracts.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  contracts.forEach(c => {
    const customer = customers.find(cu => cu.id === c.customerId);
    const companyName = customer ? customer.company : '（不明）';
    const imageBtn = c.imageData
      ? `<button class="btn-image" onclick="openImageModal('${c.id}')">表示</button>`
      : '—';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(companyName)}</td>
      <td>${esc(c.contractName)}</td>
      <td>${esc(c.startDate)}</td>
      <td>${esc(c.endDate)}</td>
      <td>${esc(c.renewalDate) || '—'}</td>
      <td>${statusBadge(c.endDate, c.renewalDate)}</td>
      <td>${imageBtn}</td>
      <td>
        <button class="btn-edit" onclick="openContractModal('${c.id}')">編集</button>
        <button class="btn-delete" onclick="deleteContract('${c.id}')">削除</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function openContractModal(id) {
  document.getElementById('contractModal').classList.remove('hidden');
  document.getElementById('contractForm').reset();
  document.getElementById('editContractId').value = '';
  document.getElementById('imagePreview').innerHTML = '';

  // 顧客ドロップダウンを更新
  const select = document.getElementById('contractCustomer');
  select.innerHTML = '<option value="">顧客を選択してください</option>';
  getCustomers().forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.company;
    select.appendChild(opt);
  });

  if (id) {
    const c = getContracts().find(c => c.id === id);
    if (!c) return;
    document.getElementById('contractModalTitle').textContent = '契約編集';
    document.getElementById('editContractId').value = c.id;
    document.getElementById('contractCustomer').value = c.customerId;
    document.getElementById('contractName').value = c.contractName;
    document.getElementById('startDate').value = c.startDate;
    document.getElementById('endDate').value = c.endDate;
    document.getElementById('renewalDate').value = c.renewalDate || '';
    document.getElementById('contractNotes').value = c.notes || '';
    if (c.imageData) {
      document.getElementById('imagePreview').innerHTML =
        `<img src="${c.imageData}" alt="契約書プレビュー">`;
    }
  } else {
    document.getElementById('contractModalTitle').textContent = '契約登録';
  }
}

function closeContractModal() {
  document.getElementById('contractModal').classList.add('hidden');
}

function saveContract(event) {
  event.preventDefault();
  const contracts = getContracts();
  const editId = document.getElementById('editContractId').value;

  const file = document.getElementById('contractImage').files[0];
  const existing = editId ? contracts.find(c => c.id === editId) : null;

  const saveData = (imageData) => {
    const data = {
      customerId:   document.getElementById('contractCustomer').value,
      contractName: document.getElementById('contractName').value.trim(),
      startDate:    document.getElementById('startDate').value,
      endDate:      document.getElementById('endDate').value,
      renewalDate:  document.getElementById('renewalDate').value,
      notes:        document.getElementById('contractNotes').value.trim(),
      imageData:    imageData,
    };
    if (editId) {
      const i = contracts.findIndex(c => c.id === editId);
      if (i !== -1) contracts[i] = { ...contracts[i], ...data };
    } else {
      data.id = Date.now().toString();
      contracts.push(data);
    }
    saveContracts(contracts);
    closeContractModal();
    renderContracts();
  };

  if (file) {
    const reader = new FileReader();
    reader.onload = e => saveData(e.target.result);
    reader.readAsDataURL(file);
  } else {
    saveData(existing ? existing.imageData : null);
  }
}

function deleteContract(id) {
  if (!confirm('この契約を削除しますか？')) return;
  saveContracts(getContracts().filter(c => c.id !== id));
  renderContracts();
}

document.getElementById('contractModal').addEventListener('click', function(e) {
  if (e.target === this) closeContractModal();
});

// 画像プレビュー（モーダル内）
document.getElementById('contractImage').addEventListener('change', function() {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('imagePreview').innerHTML =
      `<img src="${e.target.result}" alt="プレビュー">`;
  };
  reader.readAsDataURL(file);
});

// ========== 画像拡大表示 ==========

function openImageModal(contractId) {
  const c = getContracts().find(c => c.id === contractId);
  if (!c || !c.imageData) return;
  document.getElementById('imageModalImg').src = c.imageData;
  document.getElementById('imageModal').classList.remove('hidden');
}

function closeImageModal() {
  document.getElementById('imageModal').classList.add('hidden');
}

// ========== 初期化 ==========
renderCustomers();
