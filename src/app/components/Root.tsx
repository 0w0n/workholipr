import { Outlet } from "react-router";
import { Toaster } from "sonner";
import { useEffect, useState } from "react";


export function Root() {
  const [기종, set기종] = useState<'mobile' | 'desktop'>('desktop');
  const [해상도, set해상도] = useState({ width: 0, height: 0 });

  useEffect(() => { 
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const isMobile = /android|iPad|iPhone|iPod/i.test(userAgent);

    const devicePixelRatio = window.devicePixelRatio || 1;
    const handleResize = () => { // 1. 현재 브라우저 창 크기를 기반으로 해상도를 설정하는 함수 정의
      const width = Math.round(window.innerWidth * devicePixelRatio);
      const height = Math.round(window.innerHeight * devicePixelRatio);
      
      set기종(width <= 768 || isMobile ? 'mobile' : 'desktop');
      set해상도({ width, height });
    }
    handleResize(); // 2. 컴포넌트 로드 시 최초 1회 실행

    window.addEventListener('resize', handleResize); // 3. 윈도우 리사이즈 이벤트 리스너 등록

    return () => { // 4. Clean-up: 이벤트 리스너 제거 (중요!)
      window.removeEventListener('resize', handleResize);
    };
  }, []);


  return (
    <div className="bg-gray-100 min-h-screen flex items-center justify-center">
      {/* Mobile Shell Container */}
      <div className="w-full max-w-md h-[100dvh] sm:h-[850px] bg-white sm:rounded-[40px] sm:shadow-2xl sm:overflow-hidden relative flex flex-col">
        <Outlet />
        <Toaster position="top-center" />
      </div>
    </div>
  )
}

// useEffect 실행
//   → navigator.userAgent 파싱 → 모바일 여부 판단
//   → screen.width × devicePixelRatio → 실제 해상도 계산
//   → useState로 저장
//   → 저장된 값에 따라 컨테이너 크기/스타일 조건부 적용

