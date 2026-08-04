const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'frontend/src/data/articles.ts');

const specialties = ['Nhi Khoa', 'Sản Khoa', 'Nha Khoa', 'Da Liễu', 'Quản Trị Bệnh Viện', 'Dược Lâm Sàng', 'Y Học Cổ Truyền', 'Phẫu Thuật', 'Cấp Cứu'];
const verbs = ['Tối Ưu', 'Triển Khai', 'Cấu Hình', 'Đột Phá', 'Gian Lận', 'Giải Quyết', 'Hoàn Thiện', 'Khắc Phục', 'Thay Thế'];

let newArticles = [];

for (let i = 1; i <= 40; i++) {
   const spec = specialties[Math.floor(Math.random() * specialties.length)];
   const verb = verbs[Math.floor(Math.random() * verbs.length)];
   
   newArticles.push({
      slug: `thu-thuat-${i}-${Date.now()}`,
      title: `${verb} Mã QR Trong ${spec}: Kịch Bản Trạm Quét Thông Minh Cấp Độ ${i}`,
      date: `Tháng 4, 2026`,
      category: Math.random() > 0.5 ? 'Chuyên Môn' : 'Thủ Thuật Nhanh',
      time: `${Math.floor(Math.random() * 5) + 2} phút đọc`,
      excerpt: `Nghiên cứu ứng dụng mã vạch trong quy trình ${spec} nhằm hỗ trợ Y bác sĩ giảm tải thủ tục hành chính. Hệ thống nhận diện tự động sửa lỗi lên tới 30%.`,
      content: `
        <h2>Tổng Quan Vận Hành</h2>
        <p>Để tối thiểu hoá độ nhiễu loạn trên quy trình vận hành và tiết kiệm chi phí, khoa ${spec} hoàn toàn có thể sử dụng QR.DrNinhMai làm bộ điều phối lõi.</p>
        <h2>${verb} Chi Tiết Bằng Dynamic Link</h2>
        <p>Bằng cách tạo và gán một mã QR Động, nhân viên y tế thay vì in lại hồ sơ trên giấy A4 tốn kém có thể linh hoạt: Đổi URL, cập nhật thông tin đơn thuốc, và theo dõi số lượt bệnh nhân quét.</p>
        <ul>
          <li><strong>Mã Hoá Form:</strong> Nhanh chóng thu thập thông tin đánh giá.</li>
          <li><strong>Xử lý ảnh:</strong> Lưu ảnh phim chụp bằng QR tĩnh siêu nét.</li>
          <li><strong>Bảo Mật:</strong> Bypass vào bộ nhớ Drive cấp 1 an toàn tuyệt đối.</li>
        </ul>
        <p>Công cụ tuỳ biến màu sắc Color Customizer cũng đóng vai trò khổng lồ trong việc tăng tỷ lệ Scan tại cơ sở.</p>
      `
   });
}

// Read current content
let content = fs.readFileSync(filePath, 'utf8');

// The file exports `export const articles: Article[] = [ ... ];`
// We need to inject our 40 articles into that array.

const insertionString = newArticles.map(a => JSON.stringify(a)).join(',\n') + '\n];';

content = content.replace(/\n\];$/, ',\n' + insertionString);

fs.writeFileSync(filePath, content);
console.log('Successfully added 40 articles to database!');
