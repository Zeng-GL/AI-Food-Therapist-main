'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LoginModal from '@/components/LoginModal';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import Logo from '@/components/Logo';
import { useLanguageStore } from '@/store/use-language-store';
import { useAuthStore } from '@/store/use-auth-store';

export default function HomePage() {
  const router = useRouter();
  const { language } = useLanguageStore();
  const { isLoggedIn } = useAuthStore();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const isZh = language === 'zh';

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // If already logged in, redirect to member home
  useEffect(() => {
    if (mounted && isLoggedIn) {
      router.push('/home');
    }
  }, [mounted, isLoggedIn, router]);

  const handleStartDiagnosis = () => {
    console.log('Start diagnosis clicked'); // Debug log
    setShowLoginModal(true);
  };

  const handleGuestContinue = () => {
    console.log('Guest continue clicked'); // Debug log
    // Guest mode - go directly to diagnosis
    router.push('/diagnosis');
  };

  const handleModalClose = () => {
    console.log('Modal close clicked'); // Debug log
    setShowLoginModal(false);
  };

  // Show loading state during hydration
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-teal-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-teal-50">
      {/* Header */}
      <header className="w-full p-4 flex justify-end">
        <LanguageSwitcher />
      </header>

      {/* Main Content */}
      <main className="flex flex-col min-h-[calc(100vh-80px)] px-4 pb-8">
        {/* Illustration Section */}
        <div className="flex-1 flex items-center justify-center py-8">
          <div className="relative w-full max-w-md">
            {/* Illustration Background */}
            <div className="relative bg-teal-50 rounded-3xl p-8 overflow-hidden">
              {/* Decorative Elements */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-teal-100 rounded-full -mr-16 -mt-16"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-100 rounded-full -ml-12 -mb-12"></div>
              
              {/* Illustration Content */}
              <div className="relative z-10 flex items-center justify-between">
                {/* Left: Doctor/Professional Icon */}
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-md mb-2">
                    <span className="text-3xl">👨‍⚕️</span>
                  </div>
                  <div className="text-gray-800 text-xs font-semibold mt-2">
                    {isZh ? '舌診' : 'Tongue Diagnosis'}
                  </div>
                </div>

                {/* Center: Logo */}
                <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center shadow-lg p-2">
                  <Logo size={112} />
                </div>

                {/* Right: Tongue Icon */}
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-md mb-2">
                    <span className="text-3xl">👅</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Text Content Section */}
        <div className="text-center space-y-4 px-4">
          {/* Title */}
          <h1 className="text-4xl md:text-5xl text-gray-800 font-bold">
            {isZh ? '舌鏡照身，健康真相' : 'Tongue Mirror, Body Truth'}
          </h1>

          {/* Description */}
          <p className="text-lg text-gray-600 max-w-md mx-auto">
            {isZh 
              ? '拍攝您的舌頭照片，立即獲得健康洞察和食物建議' 
              : 'Snap a photo of your tongue for instant health insights and food recommendations'}
          </p>
        </div>

        {/* CTA Button */}
        <div className="px-4 pt-8 pb-4">
          <button
            onClick={handleStartDiagnosis}
            className="w-full py-4 px-8 bg-gradient-to-r from-green-600 to-teal-500 text-white text-lg font-bold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {isZh ? '開始檢測' : 'Start to checkup'}
          </button>
        </div>
      </main>

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={handleModalClose}
        onGuestContinue={handleGuestContinue}
      />
    </div>
  );
}

