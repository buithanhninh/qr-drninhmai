'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * /checkin/{ticketCode}
 * 
 * This page handles the QR payload URL.
 * When scanned BY the Gate Staff scanner (/scan/[eventCode]), the URL is parsed
 * client-side and the ticketCode is extracted — this page is never loaded.
 * 
 * When scanned by a regular phone camera (attendee testing their QR),
 * we redirect them to their digital ticket view instead.
 */
export default function CheckInRedirectPage() {
  const params = useParams();
  const ticketCode = params.ticketCode as string;
  const router = useRouter();

  useEffect(() => {
    // Redirect to the digital ticket card
    router.replace(`/ticket/${encodeURIComponent(ticketCode)}`);
  }, [router, ticketCode]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black">
      <div data-page-shell className="app-page-shell min-h-screen flex items-center justify-center py-10">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Đang chuyển hướng đến vé của bạn...</p>
        </div>
      </div>
    </div>
  );
}
