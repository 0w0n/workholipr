import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { ChevronLeft, CalendarDays, Clock, CheckCircle2, XCircle, BedDouble } from 'lucide-react';
import { supabase } from '../../supabase';

type BookingStatus = 'confirmed' | 'pending' | 'cancelled';

type Booking = {
  id: number;
  hotel_name: string; // 데이터베이스 컬럼명에 맞춤
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  total: number;
  status: BookingStatus;

  Review?: { id: number }[];
};


const STATUS_CONFIG: Record<BookingStatus, { label: string; icon: React.ElementType; className: string }> = {
  confirmed: { label: '예약 확정',   icon: CheckCircle2, className: 'text-green-600 bg-green-50' },
  pending:   { label: '승인 대기중', icon: Clock,        className: 'text-yellow-600 bg-yellow-50' },
  cancelled: { label: '예약 취소됨', icon: XCircle,      className: 'text-red-500 bg-red-50' },
};

export function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      // 1. 현재 로그인한 사용자 정보 가져오기
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 2. Supabase에서 데이터 조회
      const { data, error } = await supabase
        .from('bookings')
        .select(`*, Review ( id ) `)
        //예약과 연결된 리뷰의 id가 있는지 관계 테이블을 같이 엮어서 가져옵니다
        .eq('user_id', user.id) // 본인 예약만 조회
        .order('created_at', { ascending: false });

      if (error) console.error("데이터 로드 실패:", error);
      else setBookings(data || []);
      
      setLoading(false);
    };

    fetchBookings();
  }, []);

  return (
    <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center gap-3 border-b border-gray-100 sticky top-0 z-10 pt-10 sm:pt-4">
        <button
          onClick={() => navigate('/property')}
          className="p-2 rounded-full hover:bg-gray-100 transition"
        >
          <ChevronLeft size={24} className="text-gray-900" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">내 예약</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 scrollbar-hide">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-16 h-16 border-t-2 border-b-2 border-blue-500 rounded-full animate-spin"></div>
          </div>
        ) : bookings.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
              <BedDouble size={28} className="text-gray-400" />
            </div>
            <p className="text-gray-500 text-sm font-medium">예약 내역이 없습니다.</p>
            <button
              onClick={() => navigate('/book')}
              className="mt-2 bg-blue-600 text-white text-sm font-semibold px-6 py-3 rounded-2xl shadow-lg shadow-blue-200 transition hover:bg-blue-700 active:scale-95"
            >
              날짜 선택하러 가기
            </button>
          </div>
        ) : (
          bookings.map((booking) => {
            const status = STATUS_CONFIG[booking.status];
            const StatusIcon = status.icon;
            return (
              <div
                key={booking.id}
                className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 space-y-4"
              >
                {/* Status Badge */}
                <div className="flex items-center justify-between">
                  <span className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${status.className}`}>
                    <StatusIcon size={13} />
                    {status.label}
                  </span>
                  <span className="text-xs text-gray-400">#{booking.id.toString().padStart(4, '0')}</span>
                </div>

                {/* Hotel Name */}
                <p className="text-sm font-bold text-gray-900 leading-snug">
                  {booking.hotel_name}
                </p>

                {/* Date Info */}
                <div className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-3">
                  <CalendarDays size={16} className="text-blue-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      <span>{booking.check_in}</span>
                      <span className="text-gray-400 font-normal">→</span>
                      <span>{booking.check_out}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {booking.nights}박 · 게스트 {booking.guests}명
                    </p>
                  </div>
                </div>

                {/* Total & Actions */}
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <p className="text-xs text-gray-400">총 결제 금액</p>
                    <p className="text-lg font-bold text-blue-600">{booking.total}</p>
                  </div>
                  
                  {/* 🌟 버튼 그룹을 flex로 묶어 '예약 취소'와 '리뷰' 버튼이 나란히 정렬되도록 개선 */}
                  <div className="flex items-center gap-2">
                    
                    {booking.status === 'confirmed' && (
                      <button
                        onClick={() => navigate(`/review/${booking.id}`)}
                        className={`text-xs font-semibold border 
                          px-4 py-2 rounded-xl transition ${
                          /* 🌟 리뷰가 배열로 존재하고 길이가 0보다 크면(작성된 리뷰가 있으면) 회색 테마, 없으면 파란색 테마 */
                          booking.Review && booking.Review.length > 0
                            ? 'text-gray-600 border-gray-200 hover:bg-gray-100'
                            : 'text-blue-600 border-blue-200 hover:bg-blue-50'
                        }`}
                      >
                        {booking.Review && booking.Review.length > 0 ? '리뷰 수정' : '리뷰 작성'}
                      </button>
                    )}

                    {booking.status !== 'cancelled' && (
                      <button className="text-xs font-semibold text-red-400 border border-red-200 px-4 py-2 rounded-xl hover:bg-red-50 transition">
                        예약 취소
                      </button>
                    )}
                    
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom CTA */}
      <div className="bg-white border-t border-gray-100 px-5 py-4 sm:rounded-b-[40px]">
        <button
          onClick={() => navigate('/booking')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 text-sm"
        >
          새 예약 하기
        </button>
      </div>
    </div>
  );
}
