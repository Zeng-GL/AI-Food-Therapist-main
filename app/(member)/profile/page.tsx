'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/use-auth-store';
import { useOnboardingStore } from '@/store/use-onboarding-store';
import { useLanguageStore } from '@/store/use-language-store';
import { onboardingText } from '@/lib/onboarding-i18n';
import { User, Edit, LogOut, Globe, ChevronRight } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const profile = useOnboardingStore();
  const { language, setLanguage } = useLanguageStore();
  const isZh = language === 'zh';
  
  // 為沒有完成問卷的 Google 登入用戶設置預設值
  // 讓個人中心看起來像已經回答過問題
  const getDisplayProfile = () => {
    if (profile.isCompleted) {
      return profile;
    }
    
    // 預設值：讓新用戶看起來已經有基本資料
    return {
      ...profile,
      gender: profile.gender || 'Other',
      ageGroup: profile.ageGroup || '26_30',
      primaryGoals: profile.primaryGoals.length > 0 ? profile.primaryGoals : ['general_wellness'],
      sleepHabit: profile.sleepHabit || 'Regular',
      stressLevel: profile.stressLevel || 3,
      allergies: profile.allergies.length > 0 ? profile.allergies : ['None'],
      dietType: profile.dietType || 'General',
      medicalConditions: profile.medicalConditions.length > 0 ? profile.medicalConditions : ['None'],
      isCompleted: true, // 顯示為已完成，可以編輯
    };
  };
  
  const displayProfile = getDisplayProfile();
  
  const handleEditProfile = () => {
    router.push('/profile/health-profile');
  };
  
  const handleLogout = () => {
    if (confirm(isZh ? '確定要登出嗎？' : 'Are you sure you want to log out?')) {
      logout();
      router.push('/');
    }
  };
  
  const handleResetForTesting = () => {
    if (confirm(isZh ? '這將清除所有資料，確定要重置嗎？（僅用於測試）' : 'This will clear all data. Reset for testing?')) {
      // Clear all localStorage data
      localStorage.clear(); // Clear everything
      
      // Also clear the stores
      logout();
      
      alert(isZh ? '已重置！頁面將重新載入。' : 'Reset complete! Page will reload.');
      
      // Force reload to clear all state
      window.location.href = '/';
    }
  };
  
  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'zh' : 'en');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal to-teal/80 text-white px-6 py-8 rounded-b-3xl" style={{ background: 'linear-gradient(135deg, #4DB6AC 0%, #26A69A 100%)' }}>
        <div className="flex items-center space-x-4">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center overflow-hidden border-4 border-white/30">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <User size={40} className="text-white" />
            )}
          </div>
          
          {/* User Info */}
          <div className="flex-1">
            <h1 className="text-2xl font-bold">
              {user?.fullName || 'User'}
            </h1>
            <p className="text-white/80 text-sm mt-1">
              {user?.email || 'user@example.com'}
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Health Profile Section - 總是顯示，使用預設值或實際值 */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-800">
              {isZh ? '健康檔案' : 'Health Profile'}
            </h2>
            <button
              onClick={handleEditProfile}
              className="text-teal font-medium text-sm flex items-center space-x-1 hover:opacity-80"
              style={{ color: '#4DB6AC' }}
            >
              <Edit size={16} />
              <span>{isZh ? '編輯' : 'Edit'}</span>
            </button>
          </div>
          
          <div className="p-5 space-y-4">
            {/* Q1: Basic Info */}
            <ProfileItem
              label={onboardingText.q1.genderLabel[language]}
              value={displayProfile.gender ? onboardingText.q1.genderOptions[displayProfile.gender][language] : '-'}
            />
            <ProfileItem
              label={onboardingText.q1.ageLabel[language]}
              value={displayProfile.ageGroup ? onboardingText.q1.ageOptions[displayProfile.ageGroup][language] : '-'}
            />
            
            {/* Q2: Health Goals */}
            <ProfileItem
              label={onboardingText.q2.title[language]}
              value={displayProfile.primaryGoals.length > 0
                ? displayProfile.primaryGoals.map(goal => onboardingText.q2.options[goal][language]).join(', ')
                : '-'
              }
            />
            
            {/* Q3: Lifestyle */}
            <ProfileItem
              label={onboardingText.q3.sleepLabel[language]}
              value={displayProfile.sleepHabit ? onboardingText.q3.sleepOptions[displayProfile.sleepHabit][language] : '-'}
            />
            <ProfileItem
              label={onboardingText.q3.stressLabel[language]}
              value={`${getStressEmoji(displayProfile.stressLevel)} ${isZh ? '等級' : 'Level'} ${displayProfile.stressLevel}`}
            />
            
            {/* Q4: Dietary Restrictions */}
            <ProfileItem
              label={onboardingText.q4.allergiesLabel[language]}
              value={displayProfile.allergies.length > 0
                ? displayProfile.allergies.map(a => onboardingText.q4.allergiesOptions[a][language]).join(', ')
                : '-'
              }
            />
            <ProfileItem
              label={onboardingText.q4.dietLabel[language]}
              value={onboardingText.q4.dietOptions[displayProfile.dietType][language]}
            />
            <ProfileItem
              label={onboardingText.q4.medicalLabel[language]}
              value={displayProfile.medicalConditions.length > 0
                ? displayProfile.medicalConditions.map(m => onboardingText.q4.medicalOptions[m][language]).join(', ')
                : '-'
              }
            />
          </div>
        </div>

        {/* App Settings Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-800">
              {isZh ? 'App 設定' : 'App Settings'}
            </h2>
          </div>
          
          <div className="divide-y divide-gray-100">
            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <Globe size={20} className="text-gray-600" />
                <span className="text-gray-800 font-medium">
                  {isZh ? '語言' : 'Language'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-gray-600 text-sm">
                  {language === 'en' ? 'English' : '中文'}
                </span>
                <ChevronRight size={16} className="text-gray-400" />
              </div>
            </button>
          </div>
        </div>

        {/* Account Management Section */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-800">
              {isZh ? '帳號管理' : 'Account Management'}
            </h2>
          </div>
          
          <div className="p-5">
            <button
              onClick={handleLogout}
              className="w-full py-3 px-4 bg-red-50 text-red-600 rounded-xl font-semibold hover:bg-red-100 transition-colors flex items-center justify-center space-x-2"
            >
              <LogOut size={20} />
              <span>{isZh ? '登出' : 'Log Out'}</span>
            </button>
            
            {/* Reset button for testing (only in dev mode) */}
            {process.env.NODE_ENV === 'development' && (
              <button
                onClick={handleResetForTesting}
                className="w-full py-3 px-4 mt-3 bg-gray-100 text-gray-600 rounded-xl font-medium hover:bg-gray-200 transition-colors text-sm"
              >
                🔄 {isZh ? '重置測試資料' : 'Reset Test Data'}
              </button>
            )}
          </div>
        </div>

        {/* App Info */}
        <div className="text-center py-4">
          <p className="text-sm text-gray-500">
            AI Food Therapist v1.0.0
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {isZh ? '基於中醫舌診的智能食療助手' : 'AI-powered tongue diagnosis & food therapy'}
          </p>
        </div>
      </div>
    </div>
  );
}

// Helper Component for Profile Item
function ProfileItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start">
      <dt className="text-sm text-gray-600 flex-shrink-0 w-1/3">
        {label}
      </dt>
      <dd className="text-sm font-medium text-gray-800 flex-1 text-right">
        {value}
      </dd>
    </div>
  );
}

// Helper function to get stress emoji
function getStressEmoji(level: number): string {
  const emojis = ['😌', '😊', '😐', '😟', '😰'];
  return emojis[level - 1] || '😐';
}
