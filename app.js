/* ============================================================
 *  DIREKTORI CAFE — FRONTEND
 *  Ganti API_URL dengan URL Web App Apps Script kamu.
 * ============================================================ */

const API_URL = 'https://script.google.com/macros/s/AKfycbzVkMKX64eMjPyNFaXCrU4Nf2WCZ_RyzZYwh-NvGTlOlE_FZeglhs9xOlFOKqdA_P0K/exec';

let URLS = [];
let PLACES = [];
let CURRENT_LIST = [];

/* ================= API HELPER ================= */
async function apiGet(action){
  const res = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
    method:'GET', redirect:'follow'
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}
async function apiPost(payload){
  const res = await fetch(API_URL, {
    method:'POST', redirect:'follow',
    headers:{ 'Content-Type':'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

/* ================= FILTER NOMOR HP ================= */
// Hanya terima: +62 8xx, 08xx, 628xx (min 9 digit setelah kode)
function isHandphone(phone){
  if (!phone) return false;
  const digits = String(phone).replace(/[^\d+]/g,'');
  return /^(\+?62|0)8\d{7,}$/.test(digits);
}

/* ================= LOAD DATA ================= */
async function loadData(){
  setLoading(true);
  document.getElementById('loading').textContent = '⏳ Memuat data...';
  try {
    const data = await apiGet('getData');
    URLS = data.urls || [];

    const h = (data.headers || []).map(x => String(x).toLowerCase());
    const iName  = h.findIndex(x => x.includes('name'));
    const iPhone = h.findIndex(x => x.includes('phone') || x.includes('telp') || x.includes('hp'));
    const iWeb   = h.findIndex(x => x.includes('website') || x.includes('web'));

    PLACES = (data.rows || []).map(r => ({
      name:    String(r[iName  >= 0 ? iName  : 0] || '').trim(),
      phone:   String(r[iPhone >= 0 ? iPhone : 1] || '').trim(),
      website: String(r[iWeb   >= 0 ? iWeb   : 2] || '').trim()
    }))
    // ✅ hanya nomor HP
    .filter(p => p.name && isHandphone(p.phone));

    document.getElementById('total').textContent = PLACES.length;
    renderUrlList();
    render();
  } catch(err){
    document.getElementById('loading').textContent = '❌ ' + err.message;
  } finally {
    setLoading(false);
  }
}
function setLoading(on){
  document.getElementById('loading').hidden = !on;
}

/* ================= RENDER URL LIST ================= */
function renderUrlList(){
  const wrap = document.getElementById('urlList');
  if (!URLS.length){
    wrap.innerHTML = '<div class="muted">Belum ada URL. Tambahkan di atas.</div>';
    return;
  }
  wrap.innerHTML = URLS.map(item => `
    <div class="url-row" data-row="${item.row}">
      <span class="row-badge">Baris ${item.row}</span>
      <a class="url-link" href="${item.url}" target="_blank" rel="noopener">${escapeHtml(item.url)}</a>
      <button class="btn-edit" data-row="${item.row}" data-url="${escapeAttr(item.url)}">✏️ Edit</button>
      <button class="btn-del"  data-row="${item.row}">🗑️ Hapus</button>
    </div>
  `).join('');

  wrap.querySelectorAll('.btn-edit').forEach(b => {
    b.onclick = () => {
      const row = Number(b.dataset.row);
      const old = b.dataset.url;
      const val = prompt('Edit URL (baris ' + row + '):', old);
      if (val == null) return;
      if (!/^https?:\/\//i.test(val.trim())) return showToast('⚠️ URL harus http/https');
      updateUrl(row, val.trim());
    };
  });
  wrap.querySelectorAll('.btn-del').forEach(b => {
    b.onclick = () => {
      const row = Number(b.dataset.row);
      if (!confirm('Hapus URL di baris ' + row + '?')) return;
      deleteUrl(row);
    };
  });
}

/* ================= CRUD URL ================= */
async function addUrl(){
  const inp = document.getElementById('newUrl');
  const val = inp.value.trim();
  if (!/^https?:\/\//i.test(val)) return showToast('⚠️ URL harus http/https');
  try {
    await apiPost({ action:'addUrl', url: val });
    inp.value = '';
    showToast('✅ URL ditambahkan');
    await loadData();
  } catch(e){ showToast('❌ ' + e.message); }
}
async function updateUrl(row, url){
  try {
    await apiPost({ action:'updateUrl', row, url });
    showToast('✅ URL diperbarui');
    await loadData();
  } catch(e){ showToast('❌ ' + e.message); }
}
async function deleteUrl(row){
  try {
    await apiPost({ action:'deleteUrl', row });
    showToast('🗑️ URL dihapus');
    await loadData();
  } catch(e){ showToast('❌ ' + e.message); }
}

/* ================= RENDER KARTU ================= */
function render(){
  const q = document.getElementById('search').value.toLowerCase().trim();
  CURRENT_LIST = PLACES.filter(p => {
    if (!q) return true;
    return (p.name + ' ' + p.phone + ' ' + p.website).toLowerCase().includes(q);
  });

  const grid = document.getElementById('grid');
  const empty = document.getElementById('empty');
  document.getElementById('shown').textContent = CURRENT_LIST.length;
  empty.hidden = CURRENT_LIST.length > 0;

  grid.innerHTML = CURRENT_LIST.map(p => {
    const mapsUrl = 'https://www.google.com/maps/search/' + encodeURIComponent(p.name + ' Yogyakarta');
    return `
      <div class="card">
        <h3>${escapeHtml(p.name)}</h3>
        <div class="phone">📞 ${escapeHtml(p.phone)}</div>
        <div class="links">
          ${p.website ? `<a class="btn-web" href="${normalizeUrl(p.website)}" target="_blank" rel="noopener">Website</a>` : ''}
          <a class="btn-call" href="tel:${p.phone.replace(/[^\d+]/g,'')}">Telepon</a>
          <a class="btn-maps" href="${mapsUrl}" target="_blank" rel="noopener">Maps</a>
        </div>
      </div>`;
  }).join('');
}

/* ================= DOWNLOAD CSV ================= */
function downloadCSV(){
  if (!CURRENT_LIST.length){ showToast('⚠️ Tidak ada data'); return; }
  const esc = v => {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
  };
  const lines = ['Name,Phone_Number,website'];
  CURRENT_LIST.forEach(p => {
    lines.push([esc(p.name), esc(p.phone), esc(p.website)].join(','));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type:'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cafe-yogyakarta-${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`⬇️ CSV: ${CURRENT_LIST.length} data`);
}

/* ================= DOWNLOAD EXCEL (.xlsx) ================= */
function downloadXLSX(){
  if (!CURRENT_LIST.length){ showToast('⚠️ Tidak ada data'); return; }
  if (typeof XLSX === 'undefined') return showToast('❌ Library Excel belum termuat');

  const data = CURRENT_LIST.map(p => ({
    Name: p.name,
    Phone_Number: p.phone,
    website: p.website
  }));
  const ws = XLSX.utils.json_to_sheet(data, { header:['Name','Phone_Number','website'] });
  ws['!cols'] = [{ wch: 40 }, { wch: 22 }, { wch: 45 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Cafe');
  XLSX.writeFile(wb, `cafe-yogyakarta-${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast(`⬇️ Excel: ${CURRENT_LIST.length} data`);
}

/* ================= UTIL ================= */
function normalizeUrl(u){
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : 'https://' + u;
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}
function escapeAttr(s){ return escapeHtml(s); }

function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ================= EVENT ================= */
document.getElementById('addBtn').addEventListener('click', addUrl);
document.getElementById('newUrl').addEventListener('keydown', e => {
  if (e.key === 'Enter') addUrl();
});
document.getElementById('search').addEventListener('input', render);
document.getElementById('downloadCsvBtn').addEventListener('click', downloadCSV);
document.getElementById('downloadXlsxBtn').addEventListener('click', downloadXLSX);

/* ================= START ================= */
loadData();
