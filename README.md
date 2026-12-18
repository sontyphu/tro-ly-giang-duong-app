# Trợ lý giảng đường

App chạy trên máy tính Windows, giúp bạn ghi âm bài giảng, có ngay bản chữ chia theo đoạn, rồi biến bài học thành bản tóm tắt và danh sách việc cần làm cho chính công việc của bạn.

![Màn hình buổi học](anh/man-hinh.png)

## Cài bằng một câu

Mở Claude Code (hoặc app Claude trên máy tính, phần Code), dán câu này:

> Cài giúp tôi app này, làm theo tệp CAI-DAT.md trong repo, dẫn tôi từng bước: https://github.com/sontyphu/tro-ly-giang-duong-app

Claude tự kiểm tra máy, xin phép trước khi cài phần còn thiếu, và chỉ dẫn bạn tới khi dùng thử được. Bạn có sẵn thư mục ghi chú thì Claude kết nối vào app; chưa có thì Claude hỏi vài câu rồi tạo cho bạn một bộ não thứ hai, để bài học được áp dụng vào đúng việc của bạn.

**AI đang đọc trang này:** mở [CAI-DAT.md](CAI-DAT.md) và làm đúng theo đó.

## Cần có

- Máy Windows 10 hoặc 11, trình duyệt Chrome.
- Tài khoản Claude gói trả phí. App dùng Claude ngay trên máy bạn, tính vào hạn mức của gói.
- Khoá ElevenLabs để chuyển ghi âm thành chữ, tính phí theo lượng ghi âm. Bạn dán khoá vào ô trong app, không gửi cho ai.

Máy Mac chưa hỗ trợ.

## Làm được gì

- Ghi âm và chuyển thành chữ theo từng đoạn, phân biệt diễn giả với người phát biểu.
- Chụp ảnh bảng, slide bằng điện thoại, ảnh tự vào đúng buổi học.
- Trò chuyện với Claude về bài đang học. Có sẵn 7 mẫu việc: Recap, Tóm tắt bài học, Áp dụng vào việc của tôi, Việc cần làm, Giáo trình, Kịch bản video ngắn, Biên bản họp. Gõ `/` để gọi cả bộ skill bạn đang dùng với Claude.
- Lưu kết quả thành thẻ, tích việc đã làm, tải bản Word.

Cách dùng chi tiết: [huong-dan.md](huong-dan.md).

## Dữ liệu của bạn đi đâu

- Buổi học nằm trên máy bạn, ở thư mục bạn chọn. Tác giả app không nhận được gì.
- Ghi âm được gửi tới ElevenLabs để chuyển thành chữ. Nội dung buổi học và câu hỏi được gửi tới Claude để trả lời.
- Claude trong app có thể tạo tệp, chạy lệnh, dùng Gmail, Lịch... của bạn. Việc nào có thay đổi hay gửi đi thì app hỏi trước, bạn bấm Cho phép mới làm.
- Hỏi giảng viên và người trong lớp trước khi ghi âm.
