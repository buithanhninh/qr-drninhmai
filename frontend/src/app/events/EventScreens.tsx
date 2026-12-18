import Link from 'next/link';
import { CalendarX2, LockKeyhole } from 'lucide-react';
import { loginHref } from './eventApi';

/** Shown instead of a silent redirect when nobody (or only a guest session) is signed in. */
export function LoginRequired({ next }: { next: string }) {
  return (
    <div data-page-shell className="app-page-shell py-16">
      <div className="mx-auto max-w-lg rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 shadow-lg">
          <LockKeyhole className="h-8 w-8 text-white" />
        </div>
        <h1 className="mb-2 text-2xl font-extrabold text-gray-900 dark:text-white">Đăng nhập để quản lý sự kiện</h1>
        <p className="mb-8 text-sm text-gray-500 dark:text-gray-400">
          Sự kiện, danh sách khách mời và mã check-in chỉ hiển thị cho chủ sự kiện.
        </p>
        <Link
          href={loginHref(next)}
          className="inline-block rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-8 py-3.5 font-bold text-white shadow-lg transition hover:shadow-xl"
        >
          Đăng nhập
        </Link>
      </div>
    </div>
  );
}

export function EventNotFound() {
  return (
    <div data-page-shell className="app-page-shell py-16">
      <div className="mx-auto max-w-lg rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-800">
          <CalendarX2 className="h-8 w-8 text-gray-400" />
        </div>
        <h1 className="mb-2 text-2xl font-extrabold text-gray-900 dark:text-white">Không tìm thấy sự kiện</h1>
        <p className="mb-8 text-sm text-gray-500 dark:text-gray-400">
          Sự kiện không tồn tại, đã bị xoá, hoặc không thuộc tài khoản đang đăng nhập.
        </p>
        <Link href="/events" className="font-bold text-purple-600 hover:text-purple-800">
          ← Về danh sách sự kiện
        </Link>
      </div>
    </div>
  );
}
