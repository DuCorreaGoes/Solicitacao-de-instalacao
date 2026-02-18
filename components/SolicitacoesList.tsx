
import React, { useState, useEffect } from 'react';
import { User, InstallationRequest } from '../types';
import { apiService } from '../services/apiService';

interface SolicitacoesListProps {
  user: User;
  onEdit: (request: InstallationRequest) => void;
}

const SolicitacoesList: React.FC<SolicitacoesListProps> = ({ user, onEdit }) => {
  const [requests, setRequests] = useState<InstallationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewDetail, setViewDetail] = useState<InstallationRequest | null>(null);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const all = await apiService.getSolicitacoes();
      if (user.role === 'administrador' || user.role === 'gerente') {
        setRequests(all);
      } else {
        setRequests(all.filter(r => r.criadoPor === user.email));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [user]);

  const handleDelete = async (id: number) => {
    if (window.confirm('Excluir permanentemente da nuvem?')) {
      try {
        await apiService.deleteSolicitacao(id, user.name);
        loadRequests();
      } catch (err) {
        alert("Erro na exclusão.");
      }
    }
  };

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-blue-900 font-black uppercase text-[10px] tracking-widest">Acessando Banco Cloud...</p>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="bg-white rounded-[2.5rem] shadow-xl border border-gray-100 overflow-hidden">
        <header className="p-8 md:p-10 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center bg-gray-50/30 gap-6">
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-black text-blue-900 uppercase tracking-tighter leading-none">Arquivo Cloud</h2>
            <p className="text-[10px] font-bold text-gray-400 mt-2 uppercase tracking-widest">Base de Dados Histórica</p>
          </div>
          <div className="flex items-center gap-4 bg-white p-2 rounded-2xl shadow-inner border border-gray-100">
            <span className="text-[10px] font-black text-blue-900 px-4 py-2 uppercase tracking-widest">{requests.length} Protocolos</span>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/50 text-gray-400 text-[9px] font-black uppercase tracking-widest border-b border-gray-100">
              <tr>
                <th className="px-8 py-5">ID / Ref</th>
                <th className="px-8 py-5">Projeto & Localidade</th>
                <th className="px-8 py-5">Execução</th>
                <th className="px-8 py-5">Equipe</th>
                <th className="px-8 py-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-24 text-center">
                    <p className="text-gray-300 text-xl font-medium italic mb-2">Sem registros na sua região.</p>
                    <p className="text-[10px] font-black text-gray-400 uppercase">Inicie um novo lançamento para ver aqui.</p>
                  </td>
                </tr>
              ) : (
                requests.map(req => (
                  <tr key={req.id} className="hover:bg-blue-50/40 transition-all group">
                    <td className="px-8 py-6">
                      <span className="font-mono text-[10px] font-black text-blue-900 bg-blue-50 px-2 py-1 rounded">#{req.id?.toString().slice(-4)}</span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-gray-800 uppercase text-sm group-hover:text-blue-600 transition-colors">{req.clienteNome}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase truncate max-w-[250px] mt-1">{req.enderecoCompleto}</p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="font-black text-gray-700 text-xs">{new Date(req.dataInstalacao + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                        <span className="text-[9px] text-blue-500 font-black uppercase tracking-widest mt-0.5">{req.horarioInstalacao}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-[10px] font-black text-gray-500 uppercase">{req.responsavel.charAt(0)}</div>
                        <span className="text-[10px] font-bold text-gray-500 uppercase">{req.responsavel}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setViewDetail(req)} className="w-9 h-9 flex items-center justify-center bg-gray-100 text-gray-400 rounded-xl hover:bg-blue-900 hover:text-white transition-all" title="Ver Detalhes">👁️</button>
                        <button onClick={() => onEdit(req)} className="w-9 h-9 flex items-center justify-center bg-gray-100 text-gray-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all" title="Editar">✏️</button>
                        <button onClick={() => req.id && handleDelete(req.id)} className="w-9 h-9 flex items-center justify-center bg-gray-100 text-gray-400 rounded-xl hover:bg-red-600 hover:text-white transition-all" title="Excluir">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal Styling */}
      {viewDetail && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-blue-900/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-[3rem] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] overflow-y-auto animate-in zoom-in duration-300">
            <div className="sticky top-0 bg-blue-900 p-8 md:p-10 flex justify-between items-center border-b border-white/10 z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-2xl">📑</div>
                <div>
                  <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-tighter">Relatório Cloud</h3>
                  <p className="text-[10px] font-black text-blue-300 uppercase tracking-[0.3em]">Protocolo #{viewDetail.id}</p>
                </div>
              </div>
              <button onClick={() => setViewDetail(null)} className="w-12 h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-2xl text-white transition-all">&times;</button>
            </div>
            
            <div className="p-8 md:p-12 space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Engenharia de Projeto</h4>
                  <p className="font-black text-blue-900 text-2xl uppercase tracking-tighter leading-tight">{viewDetail.clienteNome}</p>
                  <div className="flex items-start gap-2 pt-2">
                    <span className="text-blue-600">📍</span>
                    <p className="text-gray-500 font-bold text-xs uppercase leading-relaxed">{viewDetail.enderecoCompleto}</p>
                  </div>
                </div>
                <div className="space-y-3 md:text-right md:border-l border-gray-100 md:pl-10">
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Cronograma Técnico</h4>
                  <p className="font-black text-blue-900 text-2xl uppercase tracking-tighter leading-tight">{new Date(viewDetail.dataInstalacao + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
                  <p className="text-blue-500 font-black text-sm uppercase bg-blue-50 px-3 py-1 rounded-full inline-block mt-2">{viewDetail.horarioInstalacao}</p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-[2rem] p-8 border border-gray-100">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 border-b border-gray-200 pb-2">Especificações de Sistema</h4>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {[
                    { l: 'Tecnologia', v: viewDetail.tipoSistema, c: 'text-blue-900' },
                    { l: 'Banda RF', v: viewDetail.bandaFrequencia, c: 'text-blue-900' },
                    { l: 'RX / TX', v: viewDetail.isFreqUnknown ? 'PENDENTE' : `${viewDetail.frequenciaRX} / ${viewDetail.frequenciaTX}`, c: viewDetail.isFreqUnknown ? 'text-amber-600' : 'text-blue-600' },
                    { l: 'Energia', v: viewDetail.bateria, c: 'text-blue-900' }
                  ].map((it, i) => (
                    <div key={i} className="space-y-1">
                      <p className="text-[8px] font-black text-gray-400 uppercase">{it.l}</p>
                      <p className={`font-black uppercase text-xs truncate ${it.c}`}>{it.v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {viewDetail.quantidadeRepetidoras > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Módulos de Repetição ({viewDetail.quantidadeRepetidoras})</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {viewDetail.repetidoras.map(rep => (
                      <div key={rep.numero} className="flex justify-between items-center p-5 bg-white border-2 border-gray-100 rounded-3xl transition-all hover:border-blue-900/20">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-blue-900 text-white rounded-xl flex items-center justify-center font-black text-xs">#{rep.numero}</div>
                          <div>
                            <span className="font-black text-blue-900 text-xs uppercase">{rep.modelo}</span>
                            <div className="flex gap-2 mt-1">
                              <span className="text-[8px] font-black text-blue-400 uppercase">{rep.condicao}</span>
                              <span className="text-[8px] font-bold text-gray-300 uppercase">•</span>
                              <span className="text-[8px] font-bold text-gray-400 uppercase">{rep.duplexador}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {viewDetail.observacoes && (
                <div className="border-t border-gray-100 pt-10">
                  <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Notas do Engenheiro</h4>
                  <div className="bg-gray-50 p-6 rounded-3xl text-gray-600 text-sm italic leading-relaxed border border-dashed border-gray-200">
                    "{viewDetail.observacoes}"
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 md:p-12 bg-gray-50 flex justify-center">
              <button onClick={() => setViewDetail(null)} className="px-16 py-4 bg-blue-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:-translate-y-1 transition-all">Sair do Modo Leitura</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SolicitacoesList;
