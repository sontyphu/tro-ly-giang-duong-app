'use strict';
// Cột Kết quả: kho thẻ làm ra từ ô trò chuyện, cộng trang ý tưởng người dùng tự viết. Dùng chung $, api, md, esc, bao, buoi của app.js.
let kqMo = null, kqSua = false; // kqMo: mã thẻ đang mở, 'y-tuong' là trang ý tưởng
const dsKQ = $('#ds-kq'), oKQ = $('#mo-kq'), thanKQ = $('#than-kq'), oSuaKQ = $('#sua-kq'), oYTuong = $('#o-y-tuong');
const theKQ = (id) => buoi.ketQua.ds.find((k) => k.id === id);
const demTich = (chu) => { const ds = chu.match(/^\s*[-*+]\s+\[[ xX]\]\s/gm) || []; return ds.length ? `Đã tích ${ds.filter((x) => /\[[xX]\]/.test(x)).length}/${ds.length}` : ''; };
const gioThe = (iso) => { if (!iso) return 'Từ bản app cũ'; const d = new Date(iso), p = (x) => String(x).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`; };

function dongKQ() { kqMo = null; kqSua = false; dsKQ.vanTay = thanKQ.vanTay = null; }
function veKetQua() {
  if (!buoi) return;
  if (kqMo && kqMo !== 'y-tuong' && !theKQ(kqMo)) dongKQ();
  const laY = kqMo === 'y-tuong', k = kqMo && !laY ? theKQ(kqMo) : null;
  dsKQ.hidden = !!kqMo; oKQ.hidden = !kqMo; $('.ba-cot').classList.toggle('dang-doc', !!kqMo);
  if (!kqMo) {
    const yDong = buoi.yTuong.replace(/^# .*\n*/, '').trim();
    const html = `<button type="button" class="the-kq-nho y" data-kq="y-tuong"><b>Ý tưởng của tôi</b><span>${yDong ? esc(yDong.split('\n')[0].replace(/^[-*]\s*/, '').slice(0, 90)) : 'Tự viết, AI không viết vào đây'}</span></button>`
      + (buoi.ketQua.ds.map((x) => `<button type="button" class="the-kq-nho" data-kq="${x.id}"><em>${esc(x.ten)}</em><b>${esc(x.tieuDe)}</b><span>${[gioThe(x.gio), demTich(x.noiDung)].filter(Boolean).join(' · ')}</span></button>`).join('') || '<p class="mo">Chưa lưu gì. Ở ô trò chuyện, bấm "Lưu vào Kết quả" dưới câu trả lời muốn giữ.</p>')
      + (buoi.ketQua.daXoa.length ? `<details class="thung-rac"><summary>Đã xoá (${buoi.ketQua.daXoa.length})</summary>${buoi.ketQua.daXoa.map((x) => `<div class="nguon-xoa"><span>${esc(x.ten)} · ${gioThe(x.gio)}</span><button type="button" class="nut phu nho" data-lay-lai="${x.id}">Khôi phục</button></div>`).join('')}</details>` : '');
    if (dsKQ.vanTay !== html) { const mo = dsKQ.querySelector('details')?.open; dsKQ.vanTay = html; dsKQ.innerHTML = html; if (mo) dsKQ.querySelector('details')?.setAttribute('open', ''); }
    return;
  }
  $('#nut-kq').hidden = laY; oYTuong.hidden = !laY; $('#bao-luu-y-tuong').hidden = !laY;
  thanKQ.hidden = laY || kqSua; oSuaKQ.hidden = laY || !kqSua;
  $('#ten-kq').textContent = laY ? 'Ý tưởng của tôi' : k.ten;
  $('#nut-sua-kq').textContent = kqSua ? 'Lưu' : 'Chỉnh sửa';
  $('#nut-xoa-kq').hidden = kqSua || !k?.gio; $('#nut-word').hidden = $('#nut-chep-kq').hidden = kqSua;
  if (laY) { if (document.activeElement !== oYTuong && !henYTuong) oYTuong.value = buoi.yTuong; return; }
  if (kqSua || thanKQ.vanTay === k.id + k.noiDung) return;
  const cungThe = thanKQ.vanTay?.startsWith(k.id); thanKQ.vanTay = k.id + k.noiDung;
  thanKQ.innerHTML = md(k.noiDung, buoi.id); if (!cungThe) thanKQ.scrollTop = 0;
  thanKQ.querySelectorAll('[data-tich]').forEach((n) => (n.disabled = false));
}
function moKQ(id) { kqMo = id; kqSua = false; thanKQ.vanTay = null; veKetQua(); }

async function luuKQ(k, noiDung) {
  const cu = k.noiDung; k.noiDung = noiDung;
  try { await api(`/api/buoi/${buoi.id}/ket-qua/${k.id}`, { method: 'PUT', json: { noiDung } }); return true; }
  catch (er) { k.noiDung = cu; bao('Chưa lưu được: ' + er.message, true); return false; }
}
dsKQ.addEventListener('click', async (e) => {
  const lay = e.target.dataset.layLai, n = e.target.closest('[data-kq]');
  if (lay) { try { await api(`/api/buoi/${buoi.id}/ket-qua/${lay}/khoi-phuc`, { method: 'POST' }); await capNhat(); } catch (er) { bao(er.message, true); } } else if (n) moKQ(n.dataset.kq);
});
$('#nut-ve-kq').addEventListener('click', () => {
  if (kqSua && oSuaKQ.value !== theKQ(kqMo)?.noiDung && !confirm('Phần đang sửa chưa lưu và sẽ bị bỏ. Bạn vẫn muốn quay lại?')) return;
  dongKQ(); veKetQua();
});
// tích một ô: đổi đúng dòng thứ n trong tệp
thanKQ.addEventListener('change', async (e) => {
  const i = e.target.dataset.tich; if (i === undefined) return;
  const k = theKQ(kqMo); let dem = -1;
  const moi = k.noiDung.replace(/^(\s*[-*+]\s+\[)[ xX](\]\s)/gm, (m, a, c) => (++dem === +i ? a + (e.target.checked ? 'x' : ' ') + c : m));
  if (!(await luuKQ(k, moi))) thanKQ.vanTay = null;
  veKetQua();
});
$('#nut-sua-kq').addEventListener('click', async () => {
  const k = theKQ(kqMo);
  if (!kqSua) { kqSua = true; oSuaKQ.value = k.noiDung; veKetQua(); oSuaKQ.focus(); return; }
  if (await luuKQ(k, oSuaKQ.value)) { kqSua = false; veKetQua(); bao('Đã lưu'); }
});
$('#nut-chep-kq').addEventListener('click', async () => { try { await navigator.clipboard.writeText(theKQ(kqMo).noiDung); bao('Đã sao chép'); } catch { bao('Trình duyệt không cho sao chép', true); } });
$('#nut-word').addEventListener('click', () => { const a = document.createElement('a'); a.href = `/api/buoi/${buoi.id}/ket-qua/${kqMo}/word`; a.click(); });
$('#nut-xoa-kq').addEventListener('click', async () => {
  try { await api(`/api/buoi/${buoi.id}/ket-qua/${kqMo}`, { method: 'DELETE' }); dongKQ(); await capNhat(); bao('Đã xoá. Lấy lại được ở mục "Đã xoá" cuối cột.'); } catch (er) { bao(er.message, true); }
});

let henYTuong = null;
oYTuong.addEventListener('input', () => {
  const idBuoi = buoi.id, o = $('#bao-luu-y-tuong'), chu = oYTuong.value; buoi.yTuong = chu; o.textContent = 'Đang lưu...';
  clearTimeout(henYTuong);
  henYTuong = setTimeout(async () => {
    try { await api(`/api/buoi/${idBuoi}/y-tuong`, { method: 'PUT', json: { noiDung: chu } }); o.textContent = 'Đã lưu'; }
    catch { o.textContent = 'Chưa lưu được, hệ thống sẽ thử lại ở lần nhập tiếp theo'; }
    henYTuong = null;
  }, 800);
});
$('#nut-mo-thu-muc').addEventListener('click', () => api(`/api/buoi/${buoi.id}/mo-thu-muc`, { method: 'POST' }).catch((er) => bao(er.message, true)));
