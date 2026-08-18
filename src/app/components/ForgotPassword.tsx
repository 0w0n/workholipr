import { useState } from 'react';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { supabase } from '../../supabase';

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
    <div className="flex min-h-full flex-1 flex-col bg-slate-950 px-6 py-8 text-white">
      <button
        type="button"
        onClick={() => navigate('/login')}
        className="flex w-fit items-center gap-2 text-sm text-slate-300 hover:text-white"
      >
        <ArrowLeft size={18} />
        로그인으로 돌아가기
      </button>

      <div className="flex flex-1 items-center justify-center">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm space-y-6 rounded-3xl border border-white/10 bg-white/10 p-6 shadow-2xl backdrop-blur-xl"
        >
          <div>
            <h1 className="text-2xl font-bold">비밀번호 찾기</h1>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              가입한 이메일을 입력하면 비밀번호를 변경할 수 있는 링크를 보내드립니다.
            </p>
          </div>

          {isSent ? (
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm leading-6 text-emerald-100">
              계정이 등록되어 있다면 <strong>{email.trim()}</strong>로 재설정 메일이 전송됩니다.
              받은편지함과 스팸함을 확인해주세요.
            </div>
          ) : (
            <div>
              <label htmlFor="recovery-email" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-white/10 bg-white/10 py-3 pl-10 pr-4 text-white placeholder-slate-500 outline-none transition focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          )}

          {isSent ? (
            <button
              type="button"
              onClick={() => setIsSent(false)}
              className="w-full rounded-xl border border-white/20 py-3 font-semibold hover:bg-white/10"
            >
              다른 이메일 입력
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={18} />
              {isSending ? '전송 중...' : '재설정 메일 보내기'}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
