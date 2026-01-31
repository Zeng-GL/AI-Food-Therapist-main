'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calendar } from 'lucide-react';
import { useLanguageStore } from '@/store/use-language-store';
import { useAuthStore } from '@/store/use-auth-store';
import { getTongueData, TongueType } from '@/lib/tongue-data';
import { getTongueImage } from '@/lib/image-mapping';
import { format } from 'date-fns';
import { zhTW, enUS } from 'date-fns/locale';

interface HistoryItem {
  id: string;
  resultCode: TongueType;
  timestamp: number;
  imageUrl?: string;
}

// 轉換為統一的顯示格式
interface DisplayItem {
  id: string;
  image_url: string;
  result_code: TongueType;
  created_at: string;
}

// Mock data for preview
const MOCK_DATA: DisplayItem[] = [
  {
    id: 'mock-1',
    image_url: getTongueImage('red', { en: 'Red Tongue', zh: '舌紅' }),
    result_code: 'red',
    created_at: '2026-01-17T10:30:00Z',
  },
  {
    id: 'mock-2',
    image_url: getTongueImage('pale', { en: 'Pale Tongue', zh: '舌淡白' }),
    result_code: 'pale',
    created_at: '2026-01-15T14:20:00Z',
  },
  {
    id: 'mock-3',
    image_url: getTongueImage('white_thick', { en: 'Thick White Coating', zh: '舌苔白厚' }),
    result_code: 'white_thick',
    created_at: '2026-01-10T09:15:00Z',
  },
  {
    id: 'mock-4',
    image_url: getTongueImage('yellow_thick', { en: 'Thick Yellow Coating', zh: '舌苔黃厚' }),
    result_code: 'yellow_thick',
    created_at: '2025-12-28T16:45:00Z',
  },
  {
    id: 'mock-5',
    image_url: getTongueImage('cracked', { en: 'Cracked Tongue', zh: '舌有裂紋' }),
    result_code: 'cracked',
    created_at: '2025-12-20T11:00:00Z',
  },
];

// Group history items by month
interface GroupedHistory {
  [key: string]: DisplayItem[];
}

export default function TrendsPage() {
  const router = useRouter();
  const { language } = useLanguageStore();
  const { isLoggedIn } = useAuthStore();
  const [history, setHistory] = useState<DisplayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState<'normal' | 'empty' | 'mock'>('normal');
  const isZh = language === 'zh';

  useEffect(() => {
    loadLocalHistory();
  }, []);

  const loadLocalHistory = () => {
    try {
      const historyStr = localStorage.getItem('tongue_history');
      if (!historyStr) {
        setHistory([]);
        setLoading(false);
        return;
      }

      const records: HistoryItem[] = JSON.parse(historyStr);
      
      // 轉換為顯示格式
      const displayItems: DisplayItem[] = records.map(record => ({
        id: record.id,
        image_url: record.imageUrl || getTongueImage(record.resultCode, getTongueData(record.resultCode).name),
        result_code: record.resultCode,
        created_at: new Date(record.timestamp).toISOString(),
      }));

      setHistory(displayItems);
    } catch (error) {
      console.error('Error loading history:', error);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const getDisplayHistory = (): DisplayItem[] => {
    if (previewMode === 'empty') {
      // 空白狀態：完全不顯示任何記錄
      return [];
    }
    if (previewMode === 'mock') {
      // 預覽範例：用戶真實記錄 + 5個假資料（用戶記錄在最前面）
      return [...history, ...MOCK_DATA];
    }
    // 正常模式：只顯示用戶真實記錄
    return history;
  };

  const groupByMonth = (items: DisplayItem[]): GroupedHistory => {
    const grouped: GroupedHistory = {};
    
    items.forEach((item) => {
      const date = new Date(item.created_at);
      const monthKey = format(date, 'yyyy-MM');
      
      if (!grouped[monthKey]) {
        grouped[monthKey] = [];
      }
      grouped[monthKey].push(item);
    });

    return grouped;
  };

  const handleCardClick = (item: DisplayItem) => {
    if (previewMode === 'mock') {
      // 檢查是否為假資料
      const isMockData = MOCK_DATA.some(mock => mock.id === item.id);
      if (isMockData) {
        alert(isZh ? '這是示例資料，實際使用時會跳轉到詳細頁面' : 'This is sample data. In real usage, it will navigate to detail page.');
        return;
      }
    }
    // 真實資料，跳轉到詳細頁面
    router.push(`/trends/${item.id}`);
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

  const displayHistory = getDisplayHistory();
  const groupedHistory = groupByMonth(displayHistory);
  const monthKeys = Object.keys(groupedHistory).sort().reverse();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 pb-20">
      {/* Header */}
      <header className="w-full p-4 flex items-center justify-center bg-white shadow-sm">
        <h1 className="text-xl font-bold">
          {isZh ? '健康日誌' : 'Health Journal'}
        </h1>
      </header>

      {/* Preview Mode Toggle */}
      <div className="max-w-4xl mx-auto px-4 py-4">
        <div className="flex gap-2 text-sm">
          <button
            onClick={() => setPreviewMode('normal')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              previewMode === 'normal'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {isZh ? '正常模式' : 'Normal Mode'}
          </button>
          <button
            onClick={() => setPreviewMode('empty')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              previewMode === 'empty'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {isZh ? '空白狀態' : 'Empty State'}
          </button>
          <button
            onClick={() => setPreviewMode('mock')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              previewMode === 'mock'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {isZh ? '預覽範例' : 'Preview Sample'}
          </button>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 pb-8">
        {displayHistory.length === 0 ? (
          /* Empty State */
          <div className="text-center py-12 bg-white rounded-lg shadow-md">
            <Calendar size={64} className="mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 text-lg mb-2">
              {isZh ? '尚無檢測記錄' : 'No diagnosis records yet'}
            </p>
            <p className="text-gray-400 text-sm mb-6">
              {isZh ? '開始您的第一次舌診，建立您的健康檔案' : 'Start your first tongue diagnosis to build your health profile'}
            </p>
            <button
              onClick={() => router.push('/diagnosis')}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              {isZh ? '開始檢測' : 'Start Diagnosis'}
            </button>
          </div>
        ) : (
          /* Timeline View */
          <div className="space-y-8">
            {monthKeys.map((monthKey) => {
              const items = groupedHistory[monthKey];
              const monthDate = new Date(monthKey + '-01');
              const monthLabel = format(
                monthDate,
                isZh ? 'yyyy年MM月' : 'MMMM yyyy',
                { locale: isZh ? zhTW : enUS }
              );

              return (
                <div key={monthKey} className="space-y-4">
                  {/* Month Header */}
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-bold text-gray-800">{monthLabel}</h2>
                    <div className="flex-1 h-px bg-gray-300"></div>
                  </div>

                  {/* Photo Cards */}
                  <div className="space-y-3">
                    {items.map((item) => {
                      const tongueData = getTongueData(item.result_code);
                      const displayName = isZh ? tongueData.name.zh : tongueData.name.en;
                      const displayDesc = isZh ? tongueData.desc.zh : tongueData.desc.en;
                      const itemDate = new Date(item.created_at);

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleCardClick(item)}
                          className="w-full bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-4 flex items-center gap-4 text-left"
                        >
                          {/* Thumbnail */}
                          <div className="w-24 h-24 flex-shrink-0">
                            <img
                              src={item.image_url}
                              alt={displayName}
                              className="w-full h-full rounded-lg object-cover border-2 border-gray-200"
                            />
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <p className="text-sm text-gray-500">
                                  {format(itemDate, isZh ? 'MM月dd日' : 'MMM dd', {
                                    locale: isZh ? zhTW : enUS,
                                  })}
                                </p>
                                <p className="text-xs text-gray-400">
                                  {format(itemDate, 'HH:mm')}
                                </p>
                              </div>
                            </div>
                            
                            <h3 className="font-semibold text-gray-900 mb-1 truncate">
                              {displayName}
                            </h3>
                            
                            {/* Tag */}
                            <div className="inline-block">
                              <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium border border-blue-200">
                                #{displayDesc}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
