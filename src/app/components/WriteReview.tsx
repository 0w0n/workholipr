import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { supabase } from '../../supabase';
import { 
  ChevronLeft, Star, Send, Loader2, 
  Luggage, Utensils, Bath, BedDouble, Wifi, AirVent, Heater, WashingMachine 
} from 'lucide-react';
import { toast } from 'sonner';

// 🌟 PropertyDetail과 동일한 8개의 편의시설로 업데이트
const AMENITIES = [
  { id: 'luggage', icon: Luggage,        label: 'Luggage Storage' },
  { id: 'shower',  icon: Bath,           label: 'Shower' },
  { id: 'bed',     icon: BedDouble,      label: 'Double Mattress' },
  { id: 'wifi',    icon: Wifi,           label: 'Free Wifi' },
  { id: 'meals',   icon: Utensils,       label: 'Meals on Request' },
  { id: 'washing', icon: WashingMachine, label: 'Washing Machine' },
  { id: 'ac',      icon: AirVent,        label: 'AC' },
  { id: 'heater',  icon: Heater,         label: 'Heating' },
];

const RATING_LABELS: Record<number, string> = {
  1: '별로예요',
  2: '그저 그래요',
  3: '괜찮아요',
  4: '좋았어요',
  5: '최고예요!',
};

export function WriteReview() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [content, setContent] = useState('');
  
  // 🌟 실전용 상태: 예약 정보 저장 및 제출 중(로딩) 상태
  const [bookingInfo, setBookingInfo] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 🌟 페이지 진입 시, 해당 리뷰를 작성할 예약 정보를 DB에서 불러옵니다
  useEffect(() => {
    const fetchBooking = async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', id)
        .single();
        
      if (data) setBookingInfo(data);
    };
    if (id) fetchBooking();
  }, [id]);

  const toggleAmenity = (amenityId: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenityId)
        ? prev.filter((a) => a !== amenityId)
        : [...prev, amenityId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('별점을 선택해주세요.');
      return;
    }
    if (content.trim().length < 10) {
      toast.error('리뷰 내용을 10자 이상 작성해주세요.');
      return;
    }

    // 🌟 제출 시작: 로딩 상태 ON
    setIsSubmitting(true);

    // 🌟 Supabase 'Review' 테이블에 실제 데이터 Insert
    const { error } = await supabase
      .from('Review') // DB에 만들어둔 리뷰 테이블 이름에 맞게 수정하세요 (예: reviews)
      .insert([
        {
          booking_id: id,
          rating: rating,
          content: content,
          highlighted_amenities: selectedAmenities, // 배열 형태로 저장 (DB 컬럼이 text[] 또는 jsonb 이어야 함)
        }
      ]);

    setIsSubmitting(false); // 로딩 상태 OFF

    if (error) {
      console.error('리뷰 등록 에러:', error);
      toast.error('리뷰 등록에 실패했습니다. 다시 시도해주세요.');
      return;
    }

    toast.success('리뷰가 성공적으로 등록되었습니다!');
    // 🌟 이전 코드에 맞추어 /mybookings 라우터로 통일
    setTimeout(() => navigate('/mybookings'), 1500);
  };

  const displayRating = hovered || rating;

  return (
    <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center gap-3 border-b border-gray-100 sticky top-0 z-10 pt-10 sm:pt-4">
        <button
          onClick={() => navigate('/mybookings')}
          className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition"
        >
          <ChevronLeft size={24} className="text-gray-900" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">리뷰 작성</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide pb-20">
        <div className="px-5 py-5 space-y-4">

          {/* Hotel Info */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-5 py-4">
            <div className="flex justify-between items-start mb-1">
              {/* 취약점 1 해결: 문자열 하나로 묶기 */}
              <p className="text-xs text-gray-400">{`예약 #${id?.padStart(4, '0')}`}</p>
              {bookingInfo && (
                <span className="text-[10px] font-semibold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">
                  {/* 취약점 2 해결: 문자열 하나로 묶기 */}
                  {`${bookingInfo.check_in} ~ ${bookingInfo.check_out}`}
                </span>
              )}
            </div>
            <p className="text-sm font-bold text-gray-900">The Emerald Luxury Resort & Spa</p>
          </div>

          {/* Star Rating */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-5 py-6">
            <p className="text-sm font-bold text-gray-900 mb-5">전체적인 만족도는 어떠셨나요?</p>
            <div className="flex justify-center gap-3 mb-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  className="transition-transform hover:scale-110 active:scale-95"
                >
                  <Star
                    size={40}
                    className={`transition-colors ${
                      star <= displayRating
                        ? 'text-yellow-400 fill-yellow-400 drop-shadow-sm'
                        : 'text-gray-200 fill-gray-200'
                    }`}
                  />
                </button>
              ))}
            </div>
            {displayRating > 0 ? (
              <p className="text-center text-sm font-semibold text-yellow-500">
                {RATING_LABELS[displayRating]}
              </p>
            ) : (
              <p className="text-center text-sm font-medium text-gray-400">
                별을 눌러 평가해주세요
              </p>
            )}
          </div>

          {/* Amenity Highlights */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-5 py-6">
            <p className="text-sm font-bold text-gray-900 mb-1">
              특히 좋았던 시설을 선택해주세요
            </p>
            <p className="text-xs text-gray-400 mb-5">복수 선택 가능</p>
            <div className="grid grid-cols-4 gap-3">
              {AMENITIES.map(({ id: amenityId, icon: Icon, label }) => {
                const isSelected = selectedAmenities.includes(amenityId);
                return (
                  <button
                    key={amenityId}
                    type="button"
                    onClick={() => toggleAmenity(amenityId)}
                    className={`flex flex-col items-center justify-center gap-2 py-4 px-1 rounded-2xl border-2 transition-all active:scale-95 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 drop-shadow-sm'
                        : 'border-gray-100 bg-gray-50 hover:border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <Icon
                      size={22}
                      strokeWidth={isSelected ? 2 : 1.5}
                      className={isSelected ? 'text-blue-600' : 'text-gray-400'}
                    />
                    <span
                      className={`text-[10px] leading-tight text-center font-medium ${
                        isSelected ? 'text-blue-700' : 'text-gray-500'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Review Content */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-5 py-6">
            <p className="text-sm font-bold text-gray-900 mb-1">리뷰 내용</p>
            <p className="text-xs text-gray-400 mb-4">숙박 경험을 자유롭게 작성해주세요 (최소 10자)</p>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="예) 직원분들이 매우 친절하고 시설이 깨끗했습니다. 특히 수영장 뷰가 환상적이었어요!"
              rows={5}
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all resize-none leading-relaxed"
            />
            {/* 취약점 3 해결: 문자열 하나로 묶기 */}
            <p className={`text-right text-xs mt-2 font-medium ${content.length < 10 ? 'text-gray-400' : 'text-blue-500'}`}>
              {`${content.length}자`}
            </p>
          </div>

        </div>

        {/* Submit Button */}
        <div className="px-5 pb-8 pt-2">
          <button
            type="submit"
            disabled={isSubmitting} // 🌟 로딩 중일 때는 버튼 비활성화 (중복 클릭 방지)
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-98 flex items-center justify-center gap-2 text-sm disabled:opacity-70 disabled:pointer-events-none"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                처리 중...
              </>
            ) : (
              <>
                <Send size={16} />
                리뷰 등록하기
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}