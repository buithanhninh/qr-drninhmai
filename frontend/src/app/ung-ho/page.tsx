import type { Metadata } from 'next';
import { DonateClient } from './DonateClient';

export const metadata: Metadata = {
  title: 'Ủng Hộ Tác Giả | QR.DrNinhMai',
  description: 'Ủng hộ tác giả để duy trì và phát triển hệ sinh thái QR.DrNinhMai miễn phí cho cộng đồng.',
};

export default function DonatePage() {
  return <DonateClient />;
}
