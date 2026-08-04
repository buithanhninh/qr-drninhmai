export interface Article {
  slug: string;
  title: string;
  date: string;
  category: string;
  time: string;
  excerpt: string;
  content: string;
}

export const articles: Article[] = [
  {
    slug: "chuyen-doi-so-y-ba-nhi-khoa",
    title: "Chuyển Đổi Số Y Bạ Nhi Khoa: Cách Mã QR Thay Thế Sổ Tay Giấy Truyền Thống",
    date: "14 Tháng 4, 2026",
    category: "Y Khoa Hiện Đại",
    time: "6 phút đọc",
    excerpt: "Sổ khám bệnh bằng giấy đang bộc lộ quá nhiều nhược điểm: dễ mất mát, rách nát và khó theo dõi xuyên suốt trong nhiều năm. Việc ứng dụng QR Code dán lên một chiếc thẻ nhựa duy nhất mang lại hiệu quả vượt bậc cho bệnh nhi.",
    content: `
      <h2>1. Vấn đề của Sổ y bạ truyền thống</h2>
      <p>Đối với Khoa Nhi, một bệnh nhi thường xuyên phải tái khám (vàng da, hô hấp, tiêm chủng định kỳ). Quá trình này đòi hỏi cha mẹ phải lưu trữ và mang theo một chồng sổ sách, giấy xét nghiệm qua mỗi đợt. Việc rơi mất giấy tờ, hay nước đổ làm mờ nhoè đơn thuốc giấy là chuyện xảy ra hàng ngày tại phòng khám, khiến công tác Bác sĩ tra cứu lại tiền sử dị ứng thuốc gặp cực kỳ nhiều rủi ro.</p>

      <h2>2. Giải pháp: Hồ sơ gắn mã QR tĩnh</h2>
      <p>Với hệ thống QR.DrNinhMai, phòng khám có thể tạo một mã QR chứa Đường dẫn (URL) tới Thư mục Google Drive mã hoá hoặc File PDF bệnh án duy nhất chứa TÓM TẮT ĐIỀU TRỊ của bé đó. Quá trình hoạt động như sau:</p>
      <ul>
        <li><strong>Bệnh viện:</strong> In duy nhất 1 thẻ cứng (giống thẻ ATM) có in mã QR cá nhân của bệnh nhi.</li>
        <li><strong>Phụ huynh:</strong> Chẳng cần mang theo bất cứ cặp xách lỉnh kỉnh nào nữa, chỉ cần đút thẻ vào ví. Mỗi lần đến khám, đưa thẻ ra quét. Camera điện thoại lập tức tải về điện thoại File theo dõi Sức Khoẻ dạng EMR (Electronic Medical Record) đã được update mới nhất từ lần khám trước.</li>
      </ul>

      <h2>3. Ưu điểm bảo mật và độ bám dính</h2>
      <p>Với chất liệu thẻ nhựa, và ứng dụng thuật toán tự sửa lỗi (Error Correction - cấp độ H) của QR.DrNinhMai, ngay cả khi thẻ bị trầy xước trong ví 30%, quét mã vẫn sẽ nhận dạng hoàn toàn chính xác. Mức độ truy xuất thông tin chỉ tính bằng giây so với việc lật từng trang sổ giấy nhàu nát.</p>
      <p>Bên cạnh đó, do được Bypass thẳng vào Google Drive nội bộ của Phòng Khám, tính bảo mật là Tuyệt Đối. Không một bên thứ 3 nào (kể cả hệ thống tạo mã vạch) có thể tự ý lấy file PDF của bệnh nhân.</p>
    `
  },
  {
    slug: "bi-quyet-thiet-ke-qr-cho-vattu-yte",
    title: "Bí Quyết Thiết Kế Mã QR Siêu Nhỏ (1cm) Chuẩn Mực Cho Thiết Bị Và Vật Tư Y Tế",
    date: "10 Tháng 4, 2026",
    category: "Kỹ Thuật & Thiết Kế",
    time: "5 phút đọc",
    excerpt: "Làm thế nào để in một mã QR lên chiếc lọ tiêm vắc-xin có đường kính chỉ bằng ngón tay út mà camera vẫn vồ nét thành công? Cùng giải phẫu ma trận thu nhỏ với thủ thuật tối giản Pattern.",
    content: `
      <h2>Tại sao y tế cần QR Siêu Nhỏ?</h2>
      <p>Kiểm soát vật tư y tế (lọ thuốc nhỏ mắt, thân kẹp nhiệt độ, ống xi lanh) và máy móc phẫu thuật bắt buộc cần mã định danh. Nhưng diện tích bề mặt của các ống (vial) là đường cong, diện tích hiển thị vô cùng hẹp. Nếu in một mã QR truyền thống, các ô pixel vuông (modules) bị co rúm vào nhau, gây lem mực hoặc sai lệch tiêu cự.</p>

      <h2>Gỡ rối bài toán quang học bề mặt cong</h2>
      <p>Để tối thiểu hoá độ nhiễu loạn trên bề mặt lọ thuốc hình trụ cong, bạn cần áp dụng bộ 3 cấu hình sau trực tiếp trên bảng Customizer của QR.DrNinhMai:</p>
      
      <h3>1. Loại bỏ Body Pattern góc cạnh (Square)</h3>
      <p>Chuyển đổi kiểu ô chấm bên trong từ <strong>Square (Hình Vuông)</strong> sang <strong>Dots (Chấm Tròn)</strong> hoặc <strong>Classy (Bo Tròn Trơn)</strong>. Cấu trúc chấm tròn giúp khoảng cách trắng giữa các điểm ảnh được nới rộng ra tính bằng micromet, vô hiệu hoá hoàn toàn hiện tượng lem mực vi sinh khi in phun.</p>

      <h3>2. Hạ cấp độ sửa lỗi (Error Correction Level xuống L hoặc M)</h3>
      <p>Nhiều người nghĩ rằng in nhỏ thì phải tăng khả năng sửa lỗi (Lên cấp Q, H) - ĐÂY LÀ SAI LẦM ! Khi tăng mức độ Error Correction, bản thân thuật toán QR sẽ phải sinh thêm hàng tá pixel "dự phòng ráp lỗi" khiến mã QR càng ngày càng Dày đặc (Densify). Hãy chuyển về cấp độ "L (Low - 7%)" hoặc "M (Medium - 15%)" — Mã sẽ thưa thoáng, ít Pixel nhất, và cực kỳ dễ quét cho các vùng diện tích < 2cm vuông.</p>

      <h3>3. Xuất file đuôi .SVG cho bộ nhãn</h3>
      <p>Thiết bị in la-de công nghiệp không hiểu ảnh JPG hay PNG. Hãy luôn xuất file dạng .SVG, cung cấp sự sắc nét cấp độ nguyên tử Vector cho nhà in. </p>
    `
  },
  {
    slug: "ung-dung-qr-pdf-cham-soc-tre",
    title: "Phác Đồ Động Bằng Mã QR: Cung Cấp Hướng Dẫn Chăm Sóc Sơ Sinh Dưới Dạng Tệp PDF",
    date: "02 Tháng 4, 2026",
    category: "Y Khoa Hiện Đại",
    time: "7 phút đọc",
    excerpt: "Khi trẻ sơ sinh xuất viện (Giai đoạn Vàng), điều phụ huynh cần là một hướng dẫn dinh dưỡng/tắm nắng khổng lồ. 1 trang giấy A4 không bao giờ là đủ, và dán 1 mã QR PDF vào đuôi giường bệnh là giải pháp.",
    content: `
      <h2>1. Nạn "Quá Tải Lời Khuyên" ở Bệnh viện Phụ Sản</h2>
      <p>Sau khi sinh, đặc biệt là với các bé sinh non hay nằm lồng ấp chiếu đèn Vàng Da (Bilirubin), bác sĩ thường phải căn dặn hàng chục gạch đầu dòng về quy trình tắm, bú sữa mẹ, nhỏ rốn, theo dõi biến chứng... Tâm lý người nhà thường hoang mang, nghe xong quên ngay lập tức. Giấy tờ in ra thường rất dày cộp (5-10 trang) tốn tiền in ấn mà thường bị bỏ quên ở nhà lưới.</p>

      <h2>2. Giải pháp bọc kho tài liệu vào Mã QR PDF</h2>
      <p>Phòng khám chỉ cần lưu sẵn 1 bộ Cẩm Nang PDF (tầm 15 trang, hình ảnh sống động minh hoạ về vàng da sinh lý, tư thế cho con bú) lên máy tính. Tại giao diện phần mềm QR.DrNinhMai:</p>
      <ol>
        <li>Đăng nhập bằng tài khoản Google Drive Bệnh Viện.</li>
        <li>Kéo Tệp File Cẩm Nang PDF vào mục <span class="bg-blue-100 text-blue-800 px-2 rounded">Chọn Phân Loại: Tệp PDF</span></li>
        <li>Hệ thống lưu thẳng vào Drive và xuất ra 1 Mã QR "Khổng Lồ Trí Tuệ".</li>
      </ol>

      <h2>3. Ứng dụng dán trực tiếp lên Cũi/Nôi Bệnh viện</h2>
      <p>Bên cạnh mỗi chiếc nôi điều trị trong buồng, bác sĩ dán một mã QR với lời dẫn <strong>"Dành Cho Bố Mẹ: Quét để xem Cách chăm sóc cho bé nhà mình tại nhà"</strong>. Người nhà rảnh rỗi chỉ việc móc điện thoại quét, họ có cả một quyển sách kỹ thuật số bỏ túi. </p>
      <p>Hơn thế nữa, nếu tháng sau Bệnh viện cập nhật Phác đồ AAP 2026 có thay đổi. Tổ tin học chỉ việc ghi đè (Replace) cái Tệp PDF gốc trong Drive, thì lập tức hàng chục hàng trăm cái Thẻ Mã QR in ở ngoài phòng chờ đều trỏ về cái Tài Liệu Mới Nhất. Không cần in lại mã thẻ.</p>
    `
  },
  {
    slug: "sai-lam-chon-mau-qr-khien-dien-thoai-chao-thua",
    title: "Phân Tích Quang Học: Những Kiểu Màu Sắc Giết Chết Khả Năng Quét Của Mã QR",
    date: "25 Tháng 3, 2026",
    category: "Thiết Kế",
    time: "4 phút đọc",
    excerpt: "Thiết kế nhãn dán đẹp là một chuyện, điện thoại có đọc được không lại là chuyện sống còn. Nếu bạn từng tạo mã màu vàng chanh, màu neon rực rỡ mà quét không ra, hãy đọc ngay kỹ thuật Quang Hình học này.",
    content: `
      <h2>Nguyên lý Tương Phản (Contrast)</h2>
      <p>Hệ thống cảm biến màu (CMOS) trên các dòng camera điện thoại (cả Apple lẫn Android) không nhìn mã QR dưới dạng màu sắc (RGB/CMYK). Chúng nhìn mã QR dưới DẠNG KHỐI BÓNG ĐỔ (B&W Grayscale). Tức là thu nhận sự khác biệt cường độ Ánh Sáng giữa ô và nền.</p>

      <h2>Lỗi Phổ Biến 1: Inverse Contrast (Đảo ngược đen trắng)</h2>
      <p><strong>Lỗi:</strong> Nhãn hàng y tế thường thiết kế Nền (Background) màu đen/đậm và chỉnh phần Ma trận Mắt Mã (Foreground) thành màu Trắng cho nổi bật.</p>
      <p><strong>Kết quả:</strong> 60% điện thoại trên thị trường không quét được. Thuật toán của hầu hết Scanner truyền thống được viết mặc định để tìm kiếm 3 ô Vuông To (Finder Pattern) nằm ở viền, và chúng DÒ TÌM NHỮNG QUẦNG ĐEN TRÊN BỀ MẶT SÁNG. Việc bạn lật ngược lại khiến bộ não AI quét bị tịt ngòi.</p>

      <h2>Lỗi Phổ Biến 2: Hai dải màu quá "sáng" cạnh nhau</h2>
      <p><strong>Ví dụ:</strong> Màu Vàng (Yellow) đi với nền Trắng. Điện thoại hiểu "Vàng = Sáng", "Trắng = Cũng Rất Sáng". Thuật toán trừ đi nhau = Không thấy khối gì, không quét được!</p>
      <p>Sử dụng bảng Customizer của chúng tôi, bạn có thể áp dụng Dải Gradient (Chuyển dải màu). Nếu công ty của bạn có Brand màu Vàng chanh, hãy làm mẹo sau: Cho mã QR Đổ Gradient từ màu vàng đậm pha sang Xanh Dương (Blue). Camera ngay lập tức bắt trúng tiêu điểm Xanh Dương dải tối, tự suy luận ra các phần đứt nét màu vàng và cấp quyền thành công.</p>
    `
  },
  {
    slug: "dinh-tuyen-bao-mat-oauth2-drive",
    title: "Hàng Rào Bảo Mật OAuth 2.0: Tại Sao DrNinhMai.Vn Chọn Bỏ Qua Máy Chủ Trung Gian?",
    date: "14 Tháng 3, 2026",
    category: "Hệ Sinh Thái Số",
    time: "9 phút đọc",
    excerpt: "Mỗi ngày có hàng ngàn dịch vụ quốc tế âm thầm lấy cắp file hợp đồng/nhân sự/hồ sơ y tế của bạn qua cái lốt 'Công cụ đổi File lấy QR Miễn phí'. Và lý do chúng tôi chọn kiến trúc Bypass qua Drive để vĩnh viễn chấm dứt tình trạng này.",
    content: `
      <h2>Thương Mại Đánh Đổi Sự Riêng Tư</h2>
      <p>Khi bạn dùng các công cụ "Tạo QR cho PDF" nổi tiếng như QR-Code-Generator, Me-QR, hay FlowCode, họ hoạt động bằng cách: Họ nhận File PDF cực kỳ quan trọng của bạn (Về bệnh án, báo cáo tài chính nội bộ) và TẢI NÓ LÊN MÁY CHỦ CỦA HỌ.</p>
      <p>Rủi ro khổng lồ ở đâu?</p>
      <ul>
        <li>Họ nắm giữ File vật lý của bạn. Họ có thể quét AI, trích xuất dữ liệu, thu thập tên bệnh nhân, lịch sử tài chính doanh nghiệp.</li>
        <li>Họ làm chủ "công tắc". Ngày mai họ bảo: Bạn đóng phí 10$ nếu không File của bạn sẽ bị gỡ. Chiếc mã QR bạn trót dán ngoài cửa kính phòng khám lập tức chết đứng.</li>
      </ul>

      <h2>Giải pháp phi trung gian: Auth Bypass (Drive)</h2>
      <p>Để bảo vệ Bác sĩ và Doanh nghiệp Y tế, chuyên trang của Bác sĩ Ninh Mai sử dụng cấu trúc mã gọi thẳng hệ thống <strong>Google Drive REST API Endpoint</strong>. Chúng tôi bắt bạn đăng nhập Google cá nhân là có nguyên do Vàng:</p>
      <p>Khi bạn thả Tệp PDF lên, chúng tôi mã hoá kênh kết nối trực diện thẳng vào Tài khoản Google của chính bạn. Tệp được đẩy từ Trình duyệt Điện thoại của bạn -> Vào thẳng Google Server.</p>
      <p>Chúng tôi (Bên cung cấp ứng dụng) Đóng vai trò SỐ 0 TRÒN TRĨNH. Chúng tôi không giữ file, không copy, không có băng thông để xem File của bạn là cái gì. Chúng tôi chỉ lấy cái Kết Quả URL Công Khai Google cấp cho Tệp đó, và bắn sinh ra cái hình Mã QR cho bạn.</p>

      <h2>HIPAA Level Tối Thiểu Được Bảo Đảm</h2>
      <p>Trách nhiệm bảo vệ quyền riêng tư cá nhân khi này được uỷ thác trực tiếp cho nền tảng bảo mật vạn tỷ đô là Google. Bạn tự nắm giữ tệp của mình trong Drive. Lúc vui thì bạn mở, lúc buồn bạn vào Drive cá nhân xoá Tệp đi (khiệnh bệnh nhân quét QR không thấy nữa). Không ai tống tiền, không lo sập server.</p>
    `
  },
  {
    slug: "giai-cuu-ma-qr-in-sai-bang-dynamic-routing",
    title: "Tiết Kiệm Hàng Triệu Đồng Tiền In Ấn Nhờ Kiến Trúc QR Động (Dynamic QR)",
    date: "28 Tháng 2, 2026",
    category: "Chiến Lược",
    time: "6 phút đọc",
    excerpt: "In nhãn 10.000 sản phẩm với QR Code dẫn về Website cũ bị lỗi. Giám đốc marketing rơi vào thảm hoạ tài chính. Nếu họ biết đến QR Động, chi phí rủi ro bằng 0.",
    content: `
      <h2>Mã Tĩnh (Static) là quả bom nổ chậm in ấn</h2>
      <p>Một mã QR Tĩnh (như loại Text/Link thông thường) dịch cứng bộ chuỗi URL vào ma trận ảnh. Nếu chuỗi đó dài, QR cực kỳ nhiễu. Nếu Domain trỏ tới bị chết, hoặc công ty đổi tên miền phụ, mã trên sản phẩm coi như rác.</p>
      <p>Với ứng dụng Y tế, nếu nhãn thuốc chứa link hướng dẫn bị Sở Y Yế nhắc nhở cần điều chỉnh, việc in lại toàn bộ lô nhãn dán cho 500,000 hộp thuốc là cực hình và lỗ vốn khổng lồ.</p>

      <h2>Cứu cánh: URL Ngắn Chuyển Hướng (Shortlink Routing)</h2>
      <p>Nền tảng Dynamic QR bản chất là mã hoá và in lên bao bì thuốc 1 đường link TRUNG GIAN siêu ngắn, không mang ý nghĩa của nhãn hàng. Ví dụ chứa link: <strong>https://qr.drninhmai.io.vn/q/A7x82</strong></p>
      <p>Tại trạm kiểm soát trung gian này, hệ thống sẽ thực thi thuật toán Cảnh sát điều hướng (HTTP 301/302 Redirect). Chuyển thẳng người dùng về: <strong>https://benhvien.vn/huong-dan-dung-thuoc.html</strong></p>

      <h2>Phát sinh lỗi? Bẻ Cầu Dao!</h2>
      <p>Nếu Website bệnh viện chết, hoặc tài liệu thay đổi. Quản trị viên chỉ cần đăng nhập vào "Dự án của Tôi", nhấp vào mã QR A7x82 đó, và đổi địa chỉ đích hướng về Website B dự phòng. Lúc này, 500,000 hộp thuốc ngoài thị trường KHÔNG HỀ BIẾT GÌ, khi quét mã, chúng vẫn chạy qua bộ chuyển hướng (Redirect), và vèo một cái, người dùng đi thẳng vào tài liệu mới bình yên vô sự.</p>
    `
  },
  {
    slug: "ma-qr-va-dich-benh-chuyen-nhiem",
    title: "Triển Khai Khai Báo Dịch Tễ Nhanh Mùa Dịch Hô Hấp Bằng QR Biểu Mẫu",
    date: "12 Tháng 1, 2026",
    category: "Y Khoa Hiện Đại",
    time: "4 phút đọc",
    excerpt: "Cách chống ùn tắc tại sảnh chờ Bệnh viện bằng việc dán bạt QR Code liên kết với Form khai báo Điện tử. Khác biệt rõ rệt trong thời gian lọc bệnh.",
    content: `
      <h2>Rủi Ro Lây Khuẩn Chéo Tại Khu Chờ</h2>
      <p>Trong các đợt cao điểm dịch cúm, rsv (hô hấp trẻ em), việc tập trung đông người tại quầy lấy số/chờ điền form Tờ Khai Y Tế rẩt dễ dẫn đến lây nhiễm chéo. Một cái bút bi chuyền tay 100 người, một xấp giấy chứa vệt bắn nước bọt, thực sự là ổ chứa phơi nhiễm.</p>

      <h2>Thiết kế mã vạch "Không chạm"</h2>
      <p>Sử dụng <strong>Mã QR kết nối Google Forms</strong>. Bộ phận KHKT của viện chỉ cần đăng tải 4-5 Poster dán dọc khu hành lang mở cửa.</p>
      <p>Trên Poster, ứng dụng công cụ thêm Khung viền (Frames) rực rỡ mang chữ đỏ: "DỪNG LẠI: QUÉT MÃ BẰNG ĐIỆN THOẠI ĐỂ LẤY SỐ KHÁM TỰ ĐỘNG".</p>
      <p>Thay vì tụ tập, 100 phụ huynh chỉ việc rút điện thoại, quét qua tấm Poster trên tường, và tản đi chỗ vắng để tự dùng bàn phím cá nhân điền form khai báo/đăng kí online.</p>
    `
  },
  {
    slug: "hieu-ung-tam-ly-khung-vien-call-to-action",
    title: "Hiệu Ứng Lời Kêu Gọi Hành Động (CTA Frames) Tăng 230% Lượt Quét Mật Khẩu Wifi Phòng Khám Nhạc Cụ",
    date: "04 Tháng 12, 2025",
    category: "Phân Tích UX",
    time: "5 phút đọc",
    excerpt: "Nghiên cứu chỉ ra việc gắn 1 dòng chữ nhỏ trên đầu mã vạch biến sự hoài nghi của người dùng thành hành động ngay tắp lự. Bài phân tích chiến lược Call To Action trong QR.",
    content: `
      <h2>Sự Cảnh Giác Với Ma Trận Vô Hình</h2>
      <p>Ngày nay, lừa đảo (Scam/Phishing) bằng mã QR dán đè lên nắp ATM, dán lên trạm xe bus đang nở rộ. Nếu bạn bước vào phòng khám, và trên mặt bàn là cái khung nhựa cắm 1 cái tờ in mã QR trơ trọi đen xì. Liệu bạn có dám quét không khi sợ đó là Virus?</p>

      <h2>Đập tan sợ hãi bằng Lòng Tin Hình Ảnh (Trust Visuals)</h2>
      <p>Theo báo cáo tâm lý học hành vi năm 2024, bộ não con người cần một LÝ DO AN TOÀN trước khi thực thi quét. Việc đóng gói mã QR này bằng các tính năng của QR Studio: DrNinhMai giải quyết cực tốt:</p>
      <ul>
        <li><strong>Chèn Logo Đơn vị:</strong> Khi người dùng thấy cái Logo hình Chữ Thập xanh rành rành giữa mã QR, mức độ hoài nghi giảm đi một nửa.</li>
        <li><strong>Sử dụng Khung Viền (Frames) Text:</strong> Thêm 1 dòng text dính liền vào cái mã QR "QUÉT ĐỂ KẾT NỐI WIFI PHÒNG KHÁM".</li>
      </ul>
      <p>Sự rõ ràng rành mạch giúp kích thích lệnh hành động (Call To Action - Quét ngay đi). Lắp ráp khung viền có thể làm tỷ lệ quét tăng trung bình từ 10% lên trên 30% đối với các poster ngoài công cộng.</p>
    `
  },
  {
    slug: "qrcode-vcard-danh-thiep-dien-tu-bac-si",
    title: "Tính Năng vCard: Biến Túi Áo Blouse Bác Sĩ Của Bạn Thành Trạm Số Hoá Ngay Tức Khắc",
    date: "14 Tháng 11, 2025",
    category: "Thủ Thuật Công Cụ",
    time: "6 phút đọc",
    excerpt: "Sử dụng tính năng QR vCard để in lên một chiếc thẻ đeo ngực ngỏ bằng nhựa PVC. Bệnh nhân chỉ việc quét và lập tức điện thoại họ lưu trọn thông tin danh bạ Zalo, SĐT, Viện phí.",
    content: `
      <h2>Kỷ Nguyên Kết Nối Y Tế</h2>
      <p>Việc in hàng trăm chiếc Namecard giấy để phát cho bệnh nhân là xa xỉ và không cần thiết. Đa số bệnh nhân cầm nhét vào túi xong rồi lạc mất, lúc cần gọi hỏi đơn thuốc thì không thể liên lạc lại với bác sĩ.</p>

      <h2>Sức mạnh vCard Format trong Mã QR</h2>
      <p>Hệ sinh thái của chúng tôi cấp một chế độ gọi là Nhập Danh Thiếp (vCard V3.0). Tại đây, bạn điền:</p>
      <ol>
        <li>Tên tuổi, chức danh (BS CKII. Nguyễn Văn A)</li>
        <li>Số điện thoại bệnh viện, Số Cấp Cứu, Số Zalo</li>
        <li>Địa chỉ phòng tư vấn trực tuyến</li>
      </ol>
      <p>Thuật toán lập tức kết xuất nó thành một đoạn mã hoá văn bản vCard, và ép vào Mã QR. Bác sĩ chỉ việc tải mã QR này, In lên 1 miếng kim loại hay nhãn dán dán trực tiếp lên áo Blouse hay Bảng tên đeo ngực.</p>

      <h2>Quét 1 Chạm = Lưu Danh Bạ</h2>
      <p>Khi bệnh nhân cần lưu số, thay vì đứng đó đánh vần tên rồi đọc từng số (0-9-1...), bệnh nhân chỉ cần giơ điện thoại: Điểm ảnh của iPhone chớp sáng, Màn hình tự bung lên giao diện "THÊM LIÊN HỆ MỚI" với tất tần tật Trường thông tin (Avatar chèn sẵn, SĐT, Email) đã được điền đủ. Bệnh nhân nhấn SAVE. XONG. Quá chuyên nghiệp và hi-tech.</p>
    `
  },
  {
    slug: "loi-khuyen-in-an-truoc-khi-ban-giao",
    title: "Danh Sách Kiểm Tra (Checklist) Trí Mạng Trước Khi Bạn Cầm Tiền Đưa Mã Ra Xưởng In",
    date: "05 Tháng 10, 2025",
    category: "Lưu Ý Vận Hành",
    time: "8 phút đọc",
    excerpt: "Trước khi in hàng loạt, việc kiểm định tính trọn vẹn của mã vạch là sống còn. Bài checklist chốt hạ 5 bước quét chéo hệ điều hành và ánh sáng.",
    content: `
      <h2>Rất nhiều tiền đổ xuống sông xuống biển.</h2>
      <p>Tôi từng thấy các Phòng Gym in 50 cái standee mica trong suốt bằng mica (không nền), và kết quả là camera không lọc được phông nền phía sau cái trụ mica đó, vì thế mã mờ hoàn toàn.</p>
      
      <h2>5 Bước Kiểm Định Định Mệnh:</h2>
      <ol>
        <li><strong>Nguyên tắc kích thước vật lý:</strong> Tối thiểu 1 mã QR ngoài đời thực phải > 1.5 cm x 1.5 cm. Nếu điểm quét nằm xa 10 mét (Biển quảng cáo), công thức vật lý là Kích Thước = Khoảng Cách / 10. Tức là Mã phải đạt 1m x 1m.</li>
        <li><strong>Nguyên tắc màu Nền (Margin Whitespace):</strong> Luôn đảm bảo Khu vực Tĩnh (Quiet Zone) - tức viền trắng bao quanh mã QR không bị đè chữ khác lên. Rất nhiều Designer táy máy căn lề sát rạt mép mã QR, khiến Camera không phân biệt đâu là vỏ đâu là ruột mã. Phải giữ padding tối thiểu 2-4 Modules.</li>
        <li><strong>Kiểm Định Ánh Sáng Phản Cực:</strong> Nếu bạn in lên Decal Bóng (Glossy) hoặc Bề mặt tráng nhôm, đèn flash hoặc ánh nắng có thể dội ngược lại Camera làm vỡ điểm ảnh. Thử dùng điện thoại chiếu đèn vào mã trước khi duyệt lô màng bóng, nếu quét tịt, hãy chuyển qua in Decal Nhám mờ (Matte).</li>
        <li><strong>Cross-Scanner Test:</strong> Đừng chỉ dùng cái điện thoại iPhone xịn xò đời mới để test rồi kết luận ỔN. Hãy kiếm 1 cái máy giá siêu rẻ (Samsung thời cụ kị, hoặc Oppo, Xiaomi cùi bắp nhất của bảo vệ) quét thử. Nếu những cái máy siêu cùi bắt được, Mã của bạn mới thực sự ĐẠT CHUẨN ĐẠI TRÀ.</li>
        <li><strong>Kiểm Tra Trải Nghiệm Mạng (UX Local/Mobile):</strong> Nếu bạn dùng QR dẫn tới 1 cái App hoặc 1 trang Video Nặng. Nhớ rằng ở bãi gửi xe tầng hầm hay thang máy không có Wifi. Người dùng sẽ load bằng mạng 4G chập chờn. Trang đích cần ưu tiên Mobile First, load < 3 giây để khách hàng không thoát chửi thề.</li>
      </ol>
    `
  }
];
