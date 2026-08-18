import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../supabase';
import loginBackgroundImage from '../../assets/login-background.jpg';

const LOGIN_BG = loginBackgroundImage;
//로그인 배경화면 설정


export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // 폼 제출 시 페이지 리로드 방지

    // 1. 로딩 시작 (통신 중 버튼을 비활성화하는 용도로 쓸 수 있습니다)
    toast.loading('로그인 중...');

    // 2. Supabase에 이메일과 비밀번호를 보내서 확인 (비동기 통신)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    // 3. 결과 처리
    toast.dismiss(); // 로딩 알림 끄기
    
    // 간단한 유효성 검사 (실제 애플리케이션에서는 더 복잡한 로직이 필요)
    if (error) {
      toast.error('아이디 또는 패스워드가 일치하지 않습니다. 다시 시도해주세요.');
    } else {
      toast.success('로그인 성공! 환영합니다.');
      navigate('/Property'); // 로그인 성공 시 홈으로 이동
    }

    // 관리자 전용 로그인 
    if (email === 'admin@won.com' && password === '2051') {
      toast.success('관리자 모드로 접속합니다.');
      navigate('/Admin'); // 나중에 만들 관리자 전용 대시보드로 이동
      return; // 여기서 함수를 종료해서 아래의 Supabase 로직이 실행되지 않게 합니다.
    }

  };

  return (
    <div className="relative flex-1 flex flex-col h-full bg-black">
      {/* 배경화면 상세 설정 */}
      <div className="absolute inset-0 z-0">
        <img 
          src={LOGIN_BG} 
          alt="Won's Guesthouse neighborhood"
          className="w-full h-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
      </div>

      {/* 타이틀 문구 설정란 */}
      <div className="relative z-10 flex-1 flex flex-col justify-end px-8 pb-12 pt-20">
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight"> 
            Won's Guesthouse 
          </h1> 
          <p className="text-gray-300 text-lg">
            당신의 여행의 나날들을 이곳에서 특별하게. 
          </p> 
        </div>

        <form onSubmit={handleLogin} className="space-y-4 w-full max-w-sm mx-auto">
          <div className="space-y-4 bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20">
            <div>
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2 block">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2 block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
              <div className="mt-2 text-right">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-xs font-semibold text-blue-300 hover:text-blue-200 hover:underline"
                >
                  비밀번호를 잊으셨나요?
                </button>
              </div>
            </div>

            <button 
              type="submit"
              className="w-full mt-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 group"
            >
              Sign In
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          
          {/* Sign up 페이지로 이동하는 문구 */}
          <div className="text-center mt-6">
            <p className="text-gray-400 text-sm"> 
              계정이 없으신가요? <button type="button" 
              onClick={() => navigate('/signup')} 
              className="text-white font-semibold hover:underline">회원가입</button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
  
}
