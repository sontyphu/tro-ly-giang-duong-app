# Cài Trợ lý giảng đường - hướng dẫn cho AI cài hộ

Tệp này viết cho AI (Claude Code) đang cài app cho một người không biết lập trình. Người dùng chỉ cần trả lời câu hỏi và bấm đồng ý; bạn làm phần còn lại.

## Luật khi cài

1. Đi đúng thứ tự 7 bước. Mỗi bước có dòng **Kiểm**: đạt mới sang bước sau. Chưa đạt thì sửa, vẫn không được thì nói rõ đang hỏng ở đâu, đừng báo là xong.
2. Nói bằng lời thường, mỗi lượt hỏi đúng một câu, kèm gợi ý để người dùng chỉ việc đồng ý.
3. Trước khi cài phần mềm nào, nói tên, dùng để làm gì, rồi chờ người dùng đồng ý.
4. **Không bao giờ bảo người dùng dán khoá hay mật khẩu vào khung trò chuyện.** Khoá ElevenLabs dán vào ô trong app. Không mở, không in tệp `khoa.env`. Người dùng lỡ dán khoá vào khung trò chuyện thì khuyên họ xoá khoá đó trên ElevenLabs và tạo khoá mới.
5. Chỉ cài những thứ ghi trong tệp này. Không sửa mã của app.
6. Đã cài từ trước (thư mục app có `cau-hinh.json`) thì không cài lại từ đầu: chạy bước 4 xem thiếu gì, làm đúng phần thiếu.

App chạy trên **Windows 10, 11**. Máy Mac chưa hỗ trợ: báo người dùng và dừng.

Các lệnh dưới đây viết cho PowerShell.

## Bước 1. Xem máy có gì

```powershell
node -v; git --version; ffmpeg -version | Select-Object -First 1; winget --version; Test-Path "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
```

Nói cho người dùng biết trước khi làm:
- App cần **tài khoản Claude gói trả phí**. Câu hỏi trong app tính vào hạn mức của gói này.
- App cần **khoá ElevenLabs** để chuyển ghi âm thành chữ, tính phí vào tài khoản ElevenLabs của họ. Chưa có cũng cài được, khi đó ghi âm vẫn lưu nhưng chưa ra chữ.

**Kiểm:** biết rõ còn thiếu gì trong ba thứ: Node.js từ bản 20, ffmpeg, Chrome.

## Bước 2. Cài phần còn thiếu

Hỏi đồng ý một lần cho cả danh sách, rồi chỉ chạy dòng cần thiết. Windows có thể hiện hộp hỏi quyền, nhắc người dùng bấm Yes.

```powershell
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
winget install --id Gyan.FFmpeg -e --accept-source-agreements --accept-package-agreements
winget install --id Google.Chrome -e --accept-source-agreements --accept-package-agreements
```

Cài xong thì nạp lại đường dẫn, nếu không lệnh mới sẽ báo không tìm thấy:

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
```

Không có `winget`: đưa người dùng trang tải chính thức https://nodejs.org và https://www.google.com/chrome để họ tự cài. Thiếu ffmpeg thì vẫn đi tiếp được.

**Kiểm:** `node -v` hiện từ v20 trở lên.

## Bước 3. Tải app

Thư mục app đặt ở `$env:USERPROFILE\Tro-ly-giang-duong-app`. Không đặt trong AppData, OneDrive, thư mục tạm, hay bộ ghi chú của người dùng. Đường link repo lấy đúng link người dùng đã đưa.

Có git:

```powershell
git clone <link repo> "$env:USERPROFILE\Tro-ly-giang-duong-app"
```

Không có git thì tải bản nén, khỏi cài thêm (chỉ khi thư mục đích chưa có):

```powershell
$nen = Join-Path $env:TEMP 'tlgd.zip'; $mo = Join-Path $env:TEMP ('tlgd-' + (Get-Random))
Invoke-WebRequest "<link repo>/archive/refs/heads/main.zip" -OutFile $nen
Expand-Archive $nen $mo
Copy-Item (Get-ChildItem $mo -Directory | Select-Object -First 1).FullName "$env:USERPROFILE\Tro-ly-giang-duong-app" -Recurse
```

Rồi cài thư viện của app (dùng `npm.cmd`, vì `npm` hay bị Windows chặn trong PowerShell):

```powershell
Set-Location "$env:USERPROFILE\Tro-ly-giang-duong-app"; npm.cmd install --no-audit --no-fund
```

**Kiểm:** `Test-Path node_modules\qrcode` trả về `True`.

## Bước 4. Chọn nơi lưu, nối Claude

Từ đây mọi lệnh chạy trong thư mục app. Lệnh này cho biết mục nào ĐẠT, mục nào THIẾU:

```powershell
node cai-dat.js kiem
```

**Nơi lưu.** Đề xuất một chỗ rồi hỏi: `D:\Tro-ly-giang-duong` nếu máy có ổ D, không thì `$env:USERPROFILE\Tro-ly-giang-duong`. Giải thích: ghi âm, lời giảng, ảnh, kết quả đều nằm ở đây. Tránh thư mục OneDrive, vì đồng bộ liên tục dễ làm hỏng tệp đang ghi.

```powershell
node cai-dat.js noi-luu "D:\Tro-ly-giang-duong"
```

**Claude.** App dùng Claude Code trên máy với tài khoản của người dùng. Kết quả kiểm báo gì thì làm nấy:
- "Đã kết nối": xong.
- "Chưa đăng nhập Claude": chạy `node cai-dat.js dang-nhap`. Một cửa sổ đen mở ra rồi trình duyệt tự bật trang đăng nhập Claude; người dùng đăng nhập ở trang đó, cửa sổ đen hỏi mã thì chép mã từ trang dán vào. Khi cửa sổ đen báo đăng nhập thành công thì đóng nó lại. Người chỉ dùng app Claude trên máy tính cũng có thể phải đăng nhập thêm một lần ở đây. Chờ họ báo xong rồi kiểm lại.
- "Máy này chưa có Claude Code": xin đồng ý rồi chạy `winget install --id Anthropic.ClaudeCode -e --accept-source-agreements --accept-package-agreements`, nhắc người dùng bấm Yes nếu Windows hỏi quyền, nạp lại đường dẫn như bước 2, rồi đăng nhập.
- "quá cũ": chạy `claude update`.

**Kiểm:** `node cai-dat.js kiem` báo ĐẠT ở Nơi lưu và Claude, và `node cai-dat.js thu-claude` báo ĐẠT.

## Bước 5. Kết nối hoặc tạo bộ não thứ hai

Bộ não thứ hai là thư mục ghi chú về công việc của người dùng. Claude trong app đọc ở đó để áp dụng bài học vào đúng việc của họ. Bước này luôn làm; chỉ bỏ qua khi chính người dùng nói không muốn.

Chạy `node cai-dat.js kiem` trước. Mục Bộ não thứ hai báo "Còn chỗ chưa điền" là lần trước làm dở: đọc các tệp được nêu, chỉ hỏi những câu còn thiếu rồi điền tiếp, không tạo lại.

Chưa có bộ não thì hỏi: "Thông tin công việc của bạn đang nằm ở đâu?" và đưa ba lựa chọn:
- Trong một thư mục ghi chú trên máy, ví dụ dùng Obsidian: làm **nhánh A**.
- Chưa có, hoặc rải rác trong sổ tay, Zalo, Excel: làm **nhánh B**.
- Trên mạng, ví dụ Google Drive, Notion: làm **nhánh C**.

Có cả thư mục trên máy lẫn dữ liệu trên mạng thì làm nhánh A, rồi ghi nơi trên mạng ở câu 7.

### Nhánh A. Đã có thư mục trên máy

Thư mục Google Drive hiện trong máy như một ổ đĩa cũng thuộc nhánh này. Họ không nhớ đường dẫn thì nhờ họ mở thư mục đó rồi chép dòng địa chỉ phía trên. Không tự lục tìm khắp máy.

```powershell
node cai-dat.js bo-nao "D:\Ghi-chu-cua-toi"
```

- Lệnh báo có sẵn tệp luật: xong, không sửa gì trong bộ não của họ (trừ trường hợp làm dở nói ở đầu bước này).
- Lệnh báo chưa có `AGENTS.md` hay `CLAUDE.md`: giải thích rằng thêm tệp này thì Claude biết họ là ai và tìm ghi chú đúng chỗ, chỉ thêm 2 tệp mới, không đụng tới ghi chú đang có. Hỏi họ có muốn thêm không.
  - Đồng ý: chạy `node cai-dat.js tao-bo-nao` với **chính thư mục đó**. Xem tên các thư mục con cấp đầu, đọc danh sách cho họ nghe và hỏi mỗi thư mục chứa gì, đừng đoán; nhiều quá thì chỉ ghi các thư mục họ hay dùng. Rồi hỏi câu 1, 2, 5, 7. Hỏi thêm ghi chú nào nói về sản phẩm và khách hàng, ghi tên trang đó vào phần "Dữ liệu nằm ở đâu"; chưa có trang nào thì hỏi câu 3, 4 và ghi một dòng vào phần "Người dùng".
  - Không đồng ý: giữ nguyên, vẫn dùng được.
- Nối nhầm thư mục: chạy lại `bo-nao` với đường dẫn đúng. Claude chỉ đọc bộ não đang chọn; thư mục nối trước đó vẫn còn trong danh sách chọn của ô chat.

### Nhánh B. Chưa có gì

Đề xuất một chỗ rồi hỏi: `D:\Bo-nao-cua-toi` nếu máy có ổ D, không thì `$env:USERPROFILE\Bo-nao-cua-toi`. Không đặt trong nơi lưu buổi học hay thư mục app.

```powershell
node cai-dat.js tao-bo-nao "D:\Bo-nao-cua-toi"
```

Lệnh tạo sẵn `AGENTS.md` (bạn là ai, AI phải làm việc thế nào), `CLAUDE.md` (một dòng để Claude đọc `AGENTS.md`, giữ nguyên), `index.md` (mục lục), và các thư mục Công việc, Kiến thức, Con người. Sau đó hỏi đủ 7 câu bên dưới.

### Nhánh C. Dữ liệu đang ở trên mạng

Làm như nhánh B; câu trả lời vừa rồi chính là câu 7, không hỏi lại. Muốn Claude trong app mở được Google Drive hay Notion thì người dùng phải tự bật kết nối đó trong phần cài đặt của tài khoản Claude. Không tải hay chép dữ liệu của họ về khi họ chưa yêu cầu.

### Bảy câu hỏi

Mỗi lượt một câu, kèm ví dụ trả lời. Họ nói luôn ý của câu sau thì không hỏi lại câu đó. Cột "Hỏi thêm" chỉ dùng khi câu trả lời còn thiếu ý ấy.

| Câu | Hỏi | Ví dụ trả lời | Hỏi thêm | Điền vào |
| --- | --- | --- | --- | --- |
| 1 | Bạn muốn AI gọi bạn thế nào? | Tôi là Hoa, gọi chị Hoa, xưng em | | `AGENTS.md` |
| 2 | Bạn đang làm công việc gì? | Chủ một spa ở Đà Nẵng | Có bao nhiêu người cùng làm? | `AGENTS.md` |
| 3 | Bạn đang bán gì? Không bán gì thì bạn phụ trách việc gì? | Gói chăm sóc da | Giá khoảng bao nhiêu? | `Công việc\Sản phẩm và khách hàng.md` |
| 4 | Khách hàng chính, hoặc người bạn phục vụ, là ai? | Nữ 30 tới 45 tuổi ở gần spa | | `Công việc\Sản phẩm và khách hàng.md` |
| 5 | Trong 3 tháng tới, bạn muốn giải quyết nhất việc gì? | Tăng khách quay lại | Có con số nào muốn đạt không? | `AGENTS.md` |
| 6 | Tuần này bạn đang bận những việc gì? | Làm chương trình Tết, tuyển kỹ thuật viên | Việc nào đang vướng, vướng ở đâu? | `Công việc\Việc đang làm.md` |
| 7 | Còn tài liệu công việc nào ở nơi khác không? | Bảng giá trên Google Drive | | `AGENTS.md` |

Cách điền:
- Thay **mọi** chỗ `[CHƯA ĐIỀN: ...]`, gồm cả trong hai trang Công việc. `CLAUDE.md`, `index.md` và phần "Cách làm việc" trong `AGENTS.md` giữ nguyên.
- Phân biệt: họ nói là không có thì ghi "không có"; họ bỏ qua thì ghi "người dùng chưa cho biết".
- Câu 1, 2, 5 quyết định Claude áp dụng bài học có sát hay không. Họ bỏ qua thì nói lý do này và mời trả lời lại một lần, vẫn không muốn thì thôi.
- Chỉ ghi điều người dùng nói, không thêm thắt. Không ghi mật khẩu, khoá, số thẻ.
- Dùng công cụ ghi tệp của bạn, đừng dùng `Set-Content` vì bản PowerShell cũ làm vỡ dấu tiếng Việt.
- Điền xong, đọc lại cho họ nghe những gì đã ghi về họ, nhất là tên, giá và khách hàng, rồi sửa theo ý họ.

**Kiểm:** `node cai-dat.js kiem` báo ĐẠT ở Bộ não thứ hai. Lúc này Khoá ElevenLabs còn báo THIẾU là bình thường, bước 6 mới dán khoá.

## Bước 6. Tạo biểu tượng, mở app, dán khoá

```powershell
node cai-dat.js bieu-tuong
```

Mở app qua chính biểu tượng vừa tạo, để chắc rằng sau này người dùng tự bấm cũng chạy:

```powershell
explorer.exe (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Trợ lý giảng đường.lnk')
```

Chờ khoảng 5 giây rồi hỏi thẳng app đang chạy. Chưa trả lời thì thử lại vài lần, mỗi lần cách 5 giây; quá 1 phút thì xem bảng trục trặc ở cuối.

```powershell
Invoke-RestMethod http://localhost:4321/api/cai-dat | ConvertTo-Json -Depth 4
```

Hướng dẫn người dùng lấy và dán khoá ElevenLabs, từng việc một:
1. Trong app bấm **Cài đặt** (hoặc mở http://localhost:4321/#cai-dat).
2. Ở mục 3 bấm "Mở trang lấy khoá", đăng nhập hoặc tạo tài khoản ElevenLabs.
3. Tạo khoá mới. Có phần chọn quyền thì bật **Speech to Text**. Chép khoá.
4. Dán vào ô ở mục 3 **trong app**, không dán vào khung trò chuyện này. Bấm **Thử và lưu**. App gửi thử 1 giây âm thanh để biết chắc khoá dùng được.
5. Bấm **Lưu và đóng**.

**Kiểm:** gọi lại `http://localhost:4321/api/cai-dat`, các mục `noiLuu`, `claude`, `ffmpeg`, `boNao` có `ok` là `true`. Mục `khoa` cũng phải `true` nếu người dùng đã dán khoá. Họ chưa có khoá thì vẫn đi tiếp, nhưng nói rõ: ghi âm chưa ra chữ cho tới khi dán khoá, và bỏ qua phần chờ chữ ở bước 7.

## Bước 7. Dùng thử 1 phút

Mời người dùng làm, bạn chỉ dẫn:
1. Khoá học gõ "Dùng thử", tên buổi gõ "Thử app", bấm **Tạo buổi học**.
2. Bấm **Bắt đầu ghi âm**, Chrome hỏi quyền dùng micro thì chọn Cho phép. Nói khoảng 20 giây về bất cứ chuyện gì. Sóng âm ở cột 1 nhấp nhô theo tiếng nói là micro đang thu; đứng yên thì xem dòng Micro ở bảng trục trặc.
3. Bấm **Tạm dừng**. Chờ khoảng nửa phút, đoạn vừa nói hiện thành chữ ở cột 1.
4. Ở ô trò chuyện giữa màn hình gõ "Tóm tắt giúp tôi đoạn vừa rồi", nhấn Enter.
5. Gõ tiếp "Bạn biết gì về công việc của tôi?". Câu trả lời phải đúng với bộ não vừa nối; sai thì xem lại bước 5.

**Kiểm:** người dùng xác nhận thấy chữ và thấy cả hai câu trả lời. Đạt thì báo xong, kèm ba điều: app mở bằng biểu tượng Trợ lý giảng đường ngoài màn hình; cách dùng nằm ở `huong-dan.md`; hỏi giảng viên trước khi ghi âm lớp học.

## Khi gặp trục trặc

| Hiện tượng | Cách xử |
| --- | --- |
| Không tạo được biểu tượng | Mở app bằng cách bấm đúp `Mo-app.vbs` trong thư mục app. Bấm chuột phải vào tệp đó, chọn gửi ra màn hình để tạo lối tắt |
| Bấm biểu tượng mà không thấy gì | Xem tệp `nhat-ky.log` trong thư mục app (chỉ có khi mở bằng biểu tượng), hoặc bấm đúp `Mo-app.bat` để thấy chữ báo lỗi |
| Nhật ký báo `EADDRINUSE` | App đang chạy sẵn, mở http://localhost:4321. Nếu cổng 4321 do phần mềm khác giữ thì báo người dùng tắt phần mềm đó |
| Báo không tìm thấy `node` | Vừa cài Node.js mà Windows chưa nhận: khởi động lại máy |
| Đoạn ghi âm không ra chữ | Bấm vào đoạn xem dòng báo lỗi: thiếu khoá, khoá thiếu quyền, hoặc hết credit ElevenLabs |
| Micro không có tiếng | Bấm biểu tượng cạnh thanh địa chỉ Chrome, cho phép micro, chọn đúng micro |
| Ô trò chuyện báo lỗi Claude | Chạy `node cai-dat.js thu-claude`, xem chữ báo: chưa đăng nhập hoặc đã hết hạn mức |

## Cập nhật app

Nhắc người dùng dừng ghi âm rồi bấm **Tắt ứng dụng** trước.
- Cài bằng git: chạy `git pull` rồi `npm.cmd install --no-audit --no-fund` trong thư mục app.
- Cài bằng bản nén: tải lại như bước 3 ra thư mục tạm, chép đè vào thư mục app. Giữ nguyên `cau-hinh.json` và `khoa.env` đang có.

Buổi học nằm ở nơi lưu riêng nên không bị đụng tới. Mở lại bằng biểu tượng, rồi chạy `node cai-dat.js kiem`.

## Gỡ app

Tắt ứng dụng, xoá biểu tượng và thư mục app. Thư mục lưu buổi học là của người dùng: không xoá, trừ khi chính họ yêu cầu rõ.
