import { useState } from 'react';
import { ChevronLeft, Mail, Send } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { supabase } from '../../supabase';
import loginBackgroundImage from '../../assets/login-background.jpg';

const LOGIN_BG = loginBackgroundImage;

export function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;

    setIsSending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setIsSending(false);

    if (error) {
      toast.error(
        error.status === 429
          ? '잠시 후 다시 시도해주세요.'
          : '재설정 메일을 보내지 못했습니다. 다시 시도해주세요.',
      );
      return;
    }

    setIsSent(true);
    toast.success('비밀번호 재설정 안내를 확인해주세요.');
  };

  return (
    <div className="relative flex-1 flex flex-col h-full bg-black">
      <div className="absolute inset-0 z-0">
        <img
          src={LOGIN_BG}
          alt="Won's Guesthouse neighborhood"
          className="w-full h-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
      </div>

      <button
        type="button"
        onClick={() => navigate('/login')}
        className="absolute z-20 top-10 left-6 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
        aria-label="로그인으로 돌아가기"
      >
        <ChevronLeft size={22} />
      </button>

      <div className="relative z-10 flex-1 flex flex-col justify-end px-8 pb-12 pt-20">
        <div className="mb-8 text-white">
          <h1 className="text-4xl font-bold mb-2 tracking-tight">비밀번호 찾기</h1>
          <p className="text-gray-300 text-lg">가입한 이메일로 재설정 링크를 보내드려요.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 w-full max-w-sm mx-auto"
        >
          <div className="space-y-5 bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20">

          {isSent ? (
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm leading-6 text-emerald-100">
              계정이 등록되어 있다면 <strong>{email.trim()}</strong>로 재설정 메일이 전송됩니다.
              받은편지함과 스팸함을 확인해주세요.
            </div>
          ) : (
            <div>
              <label htmlFor="recovery-email" className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2 block">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>
          )}

          {isSent ? (
            <button
              type="button"
              onClick={() => setIsSent(false)}
              className="w-full rounded-xl border border-white/20 py-3 font-semibold text-white hover:bg-white/10"
            >
              다른 이메일 입력
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={18} />
              {isSending ? '전송 중...' : '재설정 메일 보내기'}
            </button>
          )}
          </div>
        </form>
      </div>
    </div>
  );
}
