import { useEffect, useState } from 'react';
import { ChevronLeft, KeyRound, Lock } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { supabase } from '../../supabase';
import loginBackgroundImage from '../../assets/login-background.jpg';

const LOGIN_BG = loginBackgroundImage;

export function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setHasRecoverySession(Boolean(data.session));
      setIsCheckingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasRecoverySession(true);
        setIsCheckingSession(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    if (password !== passwordConfirm) {
      toast.error('비밀번호가 서로 일치하지 않습니다.');
      return;
    }

    setIsSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsSaving(false);

    if (error) {
      toast.error('비밀번호를 변경하지 못했습니다. 링크가 만료됐다면 새 메일을 요청해주세요.');
      return;
    }

    await supabase.auth.signOut();
    toast.success('비밀번호가 변경되었습니다. 새 비밀번호로 로그인해주세요.');
    navigate('/login', { replace: true });
  };

  if (isCheckingSession) {
    return <div className="flex min-h-full flex-1 items-center justify-center bg-slate-950 text-slate-300">복구 링크를 확인 중...</div>;
  }

  if (!hasRecoverySession) {
    return (
      <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-5 bg-slate-950 px-8 text-center text-white">
        <KeyRound size={42} className="text-amber-300" />
        <div>
          <h1 className="text-2xl font-bold">유효하지 않은 링크입니다</h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">복구 링크가 만료됐거나 이미 사용되었습니다. 새 재설정 메일을 요청해주세요.</p>
        </div>
        <button onClick={() => navigate('/forgot-password')} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500">
          새 메일 요청하기
        </button>
      </div>
    );
  }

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

      <div className="relative z-10 flex-1 flex flex-col justify-end px-8 pb-12 pt-20">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="absolute top-10 left-6 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
          aria-label="로그인으로 돌아가기"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="mb-8 text-white">
          <h1 className="text-4xl font-bold mb-2 tracking-tight">새 비밀번호 설정</h1>
          <p className="text-gray-300 text-lg">변경할 비밀번호를 두 번 입력해주세요.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 w-full max-w-sm mx-auto">
          <div className="space-y-4 bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20">

          {[
            { id: 'new-password', label: '새 비밀번호', value: password, setter: setPassword },
            { id: 'new-password-confirm', label: '비밀번호 확인', value: passwordConfirm, setter: setPasswordConfirm },
          ].map(({ id, label, value, setter }) => (
            <div key={id}>
              <label htmlFor={id} className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2 block">{label}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  id={id}
                  type="password"
                  autoComplete="new-password"
                  value={value}
                  onChange={(event) => setter(event.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>
          ))}

          <button type="submit" disabled={isSaving} className="w-full mt-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-blue-600/30 transition-all disabled:cursor-not-allowed disabled:opacity-60">
            {isSaving ? '변경 중...' : '비밀번호 변경'}
          </button>
          </div>
        </form>
      </div>
    </div>
  );
}
