
import React, { useState } from 'react';
import { User, InstallationRequest } from '../types';
import InstallationForm from './InstallationForm';
import SolicitacoesList from './SolicitacoesList';
import Management from './Management';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [view, setView] = useState<'form' | 'list' | 'manage'>('form');
  const [editingRequest, setEditingRequest] = useState<InstallationRequest | null>(null);

  const handleEdit = (request: InstallationRequest) => {
    setEditingRequest(request);
    setView('form');
  };

  const clearEdit = () => {
    setEditingRequest(null);
  };

  const getCargoLabel = (role: string) => {
    const roles: Record<string, string> = {
      'administrador': 'Admin',
      'gerente': 'Gerente',
      'tecnico': 'Técnico',
      'vendedor': 'Vendedor',
      'pendente': 'Pendente'
    };
    return roles[role] || role;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      {/* Header Estilo Glassmorphism */}
      <header className="bg-blue-900/95 backdrop-blur-md text-white sticky top-0 z-[100] border-b border-white/10 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 md:py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <span className="text-xl">📡</span>
            </div>
            <div>
              <h1 className="text-lg font-black uppercase tracking-tighter leading-tight">Telecom<span className="text-blue-400">Cloud</span></h1>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">
                  {user.name} • <span className="text-white opacity-80">{getCargoLabel(user.role)}</span>
                </p>
              </div>
            </div>
          </div>
          
          <nav className="flex items-center p-1 bg-white/5 rounded-2xl border border-white/10 w-full md:w-auto">
            <button 
              onClick={() => { setView('form'); clearEdit(); }}
              className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${view === 'form' ? 'bg-white text-blue-900 shadow-xl' : 'text-blue-100 hover:bg-white/10'}`}
            >
              🚀 Novo Lançamento
            </button>
            <button 
              onClick={() => setView('list')}
              className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${view === 'list' ? 'bg-white text-blue-900 shadow-xl' : 'text-blue-100 hover:bg-white/10'}`}
            >
              📋 Histórico
            </button>
            {(user.role === 'administrador' || user.role === 'gerente') && (
              <button 
                onClick={() => setView('manage')}
                className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 ${view === 'manage' ? 'bg-white text-blue-900 shadow-xl' : 'text-blue-100 hover:bg-white/10'}`}
              >
                ⚙️ Ajustes
              </button>
            )}
            <div className="w-px h-6 bg-white/10 mx-2 hidden md:block"></div>
            <button 
              onClick={onLogout}
              className="px-4 py-2.5 rounded-xl text-red-300 hover:text-white hover:bg-red-500/20 transition-all"
              title="Sair do Sistema"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
              </svg>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
          {view === 'form' && (
            <InstallationForm 
              user={user} 
              editData={editingRequest} 
              onSuccess={() => { setView('list'); clearEdit(); }} 
            />
          )}
          {view === 'list' && (
            <SolicitacoesList 
              user={user} 
              onEdit={handleEdit} 
            />
          )}
          {view === 'manage' && (
            <Management user={user} />
          )}
        </div>
      </main>
      
      <footer className="py-6 text-center text-gray-400 text-[10px] font-bold uppercase tracking-widest border-t border-gray-100 bg-white">
        &copy; {new Date().getFullYear()} TelecomCloud Infrastructure Management • v2.5.0
      </footer>
    </div>
  );
};

export default Dashboard;
