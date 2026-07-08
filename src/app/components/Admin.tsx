import React, { useState, useEffect, FormEvent, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '../../supabase'; 
import { toast } from 'react-hot-toast';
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
  check_in: string;
  check_out: string;
  guests_count: number;
  status: string;
  created_at: string;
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

  // 임시 1박당 요금 (추후 Settings 기능에서 DB와 연동 가능)
  const PRICE_PER_NIGHT = 130; 

  // 실제 예약 데이터를 바탕으로 통계 계산하기
  const dashboardStats = useMemo(() => {
    let revenue = 0;
    let guests = 0;
    let pending = 0;

    bookings.forEach((booking) => {
      // 대기 중인 예약 수 카운트
      if (booking.status === 'pending') pending++;

      // 승인된 예약만 수익과 게스트 수(Total Guests)에 포함
      if (booking.status === 'confirmed') {
        guests += booking.guests_count;

        // 체크인-체크아웃 날짜 차이(숙박 일수) 계산
        const checkIn = new Date(booking.check_in);
        const checkOut = new Date(booking.check_out);
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
        
        if (nights > 0) {
          revenue += nights * PRICE_PER_NIGHT;
        }
      }
    });

    return {
      totalBookings: bookings.length, // 전체 예약 건수
      revenue,
      totalGuests: guests,
      pendingBookings: pending,
    };
  }, [bookings]); // bookings 데이터가 바뀔 때만 다시 계산합니다.

  // 실제 예약 데이터에서 고유 게스트 목록과 방문 횟수 추출하기
  const guestList = useMemo(() => {
    const guestMap = new Map();

    bookings.forEach((booking) => {
      // 거절(cancelled)된 예약을 제외하고 계산
      if (booking.status !== 'cancelled') {
        const name = booking.guest_name;
        
        if (guestMap.has(name)) {
          // 이미 목록에 있는 이름이면 방문 횟수(stays) 1 증가
          guestMap.get(name).stays += 1;
        } else {
          // 처음 보는 이름이면 목록에 새로 등록
          guestMap.set(name, {
            id: booking.id, // 리액트 반복문(key)을 위한 고유 ID
            name: name,
            email: 'Registered via platform', // 현재 DB에 이메일이 없으므로 대체 텍스트 사용
            stays: 1,
          });
        }
      }
    });

    // 방문 횟수(stays)가 많은 단골 순으로 내림차순 정렬하여 배열로 반환
    return Array.from(guestMap.values()).sort((a, b) => b.stays - a.stays);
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
    const { data, error } = await supabase
      .from('bookings') 
      .select('*')       
      .order('created_at', { ascending: false }); 

    if (error) {
      console.error('예약 불러오기 에러:', error);
    } else if (data) {
      setBookings(data);
    }
  };

  useEffect(() => {
    fetchNotices();
    fetchBookings(); 
  }, []);

  // 🌟 최적화된 상태 업데이트 함수
  const handleUpdateBookingStatus = async (id: number, newStatus: string) => {
    toast.loading('예약 상태를 업데이트하는 중...');

    const { error } = await supabase
      .from('bookings')
      .update({ status: newStatus })
      .eq('id', id);
    
    toast.dismiss();

    if (error) {
      toast.error('상태 업데이트에 실패했습니다.');
    } else {
      toast.success(`예약이 ${newStatus === 'confirmed' ? '승인' : '거절'} 되었습니다.`);
      
      // 서버에서 새로고침(fetch)을 기다리지 않고, 화면의 데이터만 즉시 변경해서 반응속도를 높입니다.
      setBookings((prev) => 
        prev.map((booking) => 
          booking.id === id ? { ...booking, status: newStatus } : booking
        )
      );
    }
  };

  const handleNoticeSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!noticeTitle.trim() || !noticeContent.trim()) {
      toast.error('제목과 내용을 모두 입력해주세요.');
      return;
    }

    toast.loading(editingNoticeId ? '공지사항을 수정하는 중...' : '공지사항을 등록하는 중...');

    let submitError;

    if (editingNoticeId) {
      const { error } = await supabase
        .from('Notice')
        .update({ title: noticeTitle, content: noticeContent, category: noticeCategory })
        .eq('id', editingNoticeId);
      submitError = error;
    } else {
      const { error } = await supabase
        .from('Notice')
        .insert([{ title: noticeTitle, content: noticeContent, category: noticeCategory, is_pinned: false }]);
      submitError = error;
    }

    toast.dismiss();

    if (submitError) {
      console.error('공지사항 저장 에러:', submitError);
      toast.error(editingNoticeId ? '수정에 실패했습니다.' : '등록에 실패했습니다.');
    } else {
      toast.success(editingNoticeId ? '성공적으로 수정되었습니다!' : '성공적으로 등록되었습니다!');
      setIsAddingNotice(false);
      setEditingNoticeId(null);
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeCategory('general');
      fetchNotices(); 
    }
  };
  
  const fetchNotices = async () => {
    const { data, error } = await supabase
      .from('Notice') 
      .select('*')    
      .order('is_pinned', { ascending: false }) 
      .order('created_at', { ascending: false }); 

    if (error) {
      console.error('공지사항 불러오기 에러:', error);
    } else if (data) {
      setNotices(data); 
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const handleTogglePin = async (id: number, currentPinned: boolean) => {
    const { error } = await supabase
      .from('Notice')
      .update({ is_pinned: !currentPinned })
      .eq('id', id);

    if (error) {
      toast.error('고정 상태 변경 실패');
    } else {
      fetchNotices();
    }
  };

  const handleDeleteNotice = async (id: number) => { 
    if (!window.confirm('정말 이 공지사항을 삭제하시겠습니까?')) return;

    toast.loading('삭제하는 중...');

    const { error } = await supabase
      .from('Notice')
      .delete()
      .eq('id', id);

    toast.dismiss();

    if (error) {
      toast.error('삭제에 실패했습니다.');
    } else {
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
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 scrollbar-hide">

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <>
            {/* Stats Cards */}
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

            {/* Recent Bookings */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h2 className="text-sm font-bold text-gray-900 mb-3">Recent Bookings</h2>
              <div className="space-y-3">
                {/* 🌟 MOCK_BOOKINGS 대신 실제 bookings 배열에서 최근 3개만 가져옵니다 */}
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

                  {/* 🌟 정리된 Accept / Reject 버튼 UI */}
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

              {/* 게스트가 한 명도 없을 경우 보여줄 메시지 */}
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
                      editingNoticeId 
                        ? 'bg-green-600 hover:bg-green-700' 
                        : 'bg-blue-600 hover:bg-blue-700'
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
                          <button 
                            onClick={() => handleEditClick(notice)}
                            className="text-xs text-blue-600 font-medium hover:underline"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteNotice(notice.id)}
                            className="text-xs text-red-400 font-medium hover:underline"
                          >
                            Delete
                          </button>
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
      <div className="bg-white border-t border-gray-100 px-4 py-3 flex justify-around sm:rounded-b-[40px]">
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