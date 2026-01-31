'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/use-auth-store';
import { useOnboardingStore } from '@/store/use-onboarding-store';
import { useLanguageStore } from '@/store/use-language-store';
import { Camera, TrendingUp } from 'lucide-react';
import { getRecommendedFoods, getRecommendationReason } from '@/lib/food-recommendation-engine';
import { getTongueData, TongueType } from '@/lib/tongue-data';
import { getFoodImage } from '@/lib/image-mapping';
import { supabase } from '@/lib/supabase';

interface HistoryRecord {
  id: string;
  resultCode: TongueType;
  timestamp: number;
  imageUrl?: string;
}

interface PendingResult {
  result_code: TongueType;
  confidence: number;
  imageFile: string;
  timestamp: number;
}

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const userProfile = useOnboardingStore();
  const { language } = useLanguageStore();
  const [savingPending, setSavingPending] = useState(false);
  const isZh = language === 'zh';

  // 檢查並自動儲存待處理的結果
  useEffect(() => {
    const savePendingResult = async () => {
      if (!user) return;

      const pendingResultStr = localStorage.getItem('pending_save_result');
      if (!pendingResultStr) return;

      try {
        const pendingResult: PendingResult = JSON.parse(pendingResultStr);
        
        // 檢查結果是否在 24 小時內
        const isRecent = Date.now() - pendingResult.timestamp < 24 * 60 * 60 * 1000;
        if (!isRecent) {
          localStorage.removeItem('pending_save_result');
          return;
        }

        // Mock 模式下：清除待處理結果並顯示訊息
        const useMockMode = process.env.NEXT_PUBLIC_USE_MOCK_MODE === 'true';
        if (useMockMode) {
          console.log('⚠️ Mock mode: Clearing pending result');
          localStorage.removeItem('pending_save_result');
          alert(isZh ? '✅ 您的檢測記錄已儲存！（模擬模式）' : '✅ Your diagnosis has been saved! (Mock mode)');
          return;
        }

        setSavingPending(true);

        // 上傳圖片到 Supabase Storage
        const imageBlob = await (await fetch(pendingResult.imageFile)).blob();
        const fileName = `${user.id}/${Date.now()}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from('tongue-images')
          .upload(fileName, imageBlob, {
            contentType: 'image/jpeg',
          });

        if (uploadError) throw uploadError;

        // 取得公開 URL
        const { data: urlData } = supabase.storage
          .from('tongue-images')
          .getPublicUrl(fileName);

        // 儲存到 History 表
        const { error: dbError } = await supabase
          .from('history')
          .insert({
            user_id: user.id,
            image_url: urlData.publicUrl,
            result_code: pendingResult.result_code,
          });

        if (dbError) throw dbError;

        // 清除待處理的結果
        localStorage.removeItem('pending_save_result');
        
        // 顯示成功訊息
        alert(isZh ? '✅ 您的檢測記錄已自動儲存！' : '✅ Your diagnosis has been saved!');
      } catch (error) {
        console.error('Failed to save pending result:', error);
        // 失敗時不清除，下次還能再試
      } finally {
        setSavingPending(false);
      }
    };

    savePendingResult();
  }, [user, isZh]);
  
  // Get latest scan from localStorage
  const getLatestScan = (): HistoryRecord | null => {
    try {
      const history = localStorage.getItem('tongue_history');
      if (!history) return null;
      
      const records: HistoryRecord[] = JSON.parse(history);
      if (records.length === 0) return null;
      
      // Sort by timestamp descending and get the first
      return records.sort((a, b) => b.timestamp - a.timestamp)[0];
    } catch {
      return null;
    }
  };
  
  const latestScan = getLatestScan();
  const hasScanToday = latestScan && isToday(latestScan.timestamp);
  
  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return isZh ? '早安' : 'Good morning';
    if (hour < 18) return isZh ? '午安' : 'Good afternoon';
    return isZh ? '晚安' : 'Good evening';
  };
  
  // Get recommended foods if there's a latest scan
  const recommendedFoods = latestScan
    ? getRecommendedFoods(latestScan.resultCode, userProfile.isCompleted ? userProfile : null, 3)
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal/5 to-white">
      {/* Greeting Section */}
      <div className="bg-gradient-to-r from-teal to-teal/80 text-white px-6 py-8 rounded-b-3xl" style={{ background: 'linear-gradient(135deg, #4DB6AC 0%, #26A69A 100%)' }}>
        <h1 className="text-2xl font-bold mb-2">
          {getGreeting()}, {user?.fullName || 'User'}!
        </h1>
        <p className="text-white/90">
          {isZh ? '今天感覺如何？' : 'How are you feeling today?'}
        </p>
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Core Action - Start Scan Button */}
        <div className="flex flex-col items-center">
          <button
            onClick={() => router.push('/diagnosis')}
            className="w-32 h-32 rounded-full bg-teal shadow-lg flex flex-col items-center justify-center transition-transform hover:scale-105 active:scale-95 text-white"
            style={{ backgroundColor: '#4DB6AC' }}
          >
            <Camera size={40} />
            <span className="text-sm font-semibold mt-2">
              {isZh ? '開始舌診' : 'Start Scan'}
            </span>
          </button>
          {!hasScanToday && (
            <p className="mt-3 text-sm text-gray-600 text-center">
              {isZh ? '你今天還沒拍照記錄喔！' : "You haven't scanned today!"}
            </p>
          )}
          {hasScanToday && (
            <p className="mt-3 text-xs text-gray-500 text-center">
              {isZh ? '上次檢測：今日 ' : 'Last scan: Today '}
              {new Date(latestScan.timestamp).toLocaleTimeString(isZh ? 'zh-TW' : 'en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </p>
          )}
        </div>

        {/* Latest Scan Summary */}
        {latestScan && (
          <div className="bg-white rounded-2xl shadow-md p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-800">
                {isZh ? '最近一次檢測' : 'Your Latest Result'}
              </h2>
              <button
                onClick={() => router.push('/trends')}
                className="text-sm text-teal font-medium flex items-center space-x-1"
                style={{ color: '#4DB6AC' }}
              >
                <span>{isZh ? '查看詳情' : 'View Details'}</span>
                <TrendingUp size={16} />
              </button>
            </div>
            
            <LatestScanCard scan={latestScan} language={language} />
          </div>
        )}

        {/* Food Recommendations */}
        {recommendedFoods.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md p-5">
            <h2 className="text-lg font-bold text-gray-800 mb-2">
              {isZh ? '今日為您推薦' : "Today's Food for You"}
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              {isZh ? '根據您的最新體質' : 'Based on your latest result'}
            </p>
            
            <div className="space-y-3">
              {recommendedFoods.map((food, index) => (
                <FoodCard key={index} food={food} userProfile={userProfile.isCompleted ? userProfile : null} language={language} />
              ))}
            </div>
          </div>
        )}

        {/* Empty State - No Scans Yet */}
        {!latestScan && (
          <div className="bg-white rounded-2xl shadow-md p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-teal/10 flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#4DB6AC20' }}>
              <Camera size={32} className="text-teal" style={{ color: '#4DB6AC' }} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {isZh ? '歡迎！開始您的第一次檢測' : "Welcome! Let's start your first scan"}
            </h3>
            <p className="text-gray-600 mb-6">
              {isZh 
                ? '發現您的體質，獲得個人化食療建議' 
                : 'Discover your constitution and get personalized food recommendations'}
            </p>
            
            {/* Feature Highlights */}
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="text-center">
                <div className="text-2xl mb-2">📸</div>
                <p className="text-xs text-gray-600">
                  {isZh ? '快速檢測' : 'Quick Scan'}
                </p>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">📊</div>
                <p className="text-xs text-gray-600">
                  {isZh ? '追蹤進度' : 'Track Progress'}
                </p>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">🍲</div>
                <p className="text-xs text-gray-600">
                  {isZh ? '個人化食療' : 'Personalized Foods'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Health Tip */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-5">
          <div className="flex items-start space-x-3">
            <div className="text-2xl">💡</div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-gray-800 mb-1">
                {isZh ? '健康小知識' : 'Health Tip'}
              </h3>
              <p className="text-sm text-gray-700 leading-relaxed">
                {latestScan 
                  ? getTongueData(latestScan.resultCode).advice[language]
                  : isZh 
                    ? '定期進行舌診可以幫助您了解身體狀態的變化，建議每週檢測 1-2 次。' 
                    : 'Regular tongue diagnosis helps you understand changes in your body. We recommend scanning 1-2 times per week.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper component for latest scan card
function LatestScanCard({ scan, language }: { scan: HistoryRecord; language: 'en' | 'zh' }) {
  const tongueData = getTongueData(scan.resultCode);
  const isZh = language === 'zh';
  
  return (
    <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-xl">
      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-teal/20 to-teal/10 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #4DB6AC30, #4DB6AC10)' }}>
        <span className="text-2xl">👅</span>
      </div>
      <div className="flex-1">
        <p className="text-xs text-gray-500 mb-1">
          {new Date(scan.timestamp).toLocaleDateString(isZh ? 'zh-TW' : 'en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
        <h3 className="font-bold text-gray-800 mb-1">
          {tongueData.name[language]}
        </h3>
        <p className="text-sm text-gray-600">
          {tongueData.desc[language]}
        </p>
      </div>
    </div>
  );
}

// Helper component for food card
function FoodCard({ food, userProfile, language }: any) {
  const reason = getRecommendationReason(food, userProfile);
  const isZh = language === 'zh';
  
  // 取得食物圖片
  const foodName = isZh ? food.name.zh : food.name.en;
  const foodNameEn = food.name.en;
  const foodNameZh = food.name.zh;
  
  // 嘗試多種匹配方式（優先順序：當前語言 > 英文 > 中文）
  let foodImage = getFoodImage(foodName);
  if (!foodImage) {
    foodImage = getFoodImage(foodNameEn);
  }
  if (!foodImage) {
    foodImage = getFoodImage(foodNameZh);
  }
  
  return (
    <div className="flex items-center space-x-4 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
      <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center overflow-hidden flex-shrink-0">
        {foodImage ? (
          <img
            src={foodImage}
            alt={foodName}
            className="w-full h-full object-cover"
            onError={(e) => {
              console.error('Failed to load food image:', foodImage);
              // 載入失敗時顯示預設圖示
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).parentElement!.innerHTML = '<span class="text-2xl">🥘</span>';
            }}
          />
        ) : (
          <span className="text-2xl">🥘</span>
        )}
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-gray-800 text-sm">
          {food.name[language]}
        </h4>
        <p className="text-xs text-gray-600 mt-0.5">
          {food.benefit[language]}
        </p>
        {reason && (
          <p className="text-xs text-teal mt-1 font-medium" style={{ color: '#4DB6AC' }}>
            ✓ {reason[language]}
          </p>
        )}
      </div>
    </div>
  );
}

// Helper function
function isToday(timestamp: number): boolean {
  const today = new Date();
  const date = new Date(timestamp);
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}
