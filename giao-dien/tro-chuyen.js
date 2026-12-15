'use strict';
// Cửa sổ trò chuyện với Claude ở cột giữa. Dùng chung $, api, md, esc, bao, buoi của app.js.
const khungChat = $('#tin-chat'), oTin = $('#o-tin');
let tuyChon = null, cuoc = null; // cuoc: cuộc đang mở, null là cuộc mới chưa gửi gì
let chonModel = '', chonMuc = '', chonNao = '', tepChat = [], dangTaiTep = 0, henChat = null, dangGuiTin = false;
const nhapDo = new Map(); // chữ đang gõ dở của từng cuộc
const tenNao = (d) => (d ? d.split(/[\\/]/).filter(Boolean).pop() : 'Không dùng bộ não');
const dangTraLoi = () => dangGuiTin || !!cuoc?.dangChay;

async function moChat() {
  clearTimeout(henChat); cuoc = null; tepChat = []; oTin.value = ''; chonSkill(null);
  await taiSkill();
  try {
    tuyChon = await api('/api/chat/tuy-chon');
    ({ model: chonModel, muc: chonMuc, boNao: chonNao } = tuyChon.chon); taiSkillMay();
    const ds = await api(`/api/buoi/${buoi.id}/chat`);
    const nho = sessionStorage.getItem('cuoc-' + buoi.id), c = ds.find((x) => x.id === nho) || (nho === 'moi' ? null : ds[0]);
    if (c) return moCuoc(c.id);
  } catch (er) { bao(er.message, true); }
  veChat(true);
}
async function moCuoc(id) {
  const idBuoi = buoi.id;
  try {
    const c = await api(`/api/buoi/${idBuoi}/chat/${id}`);
    if (buoi?.id !== idBuoi) return;
    if (cuoc?.id !== id) doiONhap(id);
    cuoc = c; chonNao = c.boNao; sessionStorage.setItem('cuoc-' + idBuoi, id);
    veChat(true); theoDoiChat();
  } catch (er) { bao(er.message, true); }
}
function doiONhap(id) { nhapDo.set(cuoc?.id || 'moi', oTin.value); oTin.value = nhapDo.get(id || 'moi') || ''; chinhCaoTin(); }
function cuocMoi() { clearTimeout(henChat); if (cuoc) { doiONhap(null); cuoc = null; } sessionStorage.setItem('cuoc-' + buoi.id, 'moi'); veChat(true); oTin.focus(); }
function theoDoiChat() {
  clearTimeout(henChat);
  if (!cuoc?.dangChay) return;
  const id = cuoc.id, idBuoi = buoi.id;
  henChat = setTimeout(async () => {
    try { const c = await api(`/api/buoi/${idBuoi}/chat/${id}`); if (cuoc?.id !== id || buoi?.id !== idBuoi) return; cuoc = c; veChat(); } catch { /* mất kết nối tạm thời, lượt sau thử lại */ }
    theoDoiChat();
  }, 350);
}

// chạy thẳng một skill trong cuộc mới, dùng khi kết thúc buổi học
async function chaySkill(skill) {
  cuocMoi();
  try { const { cid } = await api(`/api/buoi/${buoi.id}/chat`, { method: 'POST', json: { skill, tin: '', boNao: chonNao, model: chonModel, muc: chonMuc } }); await moCuoc(cid); }
  catch (er) { bao(er.message, true, 8); }
}

// ----- vẽ -----
const veBuoc = (ds, mo) => (ds?.length ? `<details class="buoc"${mo ? ' open' : ''}><summary>${mo ? 'Đang xem' : `Đã xem ${ds.filter((x) => x.loai !== 'loi').length} mục`}</summary>${ds.map((x) => `<div class="b-${x.loai}">${esc(x.chu)}</div>`).join('')}</details>` : '');
const veTepChat = (ds) => (ds?.length ? `<div class="tep-tin">${ds.map((t) => (/\.(png|jpe?g|webp|gif|bmp)$/i.test(t) ? `<img src="/tep/${buoi.id}/${encodeURI(t)}" alt="Ảnh đính kèm">` : `<a href="/tep/${buoi.id}/${encodeURI(t)}" target="_blank">${esc(t.split('/').pop().replace(/^[0-9a-f]{6}-/, ''))}</a>`)).join('')}</div>` : '');
const nutLuu = (t, i) => (typeof t.daLuu === 'string' ? `<button type="button" data-mo-the="${t.daLuu}">Mở trong Kết quả</button>` : t.daLuu ? '<span>Đã lưu vào Bài tập</span>' : `<button type="button" data-luu="${i}">Lưu vào Kết quả</button>`);
function veTin(t, i) {
  if (t.vai === 'toi') return `<div class="tin toi">${veTepChat(t.tep)}${t.skill ? `<span class="nhan-skill">${esc(t.skill)}</span>` : ''}${t.chu ? `<div class="bong">${esc(t.chu)}</div>` : ''}</div>`;
  return `<div class="tin ai">${veBuoc(t.buoc)}<div class="md">${md(t.chu, buoi.id)}</div>${t.loi ? `<p class="tin-loi">Không trả lời được: ${esc(t.loi)}</p>` : ''}${t.dung ? '<p class="mo nho">Đã dừng theo yêu cầu.</p>' : ''}
    <div class="chan-tin">${t.chu ? `<button type="button" data-chep="${i}">Sao chép</button>${nutLuu(t, i)}` : ''}<span>${esc(t.model)} · ${esc(t.muc)} · ${t.giay} giây</span></div></div>`;
}
// các thao tác Claude đang xin phép; chỉ vẽ lại khi danh sách đổi để không mất cú bấm. Trả về true khi có lời xin mới
function veXinPhep(ds) {
  const o = khungChat.querySelector('.xin-phep'), van = ds.map((x) => x.id).join(); if (!o || (o.vanTay || '') === van) return false;
  o.vanTay = van;
  o.innerHTML = ds.map((x) => `<div class="the-xin"><b>${esc(x.ten)}</b>${x.chiTiet ? `<pre>${esc(x.chiTiet)}</pre>` : ""}<div class="hang-nut"><button type="button" class="nut chinh nho" data-xin="${esc(x.id)}" data-tra="mot">Cho phép</button>${x.caCuoc ? `<button type="button" class="nut phu nho" data-xin="${esc(x.id)}" data-tra="ca">Cho phép cả cuộc này</button>` : ''}<button type="button" class="nut phu nho" data-xin="${esc(x.id)}" data-tra="khong">Không cho phép</button></div></div>`).join('');
  return ds.length > 0;
}
function veChat(xuongCuoi) {
  const oCuoi = xuongCuoi || khungChat.scrollHeight - khungChat.scrollTop - khungChat.clientHeight < 80;
  $('#ten-chat').textContent = cuoc ? cuoc.ten : 'Cuộc trò chuyện mới';
  const tin = cuoc?.tin || [], l = cuoc?.dangChay;
  // tin cũ giữ nguyên, chỉ vẽ lại tin cuối và phần đang trả lời
  const van = (cuoc?.id || '') + '|' + tin.map((t) => t.gio + (t.daLuu || '')).join() + (tin.length ? '' : dsSkill.map((s) => s.ten).join());
  if (khungChat.vanTay !== van) {
    khungChat.vanTay = van;
    khungChat.innerHTML = (tin.length ? tin.map(veTin).join('') : '<div class="chao"><b>Bạn cần hỗ trợ gì?</b><p>Chọn một skill, hoặc nhập câu hỏi bất kỳ về buổi này.</p>' + theSkill() + '</div>')
      + (tin.length && tin[tin.length - 1].vai === 'toi' && !l ? '<p class="mo nho">Câu trả lời này bị ngắt giữa chừng. Hãy gửi lại.</p>' : '') + '<div class="dang-chay"></div><div class="xin-phep"></div>';
  }
  const o = khungChat.querySelector('.dang-chay');
  const viecCho = l?.xin?.length;
  o.innerHTML = l ? `<div class="tin ai">${veBuoc(l.buoc, !l.chu)}${l.chu ? `<div class="md">${md(l.chu, buoi.id)}</div>` : ''}<p class="dang-nghi"><i></i>${viecCho ? 'Chờ bạn cho phép' : l.chu ? 'Đang trả lời' : 'Đang làm'} · ${l.giay} giây</p></div>` : '';
  const coMoi = veXinPhep(l?.xin || []);
  if (oCuoi || coMoi) khungChat.scrollTop = khungChat.scrollHeight;
  veNutChat();
}
function veNutChat() {
  $('#nut-nao').innerHTML = `<span>${esc(tenNao(chonNao))}</span>`; $('#nut-nao').title = chonNao || 'Không dùng bộ não';
  const m = tuyChon?.model.find((x) => x.id === chonModel), k = tuyChon?.muc.find((x) => x.id === chonMuc);
  $('#nut-model').innerHTML = `<span>${esc(m?.ten || '')} · ${esc(k?.ten || '')}</span>`;
  const coChu = !!(oTin.value.trim() || tepChat.length || skillChon), n = $('#nut-gui-tin'), chay = dangTraLoi() && !(cuoc?.dangChay && coChu); // đang trả lời mà có chữ thì nút là gửi thêm
  n.classList.toggle('dung', chay); const hinh = chay ? 'dung' : 'gui'; if (n.dataset.hinh !== hinh) { n.dataset.hinh = hinh; n.innerHTML = ic(hinh); }
  n.title = chay ? 'Dừng' : 'Gửi'; n.setAttribute('aria-label', n.title);
  n.disabled = !chay && (dangTaiTep > 0 || !coChu);
}

// ----- ô nhập -----
const chinhCaoTin = () => { oTin.style.height = 'auto'; oTin.style.height = Math.min(180, oTin.scrollHeight + 2) + 'px'; veNutChat(); };
oTin.addEventListener('input', chinhCaoTin);
oTin.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); guiTin(); } });
$('#form-chat').addEventListener('submit', (e) => { e.preventDefault(); if ($('#nut-gui-tin').classList.contains('dung')) dungTraLoi(); else guiTin(); });
async function guiTin() {
  let tin = oTin.value.trim(), sk = skillChon; const tep = tepChat, idBuoi = buoi.id;
  const go = !sk && tin.match(/^\/([\w:.-]+)(?:\s+([\s\S]*))?$/), goSkill = go && skillMay.find((s) => s.ten === go[1]); // gõ tay cả tên skill
  if (goSkill) { sk = goSkill; tin = (go[2] || '').trim(); }
  if ((!tin && !tep.length && !sk) || dangTaiTep || dangGuiTin) return;
  dangGuiTin = true; oTin.value = ''; tepChat = []; chonSkill(null); veTepCho(); chinhCaoTin();
  try {
    const { cid } = await api(`/api/buoi/${idBuoi}/chat`, { method: 'POST', json: { cid: cuoc?.id, tin, skill: sk?.may ? undefined : sk?.id, skillMay: sk?.may ? sk.ten : undefined, boNao: chonNao, model: chonModel, muc: chonMuc, tep: tep.map((t) => t.tep) } });
    for (const t of tep) if (t.xem) URL.revokeObjectURL(t.xem);
    if (buoi?.id === idBuoi) { if (!cuoc) cuoc = { id: cid }; await moCuoc(cid); }
  } catch (er) { if (buoi?.id === idBuoi) { oTin.value = [tin, oTin.value].filter(Boolean).join('\n'); tepChat = [...tep, ...tepChat]; if (sk) chonSkill(sk.id); veTepCho(); } bao('Chưa gửi được: ' + er.message, true, 7); }
  finally { dangGuiTin = false; chinhCaoTin(); }
}
async function dungTraLoi() { if (cuoc?.dangChay) try { await api(`/api/buoi/${buoi.id}/chat/${cuoc.id}/dung`, { method: 'POST' }); } catch (er) { bao(er.message, true); } }

// ----- tệp đính kèm -----
function veTepCho() {
  const o = $('#tep-chat'); o.hidden = !tepChat.length;
  o.innerHTML = tepChat.map((x, i) => `<div class="tep-cho">${x.xem ? `<img src="${x.xem}" alt="${esc(x.ten)}">` : `<span>${esc(x.ten)}</span>`}<button type="button" data-bo="${i}" title="Bỏ tệp này" aria-label="Bỏ tệp này">×</button></div>`).join('');
  veNutChat();
}
async function themTepChat(ds) {
  const idBuoi = buoi.id;
  for (const f of ds) {
    dangTaiTep++; veNutChat();
    try {
      const { tep } = await api(`/api/buoi/${idBuoi}/chat-tep?ten=${encodeURIComponent(f.name)}`, { method: 'POST', body: f });
      if (buoi?.id === idBuoi) tepChat.push({ tep, ten: f.name, xem: /^image\/(?!heic|heif)/.test(f.type) ? URL.createObjectURL(f) : '' });
    } catch (er) { bao(er.message, true); }
    dangTaiTep--; veTepCho();
  }
  oTin.focus();
}
$('#tep-chat').addEventListener('click', (e) => { if (e.target.dataset.bo) { tepChat.splice(+e.target.dataset.bo, 1); veTepCho(); } });
$('#chon-tep-chat').addEventListener('change', (e) => { themTepChat(Array.from(e.target.files)); e.target.value = ''; });
const cotChat = $('#cot-chat');
cotChat.addEventListener('dragover', (e) => { e.preventDefault(); cotChat.classList.add('dang-tha'); });
cotChat.addEventListener('dragleave', (e) => { if (!cotChat.contains(e.relatedTarget)) cotChat.classList.remove('dang-tha'); });
cotChat.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); cotChat.classList.remove('dang-tha'); themTepChat(Array.from(e.dataTransfer.files)); });

// ----- nút trong khung tin -----
khungChat.addEventListener('click', async (e) => {
  const { chep, luu, moThe, xin, tra } = e.target.dataset;
  if (xin) {
    e.target.closest('.the-xin').querySelectorAll('button').forEach((n) => (n.disabled = true));
    try { await api(`/api/buoi/${buoi.id}/chat/${cuoc.id}/cho-phep`, { method: 'POST', json: { id: xin, tra } }); } catch (er) { bao(er.message, true); khungChat.querySelector('.xin-phep').vanTay = null; }
    return;
  }
  if (moThe) { if (theKQ(moThe)) moKQ(moThe); else bao('Thẻ này đã bị xoá khỏi Kết quả', true); return; }
  if (e.target.tagName === 'IMG') { const v = document.createElement('div'); v.className = 'xem-anh'; v.innerHTML = `<img src="${e.target.src}">`; v.onclick = () => v.remove(); document.body.append(v); return; }
  try {
    if (chep) { await navigator.clipboard.writeText(cuoc.tin[chep].chu); e.target.textContent = 'Đã sao chép'; setTimeout(() => (e.target.textContent = 'Sao chép'), 1500); }
    if (luu) { e.target.disabled = true; cuoc.tin[luu].daLuu = (await api(`/api/buoi/${buoi.id}/chat/${cuoc.id}/luu/${luu}`, { method: 'POST' })).id; await capNhat(); veChat(); bao('Đã lưu vào Kết quả'); }
  } catch (er) { e.target.disabled = false; bao(er.message, true); }
});

// ----- bảng chọn: bộ não, model, lịch sử -----
const bang = $('#bang-chon');
function moBang(nut, html, bam) {
  if (!bang.hidden && bang.nut === nut) return dongBang();
  bang.innerHTML = html; bang.nut = nut; bang.bam = bam; bang.hidden = false;
  const r = nut.getBoundingClientRect(), duoi = r.top < innerHeight / 2;
  bang.style.left = Math.max(8, Math.min(r.left, innerWidth - bang.offsetWidth - 8)) + 'px';
  bang.style.top = duoi ? r.bottom + 6 + 'px' : ''; bang.style.bottom = duoi ? '' : innerHeight - r.top + 6 + 'px';
}
function dongBang() { bang.hidden = true; bang.nut = null; }
document.addEventListener('mousedown', (e) => { if (!bang.hidden && !bang.contains(e.target) && !bang.nut?.contains(e.target)) dongBang(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') dongBang(); });
bang.addEventListener('click', (e) => { const n = e.target.closest('button'); if (n && !n.disabled) bang.bam(n); });
const dongChon = (thuoc, ten, phu, chon, khoa) => `<button type="button" ${thuoc}${khoa ? ' disabled' : ''} class="${chon ? 'chon' : ''}"><b>${esc(ten)}</b>${phu ? `<span>${esc(phu)}</span>` : ''}</button>`;

$('#nut-model').addEventListener('click', async () => {
  try { tuyChon = await api('/api/chat/tuy-chon'); } catch (er) { bao(er.message, true); return; }
  moBang($('#nut-model'), '<p>Model</p>' + tuyChon.model.map((m) => dongChon(`data-model="${m.id}"`, m.ten, m.dungDuoc ? m.moTa : 'Cần cập nhật Claude Code trên máy', m.id === chonModel, !m.dungDuoc)).join('')
    + '<p>Mức suy nghĩ</p><div class="muc-nghi">' + tuyChon.muc.map((m) => dongChon(`data-muc="${m.id}"`, m.ten, '', m.id === chonMuc)).join('') + '</div>', (n) => {
    if (n.dataset.model) chonModel = n.dataset.model; else chonMuc = n.dataset.muc;
    bang.querySelectorAll('[data-model]').forEach((x) => x.classList.toggle('chon', x.dataset.model === chonModel));
    bang.querySelectorAll('[data-muc]').forEach((x) => x.classList.toggle('chon', x.dataset.muc === chonMuc));
    veNutChat();
  });
});
function doiNao(d) {
  dongBang(); if (d === chonNao) return;
  // mỗi cuộc trò chuyện gắn với một bộ não, đổi bộ não là sang cuộc mới
  if (cuoc) { const chu = oTin.value; cuocMoi(); oTin.value = chu; chinhCaoTin(); bao(`Đã mở cuộc trò chuyện mới với ${tenNao(d)}. Cuộc cũ nằm trong Lịch sử.`); }
  chonNao = d; veNutChat(); taiSkillMay(); oTin.focus();
}
$('#nut-nao').addEventListener('click', async () => {
  try { tuyChon = await api('/api/chat/tuy-chon'); } catch (er) { bao(er.message, true); return; }
  moBang($('#nut-nao'), '<p>Bộ não</p><div class="ds-cuon">' + tuyChon.boNao.map((n) => dongChon(`data-nao="${esc(n.duong)}"`, n.ten, n.duong, n.duong === chonNao)).join('') + '</div>'
    + dongChon('data-nao=""', 'Không dùng bộ não', 'Làm việc trong thư mục buổi học', !chonNao) + dongChon('data-khac', 'Chọn thư mục khác...', ''), (n) => ('khac' in n.dataset ? (dongBang(), moHopThuMuc()) : doiNao(n.dataset.nao)));
});
$('#nut-lich-su').addEventListener('click', async () => {
  let ds; try { ds = await api(`/api/buoi/${buoi.id}/chat`); } catch (er) { bao(er.message, true); return; }
  moBang($('#nut-lich-su'), '<p>Lịch sử trò chuyện của buổi học</p>' + (ds.length ? '<div class="ds-cuon">' + ds.map((c) => dongChon(`data-cuoc="${c.id}"`, c.ten, `${gioPhut(c.gio)}${c.boNao ? ' · ' + c.boNao : ''}${c.choPhep ? ' · chờ bạn cho phép' : c.dangChay ? ' · đang trả lời' : ''}`, c.id === cuoc?.id)).join('') + '</div>' : '<p class="mo">Chưa có cuộc trò chuyện nào.</p>'), (n) => { dongBang(); moCuoc(n.dataset.cuoc); });
});
$('#nut-cuoc-moi').addEventListener('click', cuocMoi);

// ----- hộp chọn thư mục khác -----
let thuMucDangXem = '';
async function xemThuMuc(d) {
  try {
    const t = await api('/api/chat/thu-muc?p=' + encodeURIComponent(d)); thuMucDangXem = t.duong;
    $('#duong-thu-muc').textContent = t.duong || 'Máy tính này'; $('#nut-chon-thu-muc').disabled = !t.duong;
    $('#ds-thu-muc').innerHTML = (t.cha !== null ? `<button type="button" data-d="${esc(t.cha)}">Lên thư mục trên</button>` : '') + (t.con.map((c) => `<button type="button" data-d="${esc(c.duong)}"><b>${esc(c.ten)}</b>${c.laNao ? '<span>bộ não</span>' : ''}</button>`).join('') || '<p class="mo nho">Không có thư mục con.</p>');
  } catch (er) { bao(er.message, true); }
}
let chonXong = null; // việc làm với thư mục vừa chọn; ô chat dùng để đổi bộ não, màn hình Cài đặt dùng để chọn nơi lưu
function moHopThuMuc(xong, tu = chonNao) { chonXong = typeof xong === 'function' ? xong : null; $('#hop-thu-muc').showModal(); xemThuMuc(tu ? tu.replace(/[\\/][^\\/]+$/, '\\') : ''); }
$('#ds-thu-muc').addEventListener('click', (e) => { const n = e.target.closest('button'); if (n) xemThuMuc(n.dataset.d); });
$('#nut-chon-thu-muc').addEventListener('click', async () => {
  if (chonXong) { const d = thuMucDangXem; $('#hop-thu-muc').close(); try { await chonXong(d); } catch (er) { bao(er.message, true); } return; }
  try { const n = await api('/api/chat/bo-nao', { method: 'POST', json: { duong: thuMucDangXem } }); $('#hop-thu-muc').close(); doiNao(n.duong); } catch (er) { bao(er.message, true); }
});

// nút "Hỏi AI về đoạn này" ở cột 1
function hoiVeDoan(so, ten) {
  const dau = `Đoạn ${so}${ten ? ` (${ten})` : ''}: `;
  if (!oTin.value.startsWith(dau)) oTin.value = dau + oTin.value.replace(/^Đoạn \d+( \(.*?\))?: /, '');
  chinhCaoTin(); oTin.focus(); oTin.setSelectionRange(oTin.value.length, oTin.value.length);
}
