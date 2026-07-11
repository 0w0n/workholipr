import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { ChevronLeft, Calendar as CalendarIcon, Users, CreditCard } from 'lucide-react';
import { DayPicker, DateRange } from 'react-day-picker';
import { format, differenceInDays } from 'date-fns';
import { toast } from 'sonner';
import 'react-day-picker/dist/style.css';
import { supabase } from '../../supabase';

export function Booking() {
  const navigate = useNavigate();
  const [date, setDate] = useState<DateRange | undefined>();
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  // 🌟 2. DB에 넣을 '예약자 이름' 상태 변수 추가
  const [guestName, setGuestName] = useState('Guest'); 
  // (나중에 UI에 이름 입력칸을 만들면 빈 문자열 '' 로 시작하시면 됩니다)

  const PRICE_PER_NIGHT = 120;
  
  // Calculate pricing
  const nights = date?.from && date?.to ? differenceInDays(date.to, date.from) : 0;
  const subtotal = nights > 0 ? nights * PRICE_PER_NIGHT : 0;
  const taxes = subtotal * 0.1; // 10% tax
  const total = subtotal + taxes;

  const handleConfirm = async () =>{
    // 1. 유효성 검사
    if (!date?.from || !date?.to) {
      toast.error('Please select check-in and check-out dates.');
      return;
    }

    toast.loading('Processing your booking...');

    // 2. DB에 보낼 데이터 형식 예쁘게 다듬기
    const checkInDate = format(date.from, 'yyyy-MM-dd'); // 예: 2026-07-03
    const checkOutDate = format(date.to, 'yyyy-MM-dd');
    const totalGuests = adults + children;

    // 3. Supabase bookings 테이블에 데이터 집어넣기 (Create)
    const { error } = await supabase
      .from('bookings')
      .insert([
        {
          guest_name: guestName, // 지금은 'Guest'로 고정되어 들어갑니다.
          check_in: checkInDate,
          check_out: checkOutDate,
          guests_count: totalGuests
          // 💡 status: 'pending'은 DB에서 기본값으로 알아서 넣어줍니다!
        }
      ]);

    toast.dismiss();

    // 4. 결과 처리
    if (error) {
      console.error('Booking Error:', error);
      toast.error('Failed to confirm booking. Please try again.');
    } else {
      toast.success('Booking confirmed successfully!');
      setTimeout(() => {
        // 예약 성공 시, '내 예약 확인' 페이지나 '숙소 메인'으로 이동
        navigate('/mybookings'); 
      }, 1500);
    }
  };
    

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 flex flex-col sm:rounded-[40px] scrollbar-hide">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center justify-between border-b border-gray-100 sticky top-0 z-10 pt-10 sm:pt-4">
        <button 
          onClick={() => navigate('/property')}
          className="p-2 rounded-full hover:bg-gray-100 transition"
        >
          <ChevronLeft size={24} className="text-gray-900" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">Book Your Stay</h1>
        <div className="w-10"></div> {/* Placeholder for centering */}
      </div>

      <div className="p-6 space-y-6 flex-1">
        {/* 🌟 Calendar Section */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-2">
            <CalendarIcon size={20} className="text-blue-600" />
            <h2 className="text-md font-bold text-gray-900">Select Dates</h2>
          </div>
          
          <div className="flex justify-center flex-col items-center overflow-hidden">
             <DayPicker
                mode="range"
                selected={date}
                onSelect={setDate}
                className="font-sans w-full max-w-[320px] mx-auto"
                
                // Tailwind 클래스를 통해 범위 선택 시각화 매직 부여
                classNames={{
                  table: "w-full border-collapse",
                  cell: "p-0 text-center align-middle",
                  head_cell: "text-xs font-semibold text-gray-400 pb-2",
                  caption: "flex justify-center items-center py-2 mb-2",
                  caption_label: "text-sm font-bold text-gray-900",
                  nav_button: "p-2 hover:bg-gray-50 rounded-full transition-colors",
                  
                  // 기본 날짜 셀 (가로를 꽉 채우게 하여 배경이 끊기지 않도록 w-full 적용)
                  day: "w-full h-10 rounded-full transition-colors hover:bg-gray-100 text-sm font-medium text-gray-700",
                  
                  // 선택된 날짜 (시작과 끝)
                  day_selected: "!bg-blue-600 !text-white font-semibold",
                  
                  // 💡 핵심: 범위의 시작, 중간, 끝 스타일링
                  day_range_start: "!rounded-r-none", 
                  day_range_end: "!rounded-l-none",
                  day_range_middle: "!bg-blue-50 !text-blue-900 !rounded-none",
                  
                  // 오늘 날짜
                  day_today: "text-blue-600 font-bold bg-gray-50",
                }}
                disabled={{ before: new Date() }}
              />
          </div>

          {/* Selected Dates Display */}
          <div className="mt-4 flex gap-4 border-t border-gray-100 pt-4">
            <div className="flex-1 bg-gray-50 p-3 rounded-2xl">
              <p className="text-xs text-gray-500 mb-1">Check In</p>
              <p className="text-sm font-semibold text-gray-900">
                {date?.from ? format(date.from, 'MMM dd, yyyy') : 'Select date'}
              </p>
            </div>
            <div className="flex-1 bg-gray-50 p-3 rounded-2xl">
              <p className="text-xs text-gray-500 mb-1">Check Out</p>
              <p className="text-sm font-semibold text-gray-900">
                {date?.to ? format(date.to, 'MMM dd, yyyy') : 'Select date'}
              </p>
            </div>
          </div>
        </div>

        {/* Guests Section */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Users size={20} className="text-blue-600" />
            <h2 className="text-md font-bold text-gray-900">Guests</h2>
          </div>
          
          <div className="space-y-4">
            {/* Adults */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">Adults</p>
                <p className="text-xs text-gray-500">Age 13+</p>
              </div>
              <div className="flex items-center gap-4 bg-gray-50 px-3 py-1.5 rounded-full">
                <button 
                  onClick={() => setAdults(Math.max(1, adults - 1))}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-blue-600 transition disabled:opacity-50"
                  disabled={adults <= 1}
                >
                  -
                </button>
                <span className="font-semibold text-gray-900 w-4 text-center">{adults}</span>
                <button 
                  onClick={() => setAdults(Math.min(10, adults + 1))}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-blue-600 transition"
                >
                  +
                </button>
              </div>
            </div>

            {/* Children */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900">Children</p>
                <p className="text-xs text-gray-500">Ages 2-12</p>
              </div>
              <div className="flex items-center gap-4 bg-gray-50 px-3 py-1.5 rounded-full">
                <button 
                  onClick={() => setChildren(Math.max(0, children - 1))}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-blue-600 transition disabled:opacity-50"
                  disabled={children <= 0}
                >
                  -
                </button>
                <span className="font-semibold text-gray-900 w-4 text-center">{children}</span>
                <button 
                  onClick={() => setChildren(Math.min(10, children + 1))}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-blue-600 transition"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Price Breakdown Section (only visible if dates are selected) */}
        {nights > 0 && (
          <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
             <div className="flex items-center gap-2 mb-4">
              <CreditCard size={20} className="text-blue-600" />
              <h2 className="text-md font-bold text-gray-900">Price Details</h2>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-gray-600 text-sm">
                <span>${PRICE_PER_NIGHT} x {nights} nights</span>
                <span>${subtotal}</span>
              </div>
              <div className="flex justify-between text-gray-600 text-sm">
                <span>Taxes & Fees</span>
                <span>${taxes.toFixed(2)}</span>
              </div>
            </div>
            <div className="flex justify-between text-gray-900 font-bold border-t border-gray-100 pt-3">
              <span>Total (USD)</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="bg-white border-t border-gray-100 px-6 py-4 z-10 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] sm:rounded-b-[40px]">
        <button 
          onClick={handleConfirm}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 flex justify-center items-center gap-2"
        >
          Confirm Booking
          {total > 0 && <span className="opacity-90 font-normal"> • ${total.toFixed(2)}</span>}
        </button>
      </div>
    </div>
  );
}
