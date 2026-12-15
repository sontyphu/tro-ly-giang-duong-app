'use strict';
// Skill trong ô trò chuyện: gõ "/" hoặc bấm thẻ để chọn, tạo và sửa skill riêng. Dùng chung $, api, esc, bao của app.js và oTin, veNutChat, veChat của tro-chuyen.js.
let dsSkill = [], skillMay = [], skillDaXoa = [], // skillMay: bộ skill người dùng đang dùng với Claude Code
   skillChon = null; // skillChon: skill đang gắn vào tin sắp gửi
const oMenu = $('#bang-skill');
const boDau = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, '');

async function taiSkill() {
  try { const t = await api('/api/skill'); dsSkill = t.ds; skillDaXoa = t.daXoa; } catch (er) { bao(er.message, true, 7); }
}
let naoSkillMay = null;
async function taiSkillMay() {
  if (naoSkillMay === chonNao) return;
  const nao = chonNao;
  try { const ds = await api('/api/chat/skill-may?nao=' + encodeURIComponent(nao)); if (nao !== chonNao) return; naoSkillMay = nao; skillMay = ds.map((s) => ({ ...s, id: 'may:' + s.ten, may: true })); if (!oMenu.hidden) moMenu(gachCheo()?.[1] || ''); }
  catch (er) { bao(er.message, true, 7); }
}
function chonSkill(id) {
  skillChon = [...dsSkill, ...skillMay].find((s) => s.id === id) || null;
  const o = $('#skill-chon'); o.hidden = !skillChon;
  o.innerHTML = skillChon ? `<span class="nhan-skill">${esc(skillChon.ten)}<button type="button" title="Bỏ skill này" aria-label="Bỏ skill này">×</button></span>` : '';
  oTin.placeholder = skillChon ? 'Thêm yêu cầu riêng, hoặc nhấn Enter để chạy' : 'Nhập tin nhắn, gõ / để chọn skill';
  dongMenu(); veNutChat();
}
$('#skill-chon').addEventListener('click', (e) => { if (e.target.closest('button')) { chonSkill(null); oTin.focus(); } });

// các thẻ ở màn hình trống của ô trò chuyện
const theSkill = () => `<div class="the-skill">${dsSkill.map((s) => `<button type="button" data-skill="${s.id}" title="${esc(s.moTa)}">${esc(s.ten)}</button>`).join('')}<button type="button" class="tao" data-tao-skill>+ Tạo skill</button></div>`;

// ----- menu "/" -----
let dangTro = 0;
// phần "/..." đang gõ ngay trước con trỏ
const gachCheo = () => oTin.value.slice(0, oTin.selectionStart).match(/(?:^|\s)\/([^\s/]*)$/);
function moMenu(loc) {
  const k = boDau(loc || '').replace(/-/g, ''), khop = (s) => boDau(s.ten).replace(/-/g, '').includes(k), ds = dsSkill.filter(khop), may = skillMay.filter(khop);
  if (k && !ds.length && !may.length) return dongMenu();
  dangTro = 0; oMenu.hidden = false;
  oMenu.innerHTML = '<div class="ds-menu">' + (ds.length ? '<p>Skill cho buổi học</p>' : '') + ds.map((s) => `<div class="dong-skill"><button type="button" data-skill="${s.id}"><b>${esc(s.ten)}</b>${s.moTa ? `<span>${esc(s.moTa)}</span>` : ''}</button><button type="button" class="sua" data-sua-skill="${s.id}" title="Xem hoặc sửa skill ${esc(s.ten)}">Sửa</button></div>`).join('') + (may.length ? `<p>Skill của bạn (${may.length})</p>` : '') + may.map((s) => `<div class="dong-skill"><button type="button" data-skill="${esc(s.id)}" title="${esc(s.moTa)}"><b>${esc(s.ten)}</b><span class="mot-dong">${esc(s.moTa)}</span></button></div>`).join('') + '</div><button type="button" class="tao" data-tao-skill>+ Tạo skill</button>';
  troToi(0);
}
function dongMenu() { oMenu.hidden = true; }
function troToi(i) {
  const ds = [...oMenu.querySelectorAll('[data-skill]')]; if (!ds.length) return;
  dangTro = (i + ds.length) % ds.length;
  ds.forEach((n, j) => n.parentElement.classList.toggle('tro', j === dangTro));
  ds[dangTro].scrollIntoView({ block: 'nearest' });
}
function layTuMenu(id) {
  const m = gachCheo();
  if (m) { const cuoi = oTin.selectionStart, dau = cuoi - m[1].length - 1; oTin.value = oTin.value.slice(0, dau) + oTin.value.slice(cuoi); oTin.setSelectionRange(dau, dau); }
  chonSkill(id); chinhCaoTin(); oTin.focus();
}
oTin.addEventListener('input', () => { const m = gachCheo(); if (m) moMenu(m[1]); else dongMenu(); });
oTin.addEventListener('keydown', (e) => {
  if (oMenu.hidden) { if (e.key === 'Backspace' && skillChon && !oTin.value) { e.preventDefault(); chonSkill(null); } return; }
  const n = [...oMenu.querySelectorAll('[data-skill]')][dangTro];
  if (e.key === 'ArrowDown') troToi(dangTro + 1);
  else if (e.key === 'ArrowUp') troToi(dangTro - 1);
  else if ((e.key === 'Enter' || e.key === 'Tab') && n && !e.isComposing) layTuMenu(n.dataset.skill);
  else if (e.key === 'Escape') dongMenu();
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
$('#nut-skill').addEventListener('click', () => { if (oMenu.hidden) { moMenu(''); oTin.focus(); } else dongMenu(); });
document.addEventListener('mousedown', (e) => { if (!oMenu.hidden && !oMenu.contains(e.target) && !$('#nut-skill').contains(e.target) && e.target !== oTin) dongMenu(); });
$('#cot-chat').addEventListener('click', (e) => {
  const n = e.target.closest('[data-skill],[data-sua-skill],[data-tao-skill]'); if (!n) return;
  if (n.dataset.skill) return layTuMenu(n.dataset.skill);
  dongMenu(); moHopSkill(dsSkill.find((s) => s.id === n.dataset.suaSkill));
});

// ----- hộp tạo, sửa skill -----
const hopSkill = $('#hop-skill');
function moHopSkill(s) {
  hopSkill.dataset.id = s?.id || '';
  $('#tieu-de-skill').textContent = s ? 'Sửa skill' : 'Tạo skill';
  $('#o-ten-skill').value = s?.ten || ''; $('#o-mo-ta-skill').value = s?.moTa || ''; $('#o-cach-lam').value = s?.loiNhac || '';
  const x = $('#nut-xoa-skill'); x.hidden = !s || (s.coSan && !s.daSua); x.textContent = s?.coSan ? 'Về bản gốc' : 'Xoá skill';
  $('#skill-da-xoa').innerHTML = !s && skillDaXoa.length ? '<p class="mo nho">Skill đã xoá</p>' + skillDaXoa.map((d) => `<div class="nguon-xoa"><span>${esc(d.ten)}</span><button type="button" class="nut phu nho" data-lay-lai="${d.id}">Khôi phục</button></div>`).join('') : '';
  hopSkill.showModal(); $('#o-ten-skill').focus();
}
async function xongSkill(chu) { hopSkill.close(); await taiSkill(); if (skillChon) chonSkill(skillChon.id); veChat(); bao(chu); }
$('#form-skill').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/skill', { method: 'POST', json: { id: hopSkill.dataset.id || undefined, ten: $('#o-ten-skill').value, moTa: $('#o-mo-ta-skill').value, loiNhac: $('#o-cach-lam').value } });
    await xongSkill('Đã lưu skill');
  } catch (er) { bao(er.message, true); }
});
$('#nut-xoa-skill').addEventListener('click', async () => {
  const s = dsSkill.find((x) => x.id === hopSkill.dataset.id);
  try { await api('/api/skill/' + s.id, { method: 'DELETE' }); await xongSkill(s.coSan ? 'Đã đưa skill về bản gốc' : 'Đã xoá skill. Khôi phục được trong hộp "Tạo skill".'); } catch (er) { bao(er.message, true); }
});
$('#skill-da-xoa').addEventListener('click', async (e) => {
  const id = e.target.dataset.layLai; if (!id) return;
  try { await api(`/api/skill/${id}/khoi-phuc`, { method: 'POST' }); await xongSkill('Đã khôi phục skill'); } catch (er) { bao(er.message, true); }
});
