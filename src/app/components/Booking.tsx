import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { ChevronLeft, Calendar as CalendarIcon, Users, CreditCard, Mail } from 'lucide-react';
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
  const [guestName, setGuestName] = useState(''); 
  const [email, setEmail] = useState('');
  // (나중에 UI에 이름 입력칸을 만들면 빈 문자열 '' 로 시작하시면 됩니다)

  // 달력 이벤트(예약 불가일, 특이사항)를 저장할 상태 변수
  const [calendarEvents, setCalendarEvents] = useState<any[]>([]);
  const [disabledDates, setDisabledDates] = useState<Date[]>([]);

  const PRICE_PER_NIGHT = 120;
  
  // Calculate pricing
  const nights = date?.from && date?.to ? differenceInDays(date.to, date.from) : 0;
  const subtotal = nights > 0 ? nights * PRICE_PER_NIGHT : 0;
  const taxes = subtotal * 0.1; // 10% tax
  const total = subtotal + taxes;

  // [핵심 로직] 페이지가 렌더링될 때 현재 로그인한 유저 정보를 가져와서 기본값으로 세팅
  useEffect(() => {
    const fetchUserProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        // 1. 이메일 자동 세팅
        if (user.email) setEmail(user.email);
        
        // 2. 가입 시 등록한 이름(metadata) 자동 세팅 
        // (가입 방식에 따라 full_name 또는 name 키를 사용할 수 있으므로 둘 다 체크)
        const registeredName = user.user_metadata?.full_name || user.user_metadata?.name || '';
        if (registeredName) setGuestName(registeredName);
      }
    };

    fetchUserProfile();
  }, []);

  // DB에서 특수 일자 데이터 불러오기
  useEffect(() => {
    const fetchEvents = async () => {
      const { data, error } = await supabase.from('CalendarEvent').select('*');
      if (data) {
        setCalendarEvents(data);
        // 'blocked' 타입인 날짜들만 Date 객체로 변환하여 비활성화 배열에 넣음
        const blocked = data
          .filter(e => e.type === 'blocked')
          .map(e => new Date(e.date));
        setDisabledDates(blocked);
      }
    };
    fetchEvents();
  }, []);

  // [시작 ➡️ 종료 ➡️ (클릭시 즉시 초기화) 새 시작] 매커니즘
  const handleDayClick = (day: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (day < today) return; // 과거 날짜 선택 방지

    // 클릭한 날짜가 예약 불가일이면 아예 무시
    const isBlocked = disabledDates.some(d => d.getTime() === day.getTime());
    if (isBlocked) return;

    // 1. 이미 두 날짜가 모두 선택되어 있거나, 아예 선택된 적이 없을 때 -> 클릭 시 새로운 시작일로 지정
    if (!date?.from || (date.from && date.to)) {
      setDate({ from: day, to: undefined });
    } 
    // 2. 시작일만 선택되어 있는 상태일 때
    else if (date.from && !date.to) {
      if (day < date.from) {
        // 시작일보다 더 과거를 눌렀다면, 그 날짜를 새로운 시작일로 변경
        setDate({ from: day, to: undefined });
      } else if (day.getTime() === date.from.getTime()) {
        // 똑같은 날짜를 두 번 누르면 선택 취소 (토글)
        setDate(undefined);
      } else {
        // 🌟 핵심 로직: 시작일과 선택한 종료일 '사이'에 예약 불가일이 포함되어 있는지 검사
        const isOverlap = disabledDates.some(blockedDate => {
          return blockedDate > date.from! && blockedDate < day;
        });

        if (isOverlap) {
          toast.error('예약 불가일이 포함된 구간은 선택할 수 없습니다.', {
            description: '새로운 시작일을 선택해주세요.'
          });
          setDate(undefined); // 선택 완전 초기화
          return;
        }

        setDate({ from: date.from, to: day });
      }
    }
  };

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
          email: email,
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

      {/* Guest Info Section (이름과 이메일을 하나의 카드로 묶음) */}
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Users size={18} className="text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">Guest Name</h2>
            </div>
            <input
              type="text"
              placeholder="Enter your full name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full text-sm px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50/50"
            />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <Mail size={18} className="text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">Email Address</h2>
            </div>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-sm px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50/50"
            />
          </div>
          
        </div>

        {/* Calendar Section */}
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <CalendarIcon size={20} className="text-blue-600" />
            <h2 className="text-md font-bold text-gray-900">Select Dates</h2>
          </div>

          
          <div className="w-full overflow-visible flex justify-center">
             <DayPicker
                mode="range"
                selected={date}
                onDayClick={handleDayClick}
                // 🌟 과거 날짜와 DB에서 가져온 '예약 불가일'을 모두 비활성화 처리
                disabled={[{ before: new Date() }, ...disabledDates]} 
                className="font-sans m-0 w-full"
                
                // 🌟 셀 커스텀 렌더링: 날짜 안에 노란 점과 말풍선 툴팁 삽입
                components={{
                  DayContent: (props) => {
                    const dateStr = format(props.date, 'yyyy-MM-dd');
                    const event = calendarEvents.find(e => e.date === dateStr);

                    return (
                      <div className="relative w-full h-full flex items-center justify-center group">
                        {/* 기본 날짜 숫자 표시 */}
                        <span>{props.date.getDate()}</span>
                        
                        {/* 특이사항(Note)이 있는 날짜에 노란 점 표시 */}
                        {event?.type === 'note' && (
                          <div className="absolute top-1.5 right-2.5 w-1.5 h-1.5 bg-yellow-400 rounded-full shadow-sm" />
                        )}

                        {/* 예약 불가(Blocked) 날짜에 사선 스타일 (선택사항) */}
                        {event?.type === 'blocked' && (
                          <div className="absolute inset-0 m-auto w-6 h-[1px] bg-gray-300 -rotate-45" />
                        )}

                        {/* 특이사항 메모 말풍선 툴팁 */}
                        {event?.note && (
                          <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block w-max max-w-[150px] bg-gray-800 text-white text-[10px] px-2.5 py-1.5 rounded-lg z-50 whitespace-pre-wrap shadow-lg drop-shadow-xl pointer-events-none">
                            {event.note}
                            {/* 말풍선 꼬리 */}
                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-800 rotate-45"></div>
                          </div>
                        )}
                      </div>
                    );
                  }
                }}

                classNames={{
                  months: "w-full",
                  month: "w-full space-y-4",
                  table: "w-full border-collapse",
                  head_row: "flex w-full mb-2",
                  head_cell: "flex-1 text-xs font-semibold text-gray-400 text-center uppercase pb-2 tracking-wider",
                  row: "flex w-full mt-1.5",
                  cell: "flex-1 p-0 text-center relative h-10 flex items-center justify-center overflow-visible", // 툴팁이 잘리지 않도록 overflow-visible 추가
                  caption: "flex justify-between items-center py-1 mb-2 px-2 w-full",
                  caption_label: "text-sm font-bold text-gray-900",
                  nav: "flex gap-1",
                  nav_button: "p-2 hover:bg-gray-50 rounded-full transition-colors",
                  
                  day: "w-full h-full flex items-center justify-center text-sm font-medium text-gray-700 transition-all hover:bg-blue-50 rounded-full m-0",
                  day_selected: "!bg-blue-200/80 !text-blue-900 font-bold",
                  day_range_start: "!bg-blue-200/80 !text-blue-900 !rounded-l-full !rounded-r-none",
                  day_range_end: "!bg-blue-200/80 !text-blue-900 !rounded-r-full !rounded-l-none",
                  day_range_middle: "!bg-blue-50/70 !text-blue-800 !rounded-none",
                  
                  day_today: "text-blue-500 font-bold bg-blue-50/40",
                  // 비활성화된 날짜 디자인 (과거 & Blocked)
                  day_disabled: "text-gray-300 opacity-50 cursor-not-allowed hover:bg-transparent" 
                }}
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
