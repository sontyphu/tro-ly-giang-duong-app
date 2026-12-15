'use strict';
// Cấu hình riêng của từng máy, tìm phần mềm trên máy và kiểm xem đã cài đủ chưa.
// App dùng cho màn hình Cài đặt; AI cài hộ gọi bằng lệnh: node cai-dat.js (xem CAI-DAT.md)
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn, execFile } = require('child_process');

const TEP_CAU_HINH = process.env.TLGD_CAU_HINH || path.join(__dirname, 'cau-hinh.json');
const TEP_KHOA = path.join(path.dirname(TEP_CAU_HINH), 'khoa.env');
const TEN_HO_SO = 'Hồ sơ của tôi.md';
const URL_NGHE_LAI = process.env.TLGD_NGHE_LAI || 'https://api.elevenlabs.io/v1/speech-to-text';

const CAU_HINH_GOC = {
  thuMucLuu: path.join(os.homedir(), 'Tro-ly-giang-duong'),
  boNao: '', // bộ não thứ hai (thư mục ghi chú), không bắt buộc
  aiNhanh: 'haiku', // việc nền: đặt tiêu đề đoạn, tìm tên người nói
  phutTuNgat: 10, // tự ngắt đoạn sau số phút này, 0 là không tự ngắt
  chuChuanTuDong: true,
  tuDatTenDoan: true,
  banNgheLai: 'scribe_v2',
  tepKhoa: TEP_KHOA, // khoá ElevenLabs đọc từ tệp này lúc chạy, không chép vào mã
};
const docTho = () => { try { return JSON.parse(fs.readFileSync(TEP_CAU_HINH, 'utf8')); } catch { return {}; } };
const docCauHinh = () => ({ ...CAU_HINH_GOC, ...docTho() });
const ghiCauHinh = (ch) => fs.writeFileSync(TEP_CAU_HINH, JSON.stringify(ch, null, 2), 'utf8');
const daChonNoiLuu = () => Boolean(docTho().thuMucLuu);

function doiNoiLuu(duong) {
  const p = String(duong || '').trim().replace(/^"|"$/g, '');
  if (!path.isAbsolute(p) || !/^([A-Za-z]:|\\\\|\/)/.test(p)) throw new Error('Cần đường dẫn đầy đủ, ví dụ D:\\Tro-ly-giang-duong');
  const that = path.resolve(p), trong = path.relative(__dirname, that);
  if (!trong || (!trong.startsWith('..') && !path.isAbsolute(trong))) throw new Error('Nơi lưu phải nằm ngoài thư mục của app, để cập nhật app không đụng tới buổi học');
  try { fs.mkdirSync(that, { recursive: true }); const thu = path.join(that, '.thu-ghi.tam'); fs.writeFileSync(thu, ''); fs.unlinkSync(thu); } catch { throw new Error('Không ghi được vào thư mục ' + that); }
  ghiCauHinh({ ...docTho(), thuMucLuu: that });
  return that;
}

// ---------- Claude trên máy ----------
// app được mở từ trong một phiên Claude thì thừa hưởng biến riêng của phiên đó; bỏ đi để lúc nào cũng chạy như mở từ biểu tượng
const moiTruong = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => k === 'CLAUDE_CONFIG_DIR' || !/^(CLAUDE|ANTHROPIC)/i.test(k)));
const soBan = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const con = (d) => { try { return fs.readdirSync(d); } catch { return []; } };
const noi = (bien, ...t) => (process.env[bien] ? path.join(process.env[bien], ...t) : '');
const coTep = (p) => { try { return Boolean(p) && fs.statSync(p).isFile(); } catch { return false; } };
const chayHoi = (lenh, thamSo, giay = 15) => new Promise((r) => execFile(lenh, thamSo, { windowsHide: true, timeout: giay * 1000, env: moiTruong() }, (e, ra, loi) => r({ ok: !e, ra: String(ra || ''), loi: String(loi || e?.message || '') })));

// bản đi kèm app Claude trên máy tính, tự cập nhật theo app
function banTrongAppClaude() {
  const goc = [noi('APPDATA', 'Claude', 'claude-code'), noi('LOCALAPPDATA', 'Claude', 'claude-code'), noi('APPDATA', 'Claude-3p', 'claude-code')];
  for (const a of con(noi('LOCALAPPDATA', 'Claude-Data'))) goc.push(noi('LOCALAPPDATA', 'Claude-Data', a, 'claude-code'));
  for (const a of con(noi('LOCALAPPDATA', 'Packages')).filter((t) => /^(Anthropic\.)?Claude/i.test(t))) goc.push(noi('LOCALAPPDATA', 'Packages', a, 'LocalCache', 'Roaming', 'Claude', 'claude-code'));
  return goc.filter(Boolean).flatMap((g) => con(g).filter((v) => /^\d+\.\d+\.\d+$/.test(v)).flatMap((v) => { const d = path.join(g, v); return [d, ...con(d).map((h) => path.join(d, h))].map((x) => path.join(x, 'claude.exe')).filter(coTep).map((lenh) => ({ ban: v, lenh })); }));
}
// Máy có thể có nhiều bản Claude Code: lấy bản mới nhất, vì model mới đòi bản mới
let nhoBan = null, nhoLuc = 0;
async function timClaude() {
  if (nhoBan && Date.now() - nhoLuc < 60e3) return nhoBan;
  // vừa cài xong thì đường dẫn chung của Windows chưa kịp cập nhật, nên xem cả các nơi cài quen thuộc
  const rieng = process.env.TLGD_CLAUDE ? [process.env.TLGD_CLAUDE] : ['claude', path.join(os.homedir(), '.local', 'bin', 'claude.exe'), noi('LOCALAPPDATA', 'Microsoft', 'WinGet', 'Links', 'claude.exe'), noi('APPDATA', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')].filter((p) => p === 'claude' || coTep(p));
  const ds = process.env.TLGD_CLAUDE ? [] : banTrongAppClaude();
  for (const lenh of rieng) { const ban = (await chayHoi(lenh, ['--version'])).ra.match(/\d+\.\d+\.\d+/)?.[0]; if (ban) ds.push({ lenh, ban }); }
  if (!ds.length) return { lenh: 'claude', ban: '0.0.0', thieu: true };
  nhoLuc = Date.now();
  return (nhoBan = ds.sort((a, b) => soBan(b.ban, a.ban))[0]);
}
async function kiemClaude() {
  const { lenh, ban, thieu } = await timClaude();
  if (thieu) return { ok: false, chu: 'Máy này chưa có Claude Code' };
  const r = await chayHoi(lenh, ['auth', 'status']);
  let t = null; try { t = JSON.parse(r.ra.slice(r.ra.indexOf('{'))); } catch { /* bản cũ không báo kiểu này */ }
  if (!t) return { ok: false, ban, chu: `Claude Code ${ban} quá cũ hoặc không trả lời, hãy cập nhật` };
  return t.loggedIn ? { ok: true, ban, chu: `Đã kết nối, Claude Code ${ban}` } : { ok: false, ban, chuaDangNhap: true, chu: 'Chưa đăng nhập Claude' };
}
// mở một cửa sổ dòng lệnh riêng để người dùng tự đăng nhập; app không chạm vào mật khẩu hay mã
async function moDangNhap() {
  const { lenh, thieu } = await timClaude();
  if (thieu) throw new Error('Máy này chưa có Claude Code');
  spawn('cmd.exe', ['/d', '/s', '/c', `start "Dang nhap Claude" cmd.exe /k ""${lenh}" auth login"`], { env: moiTruong(), detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}
async function thuClaude() {
  const { lenh } = await timClaude();
  return new Promise((r) => {
    const p = execFile(lenh, ['-p', '--model', docCauHinh().aiNhanh, '--tools', '', '--strict-mcp-config', '--no-session-persistence'], { windowsHide: true, timeout: 90e3, env: moiTruong(), cwd: os.tmpdir() }, (e, ra, loi) => r(e ? { ok: false, chu: String(ra || loi || e.message).trim().slice(0, 300) } : { ok: true, chu: 'Claude trả lời được' }));
    p.stdin.end('Chỉ trả lời đúng một chữ: được');
  });
}

// ---------- ffmpeg ----------
let nhoFfmpeg = '';
async function timFfmpeg() {
  if (nhoFfmpeg) return nhoFfmpeg;
  const goi = noi('LOCALAPPDATA', 'Microsoft', 'WinGet', 'Packages');
  const ds = ['ffmpeg', noi('LOCALAPPDATA', 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'), noi('ProgramFiles', 'ffmpeg', 'bin', 'ffmpeg.exe'),
    ...con(goi).filter((t) => /ffmpeg/i.test(t)).flatMap((t) => con(path.join(goi, t)).map((x) => path.join(goi, t, x, 'bin', 'ffmpeg.exe')))];
  for (const p of ds) if ((p === 'ffmpeg' || coTep(p)) && (await chayHoi(p, ['-version'])).ok) return (nhoFfmpeg = p);
  return '';
}

// ---------- khoá ElevenLabs ----------
function docKhoa() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  try { return (fs.readFileSync(docCauHinh().tepKhoa, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m) || [])[1]?.trim() || ''; } catch { return ''; }
}
// gửi thử 1 giây tiếng: cách duy nhất biết chắc khoá này có quyền chuyển ghi âm thành chữ
function tiengThu() {
  const n = 16000, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(n, 24); b.writeUInt32LE(n * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 8) * 3000), 44 + i * 2);
  return b;
}
async function thuKhoa(khoa) {
  const fd = new FormData(); fd.append('model_id', docCauHinh().banNgheLai); fd.append('file', new Blob([tiengThu()], { type: 'audio/wav' }), 'thu.wav');
  let r; try { r = await fetch(URL_NGHE_LAI, { method: 'POST', headers: { 'xi-api-key': khoa }, body: fd, signal: AbortSignal.timeout(60e3) }); } catch { return { ok: false, chu: 'Không nối được tới ElevenLabs, kiểm tra mạng rồi thử lại' }; }
  if (r.ok) return { ok: true, chu: 'Khoá dùng được' };
  const chiTiet = (await r.text()).slice(0, 500);
  if (/missing_permission/i.test(chiTiet)) return { ok: false, chu: 'Khoá đúng nhưng chưa bật quyền Speech to Text. Vào ElevenLabs sửa khoá, bật quyền đó rồi thử lại' };
  if (/quota|credit/i.test(chiTiet)) return { ok: false, chu: 'Khoá đúng nhưng tài khoản ElevenLabs đã hết credit' };
  if (r.status === 401 || r.status === 403) return { ok: false, chu: 'ElevenLabs không nhận khoá này, kiểm tra xem đã chép đủ chưa' };
  return { ok: false, chu: 'ElevenLabs báo lỗi mã ' + r.status };
}
async function luuKhoa(tho) {
  const khoa = String(tho || '').trim();
  if (!/^[\w-]{20,200}$/.test(khoa)) throw new Error('Khoá chưa đúng dạng, hãy chép lại nguyên khoá từ ElevenLabs');
  const kq = await thuKhoa(khoa); if (!kq.ok) throw new Error(kq.chu);
  fs.writeFileSync(TEP_KHOA, `ELEVENLABS_API_KEY=${khoa}\n`, { encoding: 'utf8', mode: 0o600 });
  ghiCauHinh({ ...docTho(), tepKhoa: TEP_KHOA });
  return kq;
}

// ---------- hồ sơ người dùng ----------
const tepHoSo = () => path.join(docCauHinh().thuMucLuu, TEN_HO_SO);
const docHoSo = () => { try { return fs.readFileSync(tepHoSo(), 'utf8').replace(/^\uFEFF/, '').trim(); } catch { return ''; } };
function luuHoSo(chu) { fs.mkdirSync(docCauHinh().thuMucLuu, { recursive: true }); fs.writeFileSync(tepHoSo(), String(chu || '').slice(0, 20000).trim() + '\n', 'utf8'); }

async function kiem() {
  const ch = docCauHinh(), [claude, ffmpeg] = await Promise.all([kiemClaude(), timFfmpeg()]), coKhoa = Boolean(docKhoa()), hoSo = docHoSo();
  return {
    noiLuu: { ok: daChonNoiLuu(), chu: daChonNoiLuu() ? ch.thuMucLuu : 'Chưa chọn', goiY: ch.thuMucLuu },
    claude,
    khoa: { ok: coKhoa, chu: coKhoa ? 'Đã có khoá' : 'Chưa có khoá, ghi âm sẽ không ra chữ' },
    ffmpeg: { ok: Boolean(ffmpeg), chu: ffmpeg ? 'Đã có' : 'Chưa có, bản ghi âm sẽ khó tua và không nhận được giọng diễn giả' },
    hoSo: { ok: Boolean(hoSo), chu: hoSo ? 'Đã có' : 'Chưa có, không bắt buộc', noiDung: hoSo, tep: tepHoSo() },
    boNao: { ok: Boolean(ch.boNao), chu: ch.boNao || 'Không dùng, không bắt buộc' },
  };
}

// ---------- biểu tượng ngoài màn hình ----------
// dùng Shell.Application vì WScript.Shell làm hỏng đường dẫn có dấu tiếng Việt, ví dụ C:\\Users\\Thuỷ
function taoBieuTuong() {
  const ps = (s) => "'" + s.replace(/'/g, "''") + "'";
  const coVbs = coTep(noi('SystemRoot', 'System32', 'wscript.exe'));
  const lenh = `$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.Encoding]::UTF8; $d=${process.env.TLGD_MAN_HINH ? ps(path.resolve(process.env.TLGD_MAN_HINH)) : "[Environment]::GetFolderPath('Desktop')"}; $t=Join-Path $d 'tlgd-tam.lnk'; (New-Object -ComObject WScript.Shell).CreateShortcut($t).Save();
$s=(New-Object -ComObject Shell.Application).NameSpace($d).ParseName('tlgd-tam.lnk').GetLink;
$s.Path=${ps(coVbs ? noi('SystemRoot', 'System32', 'wscript.exe') : path.join(__dirname, 'Mo-app.bat'))}; $s.Arguments=${ps(coVbs ? `"${path.join(__dirname, 'Mo-app.vbs')}"` : '')}; $s.WorkingDirectory=${ps(__dirname)}; $s.SetIconLocation(${ps(path.join(__dirname, 'bieu-tuong', 'bieu-tuong.ico'))}, 0); $s.Save();
$c=Join-Path $d ${ps('Trợ lý giảng đường.lnk')}; Move-Item -LiteralPath $t -Destination $c -Force; $c`;
  return new Promise((xong, hong) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(lenh, 'utf16le').toString('base64')], { windowsHide: true, timeout: 60e3 }, (e, ra) => (e ? hong(new Error(`Không tạo được biểu tượng. Vẫn mở app được: bấm đúp ${path.join(__dirname, 'Mo-app.vbs')}`)) : xong(ra.trim()))));
}

module.exports = { docCauHinh, ghiCauHinh, daChonNoiLuu, doiNoiLuu, moiTruong, soBan, timClaude, moDangNhap, thuClaude, timFfmpeg, docKhoa, luuKhoa, docHoSo, luuHoSo, kiem, URL_NGHE_LAI };

// ---------- gọi bằng lệnh ----------
if (require.main === module) {
  const [viec = 'kiem', ...con_] = process.argv.slice(2), gt = con_.join(' ');
  const VIEC = {
    async kiem() {
      const k = await kiem(), ten = { noiLuu: 'Nơi lưu buổi học', claude: 'Claude', khoa: 'Khoá ElevenLabs', ffmpeg: 'ffmpeg', hoSo: 'Hồ sơ người dùng', boNao: 'Bộ não' };
      for (const [m, t] of Object.entries(ten)) console.log(`${k[m].ok ? 'ĐẠT  ' : ['hoSo', 'boNao'].includes(m) ? 'TRỐNG' : 'THIẾU'}  ${t}: ${k[m].chu}`);
      if (k.noiLuu.ok) console.log('Tệp hồ sơ nằm ở: ' + k.hoSo.tep);
      if (!['noiLuu', 'claude', 'khoa', 'ffmpeg'].every((m) => k[m].ok)) process.exitCode = 1;
    },
    'noi-luu': async () => console.log('Đã đặt nơi lưu: ' + doiNoiLuu(gt)),
    'dang-nhap': async () => { await moDangNhap(); console.log('Đã mở cửa sổ đăng nhập Claude, người dùng tự đăng nhập ở đó'); },
    'thu-claude': async () => { const r = await thuClaude(); console.log((r.ok ? 'ĐẠT    ' : 'HỎNG   ') + r.chu); if (!r.ok) process.exitCode = 1; },
    'bieu-tuong': async () => console.log('Đã tạo biểu tượng: ' + await taoBieuTuong()),
  };
  if (!VIEC[viec]) { console.log('Các việc: ' + Object.keys(VIEC).join(', ')); process.exitCode = 1; }
  else VIEC[viec]().catch((e) => { console.log('HỎNG   ' + e.message); process.exitCode = 1; });
}
