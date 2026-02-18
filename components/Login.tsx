
import React, { useState } from 'react';
import { User } from '../types';
import { supabase } from '../services/supabaseClient';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const isEmail = (val: string) => /^\S+@\S+\.\S+$/.test(val);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validação de 3 caracteres conforme solicitado
    if (password.length < 3) {
      setError('A senha deve ter pelo menos 3 caracteres');
      return;
    }

    setLoading(true);
    
    // Login Master Bypass
    if (identifier === 'adm' && password === 'adm') {
      try {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: 'admin@sistema.cloud',
          password: 'adm',
        });

        if (!authError && authData.user) {
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn("Bypass master sem conta real no Auth.");
      }

      onLoginSuccess({
        id: '00000000-0000-0000-0000-000000000000',
        email: 'admin@sistema.cloud',
        name: 'Administrador Master',
        role: 'administrador',
        approved: true
      });
      setLoading(false);
      return;
    }

    try {
      let loginEmail = identifier;

      if (!isEmail(identifier)) {
        const { data: profile, error: profileError } = await supabase
          .from('colaboradores')
          .select('email')
          .eq('nome', identifier)
          .maybeSingle();

        if (profileError) throw new Error("Erro ao verificar credenciais.");
        if (!profile) throw new Error("Usuário ou e-mail não encontrado.");
        
        loginEmail = profile.email;
      }

      const { error: authError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (authError) throw authError;
    } catch (err: any) {
      setError(err.message || 'Erro ao realizar login');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validação de 3 caracteres para o cadastro
    if (password.length < 3) {
      setError('A senha deve ter pelo menos 3 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: identifier,
        password,
        options: { data: { name: name || identifier.split('@')[0] } }
      });

      if (authError) {
        // Se o Supabase rejeitar por política de segurança, informamos o usuário
        if (authError.message.includes('at least 6 characters')) {
          throw new Error("O servidor exige senhas de 6 dígitos. Ajuste no console do Supabase ou use 6 caracteres.");
        }
        throw authError;
      }

      if (data?.user) {
        await supabase.from('colaboradores').insert([{
          id: data.user.id,
          email: identifier,
          nome: name || identifier.split('@')[0],
          cargo: 'pendente',
          aprovado: false
        }]);
      }

      setSuccess('Perfil criado! Agora aguarde a moderação do administrador.');
      setTimeout(() => setTab('login'), 4000);
    } catch (err: any) {
      setError(err.message || 'Erro ao realizar cadastro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-700 p-4 font-sans">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden p-10">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-blue-100 text-blue-900 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-6 shadow-inner">☁️</div>
          <h1 className="text-4xl font-black text-blue-900 mb-2 uppercase tracking-tighter">Sistema Cloud</h1>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Acesso Multi-Identidade</p>
        </div>

        <div className="flex gap-2 mb-10 bg-gray-100 p-1.5 rounded-2xl">
          <button 
            disabled={loading}
            onClick={() => { setTab('login'); setError(''); }}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase transition-all ${tab === 'login' ? 'bg-white text-blue-900 shadow-sm' : 'text-gray-400 hover:text-blue-900'}`}
          >
            Entrar
          </button>
          <button 
            disabled={loading}
            onClick={() => { setTab('register'); setError(''); }}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase transition-all ${tab === 'register' ? 'bg-white text-blue-900 shadow-sm' : 'text-gray-400 hover:text-blue-900'}`}
          >
            Cadastrar
          </button>
        </div>

        {error && <div className="mb-6 p-5 bg-red-50 border-l-4 border-red-500 text-red-700 text-[10px] font-black uppercase rounded-r-2xl animate-pulse">{error}</div>}
        {success && <div className="mb-6 p-5 bg-green-50 border-l-4 border-green-500 text-green-700 text-[10px] font-black uppercase rounded-r-2xl">{success}</div>}

        <form onSubmit={tab === 'login' ? handleLogin : handleRegister} className="space-y-5">
          {tab === 'register' && (
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">Seu Nome Completo</label>
              <input 
                type="text" 
                required 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-4 border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none bg-gray-50 font-bold"
                placeholder="EX: JOÃO DA SILVA"
              />
            </div>
          )}
          
          <div className="space-y-1">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">
              {tab === 'login' ? 'E-mail ou Nome' : 'E-mail Corporativo'}
            </label>
            <input 
              type={tab === 'login' ? 'text' : 'email'}
              required 
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-5 py-4 border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none bg-gray-50 font-bold"
              placeholder={tab === 'login' ? "NOME OU EMAIL" : "EMAIL@EMPRESA.COM"}
            />
          </div>

          <div className="space-y-1 relative">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">Senha</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                minLength={3}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-5 py-4 border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none bg-gray-50 font-bold pr-14"
                placeholder="••••••••"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-blue-900 transition-colors"
                title={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {tab === 'register' && (
            <div className="space-y-1">
              <label className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">Confirmar Senha</label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                minLength={3}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-5 py-4 border-2 border-gray-100 rounded-2xl focus:border-blue-900 focus:outline-none bg-gray-50 font-bold"
                placeholder="••••••••"
              />
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-5 bg-blue-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl hover:-translate-y-1 transition-all active:scale-95 disabled:opacity-50 disabled:translate-y-0"
          >
            {loading ? 'Aguarde...' : (tab === 'login' ? 'Acessar Console' : 'Criar Perfil Cloud')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
