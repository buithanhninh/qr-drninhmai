'use client';
import { Link2, Type, Wifi, Contact, FileText, Image as ImageIcon, Map, Mic, MessageCircle, PlaySquare, CalendarDays, Camera, Globe, Send, Mail, List, Presentation, Phone, Music, Video, Star, Table, CreditCard, MessageSquare, Palette, LayoutGrid, Shapes, ShoppingBasket, Briefcase, Bitcoin, Calendar, Share2, MenuSquare, File, Ticket, Sheet, Banknote, ShoppingCart, QrCode, SmartphoneNfc, Smartphone, Users, X, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const QR_TYPES = [
  { id: 'URL', label: 'URL / Link', icon: Link2 },
  { id: 'STORE', label: 'Mobile App', icon: Smartphone },
  { id: 'IMAGE', label: 'Image', icon: ImageIcon },
  { id: 'PDF', label: 'PDF', icon: FileText },
  { id: 'TEXT', label: 'Text', icon: Type },
  { id: 'WIFI', label: 'Wi-Fi', icon: Wifi },
  { id: 'MAPS', label: 'Maps', icon: Map },
  { id: 'VCARD', label: 'vCard', icon: Contact },
  { id: 'EMAIL', label: 'E-mail', icon: Mail },
  { id: 'WHATSAPP', label: 'WhatsApp', icon: MessageCircle },
  { id: 'YOUTUBE', label: 'YouTube', icon: PlaySquare },
  { id: 'BOOKING', label: 'Booking', icon: CalendarDays },
  { id: 'INSTAGRAM', label: 'Instagram', icon: Camera },
  { id: 'FACEBOOK', label: 'Facebook', icon: Globe },
  { id: 'TELEGRAM', label: 'Telegram', icon: Send },
  { id: 'PHONE', label: 'Phone Call', icon: Phone },
  { id: 'SMS', label: 'SMS', icon: MessageSquare },
  { id: 'AUDIO', label: 'Audio', icon: Mic },
  { id: 'LINKLIST', label: 'List of Links', icon: List },
  { id: 'PPTX', label: 'PPTX', icon: Presentation },
  { id: 'MULTIURL', label: 'Custom URL', icon: Link2 },
  { id: 'TIKTOK', label: 'TikTok', icon: Music },
  { id: 'VIDEO', label: 'Video File', icon: Video },
  { id: 'FORMS', label: 'Forms', icon: FileText },
  { id: 'PCR', label: 'PCR', icon: FileText },
  { id: 'TWITTER', label: 'X (Twitter)', icon: Share2 },
  { id: 'SNAPCHAT', label: 'Snapchat', icon: Share2 },
  { id: 'SPOTIFY', label: 'Spotify', icon: Music },
  { id: 'GOOGLEDOC', label: 'Google Doc', icon: FileText },
  { id: 'REVIEW', label: 'Review', icon: Star },
  { id: 'SHEETS', label: 'Sheets', icon: Table },
  { id: 'PAYMENT', label: 'Payment', icon: CreditCard },
  { id: 'LOGO', label: 'Logotype', icon: Palette },
  { id: 'OFFICE365', label: 'Office 365', icon: LayoutGrid },
  { id: 'SHAPED', label: 'Shaped', icon: Shapes },
  { id: 'PAYPAL', label: 'PayPal', icon: CreditCard },
  { id: 'ETSY', label: 'Etsy', icon: ShoppingBasket },
  { id: 'PNG', label: 'PNG', icon: ImageIcon },
  { id: 'LINKEDIN', label: 'LinkedIn', icon: Briefcase },
  { id: 'CRYPTO', label: 'Crypto Pay', icon: Bitcoin },
  { id: 'CALENDAR', label: 'Calendar', icon: Calendar },
  { id: 'SOCIAL', label: 'Social Media', icon: Share2 },
  { id: 'REDDIT', label: 'Reddit', icon: MessageCircle },
  { id: 'MENU', label: 'Menu', icon: MenuSquare },
  { id: 'FILE', label: 'File', icon: File },
  { id: 'TICKETS', label: 'Tickets', icon: Ticket },
  { id: 'EXCEL', label: 'Excel', icon: Sheet },
  { id: 'VENMO', label: 'Venmo', icon: Banknote },
  { id: 'AMAZON', label: 'Amazon', icon: ShoppingCart },
  { id: '2DBARCODE', label: '2D-Barcode', icon: QrCode },
  { id: 'UPI', label: 'UPI', icon: SmartphoneNfc },
  { id: 'ATTENDANCE', label: 'Attendance', icon: Users },
  { id: 'WECHAT', label: 'WeChat', icon: MessageCircle },
  { id: 'LINE', label: 'Line', icon: MessageCircle },
  { id: 'KAKAOTALK', label: 'KakaoTalk', icon: MessageCircle },
];

const VISIBLE_COUNT = 8;

export function QRTypeMenu({ activeType, onChange }: { activeType: string, onChange: (t: string) => void }) {
  const [showAll, setShowAll] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      const activeBtn = scrollRef.current.querySelector('[data-active="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [activeType]);

  const visibleTypes = QR_TYPES.slice(0, VISIBLE_COUNT);
  const activeInVisible = visibleTypes.some(t => t.id === activeType);
  const activeTypeData = !activeInVisible ? QR_TYPES.find(t => t.id === activeType) : null;

  return (
    <>
      {/* Horizontal Type Bar */}
      <div className="mb-5">
        <div 
          ref={scrollRef}
          className="flex items-stretch gap-1.5 overflow-x-auto pb-2 scrollbar-hide"
        >
          {visibleTypes.map(type => {
            const Icon = type.icon;
            const isActive = activeType === type.id;
            return (
              <motion.button
                key={type.id}
                data-active={isActive}
                onClick={() => onChange(type.id)}
                whileTap={{ scale: 0.95 }}
                className={twMerge(clsx(
                  "relative flex flex-col items-center justify-center px-3 py-2.5 rounded-2xl transition-all duration-200 min-w-[72px] md:min-w-[80px] shrink-0 group",
                  isActive
                    ? "bg-[var(--foreground)] text-white dark:bg-white dark:text-black"
                    : "bg-transparent text-[var(--muted)] hover:bg-[var(--surface)]"
                ))}
              >
                <Icon className="w-[18px] h-[18px] mb-1" strokeWidth={isActive ? 2 : 1.5} />
                <span className="text-[10px] font-medium whitespace-nowrap leading-tight">
                  {type.label}
                </span>
              </motion.button>
            );
          })}

          {/* Show selected type if outside visible range */}
          {activeTypeData && (() => {
            const Icon = activeTypeData.icon;
            return (
              <motion.button
                key={activeTypeData.id}
                data-active="true"
                layoutId="activeType"
                className="flex flex-col items-center justify-center px-3 py-2.5 rounded-2xl bg-[var(--foreground)] text-white dark:bg-white dark:text-black min-w-[72px] md:min-w-[80px] shrink-0"
              >
                <Icon className="w-[18px] h-[18px] mb-1" strokeWidth={2} />
                <span className="text-[10px] font-medium whitespace-nowrap leading-tight">
                  {activeTypeData.label}
                </span>
              </motion.button>
            );
          })()}

          {/* View All */}
          <motion.button
            onClick={() => setShowAll(true)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            className="flex flex-col items-center justify-center px-4 py-2.5 rounded-2xl border border-dashed border-[var(--border)] text-[var(--muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-all min-w-[80px] shrink-0 group"
          >
            <LayoutGrid className="w-[18px] h-[18px] mb-1" strokeWidth={1.5} />
            <span className="text-[10px] font-medium whitespace-nowrap flex items-center gap-0.5">
              Tất cả
              <ChevronRight className="w-3 h-3" />
            </span>
          </motion.button>
        </div>
      </div>

      {/* Full Type Picker Modal */}
      <AnimatePresence>
        {showAll && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md"
            onClick={() => setShowAll(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="bg-white dark:bg-[var(--surface)] rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden apple-shadow-lg border border-[var(--border)]/40"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]/40">
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--foreground)]">Chọn loại mã QR</h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Hơn {QR_TYPES.length} loại khác nhau</p>
                </div>
                <button 
                  onClick={() => setShowAll(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center bg-[var(--surface)] hover:bg-[var(--border)] transition-colors"
                >
                  <X className="w-3.5 h-3.5 text-[var(--muted)]" />
                </button>
              </div>

              {/* Grid */}
              <div className="p-4 overflow-y-auto max-h-[calc(80vh-72px)]">
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-1.5">
                  {QR_TYPES.map(type => {
                    const Icon = type.icon;
                    const isActive = activeType === type.id;
                    return (
                      <motion.button
                        key={type.id}
                        onClick={() => { onChange(type.id); setShowAll(false); }}
                        whileTap={{ scale: 0.92 }}
                        className={twMerge(clsx(
                          "flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-150 group h-[72px]",
                          isActive
                            ? "bg-[var(--foreground)] text-white dark:bg-white dark:text-black"
                            : "bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--border)]/50"
                        ))}
                      >
                        <Icon className="w-[16px] h-[16px] mb-1.5" strokeWidth={isActive ? 2 : 1.5} />
                        <span className="text-[9px] font-medium leading-tight text-center">
                          {type.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
