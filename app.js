// ====== KONFIGURASI: ganti dengan URL Apps Script kamu ======
const API_URL = 'https://script.google.com/macros/s/AKfycbyCrt8ouAe4PR7embuynTExP0EKYueBpaQN6z8T_EjNZMqpiKpYBkqB_R-xYHP4eEWxbQ/exec';

let PLACES = [];
let DEFAULT_URL = '';
let CURRENT_LIST = [];

// ====== FETCH DATA ======
async function loadData(){
  try {
    const res = await fetch(API_URL, { method: 'GET', redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    init(data);
  } catch(err){
    document.getElementById('loading').textContent =
      '❌ Gagal memuat data: ' + err.message;
    console.error(err);
  }
}

function init(data){
  document.getElementById('loading').hidden = true;
  DEFAULT_URL = data.defaultUrl || '';
  document.getElementById('urlInput').value = DEFAULT_URL;

  const h = data.headers.map(x => String(x).toLowerCase());
  const iName = h.findIndex(x => x.includes('name'));
  const iPhone = h.findIndex(x => x.includes('phone'));
  const iWeb  = h.findIndex(x => x.includes('website') || x.includes('web'));

  PLACES = data.rows.map(r => ({
    name:    String(r[iName >= 0 ? iName : 0] || '').trim(),
    phone:   String(r[iPhone >= 0 ? iPhone : 1] || '').trim(),
    website: String(r[iWeb  >= 0 ? iWeb  : 2] || '').trim()
  }))
  // ✅ hanya yang punya nomor HP
  .filter(p => p.name && p.phone);

  document.getElementById('total').textContent = PLACES.length;
  renderUrlPreview();
  render();
}

function normalizeUrl(url){
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return 'https://' + url;
}

function renderUrlPreview(){
  const val = document.getElementById('urlInput').value.trim();
  const prev = document.getElementById('urlPreview');
  if (!val){ prev.innerHTML=''; return; }
  const valid = /^https?:\/\//i.test(val);
  prev.innerHTML = valid
    ? `URL aktif: <a href="${val}" target="_blank" rel="noopener">${val}</a>`
    : `⚠️ URL tidak valid (harus diawali http:// atau https://)`;
}

function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 1800);
}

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

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

// ====== DOWNLOAD CSV ======
function downloadCSV(){
  if (!CURRENT_LIST.length){ showToast('⚠️ Tidak ada data untuk diunduh'); return; }

  const headers = ['Name','Phone_Number','website'];
  const escapeCSV = v => {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
  };

  const lines = [headers.join(',')];
  CURRENT_LIST.forEach(p => {
    lines.push([escapeCSV(p.name), escapeCSV(p.phone), escapeCSV(p.website)].join(','));
  });

  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);

  const a = document.createElement('a');
  const ts = new Date().toISOString().slice(0,10);
  a.href = url;
  a.download = `cafe-yogyakarta-${ts}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`⬇️ ${CURRENT_LIST.length} data diunduh`);
}

// ====== EVENT ======
document.getElementById('urlInput').addEventListener('input', renderUrlPreview);

document.getElementById('urlBtn').addEventListener('click', () => {
  const val = document.getElementById('urlInput').value.trim();
  if (/^https?:\/\//i.test(val)) window.open(val, '_blank', 'noopener');
  else showToast('⚠️ URL harus diawali http:// atau https://');
});

document.getElementById('copyBtn').addEventListener('click', async () => {
  const val = document.getElementById('urlInput').value.trim();
  if (!val){ showToast('⚠️ Tidak ada URL untuk disalin'); return; }
  const btn = document.getElementById('copyBtn');
  try {
    await navigator.clipboard.writeText(val);
    const orig = btn.textContent;
    btn.textContent = '✅ Tersalin!';
    btn.classList.add('copied');
    showToast('📋 URL berhasil disalin');
    setTimeout(() => { btn.textContent = orig; btn.classList.remove('copied'); }, 1600);
  } catch(e){
    const ta = document.createElement('textarea');
    ta.value = val; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); showToast('📋 URL berhasil disalin'); }
    catch(_) { showToast('❌ Gagal menyalin'); }
    document.body.removeChild(ta);
  }
});

document.getElementById('resetBtn').addEventListener('click', () => {
  document.getElementById('urlInput').value = DEFAULT_URL;
  renderUrlPreview();
  showToast('🔄 URL direset ke awal');
});

document.getElementById('search').addEventListener('input', render);
document.getElementById('downloadBtn').addEventListener('click', downloadCSV);

// ====== START ======
loadData();
