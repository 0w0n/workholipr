import React, { useState, useEffect, FormEvent, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '../../supabase'; 
import { toast } from 'react-hot-toast';
import emailjs from '@emailjs/browser';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Settings,
  LogOut,
  BedDouble,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Bell,
  Pin,
  Plus,
  Tag,
  ChevronLeft,
  ChevronRight,
  Settings as SettingsIcon,
  ArrowRight,
  Circle
} from 'lucide-react';

type Tab = 'dashboard' | 'bookings' | 'guests' | 'notices' | 'settings';

interface Notice {
  id: number;
  title: string;
  content: string;
  category: string;
  created_at: string;
}

interface BookingType {
  id: number;
  guest_name: string;
  email: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  status: string;
  created_at: string;
}

interface CalendarEvent {
  date: string;
  type: 'blocked' | 'note';
}

export function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isAddingNotice, setIsAddingNotice] = useState(false); 
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeCategory, setNoticeCategory] = useState('general'); 
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editingNoticeId, setEditingNoticeId] = useState<number | null>(null);
  const [bookings, setBookings] = useState<BookingType[]>([]);
  
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [blockedEvents, setBlockedEvents] = useState<CalendarEvent[]>([]);

  const PRICE_PER_NIGHT = 130; 

  const dashboardStats = useMemo(() => {
    let revenue = 0;
    let guests = 0;
    let pending = 0;

    bookings.forEach((booking) => {
      if (booking.status === 'pending') pending++;
      if (booking.status === 'confirmed') {
        guests += booking.guests_count;
        const checkIn = new Date(booking.check_in);
        const checkOut = new Date(booking.check_out);
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
        if (nights > 0) {
          revenue += nights * PRICE_PER_NIGHT;
        }
      }
    });

    return { totalBookings: bookings.length, revenue, totalGuests: guests, pendingBookings: pending };
  }, [bookings]);

  const guestList = useMemo(() => { 
    const guestMap = new Map();
    bookings.forEach((booking) => {
      if (booking.status !== 'cancelled') {
        const name = booking.guest_name;
        if (guestMap.has(name)) {
          guestMap.get(name).stays += 1;
        } else {
          guestMap.set(name, {
            id: booking.id, 
            name: name,
            email: 'Registered via platform', 
            stays: 1,
          });
        }
      }
    });
    return Array.from(guestMap.values()).sort((a, b) => b.stays - a.stays);
  }, [bookings]);

  // 예약 레이어(트랙) 분리 알고리즘
  const bookingTracks = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed');
    
    const sorted = [...confirmed].sort((a, b) => {
      if (a.check_in !== b.check_in) return a.check_in.localeCompare(b.check_in);
      if (a.check_out !== b.check_out) return a.check_out.localeCompare(b.check_out);
      return a.id - b.id;
    });

    const tracks: BookingType[][] = [];

    sorted.forEach((booking) => {
      let placed = false;
      for (let i = 0; i < tracks.length; i++) {
        const lastBooking = tracks[i][tracks[i].length - 1];
        if (lastBooking.check_out <= booking.check_in) {
          tracks[i].push(booking);
          placed = true;
          break;
        }
      }
      if (!placed) {
        tracks.push([booking]);
      }
    });

    return tracks;
  }, [bookings]);

  const navItems: { tab: Tab; icon: React.ElementType; label: string }[] = [
    { tab: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { tab: 'bookings',  icon: CalendarDays,    label: 'Bookings' },
    { tab: 'guests',    icon: Users,           label: 'Guests' },
    { tab: 'notices',   icon: Bell,            label: 'Notices' },
    { tab: 'settings',  icon: Settings,        label: 'Settings' },
  ];

  const CATEGORY_STYLE: Record<string, { label: string; className: string }> = {
    general:     { label: 'General',     className: 'bg-gray-100 text-gray-600' },
    maintenance: { label: 'Maintenance', className: 'bg-yellow-50 text-yellow-600' },
    event:       { label: 'Event',       className: 'bg-blue-50 text-blue-600' },
  };

  const statusBadge = (status: string) => {
    if (status === 'confirmed') return <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full"><CheckCircle2 size={12} /><span>Confirmed</span></span>;
    if (status === 'pending')   return <span className="flex items-center gap-1 text-xs text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full"><Clock size={12} /><span>Pending</span></span>;
    return <span className="flex items-center gap-1 text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full"><XCircle size={12} /><span>Cancelled</span></span>;
  };

  const fetchBookings = async () => {
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false }); 
    if (data) setBookings(data);
  };

  const fetchCalendarEvents = async () => {
    const { data, error } = await supabase.from('CalendarEvent').select('*').eq('type', 'blocked');
    if (data) setBlockedEvents(data);
  };

  const fetchNotices = async () => {
    const { data, error } = await supabase.from('Notice').select('*').order('is_pinned', { ascending: false }).order('created_at', { ascending: false }); 
    if (data) setNotices(data); 
  };

  useEffect(() => {
    fetchNotices();
    fetchBookings(); 
    fetchCalendarEvents();
  }, []);

  // 🌟 예약 상태 업데이트 및 확정 이메일 자동 발송 함수
  const handleUpdateBookingStatus = async (id: number, newStatus: string) => {
    toast.loading('예약 상태를 업데이트하는 중...');
    const { error } = await supabase.from('bookings').update({ status: newStatus }).eq('id', id);
    toast.dismiss();

    if (error) {
      toast.error('상태 업데이트에 실패했습니다.');
      return;
    } 

    // 예약이 '확정(confirmed)' 처리되었을 때만 이메일 발송 시도
    if (newStatus === 'confirmed') {
      const targetBooking = bookings.find(b => b.id === id);
      
      // 대상 예약자에게 이메일 정보가 있는지 확인
      if (targetBooking && targetBooking.email) {
        try {
          toast.loading('게스트에게 안내 메일을 발송 중입니다...');
          
          await emailjs.send(
            'service_30sovtb',   // 🌟 1. EmailJS Service ID 입력
            'template_5cg5epr',  // 🌟 2. EmailJS Template ID 입력
            {
              // 🌟 템플릿 변수에 들어갈 데이터 매핑
              to_email: targetBooking.email,
              guest_name: targetBooking.guest_name,
              check_in: targetBooking.check_in,
              check_out: targetBooking.check_out,
            },
            'VH4sckJY87gRlabLq'    // 🌟 3. EmailJS Public Key 입력
          );
          
          toast.dismiss();
          toast.success('예약 승인 및 확정 메일 발송 완료! 🎉');
        } catch (err) {
          toast.dismiss();
          console.error('메일 발송 에러:', err);
          toast.error('예약은 승인되었으나 메일 발송에 실패했습니다.');
        }
      } else {
        toast.success('예약이 승인되었습니다. (등록된 이메일 없음)');
      }
    } else {
      toast.success('예약이 성공적으로 거절(Reject) 되었습니다.');
    }

    // 상태 변경된 내용을 화면(UI)에 즉시 반영
    setBookings((prev) => prev.map((booking) => booking.id === id ? { ...booking, status: newStatus } : booking));
  };

  const handleNoticeSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return toast.error('제목과 내용을 모두 입력해주세요.');

    toast.loading(editingNoticeId ? '공지사항을 수정하는 중...' : '공지사항을 등록하는 중...');
    let submitError;

    if (editingNoticeId) {
      const { error } = await supabase.from('Notice').update({ title: noticeTitle, content: noticeContent, category: noticeCategory }).eq('id', editingNoticeId);
      submitError = error;
    } else {
      const { error } = await supabase.from('Notice').insert([{ title: noticeTitle, content: noticeContent, category: noticeCategory, is_pinned: false }]);
      submitError = error;
    }

    toast.dismiss();

    if (submitError) toast.error(editingNoticeId ? '수정에 실패했습니다.' : '등록에 실패했습니다.');
    else {
      toast.success(editingNoticeId ? '성공적으로 수정되었습니다!' : '성공적으로 등록되었습니다!');
      setIsAddingNotice(false);
      setEditingNoticeId(null);
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeCategory('general');
      fetchNotices(); 
    }
  };

  const handleDeleteNotice = async (id: number) => { 
    if (!window.confirm('정말 이 공지사항을 삭제하시겠습니까?')) return;
    toast.loading('삭제하는 중...');
    const { error } = await supabase.from('Notice').delete().eq('id', id);
    toast.dismiss();

    if (error) toast.error('삭제에 실패했습니다.');
    else {
      toast.success('공지사항이 삭제되었습니다.');
      fetchNotices();
    }
  };

  const handleEditClick = (notice: Notice) => {
    setEditingNoticeId(notice.id);       
    setNoticeTitle(notice.title);        
    setNoticeContent(notice.content);    
    setNoticeCategory(notice.category);  
    setIsAddingNotice(true);             
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const weekDays = ['일', '월', '화', '수', '목', '금', '토'];

  return (
    <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
      {/* Top Header */}
      <div className="bg-white px-6 py-4 flex items-center justify-between border-b border-gray-100 pt-10 sm:pt-4">
        <div>
          <p className="text-xs text-gray-400 font-medium">Welcome back,</p>
          <h1 className="text-lg font-bold text-gray-900">Admin Panel</h1>
        </div>
        <button
          onClick={() => navigate('/login')}
          className="p-2 rounded-full hover:bg-gray-100 transition text-gray-500"
          title="Sign out"
        >
          <LogOut size={20} />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 scrollbar-hide pb-20">

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center mb-3">
                  <BedDouble size={20} className="text-blue-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalBookings}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Bookings</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-green-50 rounded-xl flex items-center justify-center mb-3">
                  <TrendingUp size={20} className="text-green-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">${dashboardStats.revenue.toLocaleString()}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Revenue</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center mb-3">
                  <Users size={20} className="text-purple-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">{dashboardStats.totalGuests}</p>
                <p className="text-xs text-gray-500 mt-0.5">Confirmed Guests</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-yellow-50 rounded-xl flex items-center justify-center mb-3">
                  <Clock size={20} className="text-yellow-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">{dashboardStats.pendingBookings}</p>
                <p className="text-xs text-gray-500 mt-0.5">Pending</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h2 className="text-sm font-bold text-gray-900 mb-3">Recent Bookings</h2>
              <div className="space-y-3">
                {bookings.slice(0, 3).map((b) => (
                  <div key={b.id} className="flex items-center justify-between border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{b.guest_name}</p>
                      <p className="text-xs text-gray-400">{b.check_in} → {b.check_out}</p>
                    </div>
                    {statusBadge(b.status)}
                  </div>
                ))}
                {bookings.length === 0 && (
                  <p className="text-xs text-gray-400 text-center py-2">최근 예약이 없습니다.</p>
                )}
              </div>
            </div>
          </>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
              <div className="flex justify-between items-center mb-5">
                <div className="flex items-center gap-2">
                  <CalendarDays size={18} className="text-blue-500" />
                  <p className="text-sm font-bold text-gray-900">{`${year}년 ${month + 1}월 현황`}</p>
                </div>
                <div className="flex gap-1 bg-gray-50 p-1 rounded-xl border border-gray-100">
                  <button onClick={() => setCurrentMonth(new Date(year, month - 1, 1))} className="p-1.5 hover:bg-white rounded-lg transition active:scale-95 text-gray-600">
                    <ChevronLeft size={16} />
                  </button>
                  <button onClick={() => setCurrentMonth(new Date(year, month + 1, 1))} className="p-1.5 hover:bg-white rounded-lg transition active:scale-95 text-gray-600">
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-5 mb-4 pb-3 border-b border-gray-50 text-[11px] font-medium text-gray-400">
                <div className="flex items-center gap-1.5"><Circle size={8} className="fill-emerald-400 text-emerald-400" /><span>예약 확정</span></div>
                <div className="flex items-center gap-1.5"><Circle size={8} className="fill-rose-400 text-rose-400" /><span>예약 불가 (Blocked)</span></div>
              </div>

              {/* 🌟 수정된 타임라인 렌더링 영역 */}
              <div className="w-full border border-gray-100 rounded-2xl overflow-hidden bg-white">
                <div className="flex w-full bg-gray-50/70 border-b border-gray-100 py-2">
                  {weekDays.map((d, i) => (
                    <div key={d} className={`flex-1 text-center text-[10px] font-bold uppercase ${i === 0 ? 'text-rose-400' : 'text-gray-400'}`}>{d}</div>
                  ))}
                </div>
                
                <div className="flex flex-wrap w-full">
                  {blanks.map((b) => <div key={`blank-${b}`} className="w-[14.28%] min-h-[75px] border-b border-r border-gray-50 bg-gray-50/20"></div>)}
                  
                  {days.map((day) => {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isBlocked = blockedEvents.some(e => e.date === dateStr);

                    return (
                      // 🌟 좌우 패딩을 없애고 세로 패딩(py-1)만 부여하여 양옆 간섭 제거
                      <div 
                        key={day} 
                        className="w-[14.28%] min-h-[85px] border-b border-r border-gray-100 py-1 flex flex-col relative bg-white"
                      >
                        <div className="flex justify-between items-center w-full mb-1 px-1.5">
                          <span className={`text-[11px] font-bold rounded-md px-1 ${isBlocked ? 'text-rose-500' : 'text-gray-700'}`}>
                            {day}
                          </span>
                          {isBlocked && <span className="text-[8px] text-rose-400 font-bold hidden sm:inline">Blocked</span>}
                        </div>

                        {/* 트랙 렌더링 */}
                        <div className="flex flex-col gap-[2px] w-full mt-auto pb-0.5 relative z-10">
                          {bookingTracks.map((track, trackIdx) => {
                            const currentBooking = track.find(b => dateStr >= b.check_in && dateStr <= b.check_out);

                            if (currentBooking) {
                              const isStart = currentBooking.check_in === dateStr;
                              const isEnd = currentBooking.check_out === dateStr;
                              const isSingle = isStart && isEnd;

                              // 🌟 완벽하게 연결되도록 마진과 너비를 정밀 연산하는 마법의 클래스
                              let barClass = "h-[18px] text-[10px] font-bold flex items-center px-1.5 truncate bg-emerald-100 text-emerald-800 border-y border-emerald-200/80 transition-colors ";
                              
                              if (isSingle) {
                                barClass += "mx-1 rounded-md border-x border-emerald-200/80";
                              } else if (isStart) {
                                // 오른쪽 경계선을 뚫고 넘어가도록 세팅
                                barClass += "ml-1 rounded-l-md border-l border-emerald-200/80 w-[calc(100%-3px)]"; 
                              } else if (isEnd) {
                                // 왼쪽 경계선을 덮어쓰도록 세팅
                                barClass += "mr-1 rounded-r-md border-r border-emerald-200/80 -ml-[1px] w-[calc(100%-3px)]"; 
                              } else {
                                // 중간 다리 역할: 왼쪽 오른쪽 모두 덮어씀
                                barClass += "-ml-[1px] w-[calc(100%+2px)]"; 
                              }

                              return (
                                <div
                                  key={currentBooking.id}
                                  className={barClass}
                                  title={`${currentBooking.guest_name} (${currentBooking.check_in} ~ ${currentBooking.check_out})`}
                                >
                                  {(isStart || day === 1) && <span className="truncate max-w-full drop-shadow-sm">{currentBooking.guest_name}</span>}
                                </div>
                              );
                            }

                            // 빈 공간도 높이를 맞춰서 일관된 정렬 유지
                            return <div key={`empty-${trackIdx}`} className="h-[18px]"></div>;
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={() => navigate('/admin/calendar')}
                className="w-full mt-4 flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/50 font-semibold py-3.5 rounded-2xl transition-all active:scale-95 text-sm shadow-sm"
              >
                <SettingsIcon size={15} className="text-gray-400" />
                캘린더 설정 및 예약 불가일 관리
                <ArrowRight size={14} className="ml-1" />
              </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h2 className="text-sm font-bold text-gray-900 mb-4">All Bookings</h2>
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div key={booking.id} className="border border-gray-100 rounded-2xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-bold text-gray-900"><span>{booking.guest_name}</span></p>
                      {statusBadge(booking.status)}
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mb-3">
                      <span>{booking.check_in} → {booking.check_out}</span>
                      <span className="font-semibold text-gray-800">{booking.guests_count} Guests</span>
                    </div>

                    {booking.status === 'pending' && (
                      <div className="flex gap-3 justify-end border-t border-gray-50 pt-3 mt-1">
                        <button 
                          onClick={() => handleUpdateBookingStatus(booking.id, 'confirmed')}
                          className="px-4 py-1.5 bg-green-50 text-green-600 rounded-lg text-xs font-bold hover:bg-green-100 transition-colors"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={() => handleUpdateBookingStatus(booking.id, 'cancelled')}
                          className="px-4 py-1.5 bg-red-50 text-red-500 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                
                {bookings.length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-4">No bookings found.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Guests Tab */}
        {activeTab === 'guests' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
            <h2 className="text-sm font-bold text-gray-900 mb-4">Guest List</h2>
            <div className="space-y-3">
              {guestList.map((g) => (
                <div key={g.id} className="flex items-center gap-3 border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm shrink-0 uppercase">
                    {g.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{g.name}</p>
                    <p className="text-xs text-gray-400 truncate">{g.email}</p>
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">{g.stays} stays</span>
                </div>
              ))}
              {guestList.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">등록된 게스트가 없습니다.</p>
              )}
            </div>
          </div>
        )}

        {/* Notices Tab */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            {isAddingNotice ? (
              <form onSubmit={handleNoticeSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">
                <h3 className="text-sm font-bold text-gray-900">
                  {editingNoticeId ? 'Edit Notice' : 'Create New Notice'}
                </h3>
                <input
                  type="text"
                  placeholder="Notice Title"
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="general">General</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="event">Event</option>
                </select>
                <textarea
                  placeholder="Write notice content here..."
                  value={noticeContent}
                  onChange={(e) => setNoticeContent(e.target.value)}
                  rows={4}
                  className="w-full text-sm px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className={`flex-1 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors ${
                      editingNoticeId ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {editingNoticeId ? 'Update' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingNotice(false);
                      setEditingNoticeId(null);
                    }}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-semibold py-2.5 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button 
                onClick={() => setIsAddingNotice(true)}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 text-sm"
              >
                <Plus size={18} />
                New Notice
              </button>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h2 className="text-sm font-bold text-gray-900 mb-4">All Notices</h2>
              <div className="space-y-3">
                {notices.map((notice) => {
                  const cat = CATEGORY_STYLE[notice.category] || CATEGORY_STYLE['general']; 
                  const formattedDate = new Date(notice.created_at).toLocaleDateString();
                  return (
                    <div key={notice.id} className="border border-gray-100 rounded-2xl p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{notice.title}</p>
                        </div>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${cat.className}`}>
                          {cat.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{notice.content}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-gray-400">{formattedDate}</span>
                        <div className="flex gap-2">
                          <button onClick={() => handleEditClick(notice)} className="text-xs text-blue-600 font-medium hover:underline">Edit</button>
                          <button onClick={() => handleDeleteNotice(notice.id)} className="text-xs text-red-400 font-medium hover:underline">Delete</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">
            <h2 className="text-sm font-bold text-gray-900">Settings</h2>
            <div className="space-y-1">
              <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Property</p>
              {['Property Name', 'Price per Night', 'Max Guests'].map((item) => (
                <div key={item} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                  <span className="text-sm text-gray-700">{item}</span>
                  <span className="text-xs text-gray-400">Edit →</span>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Account</p>
              {['Change Password', 'Notification Preferences', 'Sign Out'].map((item) => (
                <div key={item} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                  <span className={`text-sm ${item === 'Sign Out' ? 'text-red-500' : 'text-gray-700'}`}>{item}</span>
                  <span className="text-xs text-gray-400">→</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="bg-white border-t border-gray-100 px-4 py-3 flex justify-around sm:rounded-b-[40px] shrink-0">
        {navItems.map(({ tab, icon: Icon, label }) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-all ${
              activeTab === tab ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Icon size={22} strokeWidth={activeTab === tab ? 2.5 : 1.8} />
            <span className="text-[10px] font-medium">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}