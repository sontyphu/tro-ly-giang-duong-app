'use strict';
// ================= chọn, di chuyển, xoá đoạn =================
// chonDoan: null là không ở chế độ chọn; còn lại là tập mã các đoạn đang chọn
let chonDoan = null, chonCuoi = null, dangChuyen = [];
const oChon = (ma, ghi = false) => (chonDoan && !ghi ? `<input type="checkbox" class="o-chon" data-chon="${ma}" aria-label="Chọn đoạn này"${chonDoan.has(ma) ? ' checked' : ''}>` : '');
// thứ tự như trên màn hình: đoạn mới ở trên
function maChonDuoc() {
  const ds = dsDoan(), ma = ds.filter((g) => !laDangGhi(g)).map(maDoan).reverse();
  if (mucTheoDoan(ds)[0].length) ma.push('ngoai');
  return ma;
}
function veThanhChon() {
  const co = maChonDuoc();
  if (chonDoan) for (const m of chonDoan) if (!co.includes(m)) chonDoan.delete(m);
  $('#nut-chon-doan').hidden = !!chonDoan || !co.length;
  $('#thanh-chon').hidden = !chonDoan;
  $$('#dong-thoi-gian > [data-doan]').forEach((el) => el.classList.toggle('duoc-chon', !!chonDoan?.has(el.dataset.doan)));
  if (!chonDoan) return;
  $('#so-chon').textContent = chonDoan.size ? `Đã chọn ${chonDoan.size}` : 'Chọn các đoạn bên dưới';
  $('#nut-chuyen-chon').disabled = $('#nut-xoa-chon').disabled = !chonDoan.size;
  $('#nut-chon-het').textContent = chonDoan.size === co.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
}
function datChon(x) { chonDoan = x; chonCuoi = null; veDongThoiGian(); }
$('#nut-chon-doan').addEventListener('click', () => datChon(new Set()));
$('#nut-thoi-chon').addEventListener('click', () => datChon(null));
$('#nut-chon-het').addEventListener('click', () => { const co = maChonDuoc(); datChon(new Set(chonDoan.size === co.length ? [] : co)); });
$('#nut-chuyen-chon').addEventListener('click', () => moHopChuyen([...chonDoan]));
$('#nut-xoa-chon').addEventListener('click', () => xoaDoan([...chonDoan]));
// đang chọn thì bấm cả dòng tiêu đề cũng là chọn; giữ Shift để chọn một dãy liền nhau
function bamChon(e) {
  if (!chonDoan) return false;
  const ma = e.target.dataset.chon || (e.target.closest('.d-dau') && !e.target.closest('.mui, .o-ten-doan') && e.target.closest('[data-doan]')?.dataset.doan);
  const co = maChonDuoc();
  if (!ma || !co.includes(ma)) return false;
  const bat = !chonDoan.has(ma), i = co.indexOf(ma), j = e.shiftKey && chonCuoi ? co.indexOf(chonCuoi) : i;
  for (const m of co.slice(Math.min(i, j < 0 ? i : j), Math.max(i, j) + 1)) if (bat) chonDoan.add(m); else chonDoan.delete(m);
  chonCuoi = ma; getSelection()?.removeAllRanges();
  veDongThoiGian();
  return true;
}

const goiTen = (ds) => {
  if (ds.length > 1) return `${ds.length} đoạn`;
  if (ds[0] === 'ngoai') return 'nội dung trước khi ghi âm';
  return 'đoạn ' + (dsDoan().findIndex((g) => maDoan(g) === ds[0]) + 1);
};
async function moHopChuyen(ds) {
  try {
    const khoa = await api('/api/khoa-hoc');
    dangChuyen = ds;
    $('#tieu-de-chuyen').textContent = `Di chuyển ${goiTen(ds)}`;
    $('#ds-buoi-den').innerHTML = `<label><input type="radio" name="den" value="moi"> Tạo buổi học mới</label>` + khoa.map((k) => {
      const b = k.buoi.filter((x) => x.id !== buoi.id);
      return b.length ? `<p>${esc(k.khoa)}</p>` + b.map((x) => `<label><input type="radio" name="den" value="${x.id}"> <span>${esc(x.ten)} <span class="mo nho">· ${esc(x.ngay.split('-').reverse().join('/'))}</span></span></label>`).join('') : '';
    }).join('');
    $('#ds-khoa-den').innerHTML = khoa.map((k) => `<option value="${esc(k.khoa)}">`).join('');
    $('#o-khoa-den').value = $('#o-ten-den').value = '';
    chonBuoiDen(); $('#hop-chuyen').showModal();
  } catch (er) { bao(er.message, true); }
}
const buoiDen = () => document.querySelector('#ds-buoi-den input:checked')?.value || '';
function chonBuoiDen() {
  const moi = buoiDen() === 'moi';
  $('#o-buoi-den-moi').hidden = !moi; $('#o-khoa-den').required = $('#o-ten-den').required = moi;
  $('#nut-chuyen').disabled = !buoiDen();
}
$('#ds-buoi-den').addEventListener('change', chonBuoiDen);
$('#form-chuyen').addEventListener('submit', async (e) => {
  e.preventDefault();
  const den = buoiDen(), nut = $('#nut-chuyen');
  nut.disabled = true; nut.textContent = 'Đang chuyển...';
  if (dangChuyen.includes(dangNghe)) dungNghe();
  try {
    const kq = await api(`/api/buoi/${buoi.id}/nguon/di-chuyen`, { method: 'POST', json: { doan: dangChuyen, ...(den === 'moi' ? { buoiMoi: { khoa: $('#o-khoa-den').value, ten: $('#o-ten-den').value } } : { den }) } });
    const ten = goiTen(dangChuyen), gio = dsDoan().filter((g) => dangChuyen.includes(maDoan(g))).map((g) => g.batDau);
    $('#hop-chuyen').close(); chonDoan = null;
    await capNhat();
    // số thứ tự ở buổi mới xếp theo giờ ghi nên thường khác số cũ: nói rõ để dễ tìm
    const so = (await api('/api/buoi/' + kq.id)).meta.ghiAm.map((g, i) => (gio.includes(g.batDau) ? i + 1 : 0)).filter(Boolean);
    const lien = so.length > 1 && so[so.length - 1] - so[0] === so.length - 1;
    $('#chu-chuyen-xong').textContent = `Đã chuyển ${ten} sang buổi "${kq.ten}" thuộc khoá "${kq.khoa}".${so.length ? ` Ở buổi đó, các đoạn xếp theo giờ ghi nên có số mới là đoạn ${lien ? `${so[0]} đến ${so[so.length - 1]}` : so.join(', ')}.` : ''}`;
    $('#nut-mo-buoi-den').hidden = dangGhi; $('#nut-mo-buoi-den').dataset.id = kq.id;
    $('#hop-chuyen-xong').showModal();
  } catch (er) { bao(er.message, true, 7); } finally { nut.disabled = false; nut.textContent = 'Di chuyển'; }
});

$('#nut-mo-buoi-den').addEventListener('click', (e) => { $('#hop-chuyen-xong').close(); location.hash = '#buoi/' + e.target.dataset.id; });

async function xoaDoan(ds) {
  if (!confirm(`Xoá ${goiTen(ds)}? Ghi âm, văn bản, ghi chú và ảnh trong đó được đưa vào "Mục đã xoá" ở cuối cột, có thể khôi phục.`)) return;
  if (ds.includes(dangNghe)) dungNghe();
  try {
    const ten = goiTen(ds);
    await api(`/api/buoi/${buoi.id}/nguon/xoa`, { method: 'POST', json: { doan: ds } });
    chonDoan = null; bao(`Đã xoá ${ten}. Có thể khôi phục trong "Mục đã xoá" ở cuối cột.`, false, 6);
    await capNhat();
  } catch (er) { bao(er.message, true, 7); }
}
const veNguonXoa = (x) => `<div class="nguon-xoa"><span>${esc(x.ten || 'Đoạn chưa có tiêu đề')} <span class="mo">· ${gioPhut(x.batDau)}${x.ketThuc ? ' - ' + gioPhut(x.ketThuc) : ''}${x.soMuc ? ` · ${x.soMuc} ghi chú, tệp` : ''}</span></span><button class="nut phu nho" data-khoi-phuc-nguon="${x.ma}">Khôi phục</button></div>`;
async function khoiPhucNguon(ma) {
  try { await api(`/api/buoi/${buoi.id}/nguon/khoi-phuc/${ma}`, { method: 'POST' }); bao('Đã khôi phục'); await capNhat(); } catch (er) { bao(er.message, true); }
}
