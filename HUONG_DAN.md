# Hướng dẫn tùy chỉnh trò chơi "Hành Trình Yêu"

Bạn **không cần biết lập trình** — chỉ cần mở file `config.js` bằng Notepad / VS Code để thay đổi nội dung.

## 1. Đổi tên, ngày yêu và lời chúc
Mở file `config.js` và chỉnh các mục:
- `couple.gameTitle`: Tên trò chơi hiển thị ở màn hình mở đầu.
- `couple.startDate`: Ngày bắt đầu yêu theo dạng `"YYYY-MM-DD"` (ví dụ `"2024-02-14"`) để game tự đếm số ngày bên nhau.
- `couple.partnerOutfit` / `yourOutfit` / màu tóc: Đổi màu cho giống hai bạn ngoài đời hơn.
- `milestones`: Thêm, bớt hoặc sửa từng chặng kỷ niệm (ngày, tiêu đề, địa điểm, lời nhắn).
- `finalLetter`: Nội dung phong bì lời chúc cuối con đường.

## 2. Thêm ảnh kỷ niệm thật (tùy chọn)
1. Chép ảnh vào thư mục `photos/` (ví dụ `photos/ky-niem-1.jpg`).
2. Trong `config.js`, ở chặng tương ứng, sửa:
   ```js
   photo: "photos/ky-niem-1.jpg",
   ```
3. Nếu bạn để `photo: ""`, game sẽ tự hiện tranh minh họa pastel xinh xắn.

## 3. Thêm nhạc nền (tùy chọn)
- Chép file nhạc `.mp3` vào cùng thư mục với `index.html` (ví dụ `music.mp3`).
- Trong `config.js`, sửa:
  ```js
  backgroundMusic: "music.mp3"
  ```
- Nếu để trống `""`, game vẫn có tiếng chuông hộp nhạc dễ thương khi nhặt tim và mở quà!

## 4. Cách chơi thử & gửi cho người yêu
- **Chơi trên máy tính:** Nhấp đúp vào file `index.html` để mở bằng trình duyệt (Chrome, Edge, Safari...).
- **Điều khiển:**
  - Máy tính: phím `←` `→` hoặc `A` `D` để đi, `E` / `Space` để mở quà, hoặc click thẳng lên đường / hộp quà.
  - Điện thoại: chạm nút mũi tên ở góc dưới, hoặc chạm thẳng vào con đường để nhân vật tự chạy tới.
- **Gửi link cho người yêu chơi trên điện thoại:**
  - Cách dễ nhất: vào [Netlify Drop](https://app.netlify.com/drop) và kéo thả cả thư mục `love-journey-game` lên để nhận ngay 1 đường link gửi qua Messenger/Zalo!
  - Hoặc đưa lên **GitHub Pages** nếu bạn dùng GitHub.
