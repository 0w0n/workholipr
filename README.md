
  # Design Booking System

  This is a code bundle for Design Booking System. The original project is available at https://www.figma.com/design/aziFS3UoPVZl4KrBZGvnlC/Design-Booking-System.

  ## Running the code

  Run `pnpm i` to install the dependencies.

  Run `pnpm run dev` to start the development server.
  
 # 기능 코드 작성 위치
화면별 로직은 각 컴포넌트 파일에 직접 작성합니다.

-작업	파일
로그인 인증 로직	src/app/components/Login.tsx
숙소 데이터 불러오기	src/app/components/PropertyDetail.tsx
예약 처리 로직	src/app/components/Booking.tsx
페이지 간 공유 상태 (로그인 여부 등)	src/app/components/Root.tsx 또는 별도 Context 파일
새 페이지 추가	src/app/components/에 tsx 파일 생성 → routes.tsx에 경로 등록
디자인 수정 위치
작업	파일
색상, 폰트, 간격 등 전역 테마	src/styles/theme.css
전역 기본 스타일	src/styles/globals.css
폰트 import	src/styles/fonts.css
각 화면 레이아웃/스타일	해당 컴포넌트 파일의 Tailwind 클래스
요약
기능  → src/app/components/해당화면.tsx
테마  → src/styles/theme.css
새 화면 추가 → components/새파일.tsx + routes.tsx
컴포넌트 안에서 기능과 디자인이 함께 존재하는 구조라서, 대부분의 작업은 src/app/components/ 안의 파일들을 수정하는 것으로 해결됩니다.