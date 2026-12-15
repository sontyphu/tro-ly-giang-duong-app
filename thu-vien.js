// Danh sách buổi học: ảnh bìa, xoá và khôi phục cả buổi.
// Buổi đã xoá được dời nguyên thư mục vào "_Đã xoá" trong nơi lưu, không mất tệp nào.
'use strict';
const path = require('path'), fs = require('fs'), fsp = fs.promises, crypto = require('crypto');
const THU_MUC_XOA = '_Đã xoá', TEP_XOA = 'da-xoa.json';

module.exports = ({ loi, boNho, moBuoi, luuBuoi, docCauHinh, tonTai, maHoaId }) => {
  const gocXoa = () => path.join(docCauHinh().thuMucLuu, THU_MUC_XOA);
  // tệp đang được mở để nghe hay xem thì Windows chưa cho dời, thử lại vài lần rồi mới báo
  async function doi(tu, den) {
    for (let i = 0; ; i++) {
      try { return await fsp.rename(tu, den); } catch (e) {
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
        if (i >= 8) throw loi(409, 'Có tệp của buổi học đang được mở ở nơi khác. Vui lòng đóng lại rồi thử lại');
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }
  const choLuu = (b) => Promise.all([b.hangLuu, b.hangKho].filter(Boolean));

  async function xoa(id) {
    const b = await moBuoi(id);
    if (b.meta.ghiAm.some((g) => ['dang-ghi', 'dang-nghe'].includes(g.trangThai))) throw loi(409, 'Buổi học đang ghi âm hoặc đang chuyển thành văn bản, vui lòng chờ xong rồi thử lại');
    if (b.dangChat?.size) throw loi(409, 'AI đang xử lý trong buổi học này, vui lòng chờ xong rồi thử lại');
    await choLuu(b);
    const ma = crypto.randomBytes(5).toString('hex'), den = path.join(gocXoa(), ma), khoaDir = path.dirname(b.thuMuc);
    await fsp.mkdir(gocXoa(), { recursive: true });
    const phieu = path.join(b.thuMuc, TEP_XOA);
    await fsp.writeFile(phieu, JSON.stringify({ khoa: path.basename(khoaDir), thuMuc: path.basename(b.thuMuc), luc: new Date().toISOString() }), 'utf8');
    try { await doi(b.thuMuc, den); } catch (e) { await fsp.unlink(phieu).catch(() => {}); throw e; }
    boNho.delete(id);
    // đoạn còn nằm trong hàng chờ chuyển văn bản: bỏ, khi khôi phục app tự xếp lại
    for (const g of b.meta.ghiAm) g.trangThai = 'da-go';
    await fsp.rmdir(khoaDir).catch(() => {}); // chỉ bỏ được khi khoá không còn buổi nào
    return { ma };
  }
  async function daXoa() {
    const ds = [];
    let ten = []; try { ten = await fsp.readdir(gocXoa()); } catch { return ds; }
    for (const ma of ten) {
      try {
        const doc = async (t) => JSON.parse(await fsp.readFile(path.join(gocXoa(), ma, t), 'utf8'));
        const p = await doc(TEP_XOA), m = await doc('buoi.json');
        ds.push({ ma, khoa: p.khoa, ten: m.ten, ngay: m.ngay, luc: p.luc });
      } catch { /* không phải buổi học đã xoá */ }
    }
    return ds.sort((a, b) => b.luc.localeCompare(a.luc));
  }
  async function khoiPhuc(ma) {
    const tu = path.join(gocXoa(), ma);
    let p; try { p = JSON.parse(await fsp.readFile(path.join(tu, TEP_XOA), 'utf8')); } catch { throw loi(404, 'Không thấy buổi học đã xoá này'); }
    const khoaDir = path.join(docCauHinh().thuMucLuu, p.khoa);
    await fsp.mkdir(khoaDir, { recursive: true });
    let ten = p.thuMuc; for (let i = 2; await tonTai(path.join(khoaDir, ten)); i++) ten = `${p.thuMuc} (${i})`;
    await doi(tu, path.join(khoaDir, ten));
    await fsp.unlink(path.join(khoaDir, ten, TEP_XOA)).catch(() => {});
    return { id: maHoaId(p.khoa, ten) };
  }

  // ảnh bìa: trang web đã thu nhỏ sẵn và gửi lên dạng JPEG
  async function datBia(id, duLieu) {
    const b = await moBuoi(id);
    if (!(duLieu[0] === 0xff && duLieu[1] === 0xd8 && duLieu[2] === 0xff)) throw loi(400, 'Tệp này không phải ảnh');
    const cu = b.meta.bia, tep = `anh-bia-${crypto.randomBytes(3).toString('hex')}.jpg`;
    await fsp.writeFile(path.join(b.thuMuc, tep), duLieu);
    b.meta.bia = tep; await luuBuoi(b);
    if (cu) await fsp.unlink(path.join(b.thuMuc, cu)).catch(() => {});
    return { bia: tep };
  }
  async function boBia(id) {
    const b = await moBuoi(id), cu = b.meta.bia;
    delete b.meta.bia; await luuBuoi(b);
    if (cu) await fsp.unlink(path.join(b.thuMuc, cu)).catch(() => {});
    return { ok: true };
  }
  return { xoa, daXoa, khoiPhuc, datBia, boBia, THU_MUC_XOA };
};
