/**
 * ============================================================
 *  CẤU HÌNH TRÒ CHƠI HÀNH TRÌNH YÊU (CONFIG.JS)
 *  Bạn chỉ cần sửa nội dung trong file này là game tự cập nhật!
 * ============================================================
 */

window.GAME_CONFIG = {
  // 1. Thông tin cặp đôi & tiêu đề game
  couple: {
    gameTitle: "Hành Trình Yêu Của Tụi Mình",
    subtitle: "Đi dọc con đường kỷ niệm và mở từng hộp quà nhỏ anh dành cho em nhé",
    yourName: "Anh",           // Tên của bạn (hiển thị ở nhân vật chờ cuối đường & chữ ký)
    partnerName: "Em",         // Tên người yêu của bạn (hiển thị ở lời chào)
    startDate: "2024-02-14",   // Ngày bắt đầu yêu (định dạng YYYY-MM-DD) để tự đếm số ngày bên nhau
    startButtonText: "Bắt đầu hành trình",
    characterSkin: "#ffe0cc",
    partnerHair: "#5c3d2e",    // Màu tóc nhân vật người chơi (em)
    partnerOutfit: "#ff7fa5",  // Màu áo nhân vật người chơi (em)
    yourHair: "#3b2f2f",       // Màu tóc nhân vật đứng chờ (anh)
    yourOutfit: "#6fa8dc"      // Màu áo nhân vật đứng chờ (anh)
  },

  // 2. Âm thanh (tùy chọn)
  audio: {
    enabledByDefault: true,
    // Nếu bạn có file nhạc nền riêng, hãy bỏ vào thư mục cùng cấp rồi điền tên file, ví dụ: "music.mp3"
    // Để trống "" thì game vẫn có tiếng chuông hộp nhạc dễ thương tự tạo khi mở quà / nhặt tim!
    backgroundMusic: ""
  },

  // 3. Các chặng kỷ niệm (mỗi mục là 1 hộp quà trên con đường)
  // - Bạn có thể thêm hoặc bớt số lượng tùy thích.
  // - photo: đường dẫn ảnh, ví dụ "photos/ky-niem-1.jpg". Để "" nếu chưa thêm ảnh (game sẽ tự vẽ thiệp minh họa xinh xắn!).
  // - theme: "meet" | "date" | "trip" | "rain" | "home" | "star" (kiểu tranh minh họa khi chưa có ảnh)
  milestones: [
    {
      date: "14/02/2024",
      title: "Lần đầu tụi mình gặp nhau",
      location: "Quán cà phê góc phố",
      tag: "Chặng 1 • Bắt đầu",
      color: "#ff8fab",
      icon: "☕",
      theme: "meet",
      photo: "",
      message: "Hôm đó trời hơi se lạnh, em bước vào quán với nụ cười làm anh quên mất mình định gọi món gì. Không ngờ một buổi chiều bình thường lại mở ra cả một hành trình thật đẹp."
    },
    {
      date: "20/03/2024",
      title: "Buổi hẹn hò đầu tiên",
      location: "Rạp chiếu phim & dạo công viên",
      tag: "Chặng 2 • Rung động",
      color: "#ffb347",
      icon: "🎬",
      theme: "date",
      photo: "",
      message: "Anh chẳng nhớ nội dung bộ phim hôm ấy lắm đâu, vì suốt cả buổi anh chỉ mải nghĩ xem có nên nắm tay em không. Cảm ơn em vì đã gật đầu nhẹ nhàng như thế."
    },
    {
      date: "30/04/2024",
      title: "Chuyến đi xa đầu tiên",
      location: "Biển xanh & nắng vàng",
      tag: "Chặng 3 • Khám phá",
      color: "#6ec6ff",
      icon: "🌊",
      theme: "trip",
      photo: "",
      message: "Hai đứa cùng nhau ngắm bình minh, ăn đồ nướng vỉa hè và chụp hàng trăm tấm ảnh rung nhòe. Mệt một chút, cháy nắng một chút, nhưng đi đâu có em cũng thấy vui."
    },
    {
      date: "15/08/2024",
      title: "Chiều trú mưa cùng nhau",
      location: "Mái hiên nhỏ ven đường",
      tag: "Chặng 4 • Bình yên",
      color: "#a78bfa",
      icon: "🌧️",
      theme: "rain",
      photo: "",
      message: "Cơn mưa bất chợt làm cả hai ướt sũng đôi vai. Tụi mình đứng dưới mái hiên cười ngặt nghẽo, chia nhau ly trà nóng. Lúc ấy anh nhận ra: bình yên đơn giản chỉ là được ở cạnh em."
    },
    {
      date: "24/12/2024",
      title: "Mùa đông ấm áp",
      location: "Con phố đầy đèn lấp lánh",
      tag: "Chặng 5 • Ấm áp",
      color: "#ff6b6b",
      icon: "🎄",
      theme: "home",
      photo: "",
      message: "Giữa dòng người đông đúc mùa lễ hội, bàn tay em ấm hơn bất kỳ chiếc khăn choàng nào. Anh thầm ước mùa đông năm nào cũng sẽ được đi bên em như thế."
    },
    {
      date: "Hôm nay",
      title: "Và tụi mình vẫn đang đi tiếp...",
      location: "Ngay tại đây",
      tag: "Chặng 6 • Hiện tại",
      color: "#f472b6",
      icon: "💖",
      theme: "star",
      photo: "",
      message: "Cảm ơn em vì đã luôn kiên nhẫn, dịu dàng và cùng anh đi qua biết bao ngày nắng cũng như ngày mưa. Hãy bước thêm vài bước nữa đến cổng hoa phía trước nhé, anh có lời muốn gửi em!"
    }
  ],

  // 4. Bức thư / lời chúc cuối con đường
  finalLetter: {
    badge: "Thư gửi người thương",
    title: "Cảm ơn em vì đã đến bên anh",
    greeting: "Gửi em yêu của anh,",
    paragraphs: [
      "Nếu phải chọn lại một nghìn lần, anh vẫn sẽ chọn bước vào quán cà phê ngày hôm đó, vẫn chọn ngồi xuống cạnh em và lắng nghe em kể những câu chuyện nhỏ xíu mỗi ngày.",
      "Chúc em luôn mạnh khỏe, rạng rỡ, ngủ ngon mỗi tối và luôn giữ được nụ cười khiến cả thế giới của anh dịu lại. Dù sau này cuộc sống có bận rộn thế nào, mong tụi mình vẫn luôn nắm tay nhau thật chặt.",
      "Anh mong con đường phía trước sẽ còn thật nhiều hộp quà, nhiều chuyến đi, nhiều bữa cơm ngon và thật nhiều mùa kỷ niệm nữa của riêng hai đứa mình."
    ],
    closing: "Yêu em thật nhiều,",
    signature: "Người luôn chờ em ở cuối con đường ❤️",
    replayText: "Đi lại hành trình"
  }
};
