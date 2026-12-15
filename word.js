'use strict';
// Chuyển một kết quả markdown thành tệp Word, trình bày theo hai bản recap mẫu: tiêu đề xanh đậm gạch chân, phần số La Mã, "Bài học" xanh đậm.
const zlib = require('zlib');
const XANH = '1F4E79', XANH_NHAT = '2E75B6', XAM = '595959';
const x = (s) => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// một dòng chữ có đậm, nghiêng
function chay(s, { dam = false, mau = '', co = 0 } = {}) {
  const r = (chu, d, n) => (chu ? `<w:r><w:rPr>${d ? '<w:b/>' : ''}${n ? '<w:i/>' : ''}${mau ? `<w:color w:val="${mau}"/>` : ''}${co ? `<w:sz w:val="${co}"/>` : ''}</w:rPr><w:t xml:space="preserve">${x(chu)}</w:t></w:r>` : '');
  return s.replace(/!\[([^\]]*)\]\([^)]*\)/g, (m, a) => `(Ảnh${a ? ': ' + a : ''})`).replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, '$1').replace(/`([^`]+)`/g, '$1')
    .split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/)
    .map((k) => (/^\*\*[^*]+\*\*$/.test(k) ? r(k.slice(2, -2), true) : /^\*[^*]+\*$/.test(k) ? r(k.slice(1, -1), dam, true) : r(k, dam))).join('');
}
const doan = (kieu, ruot, them = '') => `<w:p><w:pPr>${kieu ? `<w:pStyle w:val="${kieu}"/>` : ''}${them}</w:pPr>${ruot}</w:p>`;
const so = (cap, ma) => `<w:numPr><w:ilvl w:val="${cap}"/><w:numId w:val="${ma}"/></w:numPr>`;

function bang(hang) {
  const RONG = 9638, cot = Math.max(...hang.map((h) => h.length));
  const dai = Array.from({ length: cot }, (_, i) => Math.min(60, Math.max(6, ...hang.map((h) => (h[i] || '').length))));
  const tong = dai.reduce((a, b) => a + b, 0), rong = dai.map((d) => Math.round((RONG * d) / tong));
  const vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((v) => `<w:${v} w:val="single" w:sz="4" w:space="0" w:color="BFCBD8"/>`).join('');
  const le = [['top', 60], ['left', 100], ['bottom', 60], ['right', 100]].map(([v, n]) => `<w:${v} w:w="${n}" w:type="dxa"/>`).join('');
  const o = (chu, r, dau) => `<w:tc><w:tcPr><w:tcW w:w="${r}" w:type="dxa"/>${dau ? '<w:shd w:val="clear" w:color="auto" w:fill="DEEAF6"/>' : ''}<w:vAlign w:val="center"/></w:tcPr>${doan('', chay(chu, dau ? { dam: true, mau: XANH } : {}), '<w:spacing w:after="0"/>')}</w:tc>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${RONG}" w:type="dxa"/><w:tblBorders>${vien}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar>${le}</w:tblCellMar></w:tblPr><w:tblGrid>${rong.map((r) => `<w:gridCol w:w="${r}"/>`).join('')}</w:tblGrid>`
    + hang.map((h, i) => `<w:tr><w:trPr><w:cantSplit/>${i ? '' : '<w:tblHeader/>'}</w:trPr>${rong.map((r, j) => o(h[j] || '', r, !i)).join('')}</w:tr>`).join('')
    + `</w:tbl>${doan('', '', '<w:spacing w:after="60"/>')}`;
}

function than(md) {
  const ra = [];
  let hang = null, dauTrang = false, danhSo = 0, trongSo = false, ten = '', phu = '';
  const dongBang = () => { if (hang) { ra.push(bang(hang)); hang = null; } };
  for (const d of String(md).replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    const t = d.trim(); let m;
    if (/^\|.*\|$/.test(t)) { if (!/^\|[\s:|-]+\|$/.test(t)) (hang ||= []).push(t.slice(1, -1).split('|').map((o) => o.trim())); continue; }
    dongBang();
    if (!t) continue;
    const laSo = /^\d+[.)]\s/.test(t); if (!laSo) trongSo = false;
    if ((m = t.match(/^#\s+(.*)/))) { ra.push(doan('Title', chay(m[1]))); ten ||= m[1]; dauTrang = true; continue; }
    if ((m = t.match(/^(#{2,6})\s+(.*)/))) { dauTrang = false; ra.push(doan(m[1].length === 2 ? 'Heading1' : 'Heading2', chay(m[2]))); continue; }
    const damHet = /^\*\*[^*]+\*\*$/.test(t);
    // dòng đậm ngay dưới tiêu đề là chủ đề và tên diễn giả: canh giữa như bản mẫu
    if (dauTrang && damHet) {
      ra.push(doan('', chay(t.slice(2, -2), { dam: true, mau: phu ? XAM : XANH_NHAT, co: phu ? 24 : 28 }), '<w:spacing w:after="60"/><w:jc w:val="center"/>'));
      phu ||= t.slice(2, -2); continue;
    }
    dauTrang = false;
    if (/^([-*_])\1\1+$/.test(t)) continue;
    if ((m = t.match(/^>\s?(.*)/))) ra.push(doan('GhiChu', chay(m[1])));
    else if ((m = t.match(/^[-*+]\s+\[([ xX])\]\s+(.*)/))) ra.push(doan('OTich', chay((m[1] === ' ' ? '☐ ' : '☑ ') + m[2])));
    else if ((m = d.match(/^(\s*)[-*+]\s+(.*)/))) ra.push(doan('ListBullet', chay(m[2]), so(m[1].length >= 2 ? 1 : 0, 1)));
    else if (laSo) { if (!trongSo) { danhSo++; trongSo = true; } ra.push(doan('ListNumber', chay(t.replace(/^\d+[.)]\s+/, '')), so(0, danhSo + 1))); }
    else if (/^\*\*(Bài học|Thông điệp)/i.test(t)) ra.push(doan('', chay(t, { mau: XANH })));
    else ra.push(doan('', chay(t)));
  }
  dongBang();
  return { xml: ra.join(''), danhSo, chan: ten.replace(/[*`]/g, '').slice(0, 90) };
}

const DAU = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const kieu = (id, ten, pPr, rPr = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${ten}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${rPr}</w:rPr></w:style>`;
const KIEU = `${DAU}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
  + kieu('Title', 'Title', `<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="${XANH_NHAT}"/></w:pBdr><w:spacing w:after="200" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>`, `<w:b/><w:color w:val="${XANH}"/><w:sz w:val="40"/>`)
  + kieu('Heading1', 'heading 1', '<w:keepNext/><w:keepLines/><w:spacing w:before="360" w:after="60"/><w:outlineLvl w:val="0"/>', `<w:b/><w:color w:val="${XANH}"/><w:sz w:val="27"/>`)
  + kieu('Heading2', 'heading 2', '<w:keepNext/><w:keepLines/><w:spacing w:before="180" w:after="40"/><w:outlineLvl w:val="1"/>', `<w:b/><w:color w:val="${XANH_NHAT}"/><w:sz w:val="23"/>`)
  + kieu('ListBullet', 'List Bullet', '<w:spacing w:after="40"/>')
  + kieu('ListNumber', 'List Number', '<w:spacing w:after="60"/>')
  + kieu('OTich', 'O tich', '<w:spacing w:after="60"/><w:ind w:left="720" w:hanging="360"/>')
  + kieu('GhiChu', 'Ghi chu', `<w:pBdr><w:left w:val="single" w:sz="12" w:space="8" w:color="${XANH_NHAT}"/></w:pBdr><w:ind w:left="284"/>`, `<w:i/><w:color w:val="${XAM}"/>`)
  + '</w:styles>';
const cap = (i, dang, chu, trai) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${dang}"/><w:lvlText w:val="${chu}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${trai}" w:hanging="360"/></w:pPr></w:lvl>`;
// mỗi danh sách đánh số có mã riêng để luôn đếm lại từ 1
function danhSoXml(n) {
  const ds = Array.from({ length: n }, (_, i) => i + 1);
  return `${DAU}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${cap(0, 'bullet', '•', 720)}${cap(1, 'bullet', '-', 1080)}</w:abstractNum>`
    + ds.map((i) => `<w:abstractNum w:abstractNumId="${i}"><w:multiLevelType w:val="hybridMultilevel"/>${cap(0, 'decimal', '%1.', 720)}</w:abstractNum>`).join('')
    + [0, ...ds].map((i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${i}"/></w:num>`).join('') + '</w:numbering>';
}

// đóng các tệp con thành một tệp zip
function nen(ds) {
  const than = [], muc = []; let viTri = 0;
  for (const [ten, chu] of ds) {
    const t = Buffer.from(ten), goc = Buffer.from(chu, 'utf8'), gon = zlib.deflateRawSync(goc), h = Buffer.alloc(26), duoi = Buffer.alloc(14);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(8, 4); h.writeUInt16LE(0x21, 8);
    h.writeUInt32LE(crc32(goc), 10); h.writeUInt32LE(gon.length, 14); h.writeUInt32LE(goc.length, 18); h.writeUInt16LE(t.length, 22);
    duoi.writeUInt32LE(viTri, 10);
    than.push(Buffer.from('PK\x03\x04', 'latin1'), h, t, gon);
    muc.push(Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 0]), h, duoi, t);
    viTri += 30 + t.length + gon.length;
  }
  const m = Buffer.concat(muc), cuoi = Buffer.alloc(22);
  cuoi.write('PK\x05\x06', 0, 'latin1'); cuoi.writeUInt16LE(ds.length, 8); cuoi.writeUInt16LE(ds.length, 10); cuoi.writeUInt32LE(m.length, 12); cuoi.writeUInt32LE(viTri, 16);
  return Buffer.concat([...than, m, cuoi]);
}
// tự tính để chạy được cả trên bản Node chưa có zlib.crc32
function crc32(b) { let c = ~0; for (const v of b) { c ^= v; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; }

module.exports = function word(md) {
  const t = than(md), loai = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', lk = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', goi = 'http://schemas.openxmlformats.org/package/2006';
  const noi = (ma, kieuLk, dich) => `<Relationship Id="${ma}" Type="${lk}/${kieuLk}" Target="${dich}"/>`;
  const tep = [['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering'], ['footer1', 'footer']];
  return nen([
    ['[Content_Types].xml', `${DAU}<Types xmlns="${goi}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${tep.map(([a, b]) => `<Override PartName="/word/${a}.xml" ContentType="${loai}${b}+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${DAU}<Relationships xmlns="${goi}/relationships">${noi('rId1', 'officeDocument', 'word/document.xml')}</Relationships>`],
    ['word/_rels/document.xml.rels', `${DAU}<Relationships xmlns="${goi}/relationships">${noi('rId1', 'styles', 'styles.xml')}${noi('rId2', 'numbering', 'numbering.xml')}${noi('rId3', 'footer', 'footer1.xml')}</Relationships>`],
    ['word/document.xml', `${DAU}<w:document ${W}><w:body>${t.xml}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1008" w:right="1134" w:bottom="1008" w:left="1134" w:header="720" w:footer="560" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/styles.xml', KIEU],
    ['word/numbering.xml', danhSoXml(t.danhSo)],
    ['word/footer1.xml', `${DAU}<w:ftr ${W}>${doan('', chay(t.chan, { mau: '828282', co: 16 }), '<w:jc w:val="center"/>')}</w:ftr>`],
  ]);
};
