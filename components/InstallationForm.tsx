
import React, { useState, useEffect } from 'react';
import { User, Client, RadioItem, InstallationRequest, Repeater, ConfigOption, FrequencyConfig } from '../types';
import { apiService } from '../services/apiService';

interface InstallationFormProps {
  user: User;
  editData?: InstallationRequest | null;
  onSuccess: () => void;
}

// Função auxiliar para detecção de banda
const getBandaFromFreq = (freq: string): string => {
  const f = parseFloat(freq.replace(',', '.'));
  if (isNaN(f)) return '';
  if (f >= 30 && f <= 300) return 'VHF';
  if (f > 300 && f <= 400) return 'UHF baixa';
  if (f > 400 && f <= 900) return 'UHF alta';
  return 'Fora de Faixa';
};

const FormSection = ({ title, icon, children, number }: React.PropsWithChildren<{ title: string, icon: string, number: string }>) => (
  <section className="bg-white rounded-[2.5rem] p-8 md:p-10 shadow-sm border border-gray-100 relative overflow-hidden transition-all hover:shadow-md">
    <div className="absolute top-0 right-0 p-8 text-gray-50 text-8xl font-black pointer-events-none select-none">{number}</div>
    <div className="relative z-10">
      <div className="flex items-center gap-3 mb-8">
        <span className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-xl shadow-inner">{icon}</span>
        <h3 className="text-[10px] font-black text-blue-900 uppercase tracking-[0.2em]">{title}</h3>
      </div>
      {children}
    </div>
  </section>
);

const InstallationForm: React.FC<InstallationFormProps> = ({ user, editData, onSuccess }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [availableRadios, setAvailableRadios] = useState<RadioItem[]>([]);
  const [tecOptions, setTecOptions] = useState<ConfigOption[]>([]);
  const [bandOptions, setBandOptions] = useState<ConfigOption[]>([]);
  const [batOptions, setBatOptions] = useState<ConfigOption[]>([]);
  const [freqConfigs, setFreqConfigs] = useState<FrequencyConfig[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedClientIndex, setSelectedClientIndex] = useState('');
  const [selectedAddressIndex, setSelectedAddressIndex] = useState('');
  const [dataInstalacao, setDataInstalacao] = useState('');
  const [horarioInstalacao, setHorarioInstalacao] = useState('');
  const [tipoSistema, setTipoSistema] = useState('');
  const [bandaFrequencia, setBandaFrequencia] = useState('');
  
  const [frequenciaTipo, setFrequenciaTipo] = useState<'Repetidora' | 'Ponto a Ponto'>('Repetidora');
  const [frequenciaRX, setFrequenciaRX] = useState('');
  const [frequenciaTX, setFrequenciaTX] = useState('');
  const [isFreqUnknown, setIsFreqUnknown] = useState(false);

  const [bateria, setBateria] = useState('');
  const [quantidadeRepetidoras, setQuantidadeRepetidoras] = useState(0);
  const [repetidoras, setRepetidoras] = useState<Repeater[]>([]);
  const [selectedRadioModels, setSelectedRadioModels] = useState<string[]>([]);
  const [canaisPP, setCanaisPP] = useState(0);
  const [observacoes, setObservacoes] = useState('');

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [clientsData, radiosData, tData, bData, batData, fData] = await Promise.all([
          apiService.getClients(),
          apiService.getRadios(),
          apiService.getConfigOptions('tecnologias'),
          apiService.getConfigOptions('bandas'),
          apiService.getConfigOptions('baterias'),
          apiService.getFrequencias()
        ]);
        setClients(clientsData);
        setAvailableRadios(radiosData);
        setTecOptions(tData);
        setBandOptions(bData);
        setBatOptions(batData);
        setFreqConfigs(fData);
        
        if (editData) {
          setSelectedClientIndex(editData.clienteIndex);
          setSelectedAddressIndex(editData.enderecoIndex);
          setDataInstalacao(editData.dataInstalacao);
          setHorarioInstalacao(editData.horarioInstalacao);
          setTipoSistema(editData.tipoSistema);
          setBandaFrequencia(editData.bandaFrequencia);
          setFrequenciaTipo(editData.frequenciaTipo || 'Repetidora');
          setFrequenciaRX(editData.frequenciaRX || '');
          setFrequenciaTX(editData.frequenciaTX || '');
          setIsFreqUnknown(editData.isFreqUnknown);
          setBateria(editData.bateria);
          setQuantidadeRepetidoras(editData.quantidadeRepetidoras);
          setRepetidoras(editData.repetidoras || []);
          setSelectedRadioModels(editData.radiosPortateis || []);
          setCanaisPP(editData.canaisPP);
          setObservacoes(editData.observacoes);
        }
      } catch (err) {
        console.error("Erro ao carregar metadados:", err);
      } finally {
        setLoading(false);
      }
    };
    loadMetadata();
  }, [editData]);

  const handleRepeaterCountChange = (count: number) => {
    setQuantidadeRepetidoras(count);
    const newReps: Repeater[] = Array.from({ length: count }, (_, i) => ({
      numero: i + 1,
      modelo: repetidoras[i]?.modelo || '',
      condicao: repetidoras[i]?.condicao || 'Nova',
      duplexador: repetidoras[i]?.duplexador || 'Com duplexador'
    }));
    setRepetidoras(newReps);
  };

  const updateRepeater = (index: number, field: keyof Repeater, value: any) => {
    const newReps = [...repetidoras];
    newReps[index] = { ...newReps[index], [field]: value };
    setRepetidoras(newReps);
  };

  const toggleRadio = (modelo: string) => {
    setSelectedRadioModels(prev => 
      prev.includes(modelo) ? prev.filter(m => m !== modelo) : [...prev, modelo]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientIndex || !selectedAddressIndex) {
      alert("Selecione cliente e endereço.");
      return;
    }
    const client = clients[parseInt(selectedClientIndex)];
    const address = client.enderecos[parseInt(selectedAddressIndex)];
    const addrStr = address.nome ? `${address.nome} - ${address.endereco}` : address.endereco;

    const request: InstallationRequest = {
      id: editData?.id,
      responsavel: user.name,
      criadoPor: user.email,
      criadoEm: editData?.criadoEm || new Date().toISOString(),
      editadoEm: editData ? new Date().toISOString() : null,
      clienteIndex: selectedClientIndex,
      clienteNome: client.nome,
      enderecoIndex: selectedAddressIndex,
      enderecoCompleto: addrStr,
      dataInstalacao,
      horarioInstalacao,
      tipoSistema,
      bandaFrequencia,
      frequenciaTipo,
      frequenciaRX: isFreqUnknown ? 'Não definido' : frequenciaRX,
      frequenciaTX: isFreqUnknown ? 'Não definido' : (frequenciaTipo === 'Ponto a Ponto' ? frequenciaRX : frequenciaTX),
      isFreqUnknown,
      bateria,
      quantidadeRepetidoras,
      repetidoras,
      radiosPortateis: selectedRadioModels,
      canaisPP,
      observacoes
    };

    try {
      await apiService.saveSolicitacao(request, user.name);
      onSuccess();
    } catch (err) {
      alert("Erro ao salvar dados.");
    }
  };

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center justify-center gap-4 bg-white rounded-[3rem] shadow-sm border border-gray-100">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-blue-900 font-black uppercase text-xs tracking-[0.2em]">Sincronizando Metadados...</p>
    </div>
  );

  const selectedClient = clients[parseInt(selectedClientIndex)];
  const detectedBand = getBandaFromFreq(frequenciaRX);

  return (
    <div className="max-w-5xl mx-auto">
      <header className="mb-12 text-center md:text-left flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-blue-600 font-black text-[10px] uppercase tracking-[0.3em] bg-blue-50 px-3 py-1.5 rounded-full mb-4 inline-block">Módulo de Engenharia</span>
          <h2 className="text-4xl font-black text-blue-900 uppercase tracking-tighter">
            {editData ? 'Editar Protocolo' : 'Lançar Novo Projeto'}
          </h2>
        </div>
        <div className="hidden md:block text-right">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Protocolo Sincronizado</p>
          <p className="text-xs font-black text-blue-900">{new Date().toLocaleDateString('pt-BR', { dateStyle: 'long' })}</p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Identificação do Cliente */}
        <FormSection title="Dados do Cliente" icon="🏢" number="01">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Cliente / Parceiro</label>
              <select required value={selectedClientIndex} onChange={(e) => { setSelectedClientIndex(e.target.value); setSelectedAddressIndex(''); }} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-sm transition-all">
                <option value="">Localizar cliente na base...</option>
                {clients.map((c, i) => <option key={i} value={i}>{c.nome}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Unidade / Local</label>
              <select required disabled={!selectedClientIndex} value={selectedAddressIndex} onChange={(e) => setSelectedAddressIndex(e.target.value)} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-sm transition-all disabled:opacity-40">
                <option value="">Selecione o ponto...</option>
                {selectedClient?.enderecos.map((a, i) => <option key={i} value={i}>{a.nome ? `${a.nome} - ${a.endereco}` : a.endereco}</option>)}
              </select>
            </div>
          </div>
        </FormSection>

        {/* Agendamento */}
        <FormSection title="Cronograma" icon="📅" number="02">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Data da Atividade</label>
              <input type="date" required value={dataInstalacao} onChange={(e) => setDataInstalacao(e.target.value)} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-sm transition-all" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Horário Previsto</label>
              <input type="time" required value={horarioInstalacao} onChange={(e) => setHorarioInstalacao(e.target.value)} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-sm transition-all" />
            </div>
          </div>
        </FormSection>

        {/* Parâmetros de Hardware */}
        <FormSection title="Especificações Técnicas" icon="⚙️" number="03">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Tecnologia</label>
              <select required value={tipoSistema} onChange={(e) => setTipoSistema(e.target.value)} className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-xs border-2 border-transparent focus:border-blue-600 transition-all">
                <option value="">Selecione</option>
                {tecOptions.map(o => <option key={o.id} value={o.nome}>{o.nome}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Banda</label>
              <select required value={bandaFrequencia} onChange={(e) => setBandaFrequencia(e.target.value)} className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-xs border-2 border-transparent focus:border-blue-600 transition-all">
                <option value="">Selecione</option>
                {bandOptions.map(o => <option key={o.id} value={o.nome}>{o.nome}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Alimentação</label>
              <select required value={bateria} onChange={(e) => setBateria(e.target.value)} className="w-full p-4 bg-gray-50 rounded-2xl font-bold text-xs border-2 border-transparent focus:border-blue-600 transition-all">
                <option value="">Selecione</option>
                {batOptions.map(o => <option key={o.id} value={o.nome}>{o.nome}</option>)}
              </select>
            </div>
          </div>

          <div className="bg-blue-900/5 p-6 md:p-8 rounded-[2rem] border border-blue-900/10 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-[11px] font-black text-blue-900 uppercase tracking-widest">Plano de Frequências</h4>
                <p className="text-[9px] font-bold text-blue-400 uppercase mt-1 tracking-widest">Parâmetros de Transmissão Licenciada</p>
              </div>
              <button 
                type="button" 
                onClick={() => setIsFreqUnknown(!isFreqUnknown)} 
                className={`text-[9px] font-black uppercase px-6 py-2.5 rounded-full shadow-lg transition-all ${isFreqUnknown ? 'bg-amber-500 text-white animate-pulse' : 'bg-blue-900 text-white'}`}
              >
                {isFreqUnknown ? '⚠️ Frequência Pendente' : '✔ Definido'}
              </button>
            </div>

            {!isFreqUnknown && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="md:col-span-4 space-y-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase ml-1">Tipo de Link</label>
                  <div className="flex bg-white p-1 rounded-xl border border-blue-900/10">
                    <button 
                      type="button" 
                      onClick={() => setFrequenciaTipo('Repetidora')}
                      className={`flex-1 py-2 text-[9px] font-black uppercase rounded-lg transition-all ${frequenciaTipo === 'Repetidora' ? 'bg-blue-900 text-white' : 'text-blue-900/40'}`}
                    >
                      Repetidora
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setFrequenciaTipo('Ponto a Ponto')}
                      className={`flex-1 py-2 text-[9px] font-black uppercase rounded-lg transition-all ${frequenciaTipo === 'Ponto a Ponto' ? 'bg-blue-900 text-white' : 'text-blue-900/40'}`}
                    >
                      PP (Direto)
                    </button>
                  </div>
                </div>

                <div className="md:col-span-8 flex flex-col md:flex-row items-center gap-4 bg-white p-4 rounded-2xl border border-blue-900/10">
                  <div className="flex-1 w-full space-y-1">
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-[8px] font-black text-blue-400 uppercase">Entrada (RX)</label>
                      {detectedBand && (
                        <span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded-md ${detectedBand === 'VHF' ? 'bg-blue-100 text-blue-600' : detectedBand === 'UHF baixa' ? 'bg-amber-100 text-amber-600' : detectedBand === 'UHF alta' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
                          {detectedBand}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-300 text-[10px]">IN</span>
                      <input 
                        value={frequenciaRX} 
                        onChange={e => setFrequenciaRX(e.target.value)} 
                        placeholder="000.000" 
                        className="w-full pl-10 pr-4 py-3 bg-blue-50/50 rounded-xl font-black text-blue-900 text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600" 
                      />
                    </div>
                  </div>

                  {frequenciaTipo === 'Repetidora' ? (
                    <>
                      <div className="text-blue-200 text-2xl rotate-90 md:rotate-0">➔</div>
                      <div className="flex-1 w-full space-y-1">
                        <label className="text-[8px] font-black text-blue-400 uppercase ml-1">Saída (TX)</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-300 text-[10px]">OUT</span>
                          <input 
                            value={frequenciaTX} 
                            onChange={e => setFrequenciaTX(e.target.value)} 
                            placeholder="000.000" 
                            className="w-full pl-10 pr-4 py-3 bg-blue-50/50 rounded-xl font-black text-blue-900 text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600" 
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center">
                      <span className="text-[8px] font-black text-gray-300 uppercase">Simplex Mode</span>
                      <div className="px-6 py-2 bg-gray-100 rounded-lg text-[9px] font-black text-gray-400 italic">RX = TX</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </FormSection>

        {/* Repetidoras */}
        <FormSection title="Infraestrutura de Módulos" icon="📡" number="04">
          <div className="space-y-8">
            <div className="max-w-[200px] space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Quantidade</label>
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => handleRepeaterCountChange(Math.max(0, quantidadeRepetidoras - 1))} className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center font-black text-xl text-gray-400 hover:bg-gray-200 transition-all">-</button>
                <input type="number" readOnly value={quantidadeRepetidoras} className="w-16 text-center font-black text-2xl text-blue-900 bg-transparent" />
                <button type="button" onClick={() => handleRepeaterCountChange(quantidadeRepetidoras + 1)} className="w-12 h-12 bg-blue-900 rounded-xl flex items-center justify-center font-black text-xl text-white hover:bg-blue-800 transition-all">+</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {repetidoras.map((rep, idx) => (
                <div key={idx} className="bg-gray-50/50 p-6 md:p-8 rounded-[2rem] border-2 border-transparent hover:border-blue-900/10 transition-all group">
                  <div className="flex justify-between items-center mb-6">
                    <span className="bg-blue-900 text-white text-[9px] font-black px-3 py-1 rounded-lg uppercase tracking-widest">Módulo #{rep.numero}</span>
                    <div className="flex gap-4">
                      {['Nova', 'Usada'].map(c => (
                        <label key={c} className="flex items-center gap-2 text-[10px] font-black uppercase cursor-pointer">
                          <input type="radio" checked={rep.condicao === c} onChange={() => updateRepeater(idx, 'condicao', c)} className="w-4 h-4 accent-blue-900" />
                          <span className={rep.condicao === c ? 'text-blue-900' : 'text-gray-300'}>{c}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <input 
                      type="text" 
                      required 
                      value={rep.modelo} 
                      onChange={(e) => updateRepeater(idx, 'modelo', e.target.value)} 
                      placeholder="Identificar Modelo Hardware" 
                      className="w-full p-4 bg-white border border-gray-100 rounded-2xl outline-none font-bold text-sm focus:ring-2 focus:ring-blue-600/10" 
                    />
                    <select value={rep.duplexador} onChange={(e) => updateRepeater(idx, 'duplexador', e.target.value as any)} className="w-full p-4 bg-white border border-gray-100 rounded-2xl font-black text-[10px] uppercase tracking-widest outline-none">
                      <option value="Com duplexador">Duplexador Integrado</option>
                      <option value="Sem duplexador">Apenas Repetidor</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FormSection>

        {/* Portáteis */}
        <FormSection title="Terminais & Canais" icon="📻" number="05">
          <div className="space-y-8">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-4 block">Hardware Homologado</label>
              <div className="flex flex-wrap gap-2">
                {availableRadios.map((radio, idx) => (
                  <button 
                    key={idx} 
                    type="button" 
                    onClick={() => toggleRadio(radio.modelo)} 
                    className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all duration-300 ${selectedRadioModels.includes(radio.modelo) ? 'bg-blue-900 border-blue-900 text-white shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-blue-200'}`}
                  >
                    {radio.modelo}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="max-w-[200px] space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Canais Diretos (PP)</label>
              <input type="number" min="0" value={canaisPP} onChange={(e) => setCanaisPP(parseInt(e.target.value) || 0)} className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl font-black text-blue-900 text-2xl shadow-inner transition-all" />
            </div>
          </div>
        </FormSection>

        {/* Observações */}
        <FormSection title="Logística & Notas" icon="📝" number="06">
          <textarea 
            value={observacoes} 
            onChange={(e) => setObservacoes(e.target.value)} 
            placeholder="Descreva detalhes importantes da instalação, dificuldades técnicas ou pendências..." 
            className="w-full p-8 bg-gray-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-[2rem] outline-none h-48 resize-none font-medium text-sm transition-all shadow-inner" 
          />
        </FormSection>

        {/* Botão de Envio */}
        <div className="flex flex-col items-center pt-8 pb-12">
          <button 
            type="submit" 
            className="group w-full md:w-auto px-16 py-6 bg-blue-900 text-white rounded-[2rem] font-black text-xl shadow-2xl hover:bg-blue-800 hover:-translate-y-1 active:scale-95 transition-all flex items-center gap-4"
          >
            <span>{editData ? 'Salvar Alterações' : 'Transmitir Projeto'}</span>
            <span className="text-2xl group-hover:translate-x-2 transition-transform">🚀</span>
          </button>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mt-6">Dados processados em ambiente seguro Cloud</p>
        </div>
      </form>
    </div>
  );
};

export default InstallationForm;
