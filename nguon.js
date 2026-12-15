// Di chuyển đoạn sang buổi học khác, xoá và khôi phục đoạn.
// Một nguồn gồm đoạn ghi âm cùng ghi chú, ảnh, tài liệu nằm trong đoạn đó. Mã 'ngoai' là nội dung có trước khi ghi âm.
// Thứ tự luôn là: chép sang chỗ mới, lưu chỗ mới, rồi mới gỡ chỗ cũ. Hỏng giữa chừng thì bản gốc vẫn còn.
'use strict';
const path = require('path'), fs = require('fs'), fsp = fs.promises, crypto = require('crypto');

module.exports = ({ loi, maDoan, chiaTheoDoan, moBuoi, taoBuoi, luuBuoi, ghiAnToan, tonTai, ngayHom, xepNgheLai, troChuyen }) => {
  function kiemRanh(...ds) {
    for (const b of ds) if (b.dangChat?.size) throw loi(409, 'AI đang xử lý trong buổi học này, vui lòng chờ xong rồi thử lại');
  }
  function layNhom(b, doan) {
    const ma = new Set((Array.isArray(doan) ? doan : []).map(String));
    if (!ma.size) throw loi(400, 'Chưa chọn đoạn nào');
    const nhom = chiaTheoDoan(b).filter((n) => ma.has(n.g ? maDoan(n.g) : 'ngoai')).map((n) => ({ g: n.g, muc: n.muc.filter((x) => !x.daXoa) }));
    if (nhom.length !== ma.size || nhom.some((n) => !n.g && !n.muc.length)) throw loi(404, 'Có đoạn không còn trong buổi học, vui lòng tải lại trang');
    if (nhom.some((n) => n.g && ['dang-ghi', 'dang-nghe'].includes(n.g.trangThai))) throw loi(409, 'Có đoạn đang ghi âm hoặc đang chuyển thành văn bản, vui lòng chờ xong rồi thử lại');
    return nhom;
  }
  // chép tệp sang thư mục khác, trùng tên thì thêm số; tệp gốc không còn thì bỏ qua
  async function chep(tuGoc, tep, denGoc, tepMoi, daChep) {
    if (!tep) return tep;
    const duoi = path.extname(tepMoi), than = tepMoi.slice(0, tepMoi.length - duoi.length);
    let ra = tepMoi;
    for (let i = 2; await tonTai(path.join(denGoc, ra)); i++) ra = `${than}-${i}${duoi}`;
    await fsp.mkdir(path.dirname(path.join(denGoc, ra)), { recursive: true });
    try { await fsp.copyFile(path.join(tuGoc, tep), path.join(denGoc, ra)); } catch (e) { if (e.code === 'ENOENT') return tep; throw e; }
    daChep.push({ cu: path.join(tuGoc, tep), moi: path.join(denGoc, ra) });
    return ra;
  }
  // chép trọn một nhóm, trả về bản ghi đã trỏ sang tệp mới
  async function chepNhom(n, tuGoc, denGoc, doiTen, daChep) {
    const g = n.g && { ...n.g };
    if (g) { g.tep = await chep(tuGoc, n.g.tep, denGoc, doiTen(n.g.tep), daChep); g.tepNghe = await chep(tuGoc, n.g.tepNghe, denGoc, doiTen(n.g.tepNghe || ''), daChep); if (!g.tepNghe) delete g.tepNghe; }
    const muc = [];
    for (const x of n.muc) muc.push(x.tep ? { ...x, tep: await chep(tuGoc, x.tep, denGoc, doiTen(x.tep), daChep) } : { ...x });
    return { g, muc };
  }
  const xoaTep = async (ds) => { for (const t of ds) await fsp.unlink(t).catch((e) => console.error('Chưa dọn được tệp:', e.message)); };
  function nhap(b, nhom) {
    b.meta.ghiAm = [...b.meta.ghiAm, ...nhom.map((n) => n.g).filter(Boolean)].sort((x, y) => x.batDau.localeCompare(y.batDau));
    b.muc = [...b.muc, ...nhom.flatMap((n) => n.muc)].sort((x, y) => x.gio.localeCompare(y.gio));
  }
  function go(b, nhom) {
    const g = new Set(nhom.map((n) => n.g)), muc = new Set(nhom.flatMap((n) => n.muc));
    b.meta.ghiAm = b.meta.ghiAm.filter((x) => !g.has(x)); b.muc = b.muc.filter((x) => !muc.has(x));
  }
  // bản ghi cũ có thể còn nằm trong hàng chờ chuyển văn bản hoặc đang được đặt tên: vô hiệu để việc đó không ghi vào chỗ cũ
  const ngatCu = (nhom) => { for (const n of nhom) if (n.g) { n.g.trangThai = 'da-go'; n.g.chuChuan = null; } };

  async function diChuyen(b, du) {
    const nhom = layNhom(b, du.doan);
    kiemRanh(b);
    if (!du.buoiMoi && du.den === b.id) throw loi(400, 'Các đoạn đã ở trong buổi học này');
    const dau = nhom[0].g?.batDau || nhom[0].muc[0]?.gio;
    const d = await moBuoi(du.buoiMoi ? await taoBuoi(du.buoiMoi.khoa, du.buoiMoi.ten, ngayHom(new Date(dau))) : String(du.den || ''));
    kiemRanh(d);
    const daChep = []; let moi = [];
    try {
      for (const n of nhom) moi.push(await chepNhom(n, b.thuMuc, d.thuMuc, (t) => t, daChep));
      nhap(d, moi);
      await luuBuoi(d);
    } catch (e) { go(d, moi); await xoaTep(daChep.map((x) => x.moi)); throw e; }
    go(b, nhom); ngatCu(nhom);
    await luuBuoi(b);
    await xoaTep(daChep.map((x) => x.cu));
    for (const n of moi) if (n.g?.trangThai === 'cho') xepNgheLai(d, n.g);
    await troChuyen.doiNoiDung(b); await troChuyen.doiNoiDung(d);
    return { id: d.id, khoa: d.meta.khoa, ten: d.meta.ten, soDoan: moi.filter((n) => n.g).length, soMuc: moi.reduce((s, n) => s + n.muc.length, 0) };
  }

  const tepRac = (b, ma) => path.join(b.thuMuc, 'thung-rac', `nguon-${ma}`, 'nguon.json');
  async function xoa(b, du) {
    const nhom = layNhom(b, du.doan);
    kiemRanh(b);
    const daChep = [], rac = [];
    try {
      for (const n of nhom) {
        const ma = crypto.randomBytes(5).toString('hex'), goc = path.dirname(tepRac(b, ma));
        const m = await chepNhom(n, b.thuMuc, goc, (t) => t, daChep);
        if (m.g?.trangThai === 'cho') { m.g.trangThai = 'chua'; delete m.g.lanLoi; delete m.g.thongBao; }
        await fsp.mkdir(goc, { recursive: true });
        await ghiAnToan(tepRac(b, ma), JSON.stringify(m, null, 1));
        rac.push({ ma, ten: n.g ? n.g.ten || '' : 'Nội dung trước khi ghi âm', batDau: n.g?.batDau || n.muc[0]?.gio, ketThuc: n.g?.ketThuc || n.g?.cuoi || null, soMuc: n.muc.length, luc: new Date().toISOString() });
      }
    } catch (e) { for (const r of rac) await fsp.rm(path.dirname(tepRac(b, r.ma)), { recursive: true, force: true }).catch(() => {}); await xoaTep(daChep.map((x) => x.moi)); throw e; }
    const cu = { ghiAm: b.meta.ghiAm, muc: b.muc, nguonXoa: b.meta.nguonXoa };
    go(b, nhom); b.meta.nguonXoa = [...(cu.nguonXoa || []), ...rac];
    try { await luuBuoi(b); } catch (e) { b.meta.ghiAm = cu.ghiAm; b.muc = cu.muc; b.meta.nguonXoa = cu.nguonXoa; throw e; }
    ngatCu(nhom);
    await xoaTep(daChep.map((x) => x.cu));
    await troChuyen.doiNoiDung(b);
    return { so: rac.length };
  }
  async function khoiPhuc(b, ma) {
    if (!(b.meta.nguonXoa || []).some((x) => x.ma === ma)) throw loi(404, 'Không thấy nguồn đã xoá này');
    kiemRanh(b);
    const goc = path.dirname(tepRac(b, ma)), daChep = [];
    const n = JSON.parse(await fsp.readFile(tepRac(b, ma), 'utf8'));
    const cuXoa = b.meta.nguonXoa; let m;
    try {
      m = await chepNhom(n, goc, b.thuMuc, (t) => t, daChep);
      nhap(b, [m]); b.meta.nguonXoa = cuXoa.filter((x) => x.ma !== ma);
      await luuBuoi(b);
    } catch (e) { if (m) go(b, [m]); b.meta.nguonXoa = cuXoa; await xoaTep(daChep.map((x) => x.moi)); throw e; }
    await fsp.rm(goc, { recursive: true, force: true }).catch(() => {});
    await troChuyen.doiNoiDung(b);
    return { ok: true };
  }
  return { diChuyen, xoa, khoiPhuc };
};
