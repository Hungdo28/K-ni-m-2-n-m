/**
 * ============================================================
 *  CẤU HÌNH TRÒ CHƠI HÀNH TRÌNH YÊU (CONFIG.JS)
 *  Chỉnh nội dung, ngày tháng, ảnh kỷ niệm ở file này!
 * ============================================================
 */

window.GAME_CONFIG = {
  // 1. Thông tin cặp đôi & tiêu đề game
  couple: {
    gameTitle: "Hành Trình Yêu Của Tụi Mình",
    subtitle: "Từ ngày hai đứa sinh ra, gặp nhau ở công ty, cùng dạo phố Hà Nội đến đêm pháo hoa bên nhau",
    yourName: "Anh",
    partnerName: "Em",
    hisBirthday: "02/08/2003",
    herBirthday: "12/11/2003",
    startDate: "2024-02-14", // Ngày bắt đầu yêu (YYYY-MM-DD) để tự đếm số ngày bên nhau
    startButtonText: "Bắt đầu hành trình",
    characterSkin: "#ffe0cc",
    partnerHair: "#5c3d2e",
    partnerOutfit: "#ff7fa5",
    yourHair: "#3b2f2f",
    yourOutfit: "#6fa8dc",
    bikeColor: "#ff7aa8" // Màu xe máy ở Ải 2
  },

  // 2. Intro — Ngày hai đứa sinh ra
  intro: {
    badge: "Mở đầu • Hai đường thẳng song song",
    title: "Hai ngày sinh, một định mệnh",
    hisLabel: "Chàng trai",
    herLabel: "Cô gái",
    note: "Ở hai thời điểm khác nhau của năm 2003, tụi mình chào đời — chưa hề biết rằng sau này sẽ gặp nhau và cùng đi một quãng đường thật dài.",
    buttonText: "Vào Ải 1: Lần đầu gặp nhau"
  },

  // 3. Âm thanh (tùy chọn)
  audio: {
    enabledByDefault: true,
    backgroundMusic: "" // Có thể điền "music.mp3" nếu bỏ file nhạc cùng thư mục
  },

  // 4. Các ải chơi (Đi ải lần lượt)
  stages: {
    office: {
      id: "office",
      shortTitle: "Ải 1 • Công ty",
      title: "Ải 1: Lần đầu gặp nhau ở công ty",
      subtitle: "Đi bộ qua từng mốc kỷ niệm từ lúc chạm mặt, làm quen cho tới khi chính thức yêu nhau",
      gateLabel: "Lên xe • Qua Ải 2 →",
      milestones: [
        {
          date: "Ngày đầu tiên",
          title: "Lần đầu gặp nhau ở công ty",
          location: "Văn phòng công ty",
          tag: "Ải 1 • Mốc 1",
          color: "#ff8fab",
          icon: "🏢",
          theme: "office",
          photo: "photos/ky-niem-01.jpg",
          message: "Giữa bao nhiêu đồng nghiệp ở công ty, lần đầu nhìn thấy em khiến một ngày đi làm bình thường bỗng trở nên đặc biệt hẳn. Không ngờ cuộc gặp gỡ nơi văn phòng lại mở ra câu chuyện của tụi mình."
        },
        {
          date: "Những ngày sau đó",
          title: "Làm quen & trò chuyện mỗi ngày",
          location: "Góc cà phê văn phòng",
          tag: "Ải 1 • Mốc 2",
          color: "#ffb347",
          icon: "☕",
          theme: "meet",
          photo: "photos/ky-niem-02.jpg",
          message: "Từ những câu hỏi công việc nhỏ xíu, những ly cà phê/trà sữa giờ nghỉ trưa, hai đứa nói chuyện hợp nhau đến lạ. Mỗi ngày đến công ty đều có thêm một lý do để mỉm cười."
        },
        {
          date: "Ngày đặc biệt",
          title: "Chính thức yêu nhau lần đầu tiên",
          location: "Khoảnh khắc tỏ tình",
          tag: "Ải 1 • Mốc 3",
          color: "#f472b6",
          icon: "💘",
          theme: "love",
          photo: "photos/ky-niem-03.jpg",
          message: "Lần đầu tim đập nhanh đến thế khi hỏi em câu ấy, và cũng là lần đầu cảm thấy hạnh phúc giản dị mà trọn vẹn đến vậy. Từ đây, tụi mình chính thức đồng hành cùng nhau!"
        }
      ]
    },

    hanoi: {
      id: "hanoi",
      shortTitle: "Ải 2 • Phố Hà Nội",
      title: "Ải 2: Dạo phố Hà Nội bằng xe máy",
      subtitle: "Hai đứa cùng lên xe máy chạy qua từng con phố quen thuộc, mỗi địa điểm là một kỷ niệm đẹp",
      gateLabel: "Đến chặng cuối • Pháo hoa →",
      milestones: [
        {
          date: "Chặng Hà Nội 1",
          title: "Những vòng xe qua Cầu Giấy",
          location: "Cầu Giấy, Hà Nội",
          tag: "Ải 2 • Điểm dừng 1",
          color: "#ff8fab",
          icon: "🛵",
          theme: "street",
          landmark: "street",
          photo: "photos/ky-niem-04.jpg",
          message: "Những buổi tan làm hay cuối tuần, chỉ cần lên xe máy chạy dọc Cầu Giấy, gió thổi nhẹ và nghe em kể đủ chuyện trên đời là thấy bình yên lắm rồi."
        },
        {
          date: "Chặng Hà Nội 2",
          title: "Hàng cây quen đường Xuân Thủy",
          location: "Xuân Thủy, Hà Nội",
          tag: "Ải 2 • Điểm dừng 2",
          color: "#fbbf24",
          icon: "🌳",
          theme: "street",
          landmark: "street",
          photo: "photos/ky-niem-05.jpg",
          message: "Con đường Xuân Thủy đông đúc giờ tan tầm, nhưng có em ngồi sau nói chuyện ríu rít thì kẹt xe một chút cũng hóa thành thời gian ở cạnh nhau."
        },
        {
          date: "Chặng Hà Nội 3",
          title: "Hẹn hò ở Aeon Xuân Thủy",
          location: "Aeon Mall Xuân Thủy",
          tag: "Ải 2 • Điểm dừng 3",
          color: "#e879f9",
          icon: "🛍️",
          theme: "mall",
          landmark: "aeon",
          photo: "photos/ky-niem-06.jpg",
          message: "Đi dạo, ăn uống, chọn đồ linh tinh và cười suốt buổi. Những buổi đi trung tâm thương mại đơn giản vậy thôi mà luôn để lại thật nhiều ảnh và tiếng cười."
        },
        {
          date: "Chặng Hà Nội 4",
          title: "Một chiều vi vu Aeon Hà Đông",
          location: "Aeon Mall Hà Đông",
          tag: "Ải 2 • Điểm dừng 4",
          color: "#ec4899",
          icon: "🎡",
          theme: "mall",
          landmark: "aeon",
          photo: "photos/ky-niem-07.jpg",
          message: "Chạy xe xa hơn một chút xuống Hà Đông, cùng nhau ăn món ngon, lượn khắp các tầng rồi chụp lại những tấm hình kỷ niệm của hai đứa."
        },
        {
          date: "Suất chiếu đặc biệt",
          title: "Beta Cinemas của tụi mình",
          location: "Beta Cinemas",
          tag: "Ải 2 • Rạp Beta",
          type: "cinema",
          color: "#0284c7",
          icon: "🎬",
          theme: "cinema",
          landmark: "cinema",
          // Bỏ file video vào thư mục photos/ rồi điền tên file, ví dụ: "photos/ky-niem.mp4"
          // Hoặc dán link YouTube cũng được!
          video: "",
          photo: "photos/ky-niem-08.jpg",
          message: "Dừng xe ghé Beta Cinemas một chút nhé — suất chiếu này chỉ có hai đứa mình và thước phim kỷ niệm đẹp nhất thôi."
        },
        {
          date: "Chặng Hà Nội 5",
          title: "Rực rỡ đèn ở Lotte Hồ Tây",
          location: "Lotte Mall West Lake",
          tag: "Ải 2 • Điểm dừng 5",
          color: "#60a5fa",
          icon: "✨",
          theme: "lotte",
          landmark: "lotte",
          photo: "photos/ky-niem-09.jpg",
          message: "Ánh đèn lấp lánh, không gian rộng lớn, đi bên em nắm tay nhau qua từng góc nhỏ. Dù đi đâu chỉ cần có người thương bên cạnh là nơi nào cũng đẹp."
        },
        {
          date: "Chặng Hà Nội 6",
          title: "Hoàng hôn lộng gió Hồ Tây",
          location: "Hồ Tây, Hà Nội",
          tag: "Ải 2 • Điểm dừng 6",
          color: "#fb923c",
          icon: "🌅",
          theme: "sunset",
          landmark: "westlake",
          photo: "photos/ky-niem-10.jpg",
          message: "Một trong những cảm giác tuyệt nhất ở Hà Nội là chạy xe vòng quanh Hồ Tây lúc chiều tà, nhìn mặt nước ánh cam và gió mát rượi qua vai."
        },
        {
          date: "Chặng Hà Nội 7",
          title: "Đêm lung linh bên Hồ Hoàn Kiếm",
          location: "Hoàn Kiếm, Hà Nội",
          tag: "Ải 2 • Điểm dừng 7",
          color: "#a78bfa",
          icon: "🏮",
          theme: "lake",
          landmark: "hoankiem",
          photo: "photos/ky-niem-11.jpg",
          message: "Dừng xe bên Hồ Hoàn Kiếm lung linh ánh đèn, nhìn mặt nước phản chiếu Tháp Rùa. Phía trước là chặng cuối cùng — tụi mình cùng đọc thư và ngắm pháo hoa nhé!"
        }
      ]
    },

    finale: {
      id: "finale",
      shortTitle: "Cuối • Pháo hoa",
      title: "Chặng cuối: Thư cảm ơn & Pháo hoa",
      subtitle: "Chạm vào phong bì để đọc thư, hoặc chạm bất cứ đâu trên bầu trời để bắn thêm pháo hoa"
    }
  },

  // 5. Bức thư cảm ơn cuối hành trình
  finalLetter: {
    badge: "Thư cảm ơn gửi em",
    title: "Cảm ơn em vì đã đi cùng anh",
    greeting: "Gửi em yêu của anh,",
    paragraphs: [
      "Từ hai ngày sinh khác nhau của năm 2003 — 02/08 và 12/11 — chẳng ngờ duyên phận lại cho tụi mình gặp nhau ngay tại công ty, rồi từ những câu chuyện làm quen nhỏ bé mà yêu nhau lúc nào không hay.",
      "Cảm ơn em đã cùng anh đi qua biết bao con phố ở Hà Nội: từ Cầu Giấy, Xuân Thủy, những buổi hẹn ở Aeon Xuân Thủy, Aeon Hà Đông, Lotte Hồ Tây, đến những chiều lộng gió Hồ Tây và đêm lung linh bên Hồ Hoàn Kiếm.",
      "Cảm ơn em vì đã luôn kiên nhẫn, dịu dàng và mang lại cho anh thật nhiều niềm vui. Chúc em luôn mạnh khỏe, xinh đẹp, bình an và mong rằng trên chiếc xe máy nhỏ của tụi mình sẽ còn đi thêm thật nhiều cung đường hạnh phúc nữa."
    ],
    closing: "Thương và yêu em thật nhiều,",
    signature: "Cảm ơn em đã đến bên anh ❤️",
    replayText: "Chơi lại từ đầu"
  }
};
