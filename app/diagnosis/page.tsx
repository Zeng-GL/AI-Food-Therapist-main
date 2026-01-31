'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DisclaimerModal from '@/components/DisclaimerModal';
import CameraCapture from '@/components/CameraCapture';
import { useLanguageStore } from '@/store/use-language-store';
import { useAuthStore } from '@/store/use-auth-store';
import { analyzeTongue } from '@/lib/api';

type Step = 'disclaimer' | 'camera' | 'analyzing';

export default function DiagnosisPage() {
  const router = useRouter();
  const { language } = useLanguageStore();
  const { isLoggedIn } = useAuthStore();
  const [step, setStep] = useState<Step>('disclaimer');
  const [analysisStep, setAnalysisStep] = useState<string>('');
  const isZh = language === 'zh';

  // 檢查已登入用戶是否已經同意過免責聲明
  useEffect(() => {
    if (isLoggedIn) {
      const hasAgreed = localStorage.getItem('disclaimer_agreed');
      if (hasAgreed === 'true') {
        // 已登入且已同意過，直接跳過免責聲明
        setStep('camera');
      }
    }
  }, [isLoggedIn]);

  const handleDisclaimerAgree = () => {
    // 如果是已登入用戶，記錄同意狀態
    if (isLoggedIn) {
      localStorage.setItem('disclaimer_agreed', 'true');
    }
    setStep('camera');
  };

  const handleCapture = async (file: File) => {
    setStep('analyzing');
    
    // 顯示分析步驟
    const steps = isZh 
      ? ['正在壓縮圖片...', '發送給 AI...', '分析中...']
      : ['Compressing Image...', 'Sending to AI...', 'Analyzing...'];
    
    for (let i = 0; i < steps.length; i++) {
      setAnalysisStep(steps[i]);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    try {
      const result = await analyzeTongue(file);
      
      // 將結果儲存到 sessionStorage，然後導航到結果頁
      sessionStorage.setItem('diagnosis_result', JSON.stringify({
        result_code: result.result_code,
        confidence: result.confidence,
        imageFile: await fileToBase64(file),
      }));
      
      router.push('/result');
    } catch (error) {
      console.error('Analysis error:', error);
      alert(isZh ? '分析失敗，請重試' : 'Analysis failed, please try again');
      setStep('camera');
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="min-h-screen bg-gray-900">
      {step === 'disclaimer' && (
        <DisclaimerModal
          isOpen={true}
          onClose={() => router.push('/')}
          onAgree={handleDisclaimerAgree}
        />
      )}

      {step === 'camera' && (
        <CameraCapture
          onCapture={handleCapture}
          onClose={() => router.push('/')}
        />
      )}

      {step === 'analyzing' && (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
          <div className="text-center space-y-6">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xl font-semibold">{analysisStep || (isZh ? '處理中...' : 'Processing...')}</p>
          </div>
        </div>
      )}
    </div>
  );
}

