# Hướng dẫn dùng Trợ lý giảng đường

## Mở app
1. Bấm đúp biểu tượng **Trợ lý giảng đường** (hình micro vàng trên nền đỏ) ngoài màn hình máy tính. Không thấy biểu tượng thì vào thư mục app, bấm đúp tệp **Mo-app.vbs**.
2. App chạy ẩn, không có cửa sổ nào; vài giây sau Chrome tự mở app. Lỡ đóng thẻ Chrome thì bấm lại biểu tượng, app vẫn chạy và mở lại đúng chỗ.
3. **Tắt ứng dụng**: ở màn hình đầu bấm nút **Tắt ứng dụng**. Tắt máy tính cũng tự tắt app.
4. Lần đầu bấm ghi, Chrome hỏi quyền dùng micro: chọn **Cho phép**.
5. Lần đầu dùng điện thoại chụp ảnh, Windows có thể hỏi cho phép mạng: chọn **Cho phép** ở mạng riêng tư.

## Màn hình đầu
- **Buổi học mới**: gõ tên khoá học (lần sau chọn lại từ danh sách) và tên buổi, bấm Tạo buổi học.
- **Danh sách buổi học**: bấm vào một buổi để mở lại.
- **Tắt ứng dụng**: dừng app, mọi thứ đã lưu.
- **Cài đặt**: nơi lưu, kết nối Claude, khoá ElevenLabs, bộ não thứ hai, số phút tự chuyển đoạn. Mục nào được rồi có dấu tích xanh. Lần đầu mở app thì màn hình này tự hiện.
- **Danh sách buổi học**: mỗi buổi là một thẻ có ảnh bìa. Rê chuột vào thẻ thì hiện nút đổi ảnh bìa và nút xoá; kéo một ảnh thả vào thẻ cũng đổi được bìa. Chưa có ảnh thì app dùng bìa mặc định theo chủ đề trong tên buổi. Buổi đã xoá nằm ở "Buổi học đã xoá" cuối danh sách, bấm "Khôi phục" để lấy lại.

## Màn hình buổi học
**Thanh trên cùng**
- **Bắt đầu ghi âm / Tạm dừng / Tiếp tục ghi âm**: app ghi âm và chuyển lời giảng thành chữ.
- **Chuyển đoạn**: thầy xong một ý thì bấm. Đoạn cũ đóng lại để dùng ngay, đoạn mới ghi tiếp luôn. Không bấm thì sau 10 phút app tự ngắt (đổi trong Cài đặt).
- **Kết nối điện thoại**: hiện mã QR. Quét bằng điện thoại, chụp ảnh, ảnh tự vào buổi học. Điện thoại và máy tính phải chung một mạng; wifi giảng đường chặn thì bật phát wifi trên điện thoại cho máy tính bắt vào.
- **Kết thúc buổi học**: dừng ghi, AI tự làm bản Recap trong ô trò chuyện. Muốn giữ thì bấm "Lưu vào Kết quả".

**Cột 1 - Nội dung buổi học**: đoạn mới nhất nằm trên cùng. Sóng âm chuyển động là đang ghi âm, nhãn "Đang xử lý" là đang chuyển ghi âm thành văn bản, huy hiệu tích xanh là hoàn tất, dùng được. Bấm vào đoạn để nghe lại, xem chữ, hỏi AI riêng đoạn đó. AI tự viết tiêu đề khi đoạn có văn bản; nhấp vào tiêu đề để sửa. Đoạn giờ nghỉ ghi "Không có nội dung giảng"; bấm vào giờ đầu dòng để nghe từ chỗ ấy. Trong mỗi đoạn: mọi thứ xếp theo giờ. Ô soạn ở dưới cùng nhận cả chữ, ảnh và tài liệu: gõ chữ, dán ảnh, kéo thả hoặc bấm biểu tượng kẹp giấy; tất cả nằm chờ trong ô, nhấn Enter hoặc nút mũi tên để gửi cùng lúc. Shift + Enter để xuống dòng, dấu × trên ảnh để bỏ ảnh đó. Bấm đúp một dòng chữ để sửa; dấu × để xoá (vào Mục đã xoá ở cuối cột, lấy lại được).

**Di chuyển hoặc xoá đoạn**: bấm "Chọn" ở đầu cột 1, bấm vào các đoạn cần lấy (giữ Shift để chọn một dãy liền nhau), rồi bấm "Di chuyển" hoặc "Xoá". Di chuyển được sang buổi đã có hoặc tạo buổi mới ngay tại đó; ghi chú, ảnh, tài liệu trong đoạn đi cùng. Chỉ một đoạn thì mở đoạn đó ra, hai nút nằm ở cuối. Đoạn đã xoá nằm trong "Mục đã xoá" ở cuối cột, bấm "Khôi phục" để lấy lại. Các thẻ Kết quả không tự đổi theo, chạy lại skill để có bản mới.

**Cột 2 - Trợ lý AI**: cửa sổ trò chuyện với Claude. Gõ tin rồi nhấn Enter (Shift + Enter để xuống dòng), câu sau hiểu câu trước.
- **Skill**: cần loại tài liệu nào thì bấm thẻ đó (hoặc gõ `/` rồi chọn), nhấn Enter là chạy. Muốn dặn thêm thì gõ trước khi nhấn Enter, ví dụ chọn Recap rồi gõ "chỉ phần dòng tiền". Kết quả nằm trong ô trò chuyện; bấm "Lưu vào Kết quả" thì mới sang cột 3.
- **Có sẵn 7 skill**: Recap · Tóm tắt bài học · Áp dụng vào việc của tôi · Việc cần làm · Giáo trình · Kịch bản video ngắn · Biên bản họp.
- **Tạo skill riêng**: bấm "+ Tạo skill", đặt tên, viết cách làm như đang giao việc cho một người, Lưu. Sửa skill: gõ `/` rồi bấm "Sửa". Skill có sẵn sửa xong vẫn đưa "Về bản gốc" được.
- **Bộ não** (góc dưới bên trái ô chat): thư mục ghi chú riêng để Claude đọc khi trả lời, chọn mặc định trong Cài đặt. Chưa có thì vào Cài đặt, bấm "Chép câu nhờ Claude" rồi dán vào Claude Code: Claude hỏi vài câu và tạo giúp. Không dùng bộ não vẫn hỏi đáp về bài học được, nhưng phần áp dụng sẽ chung chung hơn. Mỗi cuộc trò chuyện gắn với một bộ não, đổi bộ não thì mở cuộc mới.
- **Model và mức suy nghĩ** (góc dưới bên phải): đổi được giữa chừng. App tự dùng bản Claude Code mới nhất có trên máy; model nào mờ là máy chưa có bản đủ mới, mở app Claude để nó tự cập nhật.
- **Dấu +**, dán hoặc kéo thả: gửi ảnh, tệp cho Claude. Tệp này không vào cột 1.
- **Lịch sử** mở lại cuộc cũ; **Trò chuyện mới** bắt đầu cuộc khác. Nút vuông là Dừng.
- Nội dung buổi học tự kèm theo, không cần chọn. Muốn hỏi riêng một đoạn thì bấm "Hỏi AI về đoạn này" ở cột 1 hoặc gõ "Đoạn 5: ...".
- **Skill của bạn**: gõ `/` rồi gõ vài chữ của tên skill, ví dụ `/slide`. Danh sách lấy đúng bộ skill đang dùng với Claude Code, đi theo bộ não đã chọn.
- **Nhắn thêm**: Claude đang trả lời vẫn gõ và nhấn Enter được, Claude làm theo ngay trong lượt đó. Ô trống thì nút là Dừng, có chữ thì nút là Gửi.
- **Làm được như Claude Code**: tạo, sửa tệp, chạy lệnh, tìm trên mạng, Gmail, Lịch, Drive, Make. Tệp làm ra nằm trong `tep-lam-ra/` của buổi học, trừ khi bạn chỉ nơi khác.
- **Cho phép**: trước khi ghi, chạy lệnh, gửi hay mở kết nối, ô chat hiện khung vàng ghi rõ sắp làm gì. Đọc rồi bấm "Cho phép", "Cho phép cả cuộc này" hoặc "Không cho phép". Lệnh máy có thay đổi gì đó, gửi, xoá, sửa tệp luật thì lần nào cũng hỏi; lệnh chỉ xem thì chạy luôn. Khung vàng hiện việc bạn không hề giao thì bấm "Không cho phép".

**Cột 3 - Kết quả**
- Chỉ có những câu trả lời bạn đã bấm "Lưu vào Kết quả", mỗi lần lưu là một thẻ, mới nhất nằm trên. Câu không lưu vẫn nằm trong Lịch sử của ô trò chuyện.
- Bấm thẻ để đọc. Tích vào ô vuông khi làm xong việc, app nhớ lại. Có nút **Tải Word**, **Sao chép**, **Chỉnh sửa**, **Xoá**; thẻ đã xoá nằm ở "Đã xoá" cuối cột, bấm "Khôi phục" để lấy lại.
- **Ý tưởng của tôi**: bạn tự viết, tự lưu. AI không viết vào đây, nhưng skill Việc cần làm có đọc.
- **Mở thư mục buổi học**: mở thư mục trên ổ đĩa.

## Dữ liệu nằm ở đâu
Trong nơi lưu đã chọn ở Cài đặt: `<nơi lưu>\<khoá học>\<ngày tên buổi>\`
- `ket-qua/`: mỗi thẻ là một tệp, mở được bằng Obsidian. `Ý tưởng và kế hoạch hành động.md`: trang bạn tự viết. Buổi học cũ còn `Bản ghi có cấu trúc.md`, `Trang bài tập.md`, vẫn hiện thành thẻ.
- Bộ não thứ hai nằm ở thư mục riêng, ngoài nơi lưu. Tệp `AGENTS.md` trong đó ghi bạn là ai và AI phải làm việc thế nào; công việc thay đổi thì sửa ở đó.
- `<nơi lưu>\skill.json`: các skill bạn tự tạo hoặc đã sửa.
- `Dữ liệu thô.md`: toàn bộ lời giảng, ghi chú, ảnh, tài liệu theo giờ.
- `ghi-am/`, `anh/`, `tai-lieu/`, `thung-rac/`.

Sau giờ học, mở Claude ngay trong thư mục khoá học để làm tiếp, ví dụ: "Đọc trang Ý tưởng của các buổi, lập kế hoạch tuần tới".

## Sao lưu
Mọi thứ là tệp thường trong nơi lưu. Muốn sao lưu thì chép cả thư mục này sang ổ khác hoặc Google Drive.

**Ai đang nói**: mỗi đoạn ghi tên người nói ở đầu lượt lời. "Diễn giả" màu đỏ; người trong lớp phát biểu nằm trên nền vàng, có tên nếu họ tự giới thiệu, không thì là "Người phát biểu 1, 2". Bấm vào tên để tự đặt tên, hoặc bấm "Đặt làm diễn giả" khi app nhận nhầm hay lớp đổi diễn giả. Tên đặt cho từng đoạn. Đoạn đã có chữ từ trước thì có nút "Phân biệt người nói".

## Khi có sự cố
- **Mất mạng**: ghi âm vẫn chạy, thanh trên hiện báo vàng. Khoảng mất mạng chưa có chữ, tiếng vẫn nằm trong tệp ghi âm; khi đoạn được nghe lại thì phần này có chữ. Đoạn nào chờ mạng thì app tự gửi lại.
- **Đoạn đang ghi không hiện chữ**: đúng như vậy, chữ chỉ có sau khi ngắt đoạn. Micro im quá 20 giây thì app báo chữ đỏ; khi đó kiểm tra micro và quyền dùng micro (biểu tượng ổ khoá cạnh thanh địa chỉ).
- **AI báo lỗi**: mở Cài đặt, bấm "Thử kết nối" ở mục Claude. Chưa đăng nhập thì có nút Đăng nhập ngay đó.
- **App không mở**: bấm đúp tệp `Mo-app.bat` trong thư mục app, cửa sổ đen sẽ hiện chữ báo lỗi; hoặc xem tệp `nhat-ky.log`.
- Nhiều lớp không cho ghi âm: hỏi giảng viên trước.
- Chữ chuẩn dùng credit ElevenLabs, khoảng 9 credit mỗi phút. Hết credit thì app báo, đoạn đó chưa có chữ, tiếng vẫn lưu đủ; có credit lại thì bấm "Chuyển thành văn bản".

## Cài trên máy khác, cập nhật
Nhờ Claude Code làm theo tệp `CAI-DAT.md` trong thư mục app. Các buổi học cũ nằm ở nơi lưu, không nằm trong app: chép thư mục đó sang máy mới nếu cần, rồi chọn lại nó trong Cài đặt.
