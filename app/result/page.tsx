'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Save, ArrowLeft } from 'lucide-react';
import { useLanguageStore } from '@/store/use-language-store';
import { useAuthStore } from '@/store/use-auth-store';
import { getTongueData, TongueType } from '@/lib/tongue-data';
import { getTongueImage, getFoodImage } from '@/lib/image-mapping';
import { saveGuestHistory } from '@/lib/storage-utils';
import { supabase } from '@/lib/supabase';
import LanguageSwitcher from '@/components/LanguageSwitcher';

interface DiagnosisResult {
  result_code: TongueType;
  confidence: number;
  imageFile: string;
}

export default function ResultPage() {
  const router = useRouter();
  const { language } = useLanguageStore();
  const { isLoggedIn, user: authStoreUser } = useAuthStore();
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);
  const isZh = language === 'zh';

  // 統一使用 authStore 來判斷登入狀態（支援 mock mode）
  const user = authStoreUser;
  const isGuest = !isLoggedIn;

  useEffect(() => {
    const stored = sessionStorage.getItem('diagnosis_result');
    if (stored) {
      setResult(JSON.parse(stored));
    } else {
      router.push('/');
    }
  }, [router]);

  // 自動儲存：如果用戶已登入且尚未儲存
  useEffect(() => {
    if (result && user && !isGuest && !autoSaved) {
      handleAutoSave();
    }
  }, [result, user, isGuest, autoSaved]);

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p>{isZh ? '載入中...' : 'Loading...'}</p>
        </div>
      </div>
    );
  }

  const tongueData = getTongueData(result.result_code);
  const displayName = isZh ? tongueData.name.zh : tongueData.name.en;
  const displayQuote = isZh ? tongueData.quote.zh : tongueData.quote.en;
  const displayDesc = isZh ? tongueData.desc.zh : tongueData.desc.en;
  const displayAdvice = isZh ? tongueData.advice.zh : tongueData.advice.en;

  const handleAutoSave = async () => {
    if (!user || !result) return;

    // Mock 模式下：儲存到 localStorage 的 tongue_history
    const useMockMode = process.env.NEXT_PUBLIC_USE_MOCK_MODE === 'true';
    if (useMockMode) {
      console.log('⚠️ Mock mode: Saving to localStorage');
      
      // 儲存到 localStorage (供 /trends 健康日誌使用)
      try {
        const history = localStorage.getItem('tongue_history');
        const records = history ? JSON.parse(history) : [];
        records.push({
          id: `record-${Date.now()}`,
          resultCode: result.result_code,
          timestamp: Date.now(),
          imageUrl: result.imageFile,
        });
        localStorage.setItem('tongue_history', JSON.stringify(records));
      } catch (error) {
        console.error('Failed to save to localStorage:', error);
      }
      
      setAutoSaved(true);
      console.log('✅ 自動儲存成功 (localStorage)');
      return;
    }

    setSaving(true);
    try {
      // 上傳圖片到 Supabase Storage
      const imageBlob = await (await fetch(result.imageFile)).blob();
      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { data: uploadData, error: uploadError } = await supabase.storage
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
          result_code: result.result_code,
        });

      if (dbError) throw dbError;

      setAutoSaved(true);
      console.log('✅ 自動儲存成功');
    } catch (error) {
      console.error('Auto-save error:', error);
      // 自動儲存失敗不顯示錯誤，用戶仍可手動儲存
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    // 未登入用戶：暫存結果到 localStorage，然後導向登入頁面
    if (isGuest || !user) {
      if (result) {
        localStorage.setItem('pending_save_result', JSON.stringify({
          result_code: result.result_code,
          confidence: result.confidence,
          imageFile: result.imageFile,
          timestamp: Date.now(),
        }));
      }
      
      if (confirm(isZh ? '儲存記錄需要登入，是否要登入？' : 'Saving records requires login. Would you like to sign in?')) {
        router.push('/auth/choose');
      }
      return;
    }

    // 已登入用戶：
    // 如果已經自動儲存過，直接跳轉到健康日誌頁面
    if (autoSaved) {
      router.push('/trends');
      return;
    }

    // 否則，手動儲存並跳轉
    // Mock 模式下：儲存到 localStorage 並跳轉
    const useMockMode = process.env.NEXT_PUBLIC_USE_MOCK_MODE === 'true';
    if (useMockMode) {
      console.log('⚠️ Mock mode: Simulating save');
      
      // 儲存到 localStorage
      try {
        const history = localStorage.getItem('tongue_history');
        const records = history ? JSON.parse(history) : [];
        records.push({
          id: `record-${Date.now()}`,
          resultCode: result.result_code,
          timestamp: Date.now(),
          imageUrl: result.imageFile,
        });
        localStorage.setItem('tongue_history', JSON.stringify(records));
      } catch (error) {
        console.error('Failed to save to localStorage:', error);
      }
      
      setAutoSaved(true);
      router.push('/trends');
      return;
    }

    setSaving(true);
    try {
      // 上傳圖片到 Supabase Storage
      const imageBlob = await (await fetch(result.imageFile)).blob();
      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { data: uploadData, error: uploadError } = await supabase.storage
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
          result_code: result.result_code,
        });

      if (dbError) throw dbError;

      setAutoSaved(true);
      // 儲存成功後導向健康日誌頁面
      router.push('/trends');
    } catch (error) {
      console.error('Save error:', error);
      alert(isZh ? '儲存失敗，請重試' : 'Save failed, please try again');
      setSaving(false);
    }
  };

  const handleTestAgain = () => {
    router.push('/diagnosis');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="w-full p-4 flex items-center justify-between">
        <button
          onClick={() => router.push('/')}
          className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        {/* 只在訪客模式下顯示語言切換器 */}
        {isGuest && <LanguageSwitcher />}
        {/* 會員模式下保持對稱 */}
        {!isGuest && <div className="w-10"></div>}
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Image Preview - User's Photo and Reference Tongue Image */}
        <div className="bg-white rounded-lg shadow-lg p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* User's Photo */}
            <div className="text-center">
              <p className="text-sm text-text-secondary mb-2">{isZh ? '您的舌頭照片' : 'Your Tongue Photo'}</p>
              <div className="w-full max-w-xs mx-auto aspect-square">
                <img
                  src={result.imageFile}
                  alt={isZh ? '舌頭照片' : 'Tongue image'}
                  className="w-full h-full rounded-lg border-2 border-gray-200 object-cover"
                />
              </div>
            </div>
            
            {/* Reference Tongue Image */}
            <div className="text-center">
              <p className="text-sm text-text-secondary mb-2">{isZh ? '參考舌像' : 'Reference Tongue'}</p>
              <div className="w-full max-w-xs mx-auto aspect-square">
                <img
                  src={getTongueImage(result.result_code, tongueData.name)}
                  alt={displayName}
                  className="w-full h-full rounded-lg border-2 border-gray-200 object-cover"
                  onError={(e) => {
                    const imagePath = getTongueImage(result.result_code, tongueData.name);
                    console.error('Failed to load tongue image:', imagePath);
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Diagnosis Result */}
        <div className="bg-white rounded-lg shadow-lg p-6 space-y-4">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">{displayName}</h1>
            <p className="text-lg text-gray-600">{displayDesc}</p>
          </div>

          {/* Quote */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
            <p className="text-lg italic text-gray-800">{displayQuote}</p>
          </div>

          {/* Advice */}
          <div className="pt-4">
            <h2 className="text-xl font-semibold mb-2">
              {isZh ? '健康建議' : 'Health Advice'}
            </h2>
            <p className="text-gray-700">{displayAdvice}</p>
          </div>
        </div>

        {/* Food Recommendations */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">
            {isZh ? '推薦食物' : 'Recommended Foods'}
          </h2>
          <div className="space-y-4">
            {tongueData.foods.map((food, index) => {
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
              
              // 調試信息（開發環境）
              if (typeof window !== 'undefined') {
                console.log('Food Match:', {
                  current: foodName,
                  en: foodNameEn,
                  zh: foodNameZh,
                  found: foodImage || 'NOT FOUND'
                });
              }
              
              return (
                <div
                  key={index}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow bg-white flex items-center space-x-4"
                >
                  {/* 左側：圖片 */}
                  <div className="w-20 h-20 flex-shrink-0">
                    {foodImage ? (
                      <img
                        src={foodImage}
                        alt={foodName}
                        className="w-full h-full object-cover rounded-lg"
                        onError={(e) => {
                          console.error('Failed to load food image:', foodImage);
                          // 載入失敗時顯示一個預設的食物圖片（使用第一個食物圖片作為預設）
                          const defaultImage = '/assets/images/Foods/1. Lotus.png';
                          if ((e.target as HTMLImageElement).src !== defaultImage) {
                            (e.target as HTMLImageElement).src = defaultImage;
                          } else {
                            // 如果預設圖片也載入失敗，隱藏圖片
                            (e.target as HTMLImageElement).style.display = 'none';
                          }
                        }}
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center">
                        <span className="text-xs text-gray-400 text-center px-2">{foodName}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* 右側：名稱和功效 */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg text-primary-dark mb-1">
                      {foodName}
                    </h3>
                    <p className="text-sm text-text-secondary">
                      {isZh ? food.benefit.zh : food.benefit.en}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3 px-6 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <Save size={20} />
            <span>
              {saving 
                ? (isZh ? '儲存中...' : 'Saving...')
                : (isZh ? '儲存到歷史記錄' : 'Save to History')
              }
            </span>
          </button>
          
          <button
            onClick={handleTestAgain}
            className="flex-1 py-3 px-6 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
          >
            <RotateCcw size={20} />
            <span>{isZh ? '再次檢測' : 'Test Again'}</span>
          </button>
        </div>
      </main>
    </div>
  );
}

