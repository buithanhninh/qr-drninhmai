'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function DonateClient() {
  const [amount, setAmount] = useState<number>(0); // 0 means default/no amount
  const [isCustom, setIsCustom] = useState(false);
  const [customInput, setCustomInput] = useState<string>('');

  const handleSelectAmount = (val: number) => {
    setIsCustom(false);
    setAmount(val);
  };

  const handleCustomConfirm = () => {
    const val = parseInt(customInput, 10);
    if (!isNaN(val) && val >= 1) {
      setAmount(val * 1000); // Tự động thêm 000
    }
  };

  // Generate QR URL based on amount
  const qrUrl = amount > 0 
    ? `https://img.vietqr.io/image/BIDV-1220680507-compact2.png?amount=${amount}&addInfo=Ung%20ho%20QR%20DrNinhMai&accountName=BUI%20THANH%20NINH`
    : `https://img.vietqr.io/image/BIDV-1220680507-compact2.png?addInfo=Ung%20ho%20QR%20DrNinhMai&accountName=BUI%20THANH%20NINH`;

  const amountOptions = [
    { value: 20000, label: '🥤 1 ly trà đá', color: 'from-blue-400 to-cyan-400' },
    { value: 50000, label: '☕ 1 ly cà phê', color: 'from-orange-400 to-amber-400' },
    { value: 100000, label: '🍕 1 bữa ăn nhẹ', color: 'from-pink-400 to-rose-400' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-black font-sans">
      {/* Hero */}
      <div className="relative overflow-hidden bg-[var(--surface)] border-b border-[var(--border)]/40">
        <div className="max-w-[980px] mx-auto px-4 sm:px-6 pt-20 pb-16 relative">
          <div className="text-center">
            <motion.div 
               animate={{ y: [0, -10, 0] }} 
               transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
               className="text-5xl mb-5"
            >☕</motion.div>
            <h1 className="text-3xl md:text-[40px] font-semibold tracking-tight text-[var(--foreground)] mb-3">
              Mời tác giả một ly cà phê
            </h1>
            <p className="text-[15px] text-[var(--muted)] max-w-xl mx-auto">
              Nếu bạn thấy phần mềm này hữu ích, hãy ủng hộ để chúng ta cùng duy trì hệ sinh thái miễn phí này.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-12 pb-24">
        {/* Story */}
        <div className="bg-white dark:bg-[var(--surface)] rounded-[32px] p-8 md:p-10 border border-[var(--border)]/40 apple-shadow-lg mb-12">
          <div className="flex items-start gap-5 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-pink-100 dark:from-orange-900/30 dark:to-pink-900/30 rounded-2xl flex items-center justify-center shrink-0 text-xl shadow-sm">
              📖
            </div>
            <div>
              <h2 className="text-[22px] font-semibold text-[var(--foreground)] tracking-tight mb-1">Câu Chuyện Phía Sau</h2>
              <p className="text-[14px] text-[var(--muted)]">Tại sao QR.DrNinhMai lại luôn miễn phí?</p>
            </div>
          </div>

          <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none space-y-4">
            <p className="text-[15px] text-[var(--foreground)] leading-relaxed">
              <strong>QR.DrNinhMai</strong> ra đời từ một ý tưởng rất đơn giản: <em>Tại sao một công cụ tạo mã QR lại phải trả phí, trong khi nó có thể giúp ích cho hàng ngàn người mỗi ngày?</em>
            </p>

            <p className="text-[15px] text-[var(--foreground)] leading-relaxed">
              Là một bác sĩ và cũng là một người đam mê công nghệ, tác giả nhận thấy rằng nhiều đồng nghiệp, giáo viên, tiểu thương, sinh viên — những người đang cần công cụ tạo mã QR cho công việc hàng ngày — lại phải trả phí đắt đỏ cho các dịch vụ nước ngoài, hoặc phải chấp nhận sản phẩm kém chất lượng với watermark và quảng cáo.
            </p>

            <div className="bg-[var(--surface-raised)] rounded-2xl p-6 border border-[var(--border)]/30 my-6">
              <p className="text-[var(--accent)] font-medium italic text-center text-[16px] leading-relaxed m-0">
                &ldquo;Mình tin rằng công nghệ tốt nên được chia sẻ. Khi một bác sĩ tạo mã QR cho bệnh nhân quét xem hướng dẫn dùng thuốc, hay một thầy cô tạo QR cho tài liệu giảng dạy — họ không nên phải lo nghĩ về chi phí.&rdquo;
              </p>
            </div>

            <p className="text-[15px] text-[var(--foreground)] leading-relaxed">
              Vì vậy, <strong>QR.DrNinhMai cam kết luôn miễn phí</strong> — từ mã QR tĩnh, mã QR động, quản lý link thông minh, cho đến hệ thống quản lý sự kiện và check-in. Tất cả được xây dựng theo tiêu chuẩn chuyên nghiệp quốc tế nhưng phục vụ cộng đồng Việt Nam.
            </p>

            <p className="text-[15px] text-[var(--foreground)] leading-relaxed">
              Tuy nhiên, để duy trì hệ thống hoạt động ổn định — <strong>tên miền, server, băng thông, cơ sở dữ liệu</strong> — đều cần chi phí hàng tháng. Mỗi ngày có hàng trăm người sử dụng, mỗi mã QR động cần tracking, mỗi sự kiện cần lưu trữ dữ liệu an toàn.
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
          
          {/* Left: QR Code & Options */}
          <div className="md:w-[45%] flex flex-col items-center">
            <div className="bg-white dark:bg-[var(--surface)] rounded-[32px] p-8 border border-[var(--border)]/40 apple-shadow-lg w-full max-w-[400px] flex flex-col items-center">
              <div className="bg-[var(--surface-raised)] border border-[var(--border)]/30 rounded-3xl p-3 inline-block shadow-sm mb-6">
                <img 
                  src={qrUrl} 
                  alt="QR Transfer" 
                  className="w-full max-w-[280px] mx-auto rounded-xl object-contain aspect-[3/4]" 
                />
              </div>
              <div className="text-center space-y-1 w-full">
                <p className="font-semibold text-[var(--foreground)] text-[17px] tracking-tight">BÙI THÀNH NINH</p>
                <div className="bg-[var(--surface)] text-[var(--foreground)] font-mono text-sm py-1.5 px-3 rounded-lg inline-block border border-[var(--border)]/50 tracking-wider">
                  1220680507
                </div>
                <p className="text-[11px] text-[var(--muted)] mt-2">BIDV - Chi nhánh Hà Nội</p>
              </div>

              {amount > 0 && (
                 <div className="mt-5 text-[15px] font-medium text-[var(--accent)] bg-[var(--accent-light)] px-4 py-2 rounded-full">
                    Số tiền: {new Intl.NumberFormat('vi-VN').format(amount)}đ
                 </div>
              )}
            </div>
          </div>

          {/* Right: Message & Amounts */}
          <div className="md:w-[55%] flex flex-col justify-center">
             
            <h2 className="text-[22px] font-semibold text-[var(--foreground)] tracking-tight mb-6">
              Mọi đóng góp đều có ý nghĩa
            </h2>

            <div className="grid grid-cols-2 gap-3 mb-8">
              {amountOptions.map((item) => (
                <button 
                  key={item.value} 
                  onClick={() => handleSelectAmount(item.value)}
                  className={`rounded-2xl p-4 text-center border transition-all text-left group ${
                     amount === item.value && !isCustom
                        ? 'border-[var(--foreground)] bg-[var(--foreground)] dark:bg-white dark:border-white'
                        : 'border-[var(--border)]/40 bg-[var(--surface)] hover:border-[var(--muted)]'
                  }`}
                >
                  <p className={`text-[13px] mb-1.5 font-medium ${amount === item.value && !isCustom ? 'text-white/80 dark:text-black/80' : 'text-[var(--foreground)]'}`}>{item.label}</p>
                  <p className={`text-[15px] font-semibold tracking-tight ${amount === item.value && !isCustom ? 'text-white dark:text-black' : 'text-[var(--accent)]'}`}>
                    {new Intl.NumberFormat('vi-VN').format(item.value)}đ
                  </p>
                </button>
              ))}

              {/* Tùy tâm */}
              <button 
                onClick={() => setIsCustom(true)}
                className={`rounded-2xl p-4 text-center border transition-all text-left flex flex-col justify-center ${
                   isCustom
                      ? 'border-[var(--foreground)] bg-[var(--foreground)] dark:bg-white dark:border-white'
                      : 'border-[var(--border)]/40 bg-[var(--surface)] hover:border-[var(--muted)]'
                }`}
              >
                <p className={`text-[13px] mb-1.5 font-medium ${isCustom ? 'text-white/80 dark:text-black/80' : 'text-[var(--foreground)]'}`}>🙏 Tùy tâm bạn</p>
                <p className={`text-[15px] font-semibold tracking-tight ${isCustom ? 'text-white dark:text-black' : 'text-[var(--purple)]'}`}>
                  Nhập số tiền
                </p>
              </button>
            </div>

            <AnimatePresence>
               {isCustom && (
                  <motion.div 
                     initial={{ opacity: 0, height: 0, marginTop: -10 }} 
                     animate={{ opacity: 1, height: 'auto', marginTop: 0 }} 
                     exit={{ opacity: 0, height: 0, marginTop: -10 }}
                     className="mb-8 overflow-hidden"
                  >
                     <label className="block text-[13px] font-medium text-[var(--muted)] mb-2">Nhập số tiền (đơn vị: nghìn đồng)</label>
                     <div className="flex gap-2">
                        <div className="relative flex-1 group">
                           <input 
                              type="number"
                              min="1"
                              placeholder="VD: 50"
                              value={customInput}
                              onChange={(e) => setCustomInput(e.target.value)}
                              onKeyDown={(e) => {
                                 if (e.key === 'Enter') handleCustomConfirm();
                              }}
                              className="apple-input bg-[var(--surface)] pr-12 text-[15px] font-medium h-[48px]"
                              autoFocus
                           />
                           <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-medium text-[var(--muted)] pointer-events-none">
                              ,000đ
                           </div>
                        </div>
                        <button 
                           onClick={handleCustomConfirm}
                           className="apple-btn apple-btn-primary px-6 h-[48px]"
                        >
                           Xác nhận
                        </button>
                     </div>
                     <p className="text-[11px] text-[var(--muted)] mt-2">
                        Ví dụ: Nhập <b>50</b> hệ thống sẽ hiểu là <b>50.000đ</b>
                     </p>
                  </motion.div>
               )}
            </AnimatePresence>

            {/* Impact section equivalent */}
            <div className="mt-2 space-y-4 pt-6 border-t border-[var(--border)]/30">
               <h3 className="font-medium text-[13px] uppercase tracking-wide text-[var(--muted)]">Đóng góp của bạn giúp:</h3>
               <ul className="space-y-3">
                  {[
                     'Duy trì server & database hoạt động 24/7',
                     'Giữ tên miền qr.drninhmai.io.vn luôn sẵn sàng',
                     'Phát triển tính năng mới miễn phí cho cộng đồng',
                  ].map((text, i) => (
                     <li key={i} className="flex gap-3 text-[14px] text-[var(--foreground)]">
                        <span className="text-[var(--accent)] mt-0.5"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg></span>
                        {text}
                     </li>
                  ))}
               </ul>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
