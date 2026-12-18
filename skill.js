'use strict';
// Skill: cách làm viết sẵn cho một loại kết quả, gọi bằng thẻ hoặc dấu "/" trong ô trò chuyện.
// Skill có sẵn nằm trong tệp này. Skill người dùng tạo hoặc sửa nằm ở "skill.json" trong thư mục lưu buổi học, đi cùng dữ liệu khi sao lưu.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const CHUNG = `- Chỉ dùng điều có trong nội dung buổi học. Không tự nghĩ thêm ý, số liệu, tên người. Nguồn thiếu hoặc mâu thuẫn thì ghi một dòng "> Lưu ý: ..." ngay tại chỗ đó.
- Tên riêng hoặc con số nghe không chắc thì ghi "(nghe chưa chắc)" ngay sau.
- Tiêu đề có nêu số lượng ("3 chiến lược") thì phần dưới phải có đúng chừng đó mục.
- Không mở trang nào của bộ não thì không ghi dòng "Nguồn bộ não".
- Bắt đầu thẳng bằng dòng tiêu đề "# ...". Không viết lời dẫn ở đầu, không viết lời mời hỏi tiếp ở cuối. Dùng gạch ngắn "-", không dùng gạch dài.`;

const CO_SAN = [
  {
    id: 'recap', ten: 'Recap', moTa: 'Tổng hợp trọn buổi: ý chính, bài học, hành động, câu tự đánh giá',
    loiNhac: `Soạn bản RECAP trọn buổi, đủ để người vắng mặt đọc là nắm được bài và người đã học đọc lại là làm được ngay. TỔNG ĐỘ DÀI 1.200 đến 1.700 từ, kể cả bảng; buổi ngắn thì ngắn hơn. Đây là giới hạn cứng: chọn ý đắt nhất, bỏ ý phụ, không chép lại mọi điều diễn giả nói. Trước khi trả lời, tự ước lượng số từ, quá thì cắt.

Cách viết:
- Mỗi gạch đầu dòng một ý, tối đa 18 từ. Mỗi ý con có 3 đến 5 gạch đầu dòng.
- Viết như tài liệu học, không kể lại buổi nói: không viết "diễn giả nói", "diễn giả cho rằng", không xưng "tôi".
- Cả bản có tối đa 2 dòng "> Lưu ý:", chỉ dùng khi thiếu nó người đọc sẽ hiểu sai. Số nghe không chắc thì bỏ.

Mẫu giọng văn, chỉ bắt chước cách viết, không chép nội dung:
### 1. Thị trường - yếu tố quan trọng nhất
Một ý tưởng chỉ có giá trị khi giải quyết vấn đề thực tế của khách hàng trong thị trường đủ lớn.
- Thị trường quá mới: doanh nghiệp phải tốn chi phí giáo dục và hình thành thói quen.
- Thị trường quá nhỏ: quy mô không đủ duy trì doanh nghiệp.
- Thị trường sẵn có và đủ lớn: thuận lợi hơn nhưng vẫn phải đánh giá khả năng cạnh tranh.

**Bài học: Bắt đầu từ nhu cầu và khả năng chi trả của thị trường, không chỉ từ sở thích người sáng lập.**

Theo đúng khung này:

# RECAP BUỔI HỌC - <TÊN KHOÁ HOẶC TÊN BUỔI, IN HOA>
**<CHỦ ĐỀ CHÍNH CỦA BUỔI, IN HOA>**
**<TÊN DIỄN GIẢ, IN HOA; không rõ tên thì bỏ dòng này>**

<Một đoạn 1 đến 2 câu: trọng tâm của buổi.>

## I. MỤC TIÊU BUỔI HỌC
<Một câu, rồi 3 gạch đầu dòng: học xong hiểu gì, làm được gì.>

## II. <CHỦ ĐỀ LỚN THỨ NHẤT, IN HOA>
### 1. <Ý con>
<Một câu giải nghĩa.>
- <Ý cụ thể, ngắn, mỗi dòng một ý. Ví dụ, công thức nào làm rõ ý thì giữ.>

**Bài học: <một câu rút ra, dùng được ngay.>**

<Tiếp tục III, IV, V... theo số chủ đề lớn thật sự có trong buổi, thường 4 đến 6 chủ đề. Gộp các đoạn nói cùng một chuyện. Câu chuyện, ví dụ thực tế đặt ngay ở ý mà nó minh hoạ. So sánh hai ba khái niệm thì dùng bảng. Các bước thì đánh số.>

## <SỐ TIẾP>. TỔNG KẾT - <n> TƯ DUY CỐT LÕI
<Danh sách đánh số, mỗi dòng: cụm từ chốt, dấu hai chấm, một câu giải thích.>

## <SỐ TIẾP>. KẾ HOẠCH HÀNH ĐỘNG SAU BUỔI HỌC
| STT | Công việc | Mục tiêu |
<3 đến 5 việc diễn giả giao hoặc rút thẳng từ bài học, bắt đầu bằng động từ, làm được trong một tuần. Việc đã nêu người phụ trách hoặc hạn thì thêm cột.>

## <SỐ TIẾP>. CÂU HỎI TỰ ĐÁNH GIÁ
<5 đến 7 dòng "- [ ] câu hỏi", để người học tự soi vào việc của mình.>

## THÔNG ĐIỆP KẾT THÚC
**<1 đến 2 câu gói lại tinh thần cả buổi.>**

Không ghi mốc giờ. Không mở bộ não, chỉ dùng nội dung buổi học. Nếu đây là buổi họp chứ không phải buổi học thì đổi "buổi học" thành "buổi họp", phần các chủ đề ghi rõ điều đã chốt và điều còn treo, bảng hành động có cột Người làm và Hạn, ghi đủ mọi việc đã giao.`,
  },
  {
    id: 'tom-tat', ten: 'Tóm tắt bài học', moTa: 'Bản ngắn, đọc trong hai phút',
    loiNhac: `Tóm tắt buổi học trong khoảng 300 đến 450 từ, đọc trong hai phút là nhớ lại được.

# Tóm tắt: <tên bài>
<Một câu nói điều quan trọng nhất của buổi.>
## Ý chính
<5 đến 7 ý đánh số, mỗi ý 1 đến 2 câu, kèm mốc giờ [hh:mm] ở cuối.>
## Ví dụ đáng nhớ
<1 đến 3 ví dụ hoặc câu chuyện, mỗi cái 2 câu: chuyện gì, rút ra gì.>
## Nhớ một điều
<Một câu.>

Không mở bộ não.`,
  },
  {
    id: 'ap-dung', ten: 'Áp dụng vào việc của tôi', moTa: 'Đối chiếu bài học với việc bạn đang làm',
    loiNhac: `Đối chiếu bài học với việc người dùng đang làm thật. Có bộ não thì mở bộ não tìm các dự án, sản phẩm, vấn đề đang chạy có liên quan (xem luật, hồ sơ và mục lục trước, rồi mở trang sát nhất); không có bộ não thì dựa vào điều người dùng đã kể trong cuộc trò chuyện. Chọn 2 đến 4 chỗ áp dụng có giá trị nhất, không liệt kê cho đủ. Điều lấy từ bộ não thì đúng như trang ghi.

# Áp dụng: <tên bài>
## <Tên việc đang chạy>
- **Bài học dùng tới:** <ý trong buổi, kèm mốc giờ [hh:mm]>
- **Hiện trạng:** <điều trang trong bộ não hoặc hồ sơ đang ghi>
- **Nên đổi gì:** <việc cụ thể>
- **Biết là có tác dụng khi:** <dấu hiệu đếm được>
## Làm trước
<Một việc nên làm trong 24 giờ, kèm lý do chọn nó.>

Không có bộ não, hoặc không tìm thấy việc liên quan thì nói thẳng, rồi hỏi người dùng một câu để áp dụng được.`,
  },
  {
    id: 'viec-can-lam', ten: 'Việc cần làm', moTa: 'Danh sách việc tích được, có dấu hiệu xong',
    loiNhac: `Rút ra danh sách việc cần làm sau buổi này. Học là để làm: chỉ ghi việc làm được, không ghi "tìm hiểu thêm", "suy nghĩ về". Lấy từ bài giảng, từ lời giao việc trong buổi, và từ tệp ý tưởng người dùng tự viết (mở ra đọc). Tối đa 8 việc.

# Việc cần làm: <tên bài>
## Làm trong 24 giờ
- [ ] **<Việc, bắt đầu bằng động từ>** - Xong khi: <kết quả nhìn được hoặc đếm được>. [hh:mm]
## Trong tuần này
## Để sau

Tối đa 3 việc ở mục 24 giờ. Mục nào không có việc thì bỏ. Nếu là buổi họp thì mỗi việc ghi thêm "Người làm: ..., Hạn: ..."; thiếu thì ghi "chưa rõ" và đưa lên mục "## Thiếu người làm hoặc hạn" ở đầu. Không mở trang nào khác của bộ não.`,
  },
  {
    id: 'giao-trinh', ten: 'Giáo trình', moTa: 'Đóng gói thành bài để dạy lại cho người khác',
    loiNhac: `Đóng gói buổi học thành giáo trình để người dùng dạy lại cho người khác.

# Giáo trình: <tên>
**Dạy cho ai:** <người học phù hợp>

**Học xong làm được:** <2 đến 3 việc, bắt đầu bằng động từ>
## Bài 1. <tên bài, một vấn đề duy nhất>
- **Vấn đề mở đầu:** <tình huống người học đang gặp>
- **Nội dung giảng:** <các ý theo thứ tự, giải nghĩa từ khó>
- **Ví dụ:** <lấy trong buổi>
- **Bài làm tại lớp:** <đề bài, người học nộp ra cái gì>
- **Kiểm tra đã hiểu:** <một câu hỏi kèm đáp án>
<Tiếp Bài 2, Bài 3... mỗi bài một vấn đề, 3 đến 6 bài.>
## Cần chuẩn bị trước khi dạy
<Ví dụ nào là chuyện riêng của diễn giả cần thay hoặc xin phép, số liệu nào cần kiểm lại.>`,
  },
  {
    id: 'video-ngan', ten: 'Kịch bản video ngắn', moTa: 'Chia bài học thành ba video để đăng',
    loiNhac: `Chia bài học thành 3 kịch bản video ngắn, mỗi video 45 đến 60 giây, nói một ý duy nhất. Viết thành lời nói, câu ngắn, dễ hiểu với người chưa học buổi này. Không nhận câu chuyện của diễn giả là của người dùng.

# Ba video ngắn từ: <tên bài>
## Video 1. <tên>
**Câu mở đầu:** <3 giây đầu, chạm đúng điều người xem đang gặp>

**Lời nói:** <trọn lời, khoảng 120 đến 150 từ>

**Câu kết:** <một việc người xem làm được ngay>

**Cảnh quay:** <1 đến 2 gợi ý>
<Video 2, Video 3 tương tự.>`,
  },
  {
    id: 'bien-ban', ten: 'Biên bản họp', moTa: 'Điều đã chốt, còn treo, ai làm gì, hạn nào',
    loiNhac: `Soạn biên bản buổi họp. Phân biệt rõ điều đã chốt với ý kiến mới nêu ra.

# Biên bản họp: <chủ đề, ngày>
**Người tham gia:** <tên nghe được trong buổi>
## Đã chốt
<Mỗi dòng một quyết định, kèm mốc giờ [hh:mm].>
## Phân công
| Người làm | Việc | Hạn |
<Thiếu người hoặc hạn thì ghi **chưa rõ**.>
## Còn treo
<Việc chưa quyết, thiếu thông tin gì để quyết.>
## Số liệu đã báo cáo
<Số kèm người báo cáo. Hai số không khớp nhau thì ghi rõ chỗ không khớp, đừng tự chọn một số.>

Không mở bộ não.`,
  },
];

module.exports = function taoSkill({ loi, docCauHinh }) {
  const tep = () => path.join(docCauHinh().thuMucLuu, 'skill.json');
  function doc() {
    try { const d = JSON.parse(fs.readFileSync(tep(), 'utf8')); return Array.isArray(d) ? d : []; }
    catch (e) { if (e.code === 'ENOENT') return []; throw loi(500, 'Tệp skill.json bị lỗi, chưa đọc được skill tự tạo'); }
  }
  function ghi(ds) {
    const t = tep();
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t + '.tam', JSON.stringify(ds, null, 1), 'utf8'); fs.renameSync(t + '.tam', t);
  }
  function tatCa() {
    const rieng = doc();
    return [
      ...CO_SAN.map((s) => { const sua = rieng.find((x) => x.id === s.id); return { ...s, ...(sua || {}), coSan: true, daSua: !!sua }; }),
      ...rieng.filter((s) => !CO_SAN.some((c) => c.id === s.id)),
    ];
  }
  function danhSach() { const ds = tatCa(); return { ds: ds.filter((s) => !s.daXoa), daXoa: ds.filter((s) => s.daXoa).map(({ id, ten }) => ({ id, ten })) }; }
  function lay(id) { const s = tatCa().find((x) => x.id === id && !x.daXoa); if (!s) throw loi(404, 'Không tìm thấy skill này'); return s; }
  function luu(du) {
    const gon = (s, dai) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, dai);
    const ten = gon(du.ten, 40), moTa = gon(du.moTa, 120), loiNhac = String(du.loiNhac || '').trim().slice(0, 20000);
    if (!ten || !loiNhac) throw loi(400, 'Cần tên skill và cách làm');
    const id = du.id ? lay(String(du.id)).id : 'r' + crypto.randomBytes(4).toString('hex');
    if (tatCa().some((s) => s.id !== id && !s.daXoa && s.ten.toLowerCase() === ten.toLowerCase())) throw loi(400, 'Đã có skill tên này, chọn tên khác');
    ghi([...doc().filter((s) => s.id !== id), { id, ten, moTa, loiNhac }]);
    return lay(id);
  }
  // skill tự tạo: xoá rồi khôi phục được. Skill có sẵn: chỉ đưa về bản gốc
  function xoa(id) {
    const s = lay(id);
    ghi(s.coSan ? doc().filter((x) => x.id !== id) : doc().map((x) => (x.id === id ? { ...x, daXoa: true } : x)));
    return danhSach();
  }
  function khoiPhuc(id) { ghi(doc().map(({ daXoa, ...x }) => (daXoa && x.id !== id ? { ...x, daXoa } : x))); return danhSach(); }
  // lời nhắn gửi Claude khi chạy một skill
  function loiNhac(s, them) {
    return `Soạn "${s.ten}" cho buổi học này. Viết trọn nội dung ngay trong câu trả lời, không tạo tệp, không chạy lệnh, trừ khi người dùng yêu cầu thêm.\n\n===== CÁCH LÀM =====\n${s.loiNhac}\n\n${CHUNG}\n===== HẾT CÁCH LÀM =====`
      + (them ? `\n\nYêu cầu thêm của người dùng, ưu tiên hơn cách làm ở trên: ${them}` : '');
  }
  return { danhSach, lay, luu, xoa, khoiPhuc, loiNhac };
};
