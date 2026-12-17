'use client';
import { useState, useEffect } from 'react';
import { googleLogout } from '@react-oauth/google';
import { clearGoogleAccessToken } from '@/utils/googleAccess';
import Link from 'next/link';

export function AuthButton() {
  const [user, setUser] = useState<any>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('qr_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogout = () => {
    googleLogout();
    localStorage.removeItem('qr_token');
    localStorage.removeItem('qr_user');
    clearGoogleAccessToken();
    setUser(null);
    window.location.href = '/';
  };

  if (user) {
    return (
      <div className="flex items-center space-x-3">
        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Xin chào, {user.name.split(' ')[0]}</span>
        <button onClick={handleLogout} className="text-xs text-red-500 hover:text-red-700 border border-red-200 dark:border-red-900 px-3 py-1.5 rounded-full">Đăng Xuất</button>
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <Link 
        href="/login"
        className="flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-5 py-2 rounded-full transition-all font-medium shadow-md shadow-purple-500/20"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
        </svg>
        <span>Đăng nhập</span>
      </Link>
    </div>
  );
}
