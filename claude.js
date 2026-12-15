'use strict';
// Chạy Claude Code trên máy với đủ công cụ của người dùng (tệp, lệnh, skill, Gmail, Lịch, Drive, Make, tìm trên mạng).
// Hai chiều: Claude xin phép từng thao tác qua app, người dùng nhắn thêm được khi Claude đang làm.
const path = require('path'), { spawn, execFile } = require('child_process');

const TU_DO = 'Read,Glob,Grep,Skill,Agent,Task,ToolSearch'; // tự nó không thay đổi hay gửi gì đi
const KHONG_DUNG = 'AskUserQuestion,EnterPlanMode,ExitPlanMode,ScheduleWakeup,CronCreate,CronDelete,CronList,EnterWorktree,ExitWorktree,PushNotification,RemoteTrigger'; // app không có chỗ hiện hoặc việc sống lâu hơn cuộc trò chuyện
const IM_LANG = 30 * 60e3; // không có động tĩnh gì trong chừng này thì coi là treo
const tenTep = (p) => path.basename(String(p || '')).replace(/\.md$/i, '').replace(/^[0-9a-f]{6}-/, '');
const gon = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// mcp__claude_ai_Gmail__send_message -> { noi: 'Gmail', viec: 'send message' }
function tachKetNoi(ten) {
  const m = ten.match(/^mcp__(.+?)__(.+)$/);
  return m && { noi: m[1].replace(/^claude_ai_|^plugin_/, '').replace(/_/g, ' '), viec: m[2].replace(/[_-]+/g, ' ') };
}
function moTaViec(ten, v) {
  const k = tachKetNoi(ten);
  if (k) return { loai: 'lam', chu: `${k.noi}: ${k.viec}` };
  switch (ten) {
    case 'Read': return { loai: 'doc', chu: 'Đọc ' + tenTep(v.file_path) };
    case 'Glob': case 'Grep': return { loai: 'tim', chu: 'Tìm ' + (String(v.pattern || '').replace(/\.md$/i, '').replace(/[*/\\|]+/g, ' ').trim().slice(0, 80) || 'trang') };
    case 'Write': return { loai: 'lam', chu: 'Ghi tệp ' + path.basename(v.file_path || '') };
    case 'Edit': case 'NotebookEdit': return { loai: 'lam', chu: 'Sửa tệp ' + path.basename(v.file_path || v.notebook_path || '') };
    case 'Bash': case 'PowerShell': return { loai: 'lam', chu: 'Chạy lệnh: ' + gon(v.description || v.command, 120) };
    case 'WebSearch': return { loai: 'tim', chu: 'Tìm trên mạng: ' + gon(v.query, 100) };
    case 'WebFetch': return { loai: 'doc', chu: 'Đọc trang ' + gon(v.url, 120) };
    case 'Skill': return { loai: 'lam', chu: 'Dùng skill ' + gon(v.skill || v.name, 80) };
    case 'Agent': case 'Task': return { loai: 'lam', chu: 'Giao việc phụ: ' + gon(v.description, 100) };
    case 'ToolSearch': case 'TodoWrite': return null;
    default: return { loai: 'lam', chu: ten };
  }
}
// nội dung đầy đủ để người dùng xem trước khi cho phép
function chiTiet(ten, v) {
  let s;
  if (ten === 'Bash' || ten === 'PowerShell') s = v.command;
  else if (ten === 'Write') s = `${v.file_path}\n\n${v.content}`;
  else if (ten === 'Edit') s = `${v.file_path}\n\n----- Bỏ đoạn này -----\n${v.old_string}\n\n----- Thay bằng -----\n${v.new_string}`;
  else s = Object.entries(v).map(([k, x]) => `${k}: ${typeof x === 'string' ? x : JSON.stringify(x, null, 1)}`).join('\n');
  s = String(s || '');
  return s.length > 20000 ? s.slice(0, 20000) + `\n\n(Còn ${s.length - 20000} ký tự chưa hiện ở đây)` : s;
}
// Việc được phép "cho cả cuộc này" thì trả về khoá ghi nhớ; lệnh máy, gửi, xoá, sửa tệp luật thì lần nào cũng hỏi
function khoaCaCuoc(ten, v, goc) {
  if (['Write', 'Edit', 'NotebookEdit'].includes(ten)) {
    const p = path.resolve(goc[0], String(v.file_path || v.notebook_path || ''));
    if (/[\\/]\.(claude|git|obsidian)[\\/]/i.test(p) || /^(agents|claude|gemini)\.md$/i.test(path.basename(p))) return null;
    const g = goc.find((x) => p.toLowerCase().startsWith(path.resolve(x).toLowerCase() + path.sep));
    return g ? 'sua:' + g : null;
  }
  if (ten === 'WebSearch') return ten;
  if (ten === 'WebFetch') { try { return 'mang:' + new URL(v.url).host; } catch { return null; } }
  const k = tachKetNoi(ten);
  return k && /^(\w+ )?(get|list|search|read|find|query|fetch|describe)\b/i.test(k.viec) && !/\b(send|create|delete|update|trash|share|run|write|reply|forward)\b/i.test(k.viec) ? ten : null;
}
function diet(p) {
  if (!p?.pid || p.exitCode !== null) return;
  if (process.platform === 'win32') execFile('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }, () => {}); else p.kill();
}

module.exports = function taoClaude({ timClaude, moiTruong }) {
  // l: lượt đang chạy { chu, giu, buoc, xin, sau, dung }. goc: các thư mục làm việc, choPhep: những việc đã cho phép cả cuộc
  async function chay(l, { cwd, them, model, muc, phien, tiep, goc, choPhep }, loiNhac) {
    const { lenh } = await timClaude();
    if (l.dung) return { chu: '', dung: true };
    return new Promise((xong) => {
      const thamSo = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--include-partial-messages', '--verbose', '--permission-prompt-tool', 'stdio', '--permission-mode', 'default', '--allowedTools', TU_DO, '--disallowedTools', KHONG_DUNG, '--model', model, '--effort', muc, ...(tiep ? ['--resume', phien] : ['--session-id', phien])];
      if (them) thamSo.push('--add-dir', them);
      const p = spawn(lenh, thamSo, { cwd, windowsHide: true, shell: false, env: moiTruong() });
      let thua = '', loiRa = '', kq = null, het = false, mo = true, hen = null, henDong = null;
      const nen = new Set(); // việc chạy nền chưa xong
      const gui = (x) => p.stdin.write(JSON.stringify(x) + '\n', 'utf8');
      const guiTin = (chu) => gui({ type: 'user', message: { role: 'user', content: chu }, parent_tool_use_id: null });
      const datHen = () => { clearTimeout(hen); if (!l.xin.length) hen = setTimeout(() => { het = true; diet(p); }, IM_LANG); };
      const dongLai = () => { clearTimeout(henDong); henDong = setTimeout(() => { if (nen.size || l.xin.length) return; mo = false; p.stdin.end(); }, 400); };
      const traPhep = (x, cho) => gui({ type: 'control_response', response: { subtype: 'success', request_id: x.id, response: cho ? { behavior: 'allow', updatedInput: x.vao } : { behavior: 'deny', message: 'Người dùng không cho phép thao tác này. Không tìm cách khác để làm việc đó; hỏi lại người dùng nếu cần.' } } });
      l.dungLai = () => diet(p);
      l.nhan = (chu) => { if (!mo) return false; clearTimeout(henDong); guiTin(chu); return true; };
      l.traLoiXin = (id, tra) => {
        const x = l.xin.find((y) => y.id === id); if (!x) return false;
        l.xin = l.xin.filter((y) => y !== x);
        if (tra === 'ca' && x.khoa) { choPhep.add(x.khoa); for (const y of l.xin.filter((z) => z.khoa === x.khoa)) traPhep(y, true); l.xin = l.xin.filter((y) => y.khoa !== x.khoa); }
        if (tra === 'khong') l.buoc.push({ loai: 'loi', chu: 'Bạn không cho phép: ' + x.ten });
        traPhep(x, tra !== 'khong'); datHen(); return true;
      };
      // Claude nói một câu rồi mới làm tiếp: câu ngắn thành một bước, đoạn dài là nội dung nên giữ trong câu trả lời
      const gapChu = () => { const t = l.chu.trim(); if (t.length > 600) l.giu.push(t); else if (t) l.buoc.push({ loai: 'loi', chu: t }); l.chu = ''; };
      const dong = (dongChu) => {
        let d; try { d = JSON.parse(dongChu); } catch { return; }
        datHen();
        if (d.type === 'control_request') {
          const r = d.request || {};
          if (r.subtype !== 'can_use_tool') return gui({ type: 'control_response', response: { subtype: 'error', request_id: d.request_id, error: 'App không hỗ trợ' } });
          clearTimeout(henDong);
          const vao = r.input || {}, x = { id: d.request_id, vao, ten: moTaViec(r.tool_name, vao)?.chu || r.tool_name, chiTiet: chiTiet(r.tool_name, vao), khoa: khoaCaCuoc(r.tool_name, vao, goc) };
          if (x.khoa && choPhep.has(x.khoa)) return traPhep(x, true);
          l.xin.push(x); clearTimeout(hen); return;
        }
        if (d.type === 'control_cancel_request') { l.xin = l.xin.filter((x) => x.id !== d.request_id); return; }
        if (d.type === 'system') {
          if (d.subtype === 'task_started') nen.add(d.task_id);
          if (d.subtype === 'task_notification') { nen.delete(d.task_id); if (kq && !nen.size) dongLai(); }
          return;
        }
        if (d.parent_tool_use_id) return; // lời của việc phụ, không phải câu trả lời
        if (d.type === 'stream_event') {
          const e = d.event;
          clearTimeout(henDong);
          if (e.type === 'message_start' || (e.type === 'content_block_start' && e.content_block?.type === 'tool_use')) gapChu();
          if (e.delta?.type === 'text_delta') l.chu += e.delta.text;
          else if (e.type === 'content_block_start' && e.content_block?.type === 'text' && l.chu) l.chu += '\n\n';
        } else if (d.type === 'assistant') {
          for (const k of d.message?.content || []) { const b = k.type === 'tool_use' && moTaViec(k.name, k.input || {}); if (b) l.buoc.push(b); }
        } else if (d.type === 'result') {
          kq = d;
          if (!d.is_error && d.subtype === 'success') { const t = (d.result || l.chu).trim(); if (t) l.giu.push(t); l.chu = ''; }
          if (nen.size) l.buoc.push({ loai: 'loi', chu: 'Chờ việc chạy nền xong' });
          dongLai();
        }
      };
      p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8');
      p.stdout.on('data', (x) => { thua += x; const ds = thua.split('\n'); thua = ds.pop(); ds.forEach(dong); });
      p.stderr.on('data', (x) => (loiRa = (loiRa + x).slice(-4000)));
      p.stdin.on('error', () => {});
      const ketThuc = (ra) => { clearTimeout(hen); clearTimeout(henDong); mo = false; l.nhan = l.traLoiXin = l.dungLai = null; l.xin = []; xong(ra); };
      p.on('error', (e) => ketThuc({ loi: 'Không gọi được Claude trên máy: ' + e.message, chu: '' }));
      p.on('close', (ma) => {
        if (thua) dong(thua);
        const chu = [...l.giu, l.chu.trim()].filter(Boolean).join('\n\n');
        if (l.dung) return ketThuc({ chu, dung: true });
        if (kq && !kq.is_error && kq.subtype === 'success') return ketThuc({ chu });
        ketThuc({ loi: het ? 'Quá 30 phút không có động tĩnh, đã dừng.' : (kq?.result || kq?.errors?.join(' ') || loiRa || 'mã ' + ma).slice(0, 400), chu });
      });
      datHen(); guiTin(loiNhac);
      for (const s of l.sau.splice(0)) guiTin(s);
    });
  }

  // ---------- bộ skill người dùng đang dùng với Claude Code ----------
  const nho = new Map(); // thư mục -> { luc, hen }
  function dsSkill(cwd) {
    const n = nho.get(cwd);
    if (n && Date.now() - n.luc < 5 * 60e3) return n.hen;
    const hen = timClaude().then(({ lenh }) => new Promise((xong, hong) => {
      const p = spawn(lenh, ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--strict-mcp-config'], { cwd, windowsHide: true, env: moiTruong() });
      let s = ''; const h = setTimeout(() => diet(p), 25e3);
      p.stdin.on('error', () => {}); p.on('error', hong); p.stdout.setEncoding('utf8');
      p.stdout.on('data', (x) => {
        s += x; const ds = s.split('\n'); s = ds.pop();
        for (const y of ds) {
          let d; try { d = JSON.parse(y); } catch { continue; }
          const c = d.type === 'control_response' && d.response?.response?.commands; if (!c) continue;
          // chỉ lấy skill người dùng có (riêng, theo thư mục, theo gói cài thêm), bỏ lệnh của chính Claude Code
          xong(c.filter((k) => /\((user|project|plugin)[^)]*\)\s*$/.test(k.descriptionEnding || k.description || '') || k.name.includes(':'))
            .map((k) => ({ ten: k.name, moTa: gon(String(k.description || '').replace(/\s*\((user|project|plugin)[^)]*\)\s*$/, '').replace(/^\([^)]*\)\s*/, ''), 160) })));
          p.stdin.end();
        }
      });
      p.on('close', () => { clearTimeout(h); hong(new Error('Không lấy được danh sách skill trên máy')); });
      p.stdin.write(JSON.stringify({ type: 'control_request', request_id: 'ds', request: { subtype: 'initialize' } }) + '\n');
    }));
    hen.catch(() => nho.delete(cwd));
    nho.set(cwd, { luc: Date.now(), hen });
    return hen;
  }
  return { chay, dsSkill };
};
module.exports.khoaCaCuoc = khoaCaCuoc;
