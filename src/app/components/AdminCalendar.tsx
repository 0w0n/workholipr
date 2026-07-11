import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { toast } from 'sonner';
import { Calendar as CalendarIcon, Save, Trash2, Tag, ShieldAlert } from 'lucide-react';

export function AdminCalendar() {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [eventType, setEventType] = useState('blocked');
  const [note, setNote] = useState('');

  const fetchEvents = async () => {
    const { data } = await supabase.from('CalendarEvent').select('*').order('date', { ascending: true });
    if (data) setEvents(data);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return toast.error('날짜를 선택해주세요.');
    
    toast.loading('저장 중...');
    
    // 이미 같은 날짜에 설정이 있다면 덮어씌우기 위해 upsert 사용 (충돌 방지)
    const { error } = await supabase
      .from('CalendarEvent')
      .upsert([{ date: selectedDate, type: eventType, note: eventType === 'note' ? note : null }], { onConflict: 'date' });
      
    toast.dismiss();
    if (error) {
      toast.error('저장 실패');
    } else {
      toast.success('캘린더 설정이 업데이트 되었습니다.');
      setSelectedDate('');
      setNote('');
      fetchEvents();
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('이 설정을 삭제하시겠습니까?')) return;
    await supabase.from('CalendarEvent').delete().eq('id', id);
    toast.success('삭제되었습니다.');
    fetchEvents();
  };

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h1 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <CalendarIcon className="text-blue-600" /> 관리자: 캘린더 일정 관리
        </h1>

        <form onSubmit={handleSave} className="space-y-4 bg-gray-50 p-5 rounded-2xl border border-gray-200">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">지정할 날짜</label>
            <input 
              type="date" 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">이벤트 타입</label>
            <div className="flex gap-3">
              <label className={`flex-1 flex justify-center items-center gap-2 py-3 border rounded-xl cursor-pointer transition ${eventType === 'blocked' ? 'border-red-500 bg-red-50 text-red-700' : 'bg-white text-gray-500'}`}>
                <input type="radio" name="type" value="blocked" checked={eventType === 'blocked'} onChange={() => setEventType('blocked')} className="hidden" />
                <ShieldAlert size={16} /> 예약 불가 (Blocked)
              </label>
              <label className={`flex-1 flex justify-center items-center gap-2 py-3 border rounded-xl cursor-pointer transition ${eventType === 'note' ? 'border-yellow-500 bg-yellow-50 text-yellow-700' : 'bg-white text-gray-500'}`}>
                <input type="radio" name="type" value="note" checked={eventType === 'note'} onChange={() => setEventType('note')} className="hidden" />
                <Tag size={16} /> 특이사항 메모 (Note)
              </label>
            </div>
          </div>

          {eventType === 'note' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">메모 내용 (말풍선에 표시됨)</label>
              <textarea 
                value={note} 
                onChange={(e) => setNote(e.target.value)}
                placeholder="예: 실외 수영장 청소로 이용 불가"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-blue-500"
                rows={2}
              />
            </div>
          )}

          <button type="submit" className="w-full py-4 bg-gray-900 text-white font-semibold rounded-xl flex justify-center items-center gap-2 active:scale-95 transition">
            <Save size={18} /> 설정 저장하기
          </button>
        </form>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold text-gray-900 mb-4">현재 설정된 날짜 목록</h2>
        <div className="space-y-3">
          {events.map((ev) => (
            <div key={ev.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <div>
                <p className="font-bold text-gray-900">{ev.date}</p>
                <div className="flex items-center gap-2 mt-1 text-sm">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${ev.type === 'blocked' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-700'}`}>
                    {ev.type === 'blocked' ? '예약 불가' : '메모'}
                  </span>
                  {ev.note && <span className="text-gray-500">{ev.note}</span>}
                </div>
              </div>
              <button onClick={() => handleDelete(ev.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {events.length === 0 && <p className="text-sm text-gray-500 text-center py-4">설정된 날짜가 없습니다.</p>}
        </div>
      </div>
    </div>
  );
}