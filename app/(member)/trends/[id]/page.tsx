'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useLanguageStore } from '@/store/use-language-store';
import { getTongueData, TongueType } from '@/lib/tongue-data';
import { getTongueImage, getFoodImage } from '@/lib/image-mapping';

interface HistoryRecord {
  id: string;
  resultCode: TongueType;
  timestamp: number;
  imageUrl?: string;
}

export default function TrendsDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { language } = useLanguageStore();
  const [record, setRecord] = useState<HistoryRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const isZh = language === 'zh';

  useEffect(() => {
    loadRecord();
  }, [params.id]);

  const loadRecord = () => {
    try {
      const historyStr = localStorage.getItem('tongue_history');
      if (!historyStr) {
        router.push('/trends');
        return;
      }

      const records: HistoryRecord[] = JSON.parse(historyStr);
      const found = records.find(r => r.id === params.id);

      if (found) {
        setRecord(found);
      } else {
        alert(isZh ? '找不到記錄' : 'Record not found');
        router.push('/trends');
      }
    } catch (error) {
      console.error('Error loading record:', error);
      router.push('/trends');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>{isZh ? '載入中...' : 'Loading...'}</p>
        </div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>{isZh ? '找不到記錄' : 'Record not found'}</p>
      </div>
    );
  }

  const tongueData = getTongueData(record.resultCode);
  const displayName = isZh ? tongueData.name.zh : tongueData.name.en;
  const displayQuote = isZh ? tongueData.quote.zh : tongueData.quote.en;
  const displayDesc = isZh ? tongueData.desc.zh : tongueData.desc.en;
  const displayAdvice = isZh ? tongueData.advice.zh : tongueData.advice.en;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 pb-20">
      {/* Header */}
      <header className="w-full p-4 flex items-center">
        <button
          onClick={() => router.push('/trends')}
          className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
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
                  src={record.imageUrl || getTongueImage(record.resultCode, tongueData.name)}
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
                  src={getTongueImage(record.resultCode, tongueData.name)}
                  alt={displayName}
                  className="w-full h-full rounded-lg border-2 border-gray-200 object-cover"
                  onError={(e) => {
                    const imagePath = getTongueImage(record.resultCode, tongueData.name);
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
      </main>
    </div>
  );
}
