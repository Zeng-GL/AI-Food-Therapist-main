'use client';

import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useAuthStore } from '@/store/use-auth-store';
import { useOnboardingStore } from '@/store/use-onboarding-store';
import { useLanguageStore } from '@/store/use-language-store';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGuestContinue: () => void;
}

export default function LoginModal({ isOpen, onClose, onGuestContinue }: LoginModalProps) {
  const router = useRouter();
  const { signInWithGoogle } = useAuth();
  const { mockLogin } = useAuthStore();
  const { isCompleted } = useOnboardingStore();
  const { language } = useLanguageStore();
  const isZh = language === 'zh';

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    // Check if in mock mode
    const useMockMode = process.env.NEXT_PUBLIC_USE_MOCK_MODE === 'true';
    
    if (useMockMode) {
      // Check if it's first time login (check localStorage for a flag)
      const hasChosenAuthType = localStorage.getItem('auth_type_chosen');
      
      console.log('🔍 Debug - hasChosenAuthType:', hasChosenAuthType);
      console.log('🔍 Debug - isCompleted:', isCompleted);
      
      // Mock login - must happen BEFORE closing modal and routing
      mockLogin();
      
      // Wait a bit for state to update
      await new Promise(resolve => setTimeout(resolve, 100));
      
      onClose();
      
      if (!hasChosenAuthType) {
        // First time login - show choose page
        console.log('✅ Redirecting to /auth/choose (first time)');
        router.push('/auth/choose');
      } else {
        // Returning user - check onboarding status
        if (!isCompleted) {
          console.log('✅ Redirecting to /onboarding (has chosen, not completed)');
          router.push('/onboarding');
        } else {
          console.log('✅ Redirecting to /home (returning user)');
          router.push('/home');
        }
      }
    } else {
      // Real Supabase login
      try {
        await signInWithGoogle();
        // After successful login, Supabase will handle redirect
      } catch (error) {
        console.error('Failed to sign in with Google:', error);
        alert(isZh ? '登入失敗，請重試' : 'Sign in failed, please try again');
      }
    }
  };

  const handleGuestContinue = () => {
    onGuestContinue();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-xl p-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
          aria-label={isZh ? '關閉' : 'Close'}
        >
          <X size={20} />
        </button>

        <div className="space-y-4">
          <h2 className="text-2xl text-gray-800 font-bold text-center">
            {isZh ? '開始檢測' : 'Start Diagnosis'}
          </h2>
          
          <p className="text-center text-gray-600 text-sm">
            {isZh 
              ? '登入以儲存檢測歷史，或繼續以訪客身份使用' 
              : 'Sign in to save your history, or continue as guest'}
          </p>

          <div className="space-y-3 pt-4">
            <button
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 bg-white border-2 border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center space-x-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{isZh ? '使用 Google 登入' : 'Continue with Google'}</span>
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">
                  {isZh ? '或' : 'or'}
                </span>
              </div>
            </div>

            <button
              onClick={handleGuestContinue}
              className="w-full py-3 px-4 bg-gradient-to-r from-green-600 to-teal-500 text-white rounded-lg font-semibold hover:shadow-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isZh ? '以訪客身份繼續' : 'Continue as Guest'}
            </button>
          </div>

          <p className="text-xs text-center text-gray-500 pt-2">
            {isZh 
              ? '訪客模式不會儲存檢測歷史' 
              : 'Guest mode will not save your history'}
          </p>
        </div>
      </div>
    </div>
  );
}
