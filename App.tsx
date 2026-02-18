
import React, { useState, useEffect } from 'react';
import { User, UserRole } from './types';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { supabase } from './services/supabaseClient';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrCreateProfile = async (authId: string, email: string, metadataName?: string) => {
    // Tenta buscar na nova tabela 'colaboradores'
    const { data: profile, error } = await supabase
      .from('colaboradores')
      .select('*')
      .eq('id', authId)
      .maybeSingle();

    if (profile) {
      return {
        id: profile.id,
        email: profile.email,
        name: profile.nome,
        role: profile.cargo,
        approved: profile.aprovado
      } as User;
    }

    // Se não existir, cria na tabela 'colaboradores'
    const newName = metadataName || email.split('@')[0];
    const { data: newProfile, error: insertError } = await supabase
      .from('colaboradores')
      .insert([{
        id: authId,
        email: email,
        nome: newName,
        cargo: 'pendente',
        aprovado: false
      }])
      .select()
      .single();

    if (newProfile) {
      return {
        id: newProfile.id,
        email: newProfile.email,
        name: newProfile.nome,
        role: newProfile.cargo,
        approved: newProfile.aprovado
      } as User;
    }

    return null;
  };

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        const profile = await fetchOrCreateProfile(
          session.user.id, 
          session.user.email || '', 
          session.user.user_metadata?.name
        );
        setCurrentUser(profile);
      }
      setLoading(false);
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const profile = await fetchOrCreateProfile(
          session.user.id, 
          session.user.email || '', 
          session.user.user_metadata?.name
        );
        setCurrentUser(profile);
      } else {
        setCurrentUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-blue-900 gap-4 font-sans">
        <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
        <div className="text-white text-xl font-bold tracking-widest uppercase italic">Sincronizando Cloud...</div>
      </div>
    );
  }

  if (currentUser && !currentUser.approved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-900 p-6 text-center font-sans">
        <div className="bg-white p-12 rounded-[3rem] shadow-2xl max-w-lg border border-white/20">
          <div className="text-6xl mb-6">⏳</div>
          <h1 className="text-3xl font-black text-blue-900 uppercase tracking-tighter mb-4">Aguardando Aprovação</h1>
          <p className="text-gray-500 font-medium mb-8 leading-relaxed">
            Olá, <span className="font-bold text-blue-700">{currentUser.name}</span>! Sua conta está no sistema, mas o administrador precisa aprovar seu acesso.
          </p>
          <div className="bg-blue-50 p-4 rounded-2xl mb-8">
            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Seu ID de Acesso</p>
            <p className="font-mono text-xs text-blue-900 break-all">{currentUser.id}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full py-5 bg-gray-100 text-gray-500 rounded-2xl font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-600 transition-all border border-gray-200"
          >
            Sair da Conta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans">
      {!currentUser ? (
        <Login onLoginSuccess={(user) => setCurrentUser(user)} /> 
      ) : (
        <Dashboard user={currentUser} onLogout={handleLogout} />
      )}
    </div>
  );
};

export default App;
