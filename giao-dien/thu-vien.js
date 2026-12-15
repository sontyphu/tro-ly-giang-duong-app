'use strict';
// ================= danh sách buổi học dạng lưới =================
// Bìa mặc định: hình chọn theo chủ đề trong tên, màu chọn cố định theo tên nên mỗi buổi luôn giữ một bìa.
const CHU_DE = [
  ['ten', /khởi nghiệp|startup|start-up|khởi sự/i], ['nao', /\bai\b|agent|claude|gpt|tự động|công nghệ|trí tuệ/i],
  ['loa', /marketing|quảng cáo|thương hiệu|content|nội dung|truyền thông/i], ['cot', /tài chính|doanh thu|lợi nhuận|dòng tiền|bán hàng|\bsale|kinh doanh|đầu tư/i],
  ['nguoi', /nhân sự|lãnh đạo|đội nhóm|quản trị|quản lý|giao tiếp/i],
];
const SO_MAU_BIA = 5;
function biaMacDinh(b, khoa) {
  const hinh = (CHU_DE.find(([, r]) => r.test(b.ten)) || CHU_DE.find(([, r]) => r.test(khoa)) || ['sach'])[0];
  const so = [...(khoa + b.ten)].reduce((s, c) => (s * 31 + c.codePointAt(0)) >>> 0, 7) % SO_MAU_BIA;
  return `<div class="bia-mac-dinh bia-${so}">${ic(hinh)}</div>`;
}
const thoiLuong = (s) => { const p = Math.round(s / 60); return !p ? 'dưới 1 phút' : p < 60 ? `${p} phút` : `${Math.floor(p / 60)} giờ${p % 60 ? ` ${p % 60} phút` : ''}`; };
const ngayDep = (n) => n.split('-').reverse().join('/');
let moDaXoa = false, biaCho = null;

async function veThuVien(ds) {
  $('#ds-buoi').innerHTML = ds.length ? ds.map((k) => `<div class="khoa"><h3>${esc(k.khoa)}</h3><div class="luoi">${k.buoi.map((b) => `
    <article class="the-buoi" data-id="${b.id}" data-ten="${esc(b.ten)}">
      <a class="bia" href="#buoi/${b.id}" tabindex="-1" aria-hidden="true">${b.bia ? `<img src="/tep/${b.id}/${encodeURI(b.bia)}" alt="" loading="lazy">` : biaMacDinh(b, k.khoa)}</a>
      ${b.trangThai === 'dang-hoc' ? '<span class="nhan dang">Đang diễn ra</span>' : ''}
      <div class="nut-the"><button type="button" data-doi-bia title="Đổi ảnh bìa" aria-label="Đổi ảnh bìa">${ic('anh')}</button>${b.bia ? `<button type="button" data-bo-bia title="Dùng lại bìa mặc định" aria-label="Dùng lại bìa mặc định">${ic('hoan')}</button>` : ''}<button type="button" data-xoa-buoi title="Xoá buổi học" aria-label="Xoá buổi học">${ic('thung')}</button></div>
      <a class="chu-the" href="#buoi/${b.id}"><b>${esc(b.ten)}</b><span>${ngayDep(b.ngay)}${b.soDoan ? ` · ${b.soDoan} đoạn · ${thoiLuong(b.giay)}` : ' · Chưa ghi âm'}</span></a>
    </article>`).join('')}</div></div>`).join('') : '<p class="mo">Chưa có buổi học nào. Hãy tạo buổi học đầu tiên.</p>';
  const xoa = await api('/api/buoi-da-xoa');
  $('#buoi-da-xoa').innerHTML = xoa.length ? `<button type="button" class="nut phu nho" data-mo-da-xoa>Buổi học đã xoá (${xoa.length})</button>${moDaXoa ? xoa.map((x) => `<div class="nguon-xoa"><span>${esc(x.ten)} <span class="mo">· ${esc(x.khoa)} · ${ngayDep(x.ngay)}</span></span><button type="button" class="nut phu nho" data-khoi-phuc-buoi="${x.ma}">Khôi phục</button></div>`).join('') : ''}` : '';
}

$('#ds-buoi').addEventListener('click', async (e) => {
  const the = e.target.closest('.the-buoi'), nut = e.target.closest('button'); if (!the || !nut) return;
  const { id, ten } = the.dataset;
  try {
    if ('doiBia' in nut.dataset) { biaCho = id; $('#chon-bia').click(); return; }
    if ('boBia' in nut.dataset) await api(`/api/buoi/${id}/bia`, { method: 'DELETE' });
    if ('xoaBuoi' in nut.dataset) {
      if (!confirm(`Xoá buổi học "${ten}"? Toàn bộ ghi âm, văn bản, ghi chú và kết quả được đưa vào "Buổi học đã xoá" ở cuối danh sách, có thể khôi phục.`)) return;
      await api(`/api/buoi/${id}`, { method: 'DELETE' });
      bao('Đã xoá buổi học. Có thể khôi phục trong "Buổi học đã xoá" ở cuối danh sách.', false, 6);
    }
    await moManDau();
  } catch (er) { bao(er.message, true, 7); }
});
$('#buoi-da-xoa').addEventListener('click', async (e) => {
  const ma = e.target.dataset.khoiPhucBuoi;
  try {
    if (ma) { await api('/api/buoi-da-xoa/' + ma, { method: 'POST' }); bao('Đã khôi phục buổi học'); } else if ('moDaXoa' in e.target.dataset) moDaXoa = !moDaXoa; else return;
    await moManDau();
  } catch (er) { bao(er.message, true, 7); }
});

// thu ảnh về tối đa 1280 điểm ngang trước khi gửi, để trang mở nhanh
async function thuNho(tep) {
  let anh; try { anh = await createImageBitmap(tep); } catch { throw new Error('Không đọc được ảnh này. Hãy dùng ảnh JPG, PNG hoặc WebP.'); }
  const tiLe = Math.min(1, 1280 / anh.width), o = document.createElement('canvas');
  o.width = Math.round(anh.width * tiLe); o.height = Math.round(anh.height * tiLe);
  const v = o.getContext('2d'); v.fillStyle = '#fff'; v.fillRect(0, 0, o.width, o.height); v.drawImage(anh, 0, 0, o.width, o.height);
  return new Promise((r) => o.toBlob(r, 'image/jpeg', 0.86));
}
async function datBia(id, tep) {
  try { await api(`/api/buoi/${id}/bia`, { method: 'POST', body: await thuNho(tep) }); bao('Đã đổi ảnh bìa'); await moManDau(); } catch (er) { bao(er.message, true, 7); }
}
$('#chon-bia').addEventListener('change', (e) => { const tep = e.target.files[0]; e.target.value = ''; if (tep && biaCho) datBia(biaCho, tep); });
// kéo ảnh thả thẳng vào thẻ buổi học cũng được
$('#ds-buoi').addEventListener('dragover', (e) => { const t = e.target.closest('.the-buoi'); if (t) { e.preventDefault(); t.classList.add('dang-tha'); } });
$('#ds-buoi').addEventListener('dragleave', (e) => { const t = e.target.closest('.the-buoi'); if (t && !t.contains(e.relatedTarget)) t.classList.remove('dang-tha'); });
$('#ds-buoi').addEventListener('drop', (e) => { const t = e.target.closest('.the-buoi'), tep = e.dataTransfer.files[0]; if (!t) return; e.preventDefault(); t.classList.remove('dang-tha'); if (tep) datBia(t.dataset.id, tep); });
