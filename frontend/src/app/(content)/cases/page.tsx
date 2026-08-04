import React from 'react';

export const metadata = {
  title: 'Ứng Dụng Thực Tế (Cases) | Y Khoa & Đời Sống | QR.DrNinhMai',
  description: 'Khám phá các case study ứng dụng thực tế sự ưu việt của QR.DrNinhMai trong lĩnh vực Chăm sóc Sức khoẻ, Nhi Khoa, và Quản trị Doanh nghiệp.',
};

export default function CasesPage() {
  const cases = [
    {
      icon: "🏥",
      title: "Ứng dụng trong Số Hoá Bệnh Án & Y Bạ Tủ Bệnh Nhân",
      description: "ThS. BS. Ninh Thị Phương Mai đã tiên phong đưa công nghệ này áp dụng sâu trong buồng khám Bệnh viện E (Khoa Nhi).",
      points: [
        "Mỗi hồ sơ theo dõi Vàng Da (Bilirubin) hoặc Tiêu hoá của bé được đính kèm duy nhất 1 thẻ mã QR cứng.",
        "Phụ huynh dùng Zalo quét mã là lập tức truy xuất ra File PDF hướng dẫn lộ trình Ăn dặm/Tắm nắng Tương thích trên Google Drive bí mật của bác sĩ mà không sợ in ấn cồng kềnh, mờ mất chữ.",
        "Thông tin được thiết lập Error Correction Level Q, giúp mã QR vẫn chạy rầm rầm dù bị thấm nước mờ 25%."
      ],
      color: "bg-blue-50 dark:bg-blue-900/20",
      borderColor: "border-blue-200 dark:border-blue-800"
    },
    {
      icon: "📋",
      title: "Hệ thống Tự Động Thu Điền Dữ Liệu (Biểu mẫu Khai báo YT)",
      description: "Thay đổi quy trình nhập tay giấy tờ mùa Cao điểm Dịch/Khám sức khoẻ đầu năm.",
      points: [
        "Sử dụng loại 'Mã QR Form/Link' với Custom Logo nhận diện của phòng khám.",
        "Sinh viên/Người nhà bệnh nhân ngồi ngoài phòng chờ có thể dùng CamPhone quét ngay trên cửa kính để điền Google Forms trực tuyến.",
        "Tiết kiệm chi phí in biểu mẫu, bảo vệ môi trường, giảm hiện tượng tắc nghẹn xếp hàng tại quầy đăng ký."
      ],
      color: "bg-emerald-50 dark:bg-emerald-900/20",
      borderColor: "border-emerald-200 dark:border-emerald-800"
    },
    {
      icon: "💊",
      title: "Bao Bì Thuốc & Nhãn Dán Thiết Bị Y Tế Sản Xuất",
      description: "Xuất file dạng .SVG siêu nhỏ từ DrNinhMai Studio dành riêng cho máy khắc vạch.",
      points: [
        "Tem nhãn thiết bị nhỏ đòi hỏi mã QR chỉ 1cm x 1cm. Tính năng ma trận (body-pattern) kiểu 'Classy' và 'Rounded' loại bỏ góc thừa giúp tương thích công nghệ in phun nhòe.",
        "Khách quét trên hộp thuốc sẽ được dẫn ra Video Youtube hướng dẫn lắc, mở và nhỏ thuốc chuẩn xác nhất."
      ],
      color: "bg-purple-50 dark:bg-purple-900/20",
      borderColor: "border-purple-200 dark:border-purple-800"
    },
    {
      icon: "🍽️",
      title: "Menu O2O (Offline-to-Online) Cho Nhà Hàng / Chuỗi Dược Phẩm",
      description: "Tăng tính thẩm mỹ và hiện đại hoá điểm chạm tương tác khách hàng.",
      points: [
        "Toàn bộ Menu đồ uống/Hệ thống điểm tích lũy được bọc trong bộ mã QR mang viền khung 'Red Rounded' kết hợp dòng text call-to-action: 'SCAN ME ĐỂ XEM MENU MÓN ẤM'.",
        "Thay đổi file PDF của Menu trên Google Drive bất cứ lúc nào (Mùa hè sang Mùa đông) mà KHÔNG CẦN IN LẠI decal QR trên bàn ăn."
      ],
      color: "bg-orange-50 dark:bg-orange-900/20",
      borderColor: "border-orange-200 dark:border-orange-800"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 px-4 py-1.5 rounded-full font-bold text-sm tracking-wider uppercase mb-4 inline-block">Best Practice Cases</span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-6 tracking-tight">
            Case Study: Ứng Dụng Đỉnh Cao Khắp Mọi Ngành Nghề
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-3xl mx-auto">
            Không chỉ là những khối ảnh nhỏ, QR là "Cánh Cửa" kết nối thế giới Thực tế (Offline) và Siêu Vận Hành (Online). Đặc biệt trong lĩnh vực Y tế, Nhi Khoa nơi sự chính xác và nhanh chóng là sinh mệnh.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {cases.map((c, idx) => (
            <div key={idx} className={`rounded-3xl p-8 border ${c.borderColor} ${c.color} shadow-sm hover:shadow-lg transition-transform hover:-translate-y-1`}>
              <div className="text-4xl mb-4">{c.icon}</div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">{c.title}</h3>
              <p className="text-gray-600 dark:text-gray-300 font-medium mb-6">{c.description}</p>
              <ul className="space-y-3">
                {c.points.map((p, i) => (
                  <li key={i} className="flex items-start text-sm text-gray-700 dark:text-gray-400">
                    <span className="text-purple-600 dark:text-purple-400 mr-2 font-bold">»</span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
            <a href="/" className="inline-block px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg transition transform hover:scale-105">
              Bắt Đầu Số Hoá Doanh Nghiệp Ngay Hôm Nay
            </a>
        </div>
      </div>
    </div>
  );
}
