import React, { useState, useEffect } from 'react'; // 🌟 useEffect 추가
import { useNavigate } from 'react-router';
import { supabase } from '../../supabase'; // 🌟 Supabase 클라이언트 import (상대 경로 확인 필요)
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
} from 'lucide-react';

const HOTEL_IMAGES = [
  "https://images.unsplash.com/photo-1769428003672-296f923d19b2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGV4dGVyaW9yJTIwcG9vbHxlbnwxfHx8fDE3NzgyMzcwNjV8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1777170191230-3f357b815483?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGJlZHJvb218ZW58MXx8fHwxNzc4MjM3MDY1fDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1777474319759-4aa29363aeda?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGJhdGhyb29tfGVufDF8fHx8MTc3ODIzNzA2NXww&ixlib=rb-4.1.0&q=80&w=1080"
];

const AMENITIES = [ // 편의시설 아이콘 & 설명
  // 🏠 주 (住) - 메인 테마 블루 (가장 기본이 되는 숙박 컨디션)
  { icon: Luggage, label: 'Luggage Storage', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { icon: Bath, label: 'Shower', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { icon: BedDouble, label: 'Double Mattress', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { icon: Wifi, label: 'Free Wifi', color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },

  // 🍳 식 (食) & 🧺 의 (衣) - 무채색 (메인 컬러를 방해하지 않는 모던한 쿨그레이)
  { icon: Utensils, label: 'Meals on Request', color: 'bg-slate-100 text-slate-600 hover:bg-slate-200' },
  { icon: WashingMachine, label: 'Washing Machine', color: 'bg-slate-100 text-slate-600 hover:bg-slate-200' },

  // ❄️ 냉방 - 블루 톤의 연장선에 있는 시원한 청록빛 (Cyan/Sky)
  { icon: AirVent, label: 'AC', color: 'bg-cyan-50 text-cyan-500 hover:bg-cyan-100' },

  // 🔥 난방 - 강렬한 레드를 뺀, 은은하고 따뜻한 온돌 느낌의 코랄/웜톤
  { icon: Heater, label: 'Heating', color: 'bg-orange-50 text-orange-500 hover:bg-orange-100' },
];

// 🌟 정의된 Notice 인터페이스 (선택 사항, 자바스크립트 환경이어도 무방)
interface NoticeType {
  id: number;
  title: string;
  content: string;
  category: string;
  is_pinned: boolean;
  created_at: string;
}

export function PropertyDetail() {
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  
  // 🌟 실제 공지사항 데이터를 담을 상태 변수 추가
  const [notices, setNotices] = useState<NoticeType[]>([]);

  // 🌟 페이지네이션 상태
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 3; // 한 페이지당 3개씩 표시

  // 🌟 Supabase에서 공지사항을 상단 고정 및 최신순으로 가져오는 함수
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

  // 🌟 화면이 처음 켜질 때 자동으로 불러오기
  useEffect(() => {
    fetchNotices();
  }, []);

  // 🌟 현재 페이지에 해당하는 3개의 공지사항 계산
  const totalPages = Math.ceil(notices.length / ITEMS_PER_PAGE);
  const currentNotices = notices.slice(
    (currentPage - 1) * ITEMS_PER_PAGE, 
    currentPage * ITEMS_PER_PAGE
  );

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
            <div className="flex items-center bg-blue-50 px-2 py-1 rounded-lg">
              <Star size={16} className="text-blue-600 fill-blue-600 mr-1" />
              <span className="font-semibold text-blue-600 text-sm">4.9</span>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center text-gray-500 mb-6 text-sm">
            <MapPin size={16} className="mr-1" />
            <span>Kanagawa, Japan</span>
            <span className="mx-2">•</span>
            <span className="underline cursor-pointer text-blue-600">View Map</span>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">About</h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              Experience ultimate relaxation at The Emerald Luxury Resort. Featuring private pools, spa services, and breathtaking ocean views. Perfect for your tropical getaway.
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
          
          {/* Review Highlights */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Reviews</h2>
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-gray-300 rounded-full overflow-hidden">
                  <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9maWxlfGVufDF8fHx8MTc3ODIzOTkwM3ww&ixlib=rb-4.1.0&q=80&w=150" alt="User" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Sarah M.</p>
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(i => <Star key={i} size={10} className="text-yellow-400 fill-yellow-400" />)}
                  </div>
                </div>
              </div>
              <p className="text-gray-600 text-xs italic">"Absolutely wonderful stay! The pool area is breathtaking and the staff was incredibly accommodating."</p>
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

    </div>
  );
}