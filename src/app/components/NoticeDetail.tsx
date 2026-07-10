import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ChevronLeft, ChevronRight, Pin, Calendar, Tag } from 'lucide-react';
import { supabase } from '../../supabase';

const CATEGORY_STYLE: Record<string, { label: string; className: string }> = {
  general:     { label: 'General',     className: 'bg-gray-100 text-gray-600' },
  maintenance: { label: 'Maintenance', className: 'bg-yellow-50 text-yellow-600' },
  event:       { label: 'Event',       className: 'bg-blue-50 text-blue-600' },
};

export function NoticeDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  // 실제 데이터를 담을 상태와 로딩 상태 추가
  const [notice, setNotice] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 이전 글, 다음 글의 ID를 기억할 상태 변수 추가
  const [prevNoticeId, setPrevNoticeId] = useState<string | null>(null);
  const [nextNoticeId, setNextNoticeId] = useState<string | null>(null);

  // Supabase 연동: URL의 id와 일치하는 데이터 1개 불러오기
  useEffect(() => {
    const fetchNoticeDetail = async () => {
      setIsLoading(true);

      // 1. 현재 화면에 띄울 공지사항 데이터 불러오기
      const { data: currentData, error: currentError } = await supabase
        .from('Notice')
        .select('*')
        .eq('id', id)
        .single();

      if (currentError) {
        console.error('공지사항 불러오기 에러:', currentError);
        setIsLoading(false);
        return;
      }
      setNotice(currentData);

      // 2. 전체 공지사항 ID 목록을 (목록 화면과 완벽히 똑같은 정렬 기준으로) 불러오기
      const { data: allData, error: allError } = await supabase
        .from('Notice')
        .select('id')
        .order('is_pinned', { ascending: false }) // 고정글 우선
        .order('created_at', { ascending: false }); // 최신순

      if (!allError && allData) {
        // 현재 보고 있는 공지사항이 전체 목록 중 몇 번째(Index)인지 찾기
        const currentIndex = allData.findIndex(n => n.id.toString() === id);

        if (currentIndex !== -1) {
          // 다음 글(위쪽/더 최신): 현재 인덱스보다 1 작을 때
          setNextNoticeId(currentIndex > 0 ? allData[currentIndex - 1].id.toString() : null);
          
          // 이전 글(아래쪽/더 오래됨): 현재 인덱스보다 1 클 때
          setPrevNoticeId(currentIndex < allData.length - 1 ? allData[currentIndex + 1].id.toString() : null);
        }
      }

      setIsLoading(false);
    };

    fetchNoticeDetail();
  }, [id]); // 주소(id)가 바뀔 때마다 useEffect가 다시 실행되도록 의존성 배열에 id를 넣습니다.

  // 로딩 중일 때 보여줄 UI (기존 레이아웃 톤 앤 매너 유지)
  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 gap-4">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-gray-400 text-sm">Loading notice...</p>
      </div>
    );
  }

  // 기존과 동일한 예외 처리 (데이터가 없을 때)
  if (!notice) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 gap-4">
        <p className="text-gray-400 text-sm">Notice not found.</p>
        <button
          onClick={() => navigate('/property')}
          className="text-blue-600 text-sm font-semibold hover:underline"
        >
          Back to Property
        </button>
      </div>
    );
  }

  // 카테고리 매핑 (데이터베이스 값과 연결)
  const category = CATEGORY_STYLE[notice.category] || CATEGORY_STYLE['general'];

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
        <h1 className="text-lg font-bold text-gray-900">Notice</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5 scrollbar-hide">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-4">
          
          {/* Pinned badge (DB 컬럼명 notice.is_pinned 로 변경) */}
          {notice.is_pinned && (
            <div className="flex items-center gap-1.5 text-blue-600">
              <Pin size={14} className="fill-blue-600" />
              <span className="text-xs font-semibold">Pinned</span>
            </div>
          )}

          {/* Title */}
          <h2 className="text-xl font-bold text-gray-900 leading-snug">
            {notice.title}
          </h2>

          {/* Meta */}
          <div className="flex items-center gap-3">
            <span className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${category.className}`}>
              <Tag size={11} />
              {category.label}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Calendar size={12} />
              {/* 날짜 데이터를 보기 좋게 변환 */}
              {new Date(notice.created_at).toLocaleDateString()}
            </span>
          </div>

          <hr className="border-gray-100" />

          {/* Body (엔터 친 부분 줄바꿈을 위해 whitespace-pre-wrap 추가) */}
          <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
            {notice.content}
          </p>
        </div>

        {/* 🌟 수정된 하단 이동 버튼 영역 */}
        <div className="flex gap-3 pt-2">
          {/* 이전 글 버튼 */}
          <button
            onClick={() => prevNoticeId && navigate(`/notice/${prevNoticeId}`)}
            disabled={!prevNoticeId} // 이전 글이 없으면(가장 마지막 글이면) 버튼 비활성화
            className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 font-semibold py-3.5 rounded-2xl transition hover:bg-gray-50 active:scale-95 text-sm disabled:opacity-40 disabled:pointer-events-none"
          >
            <ChevronLeft size={18} />
            이전 공지
          </button>
          
          {/* 다음 글 버튼 */}
          <button
            onClick={() => nextNoticeId && navigate(`/notice/${nextNoticeId}`)}
            disabled={!nextNoticeId} // 다음 글이 없으면(가장 첫 번째 글이면) 버튼 비활성화
            className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 font-semibold py-3.5 rounded-2xl transition hover:bg-gray-50 active:scale-95 text-sm disabled:opacity-40 disabled:pointer-events-none"
          >
            다음 공지
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}