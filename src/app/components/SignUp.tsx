import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Mail, Lock, User, ArrowRight, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../supabase';

const LOGIN_BG = "https://images.unsplash.com/photo-1769428003672-296f923d19b2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBsdXh1cnklMjBob3RlbCUyMGV4dGVyaW9yJTIwcG9vbHxlbnwxfHx8fDE3NzgyMzcwNjV8MA&ixlib=rb-4.1.0&q=80&w=1080";

export function SignUp() {
  const navigate = useNavigate();
  const [name, setName] = useState(''); //실제 예약자 이름
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(''); //기존 비밀번호

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. 기존 비밀번호 검증 로직 (그대로 유지)
    if (password !== confirm) {
      toast.error('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (password.length < 4) {
      toast.error('비밀번호는 4자리 이상이어야 합니다.');
      return;
    }

    toast.loading('회원가입 처리 중...');

    // 2. 1차 통신: Supabase Auth에 회원가입 요청
    // (이름이 겹치지 않게 결과값을 authData, authError로 이름을 바꿨습니다)
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email,
      password: password,
    });

    // 가입 실패 시 여기서 함수 종료
    if (authError) {
      toast.dismiss();
      toast.error(authError.message);
      return; 
    }

    // 3. 가입 성공! 생성된 유저의 고유 ID 꺼내기
    const userId = authData.user?.id;

    // 4. 2차 통신: 생성된 ID와 함께 프로필 테이블에 이름 저장하기
    if (userId) {

      const { error: profileError } = await supabase
      .from('guest_profiles')
      .insert([{
        id: userId,
        email: email,
        guest_name: name
      }])

      if (profileError) {
        toast.error(profileError.message);
        console.error('상세 에러:', profileError); //개발자 확인용
      }
    }

    toast.dismiss();
    toast.success('회원가입이 완료되었습니다! 로그인해주세요.');
    navigate('/'); 
  };

  return (
    <div className="relative flex-1 flex flex-col h-full bg-black">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img
          src={LOGIN_BG}
          alt="Luxury Hotel"
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-end px-8 pb-10 pt-16">
        {/* Back Button */}
        <button
          onClick={() => navigate('/login')}
          className="absolute top-10 left-6 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
            Join Us.
          </h1>
          <p className="text-gray-300 text-lg">
            Create your Hoteliq account.
          </p>
        </div>

        <form onSubmit={handleSignUp} className="space-y-4 w-full max-w-sm mx-auto">
          <div className="space-y-4 bg-white/10 backdrop-blur-xl p-6 rounded-3xl border border-white/20">
            {/* Name */}
            <div>
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2 block">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>

            {/* Email */}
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

            {/* Password */}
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
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2 block">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 group"
            >
              Create Account
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          <div className="text-center mt-4">
            <p className="text-gray-400 text-sm">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-white font-semibold hover:underline"
              >
                Sign in
              </button>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
