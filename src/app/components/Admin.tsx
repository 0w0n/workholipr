import React, { useState, useEffect, FormEvent } from 'react';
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
import { MOCK_NOTICES } from '../data/notices';

type Tab = 'dashboard' | 'bookings' | 'guests' | 'notices' | 'settings';

const MOCK_BOOKINGS = [
  { id: 1, guest: 'Sarah M.', checkIn: 'May 20', checkOut: 'May 23', nights: 3, total: '$396', status: 'confirmed' },
  { id: 2, guest: 'James K.', checkIn: 'May 25', checkOut: 'May 27', nights: 2, total: '$264', status: 'pending' },
  { id: 3, guest: 'Yuna L.',  checkIn: 'Jun 01', checkOut: 'Jun 05', nights: 4, total: '$528', status: 'confirmed' },
  { id: 4, guest: 'Tom W.',   checkIn: 'Jun 10', checkOut: 'Jun 11', nights: 1, total: '$132', status: 'cancelled' },
];

const MOCK_GUESTS = [
  { id: 1, name: 'Sarah M.',  email: 'sarah@example.com',  stays: 3 },
  { id: 2, name: 'James K.',  email: 'james@example.com',  stays: 1 },
  { id: 3, name: 'Yuna L.',   email: 'yuna@example.com',   stays: 2 },
  { id: 4, name: 'Tom W.',    email: 'tom@example.com',    stays: 1 },
];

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
  status: string; // 'pending', 'confirmed', 'cancelled'
  created_at: string;
}

export function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  // 공지사항 작성을 위한 상태 변수들 추가
  const [isAddingNotice, setIsAddingNotice] = useState(false); // 폼 열기/닫기 상태
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeCategory, setNoticeCategory] = useState('general'); // 카테고리 기본값
  const [notices, setNotices] = useState<Notice[]>([]);
  const [editingNoticeId, setEditingNoticeId] = useState<number | null>(null);
  // 예약 목록을 담을 그릇 만들기
  const [bookings, setBookings] = useState<BookingType[]>([]);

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

  // 예약 데이터 불러오기 함수
  const fetchBookings = async () => {
    const { data, error } = await supabase
      .from('bookings') 
      .select('*')       
      .order('created_at', { ascending: false }); 

    if (error) {
      console.error('예약 불러오기 에러:', error);
    } else if (data) {
      // 🌟 이 로그를 보고 데이터가 진짜 넘어오는지, status값이 'pending'인지 확인하세요!
      console.log("가져온 예약 목록:", data);
      setBookings(data);
    }
  };
  useEffect(() => {
    fetchNotices();
    fetchBookings(); // 컴포넌트가 켜질 때 예약 목록도 같이 가져오기
  }, []);

  // 예약 상태 업데이트(승인/거절) 함수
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
      fetchBookings(); // 상태가 바뀌었으니 화면 새로고침!
    }
  };

  // 🌟 공지사항 등록 함수 추가(조건문으로 편집 함수로도 사용)
  const handleNoticeSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!noticeTitle.trim() || !noticeContent.trim()) {
      toast.error('제목과 내용을 모두 입력해주세요.');
      return;
    }

    toast.loading(editingNoticeId ? '공지사항을 수정하는 중...' : '공지사항을 등록하는 중...');

    // 1. 에러를 담을 변수를 하나 미리 만들어둡니다.
    let submitError;

    // 2. 조건에 따라 DB 통신만 다르게 처리합니다.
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

    // 3. 통신이 끝난 후 공통 로직을 한 번만 적어줍니다.
    if (submitError) {
      console.error('공지사항 저장 에러:', submitError);
      toast.error(editingNoticeId ? '수정에 실패했습니다.' : '등록에 실패했습니다.');
    } else {
      toast.success(editingNoticeId ? '성공적으로 수정되었습니다!' : '성공적으로 등록되었습니다!');
      // 성공 후 폼 닫기 및 초기화 (한 번만 적어주면 됩니다)
      setIsAddingNotice(false);
      setEditingNoticeId(null); // 🌟 편집 모드 해제를 위해 꼭 추가해주세요!
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeCategory('general');
      fetchNotices(); // 목록 새로고침
    }
  };
  
  // 🌟 공지사항 불러오기 함수
  const fetchNotices = async () => {
    const { data, error } = await supabase
      .from('Notice') 
      .select('*')    // '모든 데이터'를 가져오라는 뜻의 SQL 키워드입니다.
      .order('is_pinned', { ascending: false }) // 1. 고정한 글을 최상단에 정렬
      .order('created_at', { ascending: false }); // 2.최신 글이 위로 오도록 정렬

    if (error) {
      console.error('공지사항 불러오기 에러:', error);
    } else if (data) {
      setNotices(data); // 가져온 데이터를 리액트 상태 변수에 쏙 넣어줍니다.
    }
  };

  // 🌟 컴포넌트가 처음 렌더링될 때 딱 한 번 데이터를 가져옴
  useEffect(() => {
    fetchNotices();
  }, []);

  // 공지사항 상단 고정 함수
  const handleTogglePin = async (id: number, currentPinned: boolean) => {
    
    const { error } = await supabase
      .from('Notice')
      .update({ is_pinned: !currentPinned })
      .eq('id', id);

    if (error) {
      toast.error('고정 상태 변경 실패');
    } else {
      fetchNotices(); // 목록 새로고침
    }
  };

  //공지사항 삭제 함수
  const handleDeleteNotice = async (id: number) => { 
    // 사용자에게 진짜 지울지 한 번 더 물어보는 안전장치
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
      fetchNotices(); //목록 새로고침 
    }
  };

  //공지사항 편집 함수
  const handleEditNotice = (notice: Notice) => {
    setEditingNoticeId(notice.id);
    setNoticeTitle(notice.title);
    setNoticeContent(notice.content);
    setNoticeCategory(notice.category);
    setIsAddingNotice(true); // 편집 모드에서 폼 열기
  }

  //공지사항 수정 적용 함수
  const handleEditClick = (notice: Notice) => {
    setEditingNoticeId(notice.id);       // 지금 수정할 글의 ID 기억하기
    setNoticeTitle(notice.title);        // 입력창에 기존 제목 채우기
    setNoticeContent(notice.content);    // 입력창에 기존 내용 채우기
    setNoticeCategory(notice.category);  // 기존 카테고리 선택해두기
    setIsAddingNotice(true);             // *중요: 닫혀있던 작성 폼 열어주기!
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
                <p className="text-2xl font-bold text-gray-900">12</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Bookings</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-green-50 rounded-xl flex items-center justify-center mb-3">
                  <TrendingUp size={20} className="text-green-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">$1,584</p>
                <p className="text-xs text-gray-500 mt-0.5">Revenue (May)</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center mb-3">
                  <Users size={20} className="text-purple-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">8</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Guests</p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 bg-yellow-50 rounded-xl flex items-center justify-center mb-3">
                  <Clock size={20} className="text-yellow-600" />
                </div>
                <p className="text-2xl font-bold text-gray-900">2</p>
                <p className="text-xs text-gray-500 mt-0.5">Pending</p>
              </div>
            </div>

            {/* Recent Bookings */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
              <h2 className="text-sm font-bold text-gray-900 mb-3">Recent Bookings</h2>
              <div className="space-y-3">
                {MOCK_BOOKINGS.slice(0, 3).map((b) => (
                  <div key={b.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{b.guest}</p>
                      <p className="text-xs text-gray-400">{b.checkIn} → {b.checkOut}</p>
                    </div>
                    {statusBadge(b.status)}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
            <h2 className="text-sm font-bold text-gray-900 mb-4">All Bookings</h2>
            <div className="space-y-4">
              
              {/* 🌟 MOCK_BOOKINGS 대신 진짜 DB 상태 변수인 bookings를 순회합니다! */}
              {bookings.map((booking) => (
                <div key={booking.id} className="border border-gray-100 rounded-2xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    {/* DB 컬럼명에 맞게 booking.guest_name 으로 수정 */}
                    <p className="text-sm font-bold text-gray-900"><span>{booking.guest_name}</span></p>
                    {statusBadge(booking.status)}
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mb-3">
                    {/* DB 컬럼명에 맞게 수정 */}
                    <span>{booking.check_in} → {booking.check_out}</span>
                    <span className="font-semibold text-gray-800">{booking.guests_count} Guests</span>
                  </div>

                  {/* 🌟 버튼들을 개별 예약 카드 내부로 쏙 넣었습니다. (pending 상태일 때만 보이도록 조건 추가) */}
                  {booking.status === 'pending' && (
                    <div className="flex gap-4 justify-end border-t border-gray-50 pt-3">
                      {/* <button 
                        onClick={() => handleUpdateBookingStatus(booking.id, 'confirmed')}
                        className="text-xs font-bold text-green-600 hover:text-green-700 transition"
                      >
                        <span>Accept</span>
                      </button> */}
                      <div className="flex gap-4 justify-end border-t border-gray-50 pt-3">
                      <button onClick={() => handleUpdateBookingStatus(booking.id, 'confirmed')} className="...">
                      Accept (테스트)
                      </button>
                      </div>
                      <button 
                        onClick={() => handleUpdateBookingStatus(booking.id, 'cancelled')}
                        className="text-xs font-bold text-red-500 hover:text-red-600 transition"
                      >
                        <span>Reject</span>
                      </button>
                    </div>
                  )}

                </div>
              ))}
              
              {/* 예약이 하나도 없을 때 보여줄 메시지 (선택 사항) */}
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
              {MOCK_GUESTS.map((g) => (
                <div key={g.id} className="flex items-center gap-3 border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm shrink-0">
                    {g.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{g.name}</p>
                    <p className="text-xs text-gray-400 truncate">{g.email}</p>
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">{g.stays} stays</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notices Tab */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            
            {/* 1. 조건부 렌더링: 폼을 보여주거나, 새 글 버튼을 보여주거나 */}
            {isAddingNotice ? (
              
              /* [A] 공지사항 작성 및 수정 폼 (isAddingNotice가 true일 때) */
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

              /* [B] 새 공지사항 작성 버튼 (isAddingNotice가 false일 때) */
              <button 
                onClick={() => setIsAddingNotice(true)}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 text-sm"
              >
                <Plus size={18} />
                New Notice
              </button>

            )}

            {/* 2. 공지사항 목록 표시 영역 (항상 표시됨) */}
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
                          {/* 🌟 수정 버튼에 이전에 만든 handleEditClick 연결 */}
                          <button 
                            onClick={() => handleEditClick(notice)}
                            className="text-xs text-blue-600 font-medium hover:underline"
                          >
                            Edit
                          </button>
                          {/* 🌟 삭제 버튼에 handleDeleteNotice 연결 */}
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
