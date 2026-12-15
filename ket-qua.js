'use strict';
// Kho kết quả của một buổi học: mỗi kết quả là một tệp .md trong "ket-qua/", danh mục ở "ket-qua.json".
// Hai trang của bản app cũ (bản ghi có cấu trúc, trang bài tập) hiện thành thẻ, tệp giữ nguyên chỗ.
const fsp = require('fs').promises, path = require('path'), crypto = require('crypto');
const THU_MUC = 'ket-qua', DANH_MUC = 'ket-qua.json';

module.exports = function taoKetQua({ loi, ghiAnToan, tenAnToan, TEN_BAN_GHI, TEN_BAI_TAP }) {
  const TRANG_CU = [{ id: 'ban-ghi', ten: 'Bản ghi có cấu trúc', tep: TEN_BAN_GHI }, { id: 'bai-tap', ten: 'Trang bài tập', tep: TEN_BAI_TAP }];
  async function docKho(b) {
    if (!b.khoKQ) {
      let chu = null;
      try { chu = await fsp.readFile(path.join(b.thuMuc, DANH_MUC), 'utf8'); } catch { /* buổi chưa có kết quả */ }
      if (!b.khoKQ) b.khoKQ = chu ? JSON.parse(chu) : [];
    }
    return b.khoKQ;
  }
  function luuKho(b) {
    b.hangKQ = (b.hangKQ || Promise.resolve()).catch(() => {}).then(() => ghiAnToan(path.join(b.thuMuc, DANH_MUC), JSON.stringify(b.khoKQ, null, 1)));
    return b.hangKQ;
  }
  const doc = async (b, tep) => { try { return await fsp.readFile(path.join(b.thuMuc, tep), 'utf8'); } catch { return null; } };
  const tieuDe = (chu) => (chu.match(/^#\s+(.+)$/m)?.[1] || '').replace(/[*`]/g, '').trim().slice(0, 160);

  async function danhSach(b) {
    const kho = await docKho(b), ds = [];
    for (const k of kho) {
      if (k.daXoa) continue;
      const noiDung = await doc(b, k.tep); if (noiDung === null) continue;
      ds.push({ id: k.id, ten: k.ten, tieuDe: tieuDe(noiDung) || k.ten, gio: k.gio, noiDung });
    }
    ds.sort((x, y) => y.gio.localeCompare(x.gio));
    for (const t of TRANG_CU) {
      const noiDung = await doc(b, t.tep);
      if (noiDung?.replace(/^# Trang bài tập.*\n*/, '').trim()) ds.push({ id: t.id, ten: t.ten, tieuDe: tieuDe(noiDung) || t.ten, gio: '', noiDung });
    }
    return { ds, daXoa: kho.filter((k) => k.daXoa).map((k) => ({ id: k.id, ten: k.ten, gio: k.gio })) };
  }
  async function tim(b, id) {
    const k = TRANG_CU.find((t) => t.id === id) || (await docKho(b)).find((x) => x.id === id && !x.daXoa);
    if (!k) throw loi(404, 'Không tìm thấy kết quả này');
    return k;
  }
  async function them(b, ten, noiDung) {
    const kho = await docKho(b), gio = new Date(), p = (x) => String(x).padStart(2, '0');
    await fsp.mkdir(path.join(b.thuMuc, THU_MUC), { recursive: true });
    const goc = `${gio.getFullYear()}-${p(gio.getMonth() + 1)}-${p(gio.getDate())} ${p(gio.getHours())}h${p(gio.getMinutes())} ${tenAnToan(ten) || 'Kết quả'}`;
    let tep = `${THU_MUC}/${goc}.md`;
    for (let i = 2; kho.some((k) => k.tep === tep); i++) tep = `${THU_MUC}/${goc} (${i}).md`;
    const k = { id: crypto.randomBytes(5).toString('hex'), ten, tep, gio: gio.toISOString() };
    kho.push(k);
    await ghiAnToan(path.join(b.thuMuc, tep), noiDung.trim() + '\n');
    await luuKho(b);
    return k;
  }
  async function sua(b, id, noiDung) {
    const k = await tim(b, id);
    if (typeof noiDung !== 'string') throw loi(400, 'Thiếu nội dung');
    await ghiAnToan(path.join(b.thuMuc, k.tep), noiDung);
    return { ok: true };
  }
  async function xoa(b, id) {
    if (TRANG_CU.some((t) => t.id === id)) throw loi(400, 'Trang này của bản app cũ, chỉ sửa được, không xoá ở đây');
    (await tim(b, id)).daXoa = true; await luuKho(b);
    return { ok: true };
  }
  async function khoiPhuc(b, id) {
    const k = (await docKho(b)).find((x) => x.id === id); if (!k) throw loi(404, 'Không tìm thấy kết quả này');
    delete k.daXoa; await luuKho(b);
    return { ok: true };
  }
  async function xuatWord(b, id) {
    const k = await tim(b, id), chu = await doc(b, k.tep);
    if (chu === null) throw loi(404, 'Không đọc được tệp kết quả');
    return { ten: tenAnToan(`${k.ten} - ${b.meta.ten}`) + '.docx', duLieu: require('./word')(chu) };
  }
  return { danhSach, them, sua, xoa, khoiPhuc, xuatWord };
};
