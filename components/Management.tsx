
import React, { useState, useEffect, useCallback } from 'react';
import { User, Client, AuditLog, RadioItem, UserRole, ConfigOption, Address, FrequencyConfig } from '../types';
import { apiService } from '../services/apiService';
import { aiService } from '../services/aiService';

interface ManagementProps {
  user: User;
}

type ConfigTab = 'itens' | 'clientes' | 'equipe' | 'nuvem';
type DeleteTarget = 
  | { type: 'user', data: User } 
  | { type: 'client', data: Client } 
  | { type: 'radio', data: RadioItem }
  | { type: 'config', table: string, data: ConfigOption }
  | { type: 'freq', data: FrequencyConfig }
  | null;

// Função auxiliar para detectar banda
const getBandaFromFreq = (freq: string): string => {
  const f = parseFloat(freq.replace(',', '.'));
  if (isNaN(f)) return 'Indefinida';
  if (f >= 30 && f <= 300) return 'VHF';
  if (f > 300 && f <= 400) return 'UHF baixa';
  if (f > 400 && f <= 900) return 'UHF alta';
  return 'Outras';
};

const SidebarItem = ({ 
  id, 
  icon, 
  label, 
  activeTab, 
  loading, 
  actionLoading, 
  onClick 
}: { 
  id: ConfigTab, 
  icon: string, 
  label: string, 
  activeTab: ConfigTab, 
  loading: boolean, 
  actionLoading: boolean, 
  onClick: (id: ConfigTab) => void 
}) => (
  <button 
    disabled={loading || actionLoading}
    onClick={() => onClick(id)}
    className={`flex items-center gap-3 md:gap-4 px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all duration-300 shrink-0 ${
      activeTab === id 
        ? 'bg-blue-900 text-white shadow-lg md:shadow-xl' 
        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-50'
    }`}
  >
    <span className="text-sm md:text-base">{icon}</span>
    <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest whitespace-nowrap">{label}</span>
  </button>
);

const ConfigList = ({ 
  title, 
  items, 
  table, 
  onAdd, 
  value, 
  setter, 
  onDeleteRequest,
  onUpdate
}: { 
  title: string, 
  items: ConfigOption[], 
  table: string, 
  onAdd: () => void, 
  value: string, 
  setter: (v: string) => void,
  onDeleteRequest: (item: ConfigOption) => void,
  onUpdate: (id: number, newNome: string) => Promise<void>
}) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleStartEdit = (item: ConfigOption) => {
    setEditingId(item.id);
    setEditValue(item.nome);
  };

  const handleSave = async (id: number) => {
    if (!editValue) return;
    await onUpdate(id, editValue);
    setEditingId(null);
  };

  return (
    <div className="bg-white p-5 md:p-6 rounded-2xl md:rounded-3xl border border-gray-100 shadow-sm space-y-4 h-full">
      <h4 className="text-[9px] md:text-[10px] font-black text-blue-900 uppercase tracking-widest">{title}</h4>
      <div className="flex gap-2">
        <input 
          placeholder="Adicionar..." 
          value={value} 
          onChange={e => setter(e.target.value)} 
          className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-lg md:rounded-xl text-[11px] font-bold outline-none focus:border-blue-900 shadow-inner" 
        />
        <button onClick={onAdd} className="bg-blue-900 text-white px-3 md:px-4 rounded-lg md:rounded-xl text-[9px] font-black uppercase">Add</button>
      </div>
      <div className="space-y-1.5 max-h-60 overflow-auto pr-2 custom-scrollbar">
        {items.map(item => (
          <div key={item.id} className="flex justify-between items-center p-2.5 bg-gray-50 rounded-lg md:rounded-xl group">
            {editingId === item.id ? (
              <div className="flex-1 flex gap-2">
                <input 
                  autoFocus
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  className="flex-1 text-[10px] font-bold p-1 border rounded"
                />
                <button onClick={() => handleSave(item.id)} className="text-green-500">✅</button>
                <button onClick={() => setEditingId(null)} className="text-gray-400">❌</button>
              </div>
            ) : (
              <>
                <span className="text-[10px] md:text-xs font-bold text-gray-700 uppercase">{item.nome}</span>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleStartEdit(item)} className="text-gray-300 hover:text-blue-500">✏️</button>
                  <button onClick={() => onDeleteRequest(item)} className="text-gray-300 hover:text-red-500">🗑️</button>
                </div>
              </>
            )}
          </div>
        ))}
        {items.length === 0 && <p className="text-[8px] italic text-gray-400 p-2">Sem opções.</p>}
      </div>
    </div>
  );
};

const Management: React.FC<ManagementProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<ConfigTab>('equipe');
  const [users, setUsers] = useState<User[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [radios, setRadios] = useState<RadioItem[]>([]);
  
  const [tecnologias, setTecnologias] = useState<ConfigOption[]>([]);
  const [bandas, setBandas] = useState<ConfigOption[]>([]);
  const [baterias, setBaterias] = useState<ConfigOption[]>([]);
  const [frequencias, setFrequencias] = useState<FrequencyConfig[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<DeleteTarget>(null);

  const [isRadioModalOpen, setIsRadioModalOpen] = useState(false);
  const [editingRadioOriginal, setEditingRadioOriginal] = useState<string | null>(null);
  const [currentRadio, setCurrentRadio] = useState<RadioItem>({
    modelo: '', marca: '', tecnologias_suportadas: [], bandas_suportadas: []
  });
  const [isSearchingIA, setIsSearchingIA] = useState(false);
  const [searchStatus, setSearchStatus] = useState('');
  const [searchSources, setSearchSources] = useState<{ uri: string; title: string }[]>([]);

  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('tecnico');
  const [newClientName, setNewClientName] = useState('');
  const [newLocName, setNewLocName] = useState('');
  const [newAddr, setNewAddr] = useState('');
  
  const [newTec, setNewTec] = useState('');
  const [newBanda, setNewBanda] = useState('');
  const [newBat, setNewBat] = useState('');

  const [newFreqType, setNewFreqType] = useState<'Repetidora' | 'Ponto a Ponto'>('Repetidora');
  const [newFreqRX, setNewFreqRX] = useState('');
  const [newFreqTX, setNewFreqTX] = useState('');

  const [editingClient, setEditingClient] = useState<string | null>(null);
  const [editClientValue, setEditClientValue] = useState('');
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [editAddrNome, setEditAddrNome] = useState('');
  const [editAddrValue, setEditAddrValue] = useState('');
  
  const loadTabData = useCallback(async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'equipe':
          const uData = await apiService.getUsers();
          setUsers(uData);
          break;
        case 'clientes':
          const cData = await apiService.getClients();
          setClients(cData);
          break;
        case 'itens':
          const [rData, tData, bData, batData, fData] = await Promise.all([
            apiService.getRadios(),
            apiService.getConfigOptions('tecnologias'),
            apiService.getConfigOptions('bandas'),
            apiService.getConfigOptions('baterias'),
            apiService.getFrequencias()
          ]);
          setRadios(rData);
          setTecnologias(tData);
          setBandas(bData);
          setBaterias(batData);
          setFrequencias(fData);
          break;
        case 'nuvem':
          const lData = await apiService.getLogs();
          setLogs(lData);
          break;
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const executeDelete = async () => {
    if (!confirmDelete || actionLoading) return;
    setActionLoading(true);
    const target = confirmDelete;
    setConfirmDelete(null);
    try {
      if (target.type === 'user') await apiService.deleteUser(target.data.id!, target.data.name, user.name);
      else if (target.type === 'client') await apiService.deleteClient(target.data.id, target.data.nome, user.name);
      else if (target.type === 'radio') await apiService.deleteRadio(target.data.modelo, user.name);
      else if (target.type === 'config') await apiService.deleteConfigOption(target.table, target.data.id, target.data.nome, user.name);
      else if (target.type === 'freq') await apiService.deleteFrequencia(target.data.id, user.name);
      await loadTabData();
    } catch (err: any) {
      alert(`Falha: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateUser = async (targetUser: User, newApproved?: boolean, newRole?: UserRole) => {
    if (!targetUser.id || actionLoading) return;
    setActionLoading(true);
    try {
      await apiService.updateUserStatus(
        targetUser.id, 
        newApproved !== undefined ? newApproved : targetUser.approved, 
        newRole !== undefined ? newRole : targetUser.role, 
        user.name
      );
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddConfig = async (table: string, value: string, setter: (v: string) => void) => {
    if (!value || actionLoading) return;
    setActionLoading(true);
    try {
      await apiService.addConfigOption(table, value, user.name);
      setter('');
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddFrequencia = async () => {
    if (!newFreqRX || actionLoading) return;
    setActionLoading(true);
    try {
      await apiService.addFrequencia({
        tipo: newFreqType,
        rx: newFreqRX,
        tx: newFreqType === 'Ponto a Ponto' ? newFreqRX : newFreqTX
      }, user.name);
      setNewFreqRX('');
      setNewFreqTX('');
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateConfig = async (table: string, id: number, newNome: string) => {
    setActionLoading(true);
    try {
      await apiService.updateConfigOption(table, id, newNome, user.name);
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAISearch = async () => {
    if (!currentRadio.modelo || isSearchingIA) return;
    setIsSearchingIA(true);
    setSearchStatus('Pesquisando hardware...');
    setSearchSources([]);
    
    try {
      setTimeout(() => setSearchStatus('Consultando Google Search...'), 800);
      
      const specs = await aiService.getRadioSpecs(
        currentRadio.modelo, 
        tecnologias.map(t => t.nome),
        bandas.map(b => b.nome)
      );

      setSearchStatus('Mapeando especificações...');
      setSearchSources(specs.sources);

      setCurrentRadio(prev => {
        if (specs.brand === "Não encontrado") {
          return {
            ...prev,
            marca: "Não encontrado",
            tecnologias_suportadas: [],
            bandas_suportadas: []
          };
        }

        const matchedTechs = tecnologias
          .filter(t => specs.techs.some(st => st.toLowerCase().includes(t.nome.toLowerCase())))
          .map(t => t.nome);

        const matchedBands = bandas
          .filter(b => specs.bands.some(sb => sb.toLowerCase().includes(b.nome.toLowerCase())))
          .map(b => b.nome);

        return {
          ...prev,
          marca: specs.brand || prev.marca,
          tecnologias_suportadas: matchedTechs.length > 0 ? matchedTechs : prev.tecnologias_suportadas,
          bandas_suportadas: matchedBands.length > 0 ? matchedBands : prev.bandas_suportadas
        };
      });
    } finally {
      setIsSearchingIA(false);
      setSearchStatus('');
    }
  };

  const saveRadio = async () => {
    if (!currentRadio.modelo) return;
    setActionLoading(true);
    try {
      if (editingRadioOriginal) {
        await apiService.updateRadioModel(editingRadioOriginal, currentRadio, user.name);
      } else {
        await apiService.addRadioModel(currentRadio, user.name);
      }
      setIsRadioModalOpen(false);
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const toggleSelection = (field: 'tecnologias_suportadas' | 'bandas_suportadas', value: string) => {
    setCurrentRadio(prev => {
      const current = prev[field] || [];
      const updated = current.includes(value) 
        ? current.filter(v => v !== value) 
        : [...current, value];
      return { ...prev, [field]: updated };
    });
  };

  const handleUpdateClient = async (id: string) => {
    if (!editClientValue) return;
    setActionLoading(true);
    try {
      await apiService.updateClient(id, editClientValue, user.name);
      setEditingClient(null);
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateAddress = async (id: string) => {
    if (!editAddrValue) return;
    setActionLoading(true);
    try {
      await apiService.updateAddress(id, editAddrNome, editAddrValue, user.name);
      setEditingAddressId(null);
      await loadTabData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Agrupamento de frequências
  const groupedFreqs = {
    'VHF': frequencias.filter(f => getBandaFromFreq(f.rx) === 'VHF'),
    'UHF baixa': frequencias.filter(f => getBandaFromFreq(f.rx) === 'UHF baixa'),
    'UHF alta': frequencias.filter(f => getBandaFromFreq(f.rx) === 'UHF alta'),
    'Outras': frequencias.filter(f => !['VHF', 'UHF baixa', 'UHF alta'].includes(getBandaFromFreq(f.rx)))
  };

  return (
    <div className="flex flex-col md:flex-row bg-white rounded-3xl md:rounded-[2.5rem] shadow-sm min-h-[70vh] md:min-h-[80vh] overflow-hidden border border-gray-100 relative">
      
      {confirmDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-blue-900/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm p-8 md:p-10 rounded-[2rem] text-center animate-in zoom-in duration-200">
            <h3 className="text-xl md:text-2xl font-black text-blue-900 uppercase tracking-tighter mb-4">Confirmar Exclusão?</h3>
            <p className="text-gray-500 text-[11px] md:text-xs font-medium mb-8">Esta ação removerá o item permanentemente da cloud.</p>
            <div className="flex flex-col gap-2">
              <button onClick={executeDelete} className="w-full py-4 bg-red-600 text-white rounded-xl font-black uppercase text-[10px]">Excluir agora</button>
              <button onClick={() => setConfirmDelete(null)} className="w-full py-4 bg-gray-100 text-gray-400 rounded-xl font-black uppercase text-[10px]">Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {isRadioModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-blue-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] p-8 md:p-10 rounded-[2.5rem] shadow-2xl overflow-y-auto animate-in fade-in zoom-in duration-200">
            <header className="mb-8 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-blue-900 uppercase tracking-tighter">
                  {editingRadioOriginal ? 'Editar Equipamento' : 'Novo Equipamento'}
                </h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Definições Técnicas de Hardware</p>
              </div>
              <button onClick={() => setIsRadioModalOpen(false)} className="text-gray-400 hover:text-blue-900 text-3xl font-bold">&times;</button>
            </header>

            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">Modelo de Rádio</label>
                  <div className="flex gap-2">
                    <input 
                      placeholder="Ex: DEP450" 
                      value={currentRadio.modelo} 
                      onChange={e => setCurrentRadio(prev => ({ ...prev, modelo: e.target.value }))}
                      className="flex-1 p-4 bg-gray-50 border-2 border-transparent focus:border-blue-900 rounded-2xl font-bold outline-none" 
                    />
                    <button 
                      onClick={handleAISearch}
                      disabled={isSearchingIA || !currentRadio.modelo}
                      title="Pesquisar especificações via IA"
                      className="w-14 bg-blue-900 text-white rounded-2xl flex items-center justify-center hover:bg-blue-800 transition-all disabled:opacity-50 relative overflow-hidden"
                    >
                      {isSearchingIA ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : "🔍"}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">Marca (Fabricante)</label>
                  <input 
                    placeholder="Ex: Motorola" 
                    value={currentRadio.marca} 
                    onChange={e => setCurrentRadio(prev => ({ ...prev, marca: e.target.value }))}
                    className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-900 rounded-2xl font-bold outline-none" 
                  />
                </div>
              </div>

              {isSearchingIA && (
                <div className="bg-blue-50 p-4 rounded-xl flex items-center gap-3 animate-pulse border border-blue-100">
                  <div className="w-4 h-4 border-2 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-[10px] font-black text-blue-900 uppercase tracking-widest">{searchStatus}</span>
                </div>
              )}

              {searchSources.length > 0 && (
                <div className="bg-blue-50/30 p-4 rounded-xl space-y-2 border border-blue-100">
                  <label className="text-[9px] font-black text-blue-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <span>📚</span> Fontes de Pesquisa Cloud
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {searchSources.map((src, idx) => (
                      <a 
                        key={idx} 
                        href={src.uri} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-[9px] font-bold text-blue-600 bg-white border border-blue-100 px-2 py-1 rounded hover:bg-blue-600 hover:text-white transition-all"
                      >
                        {src.title || 'Referência Técnica'}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                  Tecnologias Suportadas
                </label>
                <div className="flex flex-wrap gap-2">
                  {tecnologias.map(t => (
                    <button 
                      key={t.id} 
                      onClick={() => toggleSelection('tecnologias_suportadas', t.nome)}
                      className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all ${currentRadio.tecnologias_suportadas?.includes(t.nome) ? 'bg-blue-900 border-blue-900 text-white' : 'bg-gray-50 border-transparent text-gray-400 hover:border-blue-100'}`}
                    >
                      {t.nome}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                  Bandas de Frequência Suportadas
                </label>
                <div className="flex flex-wrap gap-2">
                  {bandas.map(b => (
                    <button 
                      key={b.id} 
                      onClick={() => toggleSelection('bandas_suportadas', b.nome)}
                      className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all ${currentRadio.bandas_suportadas?.includes(b.nome) ? 'bg-blue-900 border-blue-900 text-white' : 'bg-gray-50 border-transparent text-gray-400 hover:border-blue-100'}`}
                    >
                      {b.nome}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={saveRadio} 
                disabled={actionLoading || !currentRadio.modelo}
                className="w-full py-5 bg-blue-900 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl mt-6 disabled:opacity-50 hover:-translate-y-0.5 active:scale-95 transition-all"
              >
                {actionLoading ? 'Gravando na Cloud...' : 'Confirmar Hardware'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full md:w-64 lg:w-72 bg-gray-50/50 border-b md:border-b-0 md:border-r border-gray-100 p-4 md:p-8 flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible no-scrollbar shrink-0">
        <h3 className="hidden md:block text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mb-8 ml-6">CONSOLE CONFIG</h3>
        <SidebarItem id="equipe" icon="👤" label="EQUIPE" activeTab={activeTab} loading={loading} actionLoading={actionLoading} onClick={setActiveTab} />
        <SidebarItem id="clientes" icon="👥" label="CLIENTES" activeTab={activeTab} loading={loading} actionLoading={actionLoading} onClick={setActiveTab} />
        <SidebarItem id="itens" icon="📻" label="SISTEMA" activeTab={activeTab} loading={loading} actionLoading={actionLoading} onClick={setActiveTab} />
        <SidebarItem id="nuvem" icon="☁️" label="NUVEM" activeTab={activeTab} loading={loading} actionLoading={actionLoading} onClick={setActiveTab} />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden bg-white relative">
        {(loading || actionLoading) && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-50 flex items-center justify-center">
            <div className="w-8 h-8 border-3 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 md:p-8">
          {activeTab === 'equipe' && (
            <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
              <div className="bg-blue-50/50 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-blue-100">
                <h4 className="text-[9px] md:text-[10px] font-black text-blue-900 uppercase tracking-widest mb-4">Adicionar Membro</h4>
                <form onSubmit={async (e) => { e.preventDefault(); await apiService.createUserAdmin(newUserEmail, newUserName, newUserRole, true, user.name); setNewUserEmail(''); setNewUserName(''); await loadTabData(); }} className="flex flex-col sm:flex-row gap-2 md:gap-3">
                  <input placeholder="Nome" value={newUserName} onChange={e => setNewUserName(e.target.value)} className="flex-1 p-3 rounded-xl border-2 border-white outline-none font-bold text-xs md:text-sm shadow-sm" />
                  <input placeholder="E-mail" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} className="flex-1 p-3 rounded-xl border-2 border-white outline-none font-bold text-xs md:text-sm shadow-sm" />
                  <select value={newUserRole} onChange={e => setNewUserRole(e.target.value as UserRole)} className="p-3 rounded-xl border-2 border-white bg-white font-bold text-xs md:text-sm">
                    <option value="tecnico">Técnico</option><option value="vendedor">Vendedor</option><option value="gerente">Gerente</option><option value="administrador">Adm</option>
                  </select>
                  <button type="submit" className="bg-blue-900 text-white px-6 py-3 rounded-xl font-black uppercase text-[10px]">Add</button>
                </form>
              </div>
              
              <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto shadow-sm">
                <table className="w-full text-left min-w-[500px]">
                  <thead className="bg-gray-50/50 border-b border-gray-100 text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                    <tr><th className="px-6 py-4">Nome</th><th className="px-6 py-4">Função</th><th className="px-6 py-4 text-right">Controle</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50/50">
                        <td className="px-6 py-4"><p className="text-xs font-black text-blue-900 uppercase">{u.name}</p><p className="text-[9px] text-gray-400">{u.email}</p></td>
                        <td className="px-6 py-4">
                          <select value={u.role} onChange={(e) => handleUpdateUser(u, undefined, e.target.value as UserRole)} className="bg-gray-100 text-[9px] font-black text-gray-600 uppercase px-3 py-1.5 rounded-lg outline-none">
                            <option value="pendente">Pendente</option><option value="tecnico">Técnico</option><option value="vendedor">Vendedor</option><option value="gerente">Gerente</option><option value="administrador">Admin</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                          <button onClick={() => handleUpdateUser(u, !u.approved)} className={`px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest ${u.approved ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>{u.approved ? '● ATIVO' : '○ BLOQ'}</button>
                          <button onClick={() => setConfirmDelete({ type: 'user', data: u })} className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-50 text-gray-300 hover:text-red-500">🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'clientes' && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="bg-blue-50/50 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-blue-100">
                <h4 className="text-[9px] md:text-[10px] font-black text-blue-900 uppercase tracking-widest mb-4">Novo Cliente</h4>
                <form onSubmit={async (e) => { e.preventDefault(); if(!newClientName) return; const c = await apiService.addClient(newClientName, user.name); if(newAddr) await apiService.addAddress(c.id, newLocName || 'Principal', newAddr, user.name); setNewClientName(''); setNewLocName(''); setNewAddr(''); await loadTabData(); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-3">
                  <input placeholder="Empresa" value={newClientName} onChange={e => setNewClientName(e.target.value)} className="p-3 rounded-xl border-2 border-white font-bold text-xs shadow-sm outline-none" />
                  <input placeholder="Ponto (ex: Matriz)" value={newLocName} onChange={e => setNewLocName(e.target.value)} className="p-3 rounded-xl border-2 border-white font-bold text-xs shadow-sm outline-none" />
                  <input placeholder="Endereço Completo" value={newAddr} onChange={e => setNewAddr(e.target.value)} className="lg:col-span-1 p-3 rounded-xl border-2 border-white font-bold text-xs shadow-sm outline-none" />
                  <button type="submit" className="sm:col-span-2 lg:col-span-3 bg-blue-900 text-white py-3 rounded-xl font-black uppercase text-[9px]">Salvar na Cloud</button>
                </form>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {clients.map(c => (
                  <div key={c.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative group overflow-hidden">
                    <div className="flex justify-between items-center mb-4">
                      {editingClient === c.id ? (
                        <div className="flex flex-1 gap-2">
                           <input 
                            autoFocus
                            value={editClientValue}
                            onChange={e => setEditClientValue(e.target.value)}
                            className="flex-1 font-black text-blue-900 uppercase text-sm border p-1 rounded"
                          />
                          <button onClick={() => handleUpdateClient(c.id)} className="text-green-500">✅</button>
                          <button onClick={() => setEditingClient(null)} className="text-gray-400">❌</button>
                        </div>
                      ) : (
                        <>
                          <h5 className="font-black text-blue-900 uppercase text-sm md:text-base tracking-tighter truncate pr-4">{c.nome}</h5>
                          <div className="flex gap-1 shrink-0">
                            <button onClick={() => { setEditingClient(c.id); setEditClientValue(c.nome); }} className="w-8 h-8 flex items-center justify-center bg-gray-50 text-gray-200 hover:text-blue-500 rounded-lg transition-all">✏️</button>
                            <button onClick={() => setConfirmDelete({ type: 'client', data: c })} className="w-8 h-8 flex items-center justify-center bg-gray-50 text-gray-200 hover:text-red-500 rounded-lg transition-all">🗑️</button>
                          </div>
                        </>
                      )}
                    </div>
                    <div className="space-y-2">
                      {c.enderecos.map(e => ( 
                        <div key={e.id} className="p-3 bg-gray-50/50 rounded-xl border border-gray-50 relative group/addr">
                          {editingAddressId === e.id ? (
                            <div className="space-y-2">
                               <input 
                                value={editAddrNome}
                                onChange={e => setEditAddrNome(e.target.value)}
                                className="w-full text-[8px] font-black p-1 border rounded uppercase"
                                placeholder="PONTO"
                              />
                               <textarea 
                                value={editAddrValue}
                                onChange={e => setEditAddrValue(e.target.value)}
                                className="w-full text-[10px] font-bold p-1 border rounded"
                                placeholder="ENDEREÇO"
                              />
                              <div className="flex justify-end gap-2">
                                <button onClick={() => handleUpdateAddress(e.id!)} className="text-green-500 text-xs font-bold">SALVAR</button>
                                <button onClick={() => setEditingAddressId(null)} className="text-gray-400 text-xs font-bold">CANCELAR</button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-[8px] font-black text-blue-400 uppercase mb-0.5">{e.nome || 'Local'}</p>
                                <p className="text-[10px] font-bold text-gray-600 line-clamp-2 leading-snug">{e.endereco}</p>
                              </div>
                              <div className="flex gap-1 opacity-0 group-hover/addr:opacity-100 transition-opacity">
                                <button onClick={() => { setEditingAddressId(e.id!); setEditAddrNome(e.nome || ''); setEditAddrValue(e.endereco); }} className="text-gray-300 hover:text-blue-500 text-[10px]">✏️</button>
                                <button onClick={async () => { if(window.confirm('Excluir este local?')) { await apiService.deleteAddress(e.id!, user.name); loadTabData(); } }} className="text-gray-300 hover:text-red-500 text-[10px]">🗑️</button>
                              </div>
                            </div>
                          )}
                        </div> 
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'itens' && (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="bg-gray-50 p-6 md:p-8 rounded-2xl md:rounded-[2rem] border border-gray-100 shadow-inner">
                <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest">Modelos de Rádios</h4>
                    <p className="text-gray-400 text-[8px] font-bold uppercase mt-1">Configurações Disponíveis</p>
                  </div>
                  <button 
                    onClick={() => {
                      setCurrentRadio({ modelo: '', marca: '', tecnologias_suportadas: [], bandas_suportadas: [] });
                      setEditingRadioOriginal(null);
                      setSearchSources([]);
                      setIsRadioModalOpen(true);
                    }}
                    className="bg-blue-900 text-white px-6 py-2.5 rounded-xl font-black uppercase text-[9px] shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    Adicionar Equipamento
                  </button>
                </header>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {radios.map((r, i) => (
                    <div key={i} className="p-5 bg-white border border-gray-50 rounded-2xl flex flex-col h-auto relative group hover:border-blue-200 transition-all shadow-sm">
                      <div className="flex flex-col mb-4">
                        <p className="text-[8px] font-black text-blue-400 uppercase leading-none mb-1">{r.marca || 'Fabricante Pendente'}</p>
                        <p className="font-black text-blue-900 uppercase text-xs truncate">{r.modelo}</p>
                      </div>
                      
                      <div className="flex flex-wrap gap-1 mb-1">
                        {r.tecnologias_suportadas?.slice(0, 2).map(t => (
                          <span key={t} className="text-[7px] font-bold px-1.5 py-0.5 bg-gray-50 text-gray-400 rounded uppercase">{t}</span>
                        ))}
                      </div>
                      
                      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { 
                          setCurrentRadio(r); 
                          setEditingRadioOriginal(r.modelo); 
                          setSearchSources([]);
                          setIsRadioModalOpen(true); 
                        }} className="text-gray-200 hover:text-blue-500">✏️</button>
                        <button onClick={() => setConfirmDelete({ type: 'radio', data: r })} className="text-gray-200 hover:text-red-400">🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                <ConfigList title="Tecnologias" items={tecnologias} table="tecnologias" value={newTec} setter={setNewTec} onAdd={() => handleAddConfig('tecnologias', newTec, setNewTec)} onDeleteRequest={(item) => setConfirmDelete({ type: 'config', table: 'tecnologias', data: item })} onUpdate={(id, n) => handleUpdateConfig('tecnologias', id, n)} />
                <ConfigList title="Banda de Frequência" items={bandas} table="bandas" value={newBanda} setter={setNewBanda} onAdd={() => handleAddConfig('bandas', newBanda, setNewBanda)} onDeleteRequest={(item) => setConfirmDelete({ type: 'config', table: 'bandas', data: item })} onUpdate={(id, n) => handleUpdateConfig('bandas', id, n)} />
                <ConfigList title="Fonte de energia" items={baterias} table="baterias" value={newBat} setter={setNewBat} onAdd={() => handleAddConfig('baterias', newBat, setNewBat)} onDeleteRequest={(item) => setConfirmDelete({ type: 'config', table: 'baterias', data: item })} onUpdate={(id, n) => handleUpdateConfig('baterias', id, n)} />
              </div>

              {/* Seção de Frequências Técnicas Organizada */}
              <div className="bg-white p-6 md:p-8 rounded-[2rem] border border-gray-100 shadow-sm space-y-6">
                <header>
                  <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest">Gestão de Frequências Técnicas</h4>
                  <p className="text-gray-400 text-[8px] font-bold uppercase mt-1">Configuração de canais RX/TX por Faixa</p>
                </header>

                <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-gray-400 uppercase">Tipo de Uso</label>
                    <select value={newFreqType} onChange={e => setNewFreqType(e.target.value as any)} className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-[10px] font-bold">
                      <option value="Repetidora">Repetidora (RX ≠ TX)</option>
                      <option value="Ponto a Ponto">Ponto a Ponto (RX = TX)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[8px] font-black text-gray-400 uppercase">{newFreqType === 'Repetidora' ? 'RX (Entrada)' : 'RX/TX (Frequência)'}</label>
                    <div className="relative">
                      <input value={newFreqRX} onChange={e => setNewFreqRX(e.target.value)} placeholder="000.000" className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-[10px] font-bold pr-14" />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[7px] font-black text-blue-900 bg-blue-50 px-1 rounded uppercase">{getBandaFromFreq(newFreqRX)}</span>
                    </div>
                  </div>
                  {newFreqType === 'Repetidora' && (
                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-gray-400 uppercase">TX (Saída)</label>
                      <input value={newFreqTX} onChange={e => setNewFreqTX(e.target.value)} placeholder="000.000" className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-[10px] font-bold" />
                    </div>
                  )}
                  <button onClick={handleAddFrequencia} className={`bg-blue-900 text-white p-2.5 rounded-xl font-black uppercase text-[10px] ${newFreqType === 'Ponto a Ponto' ? 'md:col-span-2' : ''}`}>Adicionar</button>
                </div>

                <div className="space-y-8">
                  {Object.entries(groupedFreqs).map(([bandName, bandItems]) => (
                    <div key={bandName} className="space-y-4">
                      {bandItems.length > 0 && (
                        <>
                          <div className="flex items-center gap-3">
                            <div className={`h-px flex-1 ${bandName === 'VHF' ? 'bg-blue-200' : bandName === 'UHF baixa' ? 'bg-amber-200' : 'bg-red-200'}`}></div>
                            <span className={`text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full ${bandName === 'VHF' ? 'bg-blue-50 text-blue-600' : bandName === 'UHF baixa' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}`}>
                              {bandName} {bandName !== 'Outras' && '• Detalhado'}
                            </span>
                            <div className={`h-px flex-1 ${bandName === 'VHF' ? 'bg-blue-200' : bandName === 'UHF baixa' ? 'bg-amber-200' : 'bg-red-200'}`}></div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {bandItems.map(f => (
                              <div key={f.id} className="p-4 bg-gray-50 border border-gray-100 rounded-2xl flex justify-between items-center group relative overflow-hidden">
                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${bandName === 'VHF' ? 'bg-blue-900' : bandName === 'UHF baixa' ? 'bg-amber-500' : 'bg-red-600'}`}></div>
                                <div>
                                  <p className="text-[8px] font-black text-gray-400 uppercase mb-1">{f.tipo}</p>
                                  <div className="flex items-center gap-2">
                                     <span className="text-[10px] font-black text-gray-700">RX: {f.rx}</span>
                                     <span className="text-gray-300">➔</span>
                                     <span className="text-[10px] font-black text-blue-600">TX: {f.tx}</span>
                                  </div>
                                </div>
                                <button onClick={() => setConfirmDelete({ type: 'freq', data: f })} className="text-gray-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">🗑️</button>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {activeTab === 'nuvem' && (
            <div className="space-y-4 animate-in fade-in duration-500">
              <header className="mb-6">
                <h4 className="text-[10px] font-black text-blue-900 uppercase tracking-widest">Logs de Auditoria Cloud</h4>
              </header>
              <div className="space-y-2">
                {logs.map(log => (
                  <div key={log.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 p-4 border border-gray-50 rounded-xl hover:bg-gray-50/50 transition-all">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[8px] font-black uppercase px-2 py-0.5 bg-blue-50 text-blue-500 rounded-md">{log.acao}</span>
                        <span className="text-[8px] font-black uppercase px-2 py-0.5 bg-gray-100 text-gray-400 rounded-md">{log.entidade}</span>
                      </div>
                      <p className="text-[11px] font-bold text-gray-600">{log.detalhes}</p>
                    </div>
                    <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0">
                      <p className="text-[9px] font-black text-blue-900 uppercase">{log.usuario_nome}</p>
                      <p className="text-[8px] text-gray-300 font-bold">{new Date(log.data).toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Management;
