import React, { useState, useEffect } from 'react'; // 🌟 useEffect 추가
import { useNavigate } from 'react-router';
import { supabase } from '../../supabase'; // 🌟 Supabase 클라이언트 import (상대 경로 확인 필요)
import propertyExteriorImage from '../../assets/property-exterior.jpg';
import propertyBedroomImage from '../../assets/property-bedroom.jpg';
import {
  ChevronLeft,
  Heart,
  Share2,
  Star,
  MapPin, // 위치 아이콘
  Wifi,  // 와이파이 
  BedDouble, // 2인용 매트리스 
  Luggage, // 짐 보관
  Bath, // 샤워시설
  Utensils, // 식사(요청 시)
  AirVent, // 에어컨
  Heater, // 난방 
  WashingMachine, // 세탁기
  Calendar,
  Users,
  Bell,
  Pin,
  ChevronRight,
  Train, // 지하철역 표시용 아이콘
  Navigation,
  X, // 닫기 버튼용 아이콘
} from 'lucide-react';

const HOTEL_IMAGES = [
  propertyExteriorImage,
  propertyBedroomImage,
  "https://images.unsplash.com/photo-1777474319759-4aa29363aeda?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGJhdGhyb29tfGVufDF8fHx8MTc3ODIzNzA2NXww&ixlib=rb-4.1.0&q=80&w=1080"
];

// 리뷰 매핑을 위해 각 편의시설에 고유 id 추가
const AMENITIES = [
  { id: 'luggage', icon: Luggage, label: 'Luggage Storage', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { id: 'shower',  icon: Bath, label: 'Shower', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { id: 'bed',     icon: BedDouble, label: 'Double Mattress', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { id: 'wifi',    icon: Wifi, label: 'Free Wifi', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { id: 'meals',   icon: Utensils, label: 'Meals on Request', color: 'bg-slate-100 text-slate-600 hover:bg-slate-200' },
  { id: 'washing', icon: WashingMachine, label: 'Washing Machine', color: 'bg-slate-100 text-slate-600 hover:bg-slate-200' },
  { id: 'ac',      icon: AirVent, label: 'AC', color: 'bg-cyan-50 text-cyan-500 hover:bg-cyan-100' },
  { id: 'heater',  icon: Heater, label: 'Heating', color: 'bg-orange-50 text-orange-500 hover:bg-orange-100' },
];

const PROPERTY_LOCATION = '35.619353,139.557699';

type RouteId = 'mukogaoka-yuen' | 'noborito';

const TRANSIT_ROUTES: Record<RouteId, { origin: string; label: string }> = {
  'mukogaoka-yuen': {
    origin: '35.617617,139.564640',
    label: 'Mukogaoka-yuen Station',
  },
  noborito: {
    origin: '35.620765,139.570124',
    label: 'Noborito Station',
  },
};

// 🌟 정의된 Notice 인터페이스 (선택 사항, 자바스크립트 환경이어도 무방)
interface NoticeType {
  id: number;
  title: string;
  content: string;
  category: string;
  is_pinned: boolean;
  created_at: string;
}

const maskGuestName = (name?: string) => {
  const normalizedName = name?.trim() || '게스트';
  const characters = Array.from(normalizedName);

  if (characters.length === 1) return '*';
  if (characters.length === 2) return `${characters[0]}*`;

  return `${characters[0]}${'*'.repeat(characters.length - 2)}${characters[characters.length - 1]}`;
};

export function PropertyDetail() {
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  
  // 실제 공지사항 데이터를 담을 상태 변수 추가
  const [notices, setNotices] = useState<NoticeType[]>([]);

  // 페이지네이션 상태
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 3; // 한 페이지당 3개씩 표시

  // 실제 리뷰 데이터를 담을 상태 변수 추가
  const [reviews, setReviews] = useState<any[]>([]);
  const [averageRating, setAverageRating] = useState(0.0);
  const [totalReviews, setTotalReviews] = useState(0);

  // Supabase에서 공지사항을 상단 고정 및 최신순으로 가져오는 함수
  const fetchNotices = async () => {
    const { data, error } = await supabase
      .from('Notice')
      .select('*')
      .order('is_pinned', { ascending: false }) // 중요 공지 우선
      .order('created_at', { ascending: false }) // 최신순 정렬
 
    if (error) {
      console.error('공지사항 불러오기 에러:', error);
    } else if (data) {
      setNotices(data);
    }
  };

  // Supabase에서 리뷰 데이터를 가져오고 평균 평점을 계산하는 함수
  const fetchReviews = async () => {
    const { data, error } = await supabase
      .from('Review')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('리뷰 불러오기 에러:', error);
      return;
    }

    if (data) {
      const bookingIds = [...new Set(data.map((review) => review.booking_id).filter(Boolean))];
      let enrichedReviews = data;

      if (bookingIds.length > 0) {
        const { data: reviewBookings, error: bookingError } = await supabase
          .from('bookings')
          .select('id, guest_name, user_id')
          .in('id', bookingIds);

        if (bookingError) {
          console.error('Failed to load review guest information:', bookingError);
        } else if (reviewBookings) {
          const userIds = [...new Set(reviewBookings.map((booking) => booking.user_id).filter(Boolean))];
          const stayCountByUser = new Map<string, number>();

          if (userIds.length > 0) {
            const { data: confirmedBookings, error: stayCountError } = await supabase
              .from('bookings')
              .select('user_id')
              .in('user_id', userIds)
              .eq('status', 'confirmed');

            if (stayCountError) {
              console.error('Failed to load guest stay counts:', stayCountError);
            } else {
              confirmedBookings?.forEach((booking) => {
                stayCountByUser.set(
                  booking.user_id,
                  (stayCountByUser.get(booking.user_id) || 0) + 1
                );
              });
            }
          }

          const bookingById = new Map(
            reviewBookings.map((booking) => [String(booking.id), booking])
          );
          enrichedReviews = data.map((review) => {
            const booking = bookingById.get(String(review.booking_id));
            return {
              ...review,
              guestName: booking?.guest_name?.trim() || undefined,
              stayCount: booking?.user_id ? stayCountByUser.get(booking.user_id) || 0 : 0,
            };
          });
        }
      }

      setReviews(enrichedReviews);
      setTotalReviews(data.length);
      
      if (data.length > 0) {
        const sum = data.reduce((acc, current) => acc + current.rating, 0);
        const avg = sum / data.length;
        setAverageRating(Number(avg.toFixed(1)));
      } else {
        setAverageRating(0.0);
      }
    }
  };

  // 화면이 처음 켜질 때 자동으로 불러오기
  useEffect(() => {
    fetchNotices();
    fetchReviews();
  }, []);

  // 현재 페이지에 해당하는 3개의 공지사항 계산
  const totalPages = Math.ceil(notices.length / ITEMS_PER_PAGE);
  const currentNotices = notices.slice(
    (currentPage - 1) * ITEMS_PER_PAGE, 
    currentPage * ITEMS_PER_PAGE
  );

  // 지도를 보여줄지 말지 결정하는 상태 변수 추가
  const [showMap, setShowMap] = useState(false);
  const [activeRoute, setActiveRoute] = useState<RouteId | null>(null);

  const mapUrl = activeRoute
    ? `https://maps.google.com/maps?saddr=${encodeURIComponent(
        TRANSIT_ROUTES[activeRoute].origin
      )}&daddr=${encodeURIComponent(PROPERTY_LOCATION)}&dirflg=w&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(
        `${PROPERTY_LOCATION} (Won's Guesthouse)`
      )}&t=&z=17&ie=UTF8&iwloc=&output=embed`;

  const toggleRoute = (routeId: RouteId) => {
    setActiveRoute((currentRoute) => currentRoute === routeId ? null : routeId);
  };

  const closeMap = () => {
    setShowMap(false);
    setActiveRoute(null);
  };

  return (
    <div className="flex-1 flex flex-col bg-gray-50 relative overflow-hidden sm:rounded-b-[40px]">
      {/* 내용 영역 (스크롤 가능) */}
      <div className="flex-1 overflow-y-auto scrollbar-hide pb-6">
        
        {/* Header & Image Gallery */}
        <div className="relative h-80 bg-white shrink-0"> {/* 미세 회색선 방지를 위해 bg-white로 수정 */}
          <img 
            src={HOTEL_IMAGES[activeImage]} 
            alt="Hotel" 
            className="w-full h-full object-cover transition-opacity duration-500"
          />
          
          {/* Top Navigation */}
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent pt-8 sm:pt-4">
            <button 
              onClick={() => navigate('/')}
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
            >
              <ChevronLeft size={24} />
            </button>
            <div className="flex gap-3">
              <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition">
                <Share2 size={20} />
              </button>
              <button 
                onClick={() => setIsLiked(!isLiked)}
                className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
              >
                <Heart size={20} className={isLiked ? "fill-red-500 text-red-500" : ""} />
              </button>
            </div>
          </div>

          {/* Thumbnail Selector */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-2">
            {HOTEL_IMAGES.map((_, idx) => (
              <button 
                key={idx}
                onClick={() => setActiveImage(idx)}
                className={`w-2 h-2 rounded-full transition-all ${activeImage === idx ? 'w-6 bg-white' : 'bg-white/50'}`}
              />
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="bg-white -mt-6 rounded-t-3xl relative px-6 pt-8 pb-12 min-h-[500px]"> {/* 하단 여백 채우기 위해 pb-12로 수정 */}
          {/* Title & Rating */}
          <div className="flex justify-between items-start mb-2">
            <h1 className="text-2xl font-bold text-gray-900 leading-tight w-3/4">
              Won's Guesthouse
            </h1>
            {/* 동적 평점 연동 */}
            <div className="flex items-center bg-blue-50 px-2 py-1 rounded-lg shrink-0">
              <Star size={16} className="text-blue-600 fill-blue-600 mr-1" />
              <span className="font-semibold text-blue-600 text-sm">
                {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
              </span>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center text-gray-500 mb-6 text-sm">
            <MapPin size={16} className="mr-1" />
            {/* 🌟 상세 지역명 반영 */}
            <span>Tama-ku, Kawasaki, Japan</span>
            <span className="mx-2">•</span>
            <span className="text-gray-600 font-medium">{`리뷰 ${totalReviews}개`}</span>
            <span className="mx-2">•</span>
            {/* 🌟 클릭 시 showMap을 true로 바꾸는 버튼으로 변경 */}
            <button 
              onClick={() => setShowMap(true)} 
              className="underline cursor-pointer text-blue-600 hover:text-blue-800 transition-colors"
            >
              View Map
            </button>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">About</h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              일본에서 워킹홀리데이 중인 한 청년의 일상 속으로 당신을 초대합니다.
              <button className="text-blue-600 font-medium ml-1">Read more</button>
            </p>
          </div>

          {/* Facilities */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Facilities</h2>
            {/* 🌟 기존 flex를 지우고 반응형 grid 레이아웃으로 변경 (기본 4열, 항목이 많으면 줄바꿈) */}
            <div className="grid grid-cols-4 gap-y-5 gap-x-2">
              {AMENITIES.map((amenity, idx) => (
                <div 
                  key={idx} 
                  className="flex flex-col items-center gap-2 group cursor-pointer"
                >
                  {/* 아이콘 배경 상자: 호버 시 약간 커지고 배경색이 짙어지는 효과 추가 */}
                  <div className={`w-12 h-12 ${amenity.color} rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-105`}>
                    <amenity.icon size={22} strokeWidth={1.8} />
                  </div>
        
                  {/* 텍스트 폰트 스타일 미세 조정 */}
                  <span className="text-[11px] font-medium text-gray-600 tracking-tight text-center">
                    {amenity.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Dynamic Review Highlights 교체 */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">Guest Reviews</h2>
            </div>

            {/* 평점 요약 대시보드 카드 */}
            {totalReviews > 0 && (
              <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 mb-4 flex items-center gap-5">
                <div className="text-center border-r border-gray-200 pr-5 shrink-0">
                  <p className="text-3xl font-extrabold text-gray-900">{averageRating.toFixed(1)}</p>
                  <p className="text-[10px] text-gray-400 mt-1 font-medium">전체 평점</p>
                </div>
                <div className="min-w-0">
                  <div className="flex gap-0.5 text-yellow-400 mb-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star 
                        key={s} 
                        size={14} 
                        className={s <= Math.round(averageRating) ? "fill-yellow-400 text-yellow-400" : "text-gray-200 fill-gray-200"} 
                      />
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 leading-snug truncate">
                    방문객들이 직접 남긴 소중한 숙박 후기입니다.
                  </p>
                </div>
              </div>
            )}

            {/* 실제 리뷰 개별 리스트 */}
            <div className="space-y-3">
              {reviews.map((review) => (
                <div key={review.id} className="border border-gray-100 bg-white rounded-2xl p-4 shadow-sm space-y-2.5">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex gap-0.5 text-yellow-400 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star 
                            key={s} 
                            size={12} 
                            className={s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-100 fill-gray-100"} 
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-medium text-gray-500 truncate">
                        {maskGuestName(review.guestName)} · 총 {review.stayCount || 0}회 숙박
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-400">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                    {review.content}
                  </p>

                  {/* 좋았던 시설 태그 연동 */}
                  {review.highlighted_amenities && review.highlighted_amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {review.highlighted_amenities.map((itemId: string) => {
                        const amenity = AMENITIES.find(a => a.id === itemId);
                        if (!amenity) return null;
                        return (
                          <span key={itemId} className="inline-flex items-center gap-1 text-[10px] font-semibold bg-blue-50/60 text-blue-600 px-2 py-0.5 rounded-full">
                            <amenity.icon size={10} strokeWidth={2} />
                            {amenity.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {reviews.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                  아직 작성된 리뷰가 없습니다.
                </p>
              )}
            </div>
          </div>

          {/* Notices */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Bell size={18} className="text-blue-600" />
              <h2 className="text-lg font-bold text-gray-900">Notices</h2>
            </div>
            
            <div className="space-y-2">
              {/* 🌟 4개씩 잘린 데이터(currentNotices)를 매핑하고, 클릭 시 지정된 라우터로 이동 */}
              {currentNotices.map((notice) => (
                <button
                  key={notice.id}
                  onClick={() => navigate(`/notice/${notice.id}`)}
                  className="w-full flex items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-left hover:bg-blue-50 hover:border-blue-100 transition-all active:scale-95"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {notice.is_pinned && <Pin size={13} className="text-blue-500 fill-blue-500 shrink-0" />}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{notice.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(notice.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-gray-400 shrink-0 ml-2" />
                </button>
              ))}

              {notices.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">등록된 공지사항이 없습니다.</p>
              )}
            </div>

            {/* 🌟 페이지네이션 컨트롤러 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-5">
                <button
                  onClick={() => setCurrentPage(prev => prev - 1)}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-full text-gray-400 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="text-xs font-semibold text-gray-500">
                  <span className="text-blue-600">{currentPage}</span> / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-full text-gray-400 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 하단 고정 버튼 바 */}
      <div className="bg-white border-t border-gray-100 px-4 py-4 flex items-center gap-3 z-10 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] shrink-0 w-full sm:rounded-b-[40px]">
        <button
          onClick={() => navigate('/mybookings')}
          className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3.5 rounded-2xl transition-all active:scale-95 text-sm"
        >
          내 예약 확인하기
        </button>
        <button
          onClick={() => navigate('/booking')}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 text-sm"
        >
          날짜 선택
        </button>
      </div>

        {/* 지도 모달 팝업 영역 */}
        {showMap && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-black/60 backdrop-blur-sm transition-opacity sm:rounded-b-[40px]">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden relative shadow-2xl animate-in fade-in zoom-in duration-200">
              
              {/* 팝업 헤더 */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h3 className="text-lg font-bold text-gray-900">Location</h3>
                <button 
                  onClick={closeMap}
                  aria-label="Close map"
                  className="p-2 -mr-2 rounded-full hover:bg-gray-100 text-gray-500 transition active:scale-95"
                >
                  <X size={20} />
                </button>
              </div>
              
            {/* 구글 맵 iframe 삽입 */}
            <div className="w-full h-[350px] bg-gray-100 relative">
              {/* 🌟 q= 뒤에 위도,경도 좌표를 직접 넣고 뒤에 주소 텍스트를 붙여주면 핀이 무조건 강제로 꽂힙니다 */}
              <iframe 
                src={mapUrl}
                title={activeRoute ? `${TRANSIT_ROUTES[activeRoute].label} walking route` : "Won's Guesthouse location"}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0"
              ></iframe>
            </div>
            
            {/* 하단 주소 표시 */}
            <div className="px-4 pt-4 pb-3 bg-gray-50">
              <p className="text-sm font-medium text-gray-700 flex items-start gap-2">
                <MapPin size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <span className="leading-snug">
                  〒214-0014 <br />
                  Kanagawa, Kawasaki, Tama Ward, Noborito, 522-2 <br />
                  スカイコート向ヶ丘遊園
                </span>
              </p>
            </div>

            {/* 🌟 View Map 모달/창 전용 최적화된 주변 대중교통 섹션 */}
        <div className="border-t border-gray-100 px-4 pt-3 pb-4">
          <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-1.5">
            <Train size={18} className="text-gray-700" />
            주변 대중교통 및 경로
          </h3>
          
          <div className="space-y-2">
            {/* 🚉 역 1 (오다큐선 - 무코가오카유엔역 OH19) */}
            <div className="flex items-center justify-between p-2.5 bg-gray-50/80 hover:bg-gray-100/70 rounded-2xl border border-gray-100 transition-all">
              <div className="flex items-center gap-3 min-w-0">
                {/* 오다큐 뱃지 */}
                <div className="flex flex-col items-center justify-center w-9 h-9 rounded-[8px] border-[1.5px] border-[#0077c8] overflow-hidden shrink-0 shadow-sm bg-white">
                  <span className="text-[9px] font-black text-[#0077c8] leading-none pt-[2px] pb-[1px] w-full text-center tracking-tighter">OH</span>
                  <span className="text-[12px] font-bold text-white bg-[#0077c8] w-full flex-1 flex items-center justify-center leading-none">19</span>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">무코가오카유엔역</p>
                  <p className="text-[10px] text-gray-500 truncate">오다큐 오다와라선</p>
                </div>
              </div>
              
              {/* 오른쪽 영역: 도보시간 + 거리 + 경로 표시 버튼 */}
              <div className="flex items-center gap-2.5 shrink-0 pl-2">
                <div className="text-right">
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                    도보 10분
                  </span>
                  <span className="text-[9px] font-medium text-gray-400 block mt-0.5">
                    800m
                  </span>
                </div>
                
                <button
                  type="button"
                  onClick={() => toggleRoute('mukogaoka-yuen')}
                  aria-pressed={activeRoute === 'mukogaoka-yuen'}
                  className={`flex items-center gap-1 text-[11px] font-bold border px-2.5 py-1.5 rounded-xl transition-all shadow-sm active:scale-95 ${
                    activeRoute === 'mukogaoka-yuen'
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-600'
                  }`}
                >
                  <Navigation size={12} className={activeRoute === 'mukogaoka-yuen' ? 'text-white' : 'text-blue-500'} />
                  <span>경로</span>
                </button>
              </div>
            </div>

            {/* 🚉 역 2 (오다큐선/JR선 - 노보리토역 OH18 / JN14) */}
            <div className="flex items-center justify-between p-2.5 bg-gray-50/80 hover:bg-gray-100/70 rounded-2xl border border-gray-100 transition-all">
              <div className="flex items-center gap-3 min-w-0">
                {/* 다중 노선 뱃지 */}
                <div className="flex items-center gap-1 shrink-0">
                  <div className="flex flex-col items-center justify-center w-9 h-9 rounded-[8px] border-[1.5px] border-[#0077c8] overflow-hidden shadow-sm bg-white">
                    <span className="text-[9px] font-black text-[#0077c8] leading-none pt-[2px] pb-[1px] w-full text-center tracking-tighter">OH</span>
                    <span className="text-[12px] font-bold text-white bg-[#0077c8] w-full flex-1 flex items-center justify-center leading-none">18</span>
                  </div>
                  <div className="flex flex-col items-center justify-center w-9 h-9 rounded-[8px] border-[1.5px] border-[#FFC20E] overflow-hidden shadow-sm bg-white">
                    <span className="text-[9px] font-black text-[#FFC20E] leading-none pt-[2px] pb-[1px] w-full text-center tracking-tighter">JN</span>
                    <span className="text-[12px] font-bold text-gray-900 bg-[#FFC20E] w-full flex-1 flex items-center justify-center leading-none">14</span>
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-900 truncate">노보리토역</p>
                  <p className="text-[10px] text-gray-500 truncate">오다큐선 · JR 난부선</p>
                </div>
              </div>
              
              {/* 오른쪽 영역: 도보시간 + 거리 + 경로 표시 버튼 */}
              <div className="flex items-center gap-2.5 shrink-0 pl-2">
                <div className="text-right">
                  <span className="text-[10px] font-bold text-gray-600 bg-gray-200/70 px-1.5 py-0.5 rounded">
                    도보 18분
                  </span>
                  <span className="text-[9px] font-medium text-gray-400 block mt-0.5">
                    1.3km
                  </span>
                </div>
                
                <button
                  type="button"
                  onClick={() => toggleRoute('noborito')}
                  aria-pressed={activeRoute === 'noborito'}
                  className={`flex items-center gap-1 text-[11px] font-bold border px-2.5 py-1.5 rounded-xl transition-all shadow-sm active:scale-95 ${
                    activeRoute === 'noborito'
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:text-blue-600'
                  }`}
                >
                  <Navigation size={12} className={activeRoute === 'noborito' ? 'text-white' : 'text-blue-500'} />
                  <span>경로</span>
                </button>
              </div>
            </div>
          </div>
        </div>
              
            </div>
          </div>
        )}

    </div>
  );
}
