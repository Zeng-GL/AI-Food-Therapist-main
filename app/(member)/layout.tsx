'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/use-auth-store';
import BottomNavigation from '@/components/BottomNavigation';

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isLoggedIn } = useAuthStore();
  
  useEffect(() => {
    // Check if user is logged in
    if (!isLoggedIn) {
      router.push('/');
    }
  }, [isLoggedIn, router]);
  
  // Don't render anything if not logged in (will redirect)
  if (!isLoggedIn) {
    return null;
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Content with bottom padding for navigation */}
      <main className="pb-20 min-h-screen">
        {children}
      </main>
      
      {/* Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
}
