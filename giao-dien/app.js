'use strict';
// ================= tiện ích =================
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function gioDep(iso) { return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); }
let henThongBao;
function bao(chu, laLoi = false, giay = 4) {
  const t = $('#thong-bao'); ($$('dialog[open]').pop() || document.body).append(t); // hộp đang mở che hết phần bên dưới nên thông báo phải nằm trong hộp
  t.textContent = chu; t.className = 'thong-bao' + (laLoi ? ' loi' : ''); t.hidden = false;
  clearTimeout(henThongBao); henThongBao = setTimeout(() => (t.hidden = true), giay * 1000);
}
async function api(duong, tuyChon = {}) {
  const ch = { method: tuyChon.method || 'GET', headers: {} };
  if (tuyChon.json !== undefined) { ch.body = JSON.stringify(tuyChon.json); ch.headers['Content-Type'] = 'application/json'; }
  if (tuyChon.body) ch.body = tuyChon.body;
  const r = await fetch(duong, ch);
  const du = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(du.loi || 'Lỗi ' + r.status);
  return du;
}

// markdown đơn giản: tiêu đề, danh sách, đậm, nghiêng, ảnh, liên kết, gạch ngang
function md(text, idBuoi) {
  const dong = String(text || '').replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/);
  let html = '', trongDs = null, khoiMa = null, soTich = 0;
  const dongDs = () => { if (trongDs) { html += `</${trongDs}>`; trongDs = null; } };
  const noi = (s) => esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => /^(https?:)?\/\//.test(src) ? `${alt} (ảnh ngoài, không tải)` : `<img alt="${alt}" src="${/^https?:/.test(src) ? src : `/tep/${idBuoi}/${encodeURI(src.replace(/^\.?\//, ''))}`}">`)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  let bang = null;
  const dongBang = () => { if (bang) { html += '<table>' + bang.map((h, i) => '<tr>' + h.map((o) => (i ? '<td>' : '<th>') + noi(o) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>'; bang = null; } };
  for (const d of dong) {
    let m;
    if (/^\s*```/.test(d)) { if (khoiMa) { html += `<pre>${esc(khoiMa.join('\n'))}</pre>`; khoiMa = null; } else { dongDs(); dongBang(); khoiMa = []; } continue; }
    if (khoiMa) { khoiMa.push(d); continue; }
    if (/^\s*\|.*\|\s*$/.test(d)) {
      dongDs();
      if (/^\s*\|[\s:|-]+\|\s*$/.test(d)) continue;
      (bang = bang || []).push(d.trim().slice(1, -1).split('|').map((o) => o.trim()));
      continue;
    }
    dongBang();
    if ((m = d.match(/^(#{1,4})\s+(.*)/))) { dongDs(); const c = Math.min(m[1].length, 3); html += `<h${c}>${noi(m[2])}</h${c}>`; }
    else if (/^\s*([-*_])\1\1+\s*$/.test(d)) { dongDs(); html += '<hr>'; }
    else if ((m = d.match(/^\s*>\s?(.*)/))) { dongDs(); html += `<blockquote>${noi(m[1])}</blockquote>`; }
    else if ((m = d.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)/))) { if (trongDs !== 'ul') { dongDs(); html += '<ul>'; trongDs = 'ul'; } html += `<li class="tich"><label><input type="checkbox" data-tich="${soTich++}" disabled${m[1] === ' ' ? '' : ' checked'}><span>${noi(m[2])}</span></label></li>`; }
    else if ((m = d.match(/^\s*[-*+]\s+(.*)/))) { if (trongDs !== 'ul') { dongDs(); html += '<ul>'; trongDs = 'ul'; } html += `<li>${noi(m[1])}</li>`; }
    else if ((m = d.match(/^\s*(\d+)[.)]\s+(.*)/))) { if (trongDs !== 'ol') { dongDs(); html += '<ol>'; trongDs = 'ol'; } html += `<li value="${m[1]}">${noi(m[2])}</li>`; }
    else if (!d.trim()) { dongDs(); }
    else { dongDs(); html += `<p${/^\s*\*\*(Bài học|Thông điệp)/i.test(d) ? ' class="bai-hoc"' : ''}>${noi(d)}</p>`; }
  }
  dongDs(); dongBang(); if (khoiMa) html += `<pre>${esc(khoiMa.join('\n'))}</pre>`;
  return html;
}

// ================= điều hướng =================
let cauHinh = {};
let buoi = null; // trạng thái buổi đang mở
async function diTheoDuong() {
  const m = location.hash.match(/^#buoi\/([\w-]+)/);
  if (m) await moManBuoi(m[1]); else await moManDau();
}
window.addEventListener('hashchange', () => { if (dangGhi && !location.hash.startsWith('#buoi/' + buoi?.id)) { /* đang ghi thì giữ */ } diTheoDuong(); });

// ================= màn hình đầu =================
async function moManDau() {
  if (dangGhi) { location.hash = '#buoi/' + buoi.id; return; }
  dungTheoDoi();
  $('#man-buoi').hidden = true; $('#man-dau').hidden = false;
  document.title = 'Trợ lý giảng đường';
  cauHinh = await api('/api/cau-hinh');
  $('#noi-luu').textContent = cauHinh.thuMucLuu;
  const ds = await api('/api/khoa-hoc');
  $('#ds-khoa').innerHTML = ds.map((k) => `<option value="${esc(k.khoa)}">`).join('');
  await veThuVien(ds);
  if (!cauHinh.daCaiDat || /^#cai-dat/.test(location.hash)) { history.replaceState(null, '', location.pathname); moCaiDat(); }
}
$('#form-buoi-moi').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const { id } = await api('/api/buoi', { method: 'POST', json: { khoa: $('#o-khoa').value, ten: $('#o-ten-buoi').value } });
    $('#o-ten-buoi').value = '';
    location.hash = '#buoi/' + id;
  } catch (er) { bao(er.message, true); }
});
$('#nut-tat-app').addEventListener('click', async () => {
  if (!confirm('Tắt Trợ lý giảng đường? Toàn bộ dữ liệu đã được lưu. Để mở lại, nhấp đúp biểu tượng trên màn hình máy tính.')) return;
  try { await api('/api/tat-app', { method: 'POST' }); } catch { /* app đã tắt */ }
  document.body.innerHTML = '<div style="font:17px/1.6 \'Montserrat VN\',Arial;padding:60px;text-align:center;color:#6e070c"><b>Đã tắt Trợ lý giảng đường.</b><br>Bạn có thể đóng trang này. Để mở lại, nhấp đúp biểu tượng trên màn hình máy tính.</div>';
});

// ================= màn hình buổi học =================
let henTheoDoi = null;
async function moManBuoi(id) {
  $('#man-dau').hidden = true; $('#man-buoi').hidden = false;
  if (!cauHinh.thuMucLuu) cauHinh = await api('/api/cau-hinh');
  try { buoi = await api('/api/buoi/' + id); } catch (er) { bao(er.message, true); location.hash = ''; return; }
  document.title = buoi.meta.ten + ' - Trợ lý giảng đường';
  $('#ten-buoi').textContent = `${buoi.meta.khoa} · ${buoi.meta.ten}`;
  moRong.clear(); chonDoan = null; dungNghe(); $('#dong-thoi-gian').innerHTML = '';
  dongKQ(); veDongThoiGian(); veKetQua(); veNutGhi(); moChat();
  dungTheoDoi(); henTheoDoi = setInterval(capNhat, 3000);
}
function dungTheoDoi() { clearInterval(henTheoDoi); henTheoDoi = null; }
async function capNhat() {
  if (!buoi) return;
  try {
    const moi = await api('/api/buoi/' + buoi.id);
    const yTuongDangGo = document.activeElement === $('#o-y-tuong');
    const giuYTuong = buoi.yTuong;
    if (buoi?.id !== moi.id) return;
    buoi = moi;
    if (yTuongDangGo || henYTuong) buoi.yTuong = giuYTuong;
    veDongThoiGian();
    veKetQua();
  } catch { /* máy chạy app tạm không trả lời, thử lại sau */ }
}
$('#nut-ve').addEventListener('click', () => {
  if (dangGhi) { bao('Đang ghi âm. Hãy chọn "Tạm dừng" hoặc "Kết thúc buổi học" trước khi rời trang.', true); return; }
  if ((choGui.length || oGhiChu.value.trim()) && !confirm('Ghi chú trong ô soạn chưa được gửi và sẽ bị bỏ. Bạn vẫn muốn rời trang?')) return;
  boChoGui(choGui); choGui = []; veChoGui(); oGhiChu.value = ''; chinhCaoO();
  location.hash = '';
});

// ----- dòng thời gian -----
// chữ gửi kèm ảnh, tài liệu; "chụp từ điện thoại" là nhãn do app ghi nên không tính
const chuKem = (x) => (x.noiDung && x.noiDung !== 'chụp từ điện thoại' ? `<span class="noi-dung chu-kem" title="Nhấp đúp để chỉnh sửa">${esc(x.noiDung)}</span>` : '');
function veMuc(x) {
  const lop = `muc ${x.loai}${x.daXoa ? ' da-xoa' : ''}`;
  let nd;
  if (x.loai === 'chuan') return `<div class="muc chuan${x.nguoi && x.phatBieu ? ' phat-bieu' : ''}">${x.nguoi && x.doiNguoi ? `<button class="nguoi" data-ai="${esc(x.ai)}" title="Chỉnh sửa thông tin người nói">${esc(x.nguoi)}</button>` : ''}<span class="gio" data-luc="${x.gio}" title="Nghe từ thời điểm này">${gioDep(x.gio)}</span><span class="noi-dung">${esc(x.noiDung)}</span></div>`;
  if (x.loai === 'anh') nd = `${chuKem(x) || `<span class="noi-dung">Hình ảnh${x.noiDung ? ' (' + esc(x.noiDung) + ')' : ''}</span>`}<img loading="lazy" src="/tep/${buoi.id}/${encodeURI(x.tep)}" alt="">`;
  else if (x.loai === 'tai-lieu') nd = `${chuKem(x)}<span class="noi-dung"${x.noiDung ? ' style="display:block"' : ''}>Tài liệu: <a href="/tep/${buoi.id}/${encodeURI(x.tep)}" target="_blank">${esc(x.tep.split('/').pop())}</a></span>`;
  else if (x.loai === 'khoang-trong') nd = `<span class="noi-dung">Mất kết nối đến ${gioDep(x.den)}: ${esc(x.noiDung || 'khoảng này chưa có văn bản, âm thanh vẫn được lưu đầy đủ')}</span>`;
  else nd = `<span class="noi-dung" title="Nhấp đúp để chỉnh sửa">${esc(x.noiDung)}</span>`;
  const nut = x.daXoa ? `<button class="xoa" data-khoi-phuc="${x.id}" title="Khôi phục" style="opacity:1">↺</button>` : `<button class="xoa" data-xoa="${x.id}" title="Xoá">×</button>`;
  return `<div class="${lop}" data-id="${x.id}"><span class="gio">${gioDep(x.gio)}</span>${nd}${nut}</div>`;
}
let hienThungRac = false;
const maDoan = (g) => g.tep.split('/').pop().replace(/\.webm$/, '');
const moRong = new Map(); // đoạn đang mở
let dangDoiTen = null, tenLucSua = '';

// danh sách đoạn kèm đoạn vừa bấm ghi mà khúc tiếng đầu tiên chưa kịp lưu
function dsDoan() {
  const ds = [...(buoi.meta.ghiAm || [])];
  if (dangGhi && phienGhi && !ds.some((g) => maDoan(g) === phienGhi)) ds.push({ tep: `ghi-am/${phienGhi}.webm`, batDau: batDauPhien, trangThai: 'dang-ghi' });
  return ds;
}
const laDangGhi = (g) => dangGhi && maDoan(g) === phienGhi;
// chưa bấm mở hay đóng thì đoạn vừa ghi xong tự mở sẵn, các đoạn cũ gập lại
const dangMo = (g) => moRong.get(maDoan(g)) ?? (g === dsDoan().filter((x) => !laDangGhi(x)).pop());
// dưới 40 chữ cái thì coi như không có nội dung giảng (giờ nghỉ, tiếng ồn)
const itLoi = (g) => g.trangThai === 'chuan' && g.chuChuan && (g.chuChuan.map((c) => c.chu).join(' ').match(/\p{L}/gu) || []).length < 40;
// trạng thái thường gặp nhất thì hiện bằng biểu tượng, rê chuột thấy tên; trạng thái cần chú ý giữ chữ
const HINH_TT = { 'Hoàn tất': ic('xong'), 'Đang ghi âm': SONG_AM };
const veTT = (lop, nhan) => (HINH_TT[nhan] ? `<span class="tt hinh ${lop}" title="${nhan}" role="img" aria-label="${nhan}">${HINH_TT[nhan]}</span>` : `<span class="tt ${lop}">${nhan}</span>`);
function nhanDoan(g) {
  if (laDangGhi(g)) return ['ghi', 'Đang ghi âm'];
  if (g.trangThai === 'dang-ghi') return ['nghe', 'Đang lưu'];
  if (g.trangThai === 'cho') return ['nghe', g.lanLoi ? 'Chờ kết nối' : 'Chờ xử lý'];
  if (g.trangThai === 'dang-nghe') return ['nghe', 'Đang xử lý'];
  if (g.chuChuan) return /\p{L}/u.test(g.chuChuan.map((c) => c.chu).join('')) ? ['chuan', 'Hoàn tất'] : ['', 'Không có lời nói'];
  return ['', 'Chưa có văn bản'];
}
function tenNguoi(g, ai) {
  if (!ai || !g.dienGia) return '';
  if (g.nguoi?.[ai] || g.nguoiAI?.[ai]) return g.nguoi?.[ai] || g.nguoiAI[ai];
  if (ai === g.dienGia) return 'Diễn giả';
  return 'Người phát biểu ' + ([...new Set(g.chuChuan.map((c) => c.ai))].filter((x) => x && x !== g.dienGia).indexOf(ai) + 1);
}
function mucTheoDoan(ds) {
  const nhom = [[], ...ds.map(() => [])];
  for (const x of buoi.muc) {
    if (x.daXoa) continue;
    let i = ds.length;
    while (i > 0 && ds[i - 1].batDau > x.gio) i--;
    nhom[i].push(x);
  }
  return nhom;
}
const phutGiay = (s) => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const gioPhut = (iso) => gioDep(iso).slice(0, 5);
const daiDoan = (g) => (new Date(g.ketThuc || g.cuoi || g.batDau) - new Date(g.batDau)) / 1000;

function veDoan(g, so, muc) {
  const ma = maDoan(g), ghi = laDangGhi(g);
  // đoạn ghi bằng bản app cũ: chữ có sẵn là chữ chuyển trực tiếp lúc giảng, chưa phải văn bản đầy đủ
  const tam = !g.chuChuan && !nhanDoan(g)[0] && muc.some((x) => x.loai === 'chu'), [lop, nhan] = tam ? ['nghe', 'Văn bản tạm'] : nhanDoan(g);
  const mo = ghi || (!chonDoan && dangMo(g)); // đang chọn thì thu gọn hết để thấy được nhiều đoạn
  const ten = dangDoiTen === ma ? `<input class="o-ten-doan" value="${esc(g.ten || '')}" placeholder="Nhập tiêu đề đoạn ${so}" maxlength="80">` : `<b${ghi ? '' : ' data-doi-ten title="Nhấp để sửa tiêu đề"'}>${g.ten ? `${so}. ${esc(g.ten)}` : itLoi(g) ? `${so}. Không có nội dung giảng` : 'Đoạn ' + so}</b>`;
  const gio = ghi ? `từ ${gioPhut(g.batDau)}` : `${gioPhut(g.batDau)} - ${gioPhut(g.ketThuc || g.cuoi || g.batDau)} · ${phutGiay(daiDoan(g))}`;
  let than = '';
  if (mo) {
    let ds = muc;
    if (g.chuChuan) ds = [...muc.filter((x) => x.loai !== 'chu' && x.loai !== 'khoang-trong'), ...g.chuChuan.map((c, i) => ({ loai: 'chuan', gio: c.gio, noiDung: c.chu, ai: c.ai, nguoi: tenNguoi(g, c.ai), phatBieu: c.ai !== g.dienGia, doiNguoi: c.ai !== g.chuChuan[i - 1]?.ai }))].sort((a, b) => a.gio.localeCompare(b.gio));
    than = `<div class="d-than">
      ${ghi ? '' : `<div class="may-nghe"><button data-nghe title="Phát ghi âm" aria-label="Phát ghi âm">${dangNghe === ma && !mayNghe.paused ? '❚❚' : '▶'}</button><input type="range" min="0" max="${Math.max(1, Math.round(daiDoan(g)))}" value="${dangNghe === ma ? Math.round(mayNghe.currentTime) : 0}" aria-label="Vị trí phát"><span>${phutGiay(dangNghe === ma ? mayNghe.currentTime : 0)}</span></div>`}
      ${tam ? `<p class="mo nho" style="margin:0 0 6px">Văn bản này được chuyển trực tiếp lúc giảng nên có thể sót hoặc sai. Chọn "Chuyển thành văn bản" ở cuối đoạn để có bản đầy đủ, khoảng ${Math.round(daiDoan(g) / 6)} credit.</p>` : ''}
      ${g.thongBao ? `<p class="d-bao">${esc(g.thongBao)}</p>` : ''}
      <div class="d-chu">${ds.map(veMuc).join('') || (ghi || (g.chuChuan && nhanDoan(g)[0] !== 'nghe') ? '' : `<p class="mo nho">${nhanDoan(g)[0] === 'nghe' ? 'Đang chuyển ghi âm thành văn bản...' : 'Đoạn này chưa có văn bản. Chọn "Chuyển thành văn bản" để xử lý.'}</p>`)}${ghi ? `<p id="bao-micro" class="bao-micro" hidden>Micro không nhận được âm thanh. Vui lòng kiểm tra thiết bị.</p><p class="mo nho" style="margin:4px 0 0">Văn bản sẽ hiển thị sau khi chuyển đoạn.</p>` : ''}</div>
      ${ghi ? '' : `<div class="hang-nut" style="margin:0"><button class="nut phu nho" data-hoi>Hỏi AI về đoạn này</button><button class="nut phu nho" data-doi-ten>Sửa tiêu đề</button><button class="nut phu nho" data-chuyen>Di chuyển</button><button class="nut phu nho" data-xoa-doan>Xoá</button>${['cho', 'dang-nghe', 'dang-ghi'].includes(g.trangThai) && !g.lanLoi || g.chuChuan ? '' : '<button class="nut phu nho" data-lay-chuan>Chuyển thành văn bản</button>'}${g.chuChuan?.length && !g.dienGia && g.trangThai === 'chuan' ? '<button class="nut phu nho" data-lay-chuan title="Xử lý lại đoạn này để phân biệt người nói, khoảng 10 credit mỗi phút">Phân biệt người nói</button>' : ''}</div>`}
    </div>`;
  }
  return `<div class="d-dau">${oChon(ma, ghi)}<div class="d-ten">${ten}<span>${gio}</span></div>${veTT(lop, nhan)}${ghi ? '' : `<span class="mui" title="${mo ? 'Thu gọn' : 'Xem chi tiết'}">${mo ? '▲' : '▼'}</span>`}</div>${than}`;
}

// mỗi đoạn là một thẻ riêng, chỉ vẽ lại thẻ có thay đổi để không mất chỗ đang đọc, đang sửa
function datThe(khung, khoa, lop, html) {
  let el = khung.querySelector(`:scope > [data-doan="${khoa}"]`);
  if (!el) { el = document.createElement('article'); el.dataset.doan = khoa; }
  el.className = lop;
  if (el.vanTay !== html && !el.querySelector('[contenteditable=true], .o-ten-doan, input[type=range]:active')) {
    const cu = el.querySelector('.d-chu'), viTri = cu ? cu.scrollTop : 0;
    const oCuoi = !cu || cu.scrollHeight - cu.scrollTop - cu.clientHeight < 60;
    el.innerHTML = html; el.vanTay = html;
    const moi = el.querySelector('.d-chu');
    if (moi) moi.scrollTop = lop.includes('dang') && oCuoi ? moi.scrollHeight : viTri;
  }
  return el;
}
function veDongThoiGian() {
  const khung = $('#dong-thoi-gian');
  const ds = dsDoan(), nhom = mucTheoDoan(ds);
  const daXoa = buoi.muc.filter((x) => x.daXoa);
  const the = ds.map((g, i) => datThe(khung, maDoan(g), 'doan ' + (laDangGhi(g) ? 'dang' : nhanDoan(g)[0] === 'nghe' ? 'cho' : ''), veDoan(g, i + 1, nhom[i + 1]))).reverse();
  if (nhom[0].length) the.push(datThe(khung, 'ngoai', 'doan ngoai', `<div class="d-than" style="padding-top:8px"><p class="mo nho dau-ngoai">${oChon('ngoai')}Nội dung trước khi ghi âm</p>${nhom[0].map(veMuc).join('')}</div>`));
  if (!ds.length && !nhom[0].length) the.push(datThe(khung, 'trong', '', '<p class="mo">Chọn "Bắt đầu ghi âm" để ghi bài giảng. Khi diễn giả kết thúc một ý, chọn "Chuyển đoạn": đoạn vừa ghi được chuyển thành văn bản, việc ghi âm tiếp tục ở đoạn mới.</p>'));
  const nguonXoa = buoi.meta.nguonXoa || [], soXoa = daXoa.length + nguonXoa.length;
  if (soXoa) the.push(datThe(khung, 'rac', 'thung-rac', `<a href="#" id="mo-thung-rac">Mục đã xoá (${soXoa})</a>${hienThungRac ? nguonXoa.map(veNguonXoa).join('') + daXoa.map(veMuc).join('') : ''}`));
  for (const el of Array.from(khung.children)) if (!the.includes(el)) el.remove();
  the.forEach((el, i) => { if (khung.children[i] !== el) khung.insertBefore(el, khung.children[i] || null); });
  veThanhChon();
  $('#so-doan').textContent = ds.length ? ds.length + ' đoạn' : '';
  $('#bao-tu-ngat').textContent = cauHinh.phutTuNgat ? `Tự động chuyển đoạn sau ${cauHinh.phutTuNgat} phút` : '';
}

// ----- nghe lại -----
const mayNghe = new Audio();
let dangNghe = null;
function dungNghe() { mayNghe.pause(); dangNghe = null; }
function ngheDoan(ma, tu) {
  const g = buoi.meta.ghiAm.find((x) => maDoan(x) === ma); if (!g) return;
  if (dangNghe !== ma) { dangNghe = ma; mayNghe.src = `/tep/${buoi.id}/${encodeURI(g.tepNghe || g.tep)}`; }
  else if (tu === undefined) { if (mayNghe.paused) mayNghe.play(); else mayNghe.pause(); return; }
  if (tu !== undefined) mayNghe.currentTime = tu;
  mayNghe.play().catch(() => bao('Không phát được ghi âm của đoạn này', true));
}
['play', 'pause', 'ended'].forEach((s) => mayNghe.addEventListener(s, () => buoi && veDongThoiGian()));
mayNghe.addEventListener('timeupdate', () => {
  const o = document.querySelector(`[data-doan="${dangNghe}"] .may-nghe`); if (!o) return;
  o.querySelector('input').value = mayNghe.currentTime; o.querySelector('span').textContent = phutGiay(mayNghe.currentTime);
});
$('#dong-thoi-gian').addEventListener('change', (e) => {
  const ma = e.target.closest('[data-doan]')?.dataset.doan;
  if (e.target.type === 'range') ngheDoan(ma, Number(e.target.value));
});
async function luuTenDoan(ma, ten) {
  dangDoiTen = null;
  document.querySelector(`[data-doan="${ma}"] .o-ten-doan`)?.remove();
  const cu = buoi.meta.ghiAm.find((x) => maDoan(x) === ma)?.ten || '';
  if (ten !== null && ten.trim() !== tenLucSua.trim() && ten.trim() !== cu) { try { await api(`/api/buoi/${buoi.id}/doan/${ma}`, { method: 'PUT', json: { ten } }); } catch (er) { bao(er.message, true); } }
  await capNhat();
}
$('#dong-thoi-gian').addEventListener('keydown', (e) => {
  if (!e.target.classList.contains('o-ten-doan')) return;
  if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
  if (e.key === 'Escape') luuTenDoan(dangDoiTen, null);
});
$('#dong-thoi-gian').addEventListener('focusout', (e) => { if (e.target.classList.contains('o-ten-doan') && dangDoiTen) luuTenDoan(dangDoiTen, e.target.value); });
// ----- người nói -----
let nguoiDangSua = null;
function moHopNguoi(ma, g, ai) {
  nguoiDangSua = { ma, ai };
  $('#o-ten-nguoi').value = g.nguoi?.[ai] || g.nguoiAI?.[ai] || ''; $('#o-ten-nguoi').placeholder = tenNguoi(g, ai);
  $('#nut-la-dien-gia').hidden = ai === g.dienGia;
  $('#hop-nguoi').showModal();
}
async function luuNguoi(json) {
  const { ma, ai } = nguoiDangSua;
  try {
    const kq = await api(`/api/buoi/${buoi.id}/doan/${ma}/nguoi`, { method: 'PUT', json: { ai, ...json } });
    $('#hop-nguoi').close(); await capNhat();
    if (json.dienGia) bao(kq.daLayMau ? 'Đã cập nhật diễn giả. Các đoạn tiếp theo sẽ nhận diện theo giọng nói này.' : 'Đã cập nhật diễn giả cho đoạn này. Thời lượng nói quá ngắn nên chưa thể dùng để nhận diện ở các đoạn tiếp theo.', !kq.daLayMau, 7);
  } catch (er) { bao(er.message, true); }
}
$('#form-nguoi').addEventListener('submit', (e) => { e.preventDefault(); luuNguoi({ ten: $('#o-ten-nguoi').value }); });
$('#nut-la-dien-gia').addEventListener('click', () => luuNguoi({ dienGia: true }));
async function bamTrongDoan(e, ma) {
  const o = e.target, g = buoi.meta.ghiAm.find((x) => maDoan(x) === ma);
  if (!g || o.tagName === 'INPUT') return;
  if ('chuyen' in o.dataset) return moHopChuyen([ma]);
  if ('xoaDoan' in o.dataset) return xoaDoan([ma]);
  if ('nghe' in o.dataset) return ngheDoan(ma);
  if (o.dataset.ai) return moHopNguoi(ma, g, o.dataset.ai);
  if (o.classList.contains('gio') && o.closest('.muc.chuan')) return ngheDoan(ma, Math.max(0, (new Date(o.dataset.luc) - new Date(g.batDau)) / 1000));
  if ('hoi' in o.dataset) { hoiVeDoan(dsDoan().indexOf(g) + 1, g.ten || ''); return; }
  else if ('doiTen' in o.dataset) { dangDoiTen = ma; tenLucSua = g.ten || ''; veDongThoiGian(); const n = $('.o-ten-doan'); n.focus(); n.select(); return; }
  else if ('layChuan' in o.dataset) { try { await api(`/api/buoi/${buoi.id}/doan/${ma}/nghe-lai`, { method: 'POST' }); await capNhat(); } catch (er) { bao(er.message, true); } return; }
  else if (o.closest('.d-dau') && !laDangGhi(g)) moRong.set(ma, !dangMo(g));
  else return;
  veDongThoiGian();
}
$('#dong-thoi-gian').addEventListener('click', async (e) => {
  if (e.target.id === 'mo-thung-rac') { e.preventDefault(); hienThungRac = !hienThungRac; veDongThoiGian(); return; }
  if (bamChon(e)) return;
  if (e.target.dataset.khoiPhucNguon) return khoiPhucNguon(e.target.dataset.khoiPhucNguon);
  if (e.target.tagName === 'IMG') { const v = document.createElement('div'); v.className = 'xem-anh'; v.innerHTML = `<img src="${e.target.src}">`; v.onclick = () => v.remove(); document.body.append(v); return; }
  const xoa = e.target.dataset.xoa, kp = e.target.dataset.khoiPhuc;
  if (!xoa && !kp) { const ma = e.target.closest('[data-doan]')?.dataset.doan; if (ma) bamTrongDoan(e, ma); return; }
  try {
    if (xoa) { await api(`/api/buoi/${buoi.id}/muc/${xoa}`, { method: 'DELETE' }); bao('Đã xoá. Có thể khôi phục trong "Mục đã xoá" ở cuối cột.'); }
    if (kp) { await api(`/api/buoi/${buoi.id}/khoi-phuc/${kp}`, { method: 'POST' }); bao('Đã khôi phục'); }
    if (xoa || kp) await capNhat();
  } catch (er) { bao(er.message, true); }
});
$('#dong-thoi-gian').addEventListener('dblclick', (e) => {
  const nd = e.target.closest('.muc.chu .noi-dung, .muc.ghi-chu .noi-dung, .chu-kem');
  if (!nd) return;
  const id = nd.closest('.muc').dataset.id;
  nd.contentEditable = 'true'; nd.focus();
  const xong = async () => {
    nd.contentEditable = 'false';
    try { await api(`/api/buoi/${buoi.id}/muc/${id}`, { method: 'PUT', json: { noiDung: nd.textContent } }); await capNhat(); } catch (er) { bao(er.message, true); }
  };
  nd.addEventListener('blur', xong, { once: true });
  nd.addEventListener('keydown', (k) => { if (k.key === 'Enter') { k.preventDefault(); nd.blur(); } });
});

// ----- ô soạn: chữ, ảnh, tài liệu nằm chờ ở đây, chỉ lên dòng thời gian khi bấm Gửi hoặc Enter -----
let choGui = []; // { tep, xem }: tệp chờ gửi và đường dẫn xem trước
let dangGuiGhiChu = false;
const oGhiChu = $('#o-ghi-chu');
const chinhCaoO = () => { oGhiChu.style.height = 'auto'; oGhiChu.style.height = Math.min(140, oGhiChu.scrollHeight + 2) + 'px'; };
function veChoGui() {
  const o = $('#cho-gui'); o.hidden = !choGui.length;
  o.innerHTML = choGui.map((x, i) => `<div class="tep-cho">${x.xem ? `<img src="${x.xem}" alt="${esc(x.tep.name)}">` : `<span>${esc(x.tep.name)}</span>`}<button type="button" data-bo="${i}" title="Bỏ tệp này" aria-label="Bỏ tệp này">×</button></div>`).join('');
}
function themChoGui(ds) {
  if (!ds.length) return;
  for (const tep of ds) choGui.push({ tep, xem: /^image\/(?!heic|heif)/.test(tep.type) ? URL.createObjectURL(tep) : '' });
  veChoGui(); oGhiChu.focus();
}
function boChoGui(ds) { for (const x of ds) if (x.xem) URL.revokeObjectURL(x.xem); }
$('#cho-gui').addEventListener('click', (e) => { if (e.target.dataset.bo) { boChoGui(choGui.splice(+e.target.dataset.bo, 1)); veChoGui(); oGhiChu.focus(); } });
function veNutGuiGhiChu(hinh, ten) { const n = $('#nut-gui-ghi-chu'); n.innerHTML = ic(hinh, hinh === 'xoay' ? 'quay' : ''); n.title = ten; n.setAttribute('aria-label', ten); }
veNutGuiGhiChu('gui', 'Gửi');
async function guiGhiChu() {
  if (dangGuiGhiChu) return;
  const idBuoi = buoi.id, gio = new Date().toISOString(), tepGui = choGui;
  let chu = oGhiChu.value.trim();
  if (!chu && !tepGui.length) return;
  dangGuiGhiChu = true; $('#nut-gui-ghi-chu').disabled = true; $('#form-ghi-chu').classList.add('dang-gui');
  veNutGuiGhiChu('xoay', 'Đang gửi');
  oGhiChu.value = ''; chinhCaoO(); choGui = []; veChoGui(); // thêm tệp trong lúc gửi thì nằm ở lượt sau
  const hong = []; let loiCuoi = '';
  try {
    if (!tepGui.length) { await api(`/api/buoi/${idBuoi}/muc`, { method: 'POST', json: { loai: 'ghi-chu', noiDung: chu, gio } }); chu = ''; }
    for (const [i, x] of tepGui.entries()) {
      let muc;
      try {
        // ảnh dán thường trùng tên image.png nên đánh số để tệp sau không đè tệp trước
        const cham = x.tep.name.lastIndexOf('.'), ten = tepGui.length > 1 ? (cham > 0 ? `${x.tep.name.slice(0, cham)}-${i + 1}${x.tep.name.slice(cham)}` : `${x.tep.name}-${i + 1}`) : x.tep.name;
        muc = await api(`/api/buoi/${idBuoi}/tep?ten=${encodeURIComponent(ten)}&gio=${encodeURIComponent(gio)}`, { method: 'POST', body: x.tep });
        boChoGui([x]);
      } catch (er) { loiCuoi = er.message; hong.push(x); continue; }
      try {
        // chữ đi cùng tệp đầu tiên gửi được
        if (chu) { await api(`/api/buoi/${idBuoi}/muc/${muc.id}`, { method: 'PUT', json: { noiDung: chu } }); chu = ''; }
      } catch (er) { loiCuoi = er.message; }
    }
  } catch (er) { loiCuoi = er.message; }
  // phần chưa gửi được thì trả lại ô soạn
  if (buoi?.id === idBuoi) {
    choGui = [...hong, ...choGui]; veChoGui();
    if (chu) { oGhiChu.value = [chu, oGhiChu.value].filter(Boolean).join('\n'); chinhCaoO(); }
    if (loiCuoi) bao('Chưa gửi được, nội dung vẫn còn trong ô soạn: ' + loiCuoi, true, 7);
    await capNhat();
  }
  dangGuiGhiChu = false; $('#nut-gui-ghi-chu').disabled = false; veNutGuiGhiChu('gui', 'Gửi'); $('#form-ghi-chu').classList.remove('dang-gui');
}
$('#form-ghi-chu').addEventListener('submit', (e) => { e.preventDefault(); guiGhiChu(); });
oGhiChu.addEventListener('input', chinhCaoO);
oGhiChu.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); guiGhiChu(); } });
$('#chon-tep').addEventListener('change', (e) => { themChoGui(Array.from(e.target.files)); e.target.value = ''; });
const vungTha = $('#vung-tha');
vungTha.addEventListener('dragover', (e) => { e.preventDefault(); vungTha.classList.add('dang-tha'); });
vungTha.addEventListener('dragleave', (e) => { if (!vungTha.contains(e.relatedTarget)) vungTha.classList.remove('dang-tha'); });
vungTha.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); vungTha.classList.remove('dang-tha'); themChoGui(Array.from(e.dataTransfer.files)); });
document.addEventListener('paste', (e) => {
  if (!buoi || $('#man-buoi').hidden) return;
  // chép từ Word, Excel thì có cả chữ lẫn ảnh chụp của chữ đó: lấy chữ
  const tep = e.clipboardData?.getData('text/plain') ? [] : Array.from(e.clipboardData?.files || []);
  if (tep.length) { e.preventDefault(); if ($('#cot-chat').contains(document.activeElement)) themTepChat(tep); else themChoGui(tep); }
});

// ================= ghi âm và chuyển tiếng thành chữ =================
let dangGhi = false, mayGhi = null, luongAm = null;
let phienGhi = null, batDauPhien = null, hangDoiGui = Promise.resolve();
let giayDaGhi = 0, henDongHo = null, mocDongHo = 0;
let dangNgat = false;

function veNutGhi() {
  const n = $('#nut-ghi');
  n.textContent = dangGhi ? 'Tạm dừng' : (buoi.muc.some((x) => x.loai === 'chu') || (buoi.meta.ghiAm || []).length ? 'Tiếp tục ghi âm' : 'Bắt đầu ghi âm');
  n.className = 'nut ' + (dangGhi ? 'toi' : 'do');
  $('#nut-ngat').hidden = !dangGhi;
  $('#den-ghi').classList.toggle('ghi', dangGhi);
}
function veDongHo() {
  const s = Math.floor(giayDaGhi + (dangGhi ? (Date.now() - mocDongHo) / 1000 : 0));
  const p = (x) => String(x).padStart(2, '0');
  $('#dong-ho').textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

function guiKhucAm(blob, id, phien, bd) {
  hangDoiGui = hangDoiGui.then(async () => {
    for (let lan = 0; lan < 5; lan++) {
      try { await api(`/api/buoi/${id}/ghi-am?phien=${phien}&batDau=${encodeURIComponent(bd)}`, { method: 'POST', body: blob }); return; }
      catch { await new Promise((r) => setTimeout(r, 1500)); }
    }
    bao('Không lưu được một phần ghi âm. Vui lòng kiểm tra ứng dụng còn hoạt động hay không.', true, 8);
  });
}

async function batDauGhi() {
  try {
    if (!luongAm) luongAm = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  } catch { bao('Ứng dụng chưa được cấp quyền dùng micro. Nhấn biểu tượng ổ khoá cạnh thanh địa chỉ, cho phép Micro rồi thử lại.', true, 10); return; }
  doTieng();
  moDoanMoi();
  dangGhi = true; mocDongHo = Date.now();
  clearInterval(henDongHo); henDongHo = setInterval(() => { veDongHo(); xetTuNgat(); }, 500);
  $('#bao-mang').hidden = navigator.onLine;
  if (buoi.meta.trangThai !== 'dang-hoc') api(`/api/buoi/${buoi.id}/trang-thai`, { method: 'POST', json: { trangThai: 'dang-hoc' } });
  veNutGhi(); veDongThoiGian();
}

// mỗi đoạn là một tệp ghi âm riêng, 10 giây đẩy một khúc xuống ổ đĩa
function moDoanMoi() {
  const id = buoi.id, bd = new Date().toISOString(), phien = 'ghi-' + bd.replace(/[-:]/g, '').replace(/\..*/, '');
  const m = new MediaRecorder(luongAm, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 32000 });
  m.ondataavailable = (e) => { if (e.data && e.data.size) guiKhucAm(e.data, id, phien, bd); };
  m.start(10000);
  mayGhi = m; batDauPhien = bd; phienGhi = phien;
}
// dừng máy ghi của một đoạn, chờ khúc tiếng cuối xuống ổ đĩa rồi báo đoạn đã xong để máy nghe lại
async function dongDoan(m, phien) {
  const id = buoi.id;
  if (m && m.state !== 'inactive') await new Promise((r) => { m.addEventListener('stop', r, { once: true }); m.stop(); });
  await hangDoiGui;
  try { await api(`/api/buoi/${id}/doan/${phien}/xong`, { method: 'POST' }); } catch (er) { bao('Chưa lưu được đoạn: ' + er.message, true); }
}
async function ngatDoan() {
  if (!dangGhi || dangNgat) return;
  if (Date.now() - new Date(batDauPhien) < 3000) { bao('Đoạn vừa bắt đầu, vui lòng chờ vài giây rồi chuyển đoạn'); return; }
  dangNgat = true;
  const cu = mayGhi, phienCu = phienGhi;
  try {
    moDoanMoi(); // mở đoạn mới trước rồi mới đóng đoạn cũ, để không mất tiếng ở chỗ nối
    veDongThoiGian();
    await dongDoan(cu, phienCu);
    await capNhat();
  } catch (er) { bao('Không chuyển được đoạn: ' + er.message, true, 8); } finally { dangNgat = false; }
}
$('#nut-ngat').addEventListener('click', ngatDoan);
// tới giờ tự ngắt thì chờ thầy nghỉ câu, quá 30 giây thì ngắt luôn
function xetTuNgat() {
  if (!dangGhi || dangNgat || !cauHinh.phutTuNgat) return;
  const qua = (Date.now() - new Date(batDauPhien)) / 1000 - cauHinh.phutTuNgat * 60;
  if (qua >= 0 && (dangLang || qua > 30)) ngatDoan();
}

// đo tiếng vào micro: biết lúc thầy nghỉ câu để tự ngắt, báo khi micro im lâu
let dangLang = false, henDoTieng = null;
function doTieng() {
  if (henDoTieng) return;
  const ngu = new AudioContext(), do1 = ngu.createAnalyser();
  do1.fftSize = 32768; // khoảng 0,7 giây tiếng gần nhất
  ngu.createMediaStreamSource(luongAm).connect(do1);
  const mau = new Float32Array(do1.fftSize);
  let nen = 0, lucCoTieng = Date.now();
  henDoTieng = setInterval(() => {
    if (!dangGhi) { lucCoTieng = Date.now(); return; }
    do1.getFloatTimeDomainData(mau);
    const ca = Math.sqrt(mau.reduce((s, x) => s + x * x, 0) / mau.length);
    nen = nen ? nen * 0.985 + ca * 0.015 : ca;
    dangLang = ca < nen * 0.3;
    if (ca > 0.0015) lucCoTieng = Date.now();
    const v = $('#bao-micro'); if (v) v.hidden = Date.now() - lucCoTieng <= 20000;
  }, 250);
}
window.addEventListener('offline', () => { $('#bao-mang').hidden = !dangGhi; });
window.addEventListener('online', () => { $('#bao-mang').hidden = true; });

async function dungGhi() {
  dangGhi = false;
  giayDaGhi += (Date.now() - mocDongHo) / 1000; clearInterval(henDongHo); veDongHo();
  $('#bao-mang').hidden = true;
  veNutGhi();
  await dongDoan(mayGhi, phienGhi);
  await capNhat(); veNutGhi();
}
$('#nut-ghi').addEventListener('click', () => (dangGhi ? dungGhi() : batDauGhi()));
window.addEventListener('beforeunload', (e) => { if (dangGhi || choGui.length) { e.preventDefault(); e.returnValue = ''; } });

$('#nut-ket-thuc').addEventListener('click', async () => {
  if (!confirm('Kết thúc buổi học? Việc ghi âm sẽ dừng và Trợ lý AI tự làm bản Recap trong ô trò chuyện.')) return;
  if (dangGhi) await dungGhi();
  await api(`/api/buoi/${buoi.id}/trang-thai`, { method: 'POST', json: { trangThai: 'da-xong' } });
  await chaySkill('recap');
});

// ================= điện thoại =================
$('#nut-dien-thoai').addEventListener('click', async () => {
  try {
    const kq = await api(`/api/buoi/${buoi.id}/dien-thoai`);
    if (!kq.lien.length) { bao('Máy tính chưa kết nối mạng. Vui lòng kết nối Wi-Fi rồi thử lại.', true, 8); return; }
    $('#qr').innerHTML = kq.qr || '<p class="mo">Không tạo được mã QR. Vui lòng nhập địa chỉ bên dưới trên điện thoại.</p>';
    $('#lien-dt').textContent = kq.lien[0];
    $('#hop-dien-thoai').showModal();
  } catch (er) { bao(er.message, true); }
});

document.addEventListener('DOMContentLoaded', diTheoDuong); // chờ các tệp giao diện phía sau nạp xong
