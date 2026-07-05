import React from 'react';
import { useNavigate, useParams } from 'react-router';
import { ChevronLeft, Pin, Calendar, Tag } from 'lucide-react';
import { MOCK_NOTICES } from '../data/notices';

const CATEGORY_STYLE: Record<string, { label: string; className: string }> = {
  general:     { label: 'General',     className: 'bg-gray-100 text-gray-600' },
  maintenance: { label: 'Maintenance', className: 'bg-yellow-50 text-yellow-600' },
  event:       { label: 'Event',       className: 'bg-blue-50 text-blue-600' },
};

export function NoticeDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const notice = MOCK_NOTICES.find((n) => n.id === Number(id));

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

  const category = CATEGORY_STYLE[notice.category];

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
          {/* Pinned badge */}
          {notice.isPinned && (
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
              {notice.date}
            </span>
          </div>

          <hr className="border-gray-100" />

          {/* Body */}
          <p className="text-gray-600 text-sm leading-relaxed">
            {notice.content}
          </p>
        </div>

        {/* Back button */}
        <button
          onClick={() => navigate('/property')}
          className="w-full bg-white border border-gray-200 text-gray-700 font-semibold py-3.5 rounded-2xl transition hover:bg-gray-50 active:scale-95 text-sm"
        >
          Back to Property
        </button>
      </div>
    </div>
  );
}
