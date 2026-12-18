'use strict';
// Màn hình Cài đặt: lần đầu mở app thì tự hiện. Mỗi mục báo rõ đã được hay còn thiếu gì.
const hopCD = $('#hop-cai-dat');
let trangThaiCD = null, henCD = null;

function veCaiDat(dienO = false) {
  const t = trangThaiCD; if (!t) return;
  for (const [m, x] of Object.entries(t)) {
    const o = hopCD.querySelector(`[data-muc="${m}"]`); if (!o) continue;
    const phu = m === 'boNao';
    o.classList.toggle('dat', x.ok); o.classList.toggle('thieu', !x.ok && !phu);
    o.querySelector('.tt-cd').textContent = x.chu;
  }
  $('#nut-dang-nhap').hidden = !t.claude.chuaDangNhap; $('#nut-cai-claude').hidden = t.claude.ok || t.claude.chuaDangNhap;
  $('#nut-cai-ffmpeg').hidden = t.ffmpeg.ok; $('#nut-bo-nao').hidden = !t.boNao.duong; $('#nho-ai-nao').hidden = t.boNao.ok;
  if (dienO) { $('#o-noi-luu').value = t.noiLuu.goiY; $('#o-tu-ngat').value = cauHinh.phutTuNgat; $('#o-khoa-nghe').value = ''; }
  const thieu = ['noiLuu', 'claude', 'khoa'].filter((m) => !t[m].ok).length;
  $('#tom-cd').textContent = thieu ? `Còn ${thieu} mục cần làm để dùng đủ chức năng. Mục nào xong sẽ có dấu tích xanh.` : 'Đã đủ. Bạn có thể bắt đầu ghi bài giảng.';
}
async function taiCaiDat(dienO) { try { trangThaiCD = await api('/api/cai-dat'); veCaiDat(dienO); } catch (er) { bao(er.message, true); } }
async function moCaiDat() {
  $('#tom-cd').textContent = 'Đang kiểm tra máy...';
  if (!hopCD.open) hopCD.showModal();
  await taiCaiDat(true);
}
hopCD.addEventListener('close', () => { clearInterval(henCD); henCD = null; $('#o-khoa-nghe').value = ''; });

// nút đang chạy thì khoá lại, xong mở ra
async function bamCD(nut, chu, viec) {
  const cu = nut.textContent; nut.disabled = true; nut.textContent = chu;
  try { await viec(); } catch (er) { bao(er.message, true, 9); } finally { nut.disabled = false; nut.textContent = cu; }
}
const luuNoiLuu = async () => { cauHinh = { ...await api('/api/cau-hinh', { method: 'POST', json: { thuMucLuu: $('#o-noi-luu').value, phutTuNgat: Number($('#o-tu-ngat').value) } }), daCaiDat: true }; };

$('#nut-luu-khoa').addEventListener('click', (e) => bamCD(e.target, 'Đang thử...', async () => {
  const r = await api('/api/cai-dat/khoa', { method: 'POST', json: { khoa: $('#o-khoa-nghe').value } });
  $('#o-khoa-nghe').value = ''; bao(r.chu); await taiCaiDat();
}));
$('#nut-dang-nhap').addEventListener('click', (e) => bamCD(e.target, 'Đang mở...', async () => {
  await api('/api/cai-dat/dang-nhap', { method: 'POST', json: {} });
  bao('Làm theo cửa sổ đăng nhập vừa mở. Đăng nhập xong, mục này tự chuyển sang tích xanh.', false, 10);
  clearInterval(henCD); henCD = setInterval(async () => { await taiCaiDat(); if (trangThaiCD?.claude.ok) { clearInterval(henCD); bao('Đã kết nối Claude'); } }, 4000);
}));
$('#nut-thu-claude').addEventListener('click', (e) => bamCD(e.target, 'Đang thử...', async () => {
  const r = await api('/api/cai-dat/thu-claude', { method: 'POST', json: {} }); bao(r.chu, !r.ok, 8);
}));
$('#nut-chon-noi-luu').addEventListener('click', () => moHopThuMuc((d) => { $('#o-noi-luu').value = d; }, $('#o-noi-luu').value));
$('#nut-chon-bo-nao').addEventListener('click', () => moHopThuMuc(async (d) => { await api('/api/chat/bo-nao', { method: 'POST', json: { duong: d, macDinh: true } }); await taiCaiDat(); }, trangThaiCD?.boNao.duong || ''));
$('#nut-bo-nao').addEventListener('click', async () => { try { await api('/api/chat/bo-nao', { method: 'POST', json: { duong: '', macDinh: true } }); await taiCaiDat(); } catch (er) { bao(er.message, true); } });
$('#nut-chep-nao').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(`Mở thư mục ${trangThaiCD.boNao.thuMucApp}, làm theo Bước 5 trong tệp CAI-DAT.md: giúp tôi kết nối bộ não đang có, hoặc hỏi tôi từng câu rồi tạo bộ não mới.`); bao('Đã chép. Dán vào Claude Code để bắt đầu', false, 8); }
  catch { bao('Trình duyệt không cho sao chép', true); }
});
$('#nut-luu-cai-dat').addEventListener('click', (e) => bamCD(e.target, 'Đang lưu...', async () => {
  await luuNoiLuu();
  tuyChon = null; hopCD.close(); bao('Đã lưu cài đặt'); moManDau();
}));
$('#nut-cai-dat').addEventListener('click', moCaiDat);
