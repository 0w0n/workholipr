import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ChevronLeft, CalendarDays, Save, Trash2, Tag, ShieldAlert } from 'lucide-react';
import { supabase } from '../../supabase';

type EventType = 'blocked' | 'note';

type CalendarEvent = {
  id: number;
  date: string;
  type: EventType;
  note: string | null;
};

export function AdminCalendar() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [eventType, setEventType] = useState<EventType>('blocked');
  const [note, setNote] = useState('');

  // 🌟 Supabase에서 데이터 불러오기
  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('CalendarEvent')
      .select('*')
      .order('date', { ascending: true });
      
    if (data) setEvents(data);
    if (error) console.error('Error fetching events:', error);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // 🌟 Supabase에 저장 (추가 및 덮어쓰기)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) {
      toast.error('날짜를 선택해주세요.');
      return;
    }

    toast.loading('저장 중...');

    const { error } = await supabase
      .from('CalendarEvent')
      .upsert(
        [{ date: selectedDate, type: eventType, note: eventType === 'note' ? note : null }], 
        { onConflict: 'date' }
      );

    toast.dismiss();

    if (error) {
      toast.error('저장 실패. 다시 시도해주세요.');
      console.error(error);
    } else {
      toast.success('캘린더 설정이 업데이트 되었습니다.');
      setSelectedDate('');
      setNote('');
      fetchEvents(); // 목록 새로고침
    }
  };

  // 🌟 Supabase에서 삭제
  const handleDelete = async (id: number) => {
    if (!window.confirm('이 설정을 삭제하시겠습니까?')) return;
    
    const { error } = await supabase
      .from('CalendarEvent')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('삭제 실패. 다시 시도해주세요.');
    } else {
      toast.success('삭제되었습니다.');
      fetchEvents(); // 목록 새로고침
    }
  };

  const sortedEvents = [...events].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
      {/* Header */}
      <div className="bg-white px-4 py-4 flex items-center gap-3 border-b border-gray-100 sticky top-0 z-10 pt-10 sm:pt-4">
        <button
          onClick={() => navigate('/admin')}
          className="p-2 rounded-full hover:bg-gray-100 transition"
        >
          <ChevronLeft size={24} className="text-gray-900" />
        </button>
        <div className="flex items-center gap-2">
          <CalendarDays size={20} className="text-blue-600" />
          <h1 className="text-lg font-bold text-gray-900">캘린더 일정 관리</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 scrollbar-hide pb-20">

        {/* Form Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          <p className="text-sm font-bold text-gray-900 mb-4">새 일정 추가</p>
          <form onSubmit={handleSave} className="space-y-4">

            {/* Date Picker */}
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                지정할 날짜
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
              />
            </div>

            {/* Event Type */}
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                이벤트 타입
              </label>
              <div className="flex gap-3">
                <label
                  className={`flex-1 flex justify-center items-center gap-2 py-3 border-2 rounded-2xl cursor-pointer transition text-sm font-semibold ${
                    eventType === 'blocked'
                      ? 'border-red-400 bg-red-50 text-red-600'
                      : 'border-gray-100 bg-gray-50 text-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="type"
                    value="blocked"
                    checked={eventType === 'blocked'}
                    onChange={() => setEventType('blocked')}
                    className="hidden"
                  />
                  <ShieldAlert size={16} />
                  예약 불가
                </label>
                <label
                  className={`flex-1 flex justify-center items-center gap-2 py-3 border-2 rounded-2xl cursor-pointer transition text-sm font-semibold ${
                    eventType === 'note'
                      ? 'border-yellow-400 bg-yellow-50 text-yellow-600'
                      : 'border-gray-100 bg-gray-50 text-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="type"
                    value="note"
                    checked={eventType === 'note'}
                    onChange={() => setEventType('note')}
                    className="hidden"
                  />
                  <Tag size={16} />
                  특이사항 메모
                </label>
              </div>
            </div>

            {/* Note Input */}
            {eventType === 'note' && (
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                  메모 내용
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="예: 실외 수영장 청소로 이용 불가"
                  rows={2}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 transition resize-none"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl shadow-lg shadow-blue-200 transition-all active:scale-95 flex justify-center items-center gap-2 text-sm"
            >
              <Save size={16} />
              설정 저장하기
            </button>
          </form>
        </div>

        {/* Event List Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          <p className="text-sm font-bold text-gray-900 mb-4">현재 설정된 날짜 목록</p>

          {sortedEvents.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">설정된 날짜가 없습니다.</p>
          ) : (
            <div className="space-y-3">
              {sortedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3"
                >
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-gray-900">{ev.date}</p>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          ev.type === 'blocked'
                            ? 'bg-red-50 text-red-500'
                            : 'bg-yellow-50 text-yellow-600'
                        }`}
                      >
                        {ev.type === 'blocked' ? '예약 불가' : '메모'}
                      </span>
                      {ev.note && (
                        <span className="text-xs text-gray-500 truncate max-w-[120px]">{ev.note}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(ev.id)}
                    className="p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}