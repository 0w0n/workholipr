import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ChevronLeft,
  Heart,
  Share2,
  Star,
  MapPin,
  Wifi,
  Coffee,
  Waves,
  Wind,
  Calendar,
  Users,
  Bell,
  Pin,
  ChevronRight,
} from 'lucide-react';
import { MOCK_NOTICES } from '../data/notices';

const HOTEL_IMAGES = [
  "https://images.unsplash.com/photo-1769428003672-296f923d19b2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGV4dGVyaW9yJTIwcG9vbHxlbnwxfHx8fDE3NzgyMzcwNjV8MA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1777170191230-3f357b815483?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGJlZHJvb218ZW58MXx8fHwxNzc4MjM3MDY1fDA&ixlib=rb-4.1.0&q=80&w=1080",
  "https://images.unsplash.com/photo-1777474319759-4aa29363aeda?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGJhdGhyb29tfGVufDF8fHx8MTc3ODIzNzA2NXww&ixlib=rb-4.1.0&q=80&w=1080"
];

const AMENITIES = [
  { icon: Wifi, label: 'Free Wifi' },
  { icon: Waves, label: 'Pool' },
  { icon: Coffee, label: 'Breakfast' },
  { icon: Wind, label: 'AC' },
];

export function PropertyDetail() {
  const navigate = useNavigate();
  const [activeImage, setActiveImage] = useState(0);
  const [isLiked, setIsLiked] = useState(false);

  return (
    // 🌟 수정 포인트 1: 최상위 컨테이너는 flex-col로 세로로 쌓고, 자체 스크롤을 막습니다(overflow-hidden)
    <div className="flex-1 flex flex-col bg-gray-50 relative overflow-hidden sm:rounded-b-[40px]">
      
      {/* 🌟 수정 포인트 2: 내용 영역을 따로 묶어서 이곳에만 스크롤(overflow-y-auto)을 줍니다 */}
      <div className="flex-1 overflow-y-auto scrollbar-hide pb-6">
        
        {/* Header & Image Gallery */}
        <div className="relative h-80 bg-gray-200 shrink-0">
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
        <div className="bg-white -mt-6 rounded-t-3xl relative px-6 pt-8 pb-4 min-h-[500px]">
          {/* Title & Rating */}
          <div className="flex justify-between items-start mb-2">
            <h1 className="text-2xl font-bold text-gray-900 leading-tight w-3/4">
              The Emerald Luxury Resort & Spa
            </h1>
            <div className="flex items-center bg-blue-50 px-2 py-1 rounded-lg">
              <Star size={16} className="text-blue-600 fill-blue-600 mr-1" />
              <span className="font-semibold text-blue-600 text-sm">4.9</span>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center text-gray-500 mb-6 text-sm">
            <MapPin size={16} className="mr-1" />
            <span>Bali, Indonesia</span>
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
            <div className="flex justify-between">
              {AMENITIES.map((amenity, idx) => (
                <div key={idx} className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                    <amenity.icon size={24} strokeWidth={1.5} />
                  </div>
                  <span className="text-xs font-medium text-gray-600">{amenity.label}</span>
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
              {MOCK_NOTICES.map((notice) => (
                <button
                  key={notice.id}
                  onClick={() => navigate(`/notice/${notice.id}`)}
                  className="w-full flex items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-left hover:bg-blue-50 hover:border-blue-100 transition-all active:scale-95"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {notice.isPinned && <Pin size={13} className="text-blue-500 fill-blue-500 shrink-0" />}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{notice.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{notice.date}</p>
                    </div>
                  </div>
                  <ChevronRight size={13} className="text-gray-400 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 🌟 수정 포인트 3: 스크롤 영역 밖으로 버튼 바를 꺼냈습니다. 공간을 무조건 차지하도록 shrink-0 부여 */}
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
