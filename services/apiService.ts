
import { supabase } from './supabaseClient';
import { Client, InstallationRequest, RadioItem, User, AuditLog, UserRole, ConfigOption, FrequencyConfig } from '../types';

export const apiService = {
  // Logs de Auditoria
  async createLog(user: string, action: string, entity: string, details: string) {
    try {
      await supabase.from('audit_logs').insert([{
        usuario_nome: user ?? 'Sistema',
        acao: action,
        entidade: entity,
        detalhes: details
      }]);
    } catch (e) {
      console.warn("Erro ao logar ação.");
    }
  },

  async getLogs(): Promise<AuditLog[]> {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (error) throw error;
    return (data || []).map(d => ({
      id: d.id,
      usuario_nome: d.usuario_nome || 'Sistema',
      acao: d.acao || 'Ação',
      entidade: d.entidade || 'Geral',
      detalhes: d.detalhes || '',
      data: d.created_at
    }));
  },

  // Usuários / Colaboradores (Equipe)
  async getUsers(): Promise<User[]> {
    const { data, error } = await supabase
      .from('colaboradores')
      .select('*')
      .order('nome', { ascending: true });
    
    if (error) throw error;
    return (data || []).map(u => ({
      id: u.id,
      email: u.email || '',
      name: u.nome || 'Sem Nome',
      role: (u.cargo || 'pendente') as UserRole,
      approved: !!u.aprovado
    }));
  },

  async createUserAdmin(email: string, nome: string, cargo: string, aprovado: boolean, adminName: string) {
    const { error } = await supabase.from('colaboradores').insert([{
      email,
      nome,
      cargo,
      aprovado
    }]);
    if (error) throw error;
    await this.createLog(adminName, 'CADASTRO', 'USUÁRIO', `Cadastrou colaborador: ${email}`);
  },

  async updateUserStatus(userId: string, approved: boolean, role: string, adminName: string) {
    const { error } = await supabase
      .from('colaboradores')
      .update({ aprovado: approved, cargo: role })
      .eq('id', userId);
    if (error) throw error;
    await this.createLog(adminName, 'MODERAÇÃO', 'USUÁRIO', `Atualizou colaborador ID ${userId.substring(0,8)} para ${role} (${approved ? 'Ativo' : 'Bloqueado'})`);
  },

  async deleteUser(userId: string, userName: string, adminName: string) {
    const { error } = await supabase.from('colaboradores').delete().eq('id', userId);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'USUÁRIO', `Removeu colaborador: ${userName}`);
  },

  // Clientes e Endereços
  async getClients(): Promise<Client[]> {
    const { data, error } = await supabase
      .from('clientes')
      .select('*, enderecos(*)');
    if (error) throw error;
    return (data || []).map(c => ({
      id: c.id,
      nome: c.nome || 'Empresa S/N',
      enderecos: (c.enderecos || []).map((e: any) => ({ 
        id: e.id,
        nome: e.nome_local, 
        endereco: e.endereco_completo || 'Endereço não informado'
      }))
    }));
  },

  async addClient(nome: string, adminName: string) {
    const { data, error } = await supabase.from('clientes').insert([{ nome }]).select().single();
    if (error) throw error;
    await this.createLog(adminName, 'CRIAÇÃO', 'CLIENTE', `Adicionou cliente: ${nome}`);
    return data;
  },

  async updateClient(id: string, nome: string, adminName: string) {
    const { error } = await supabase.from('clientes').update({ nome }).eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EDIÇÃO', 'CLIENTE', `Renomeou cliente para: ${nome}`);
  },

  async deleteClient(id: string, clientName: string, adminName: string) {
    await supabase.from('enderecos').delete().eq('cliente_id', id);
    const { error } = await supabase.from('clientes').delete().eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'CLIENTE', `Removeu cliente: ${clientName}`);
  },

  async addAddress(clientId: string, nomeLocal: string, enderecoCompleto: string, adminName: string) {
    const { data, error } = await supabase.from('enderecos').insert([{
      cliente_id: clientId,
      nome_local: nomeLocal,
      endereco_completo: enderecoCompleto
    }]).select().single();
    if (error) throw error;
    await this.createLog(adminName, 'CRIAÇÃO', 'ENDEREÇO', `Adicionou local ${nomeLocal}`);
    return data;
  },

  async updateAddress(addressId: string, nomeLocal: string, enderecoCompleto: string, adminName: string) {
    const { error } = await supabase.from('enderecos').update({
      nome_local: nomeLocal,
      endereco_completo: enderecoCompleto
    }).eq('id', addressId);
    if (error) throw error;
    await this.createLog(adminName, 'EDIÇÃO', 'ENDEREÇO', `Atualizou local: ${nomeLocal}`);
  },

  async deleteAddress(addressId: string, adminName: string) {
    const { error } = await supabase.from('enderecos').delete().eq('id', addressId);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'ENDEREÇO', `Removeu local ID ${addressId}`);
  },

  // Rádios (Modelos)
  async getRadios(): Promise<RadioItem[]> {
    const { data, error } = await supabase
      .from('radios')
      .select('*')
      .order('modelo', { ascending: true });
    if (error) throw error;
    return (data || []).map(r => ({
      id: r.id,
      modelo: r.modelo,
      marca: r.marca,
      tecnologias_suportadas: r.tecnologias_suportadas || [],
      bandas_suportadas: r.bandas_suportadas || []
    }));
  },

  async addRadioModel(radio: RadioItem, adminName: string) {
    const { error } = await supabase
      .from('radios')
      .upsert({ 
        modelo: radio.modelo,
        marca: radio.marca,
        tecnologias_suportadas: radio.tecnologias_suportadas,
        bandas_suportadas: radio.bandas_suportadas
      }, { onConflict: 'modelo' });
    if (error) throw error;
    await this.createLog(adminName, 'CONFIGURAÇÃO', 'EQUIPAMENTO', `Adicionou modelo de rádio: ${radio.modelo}`);
  },

  async updateRadioModel(oldModelo: string, radio: RadioItem, adminName: string) {
    const { error } = await supabase
      .from('radios')
      .update({ 
        modelo: radio.modelo,
        marca: radio.marca,
        tecnologias_suportadas: radio.tecnologias_suportadas,
        bandas_suportadas: radio.bandas_suportadas
      })
      .eq('modelo', oldModelo);
    if (error) throw error;
    await this.createLog(adminName, 'EDIÇÃO', 'EQUIPAMENTO', `Atualizou rádio ${oldModelo}`);
  },

  async deleteRadio(modelo: string, adminName: string) {
    const { error } = await supabase.from('radios').delete().eq('modelo', modelo);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'EQUIPAMENTO', `Removeu modelo de rádio: ${modelo}`);
  },

  // Opções de Configuração Dinâmica
  async getConfigOptions(tabela: string): Promise<ConfigOption[]> {
    const { data, error } = await supabase.from(tabela).select('*').order('nome', { ascending: true });
    if (error) {
      console.warn(`Tabela ${tabela} não acessível.`);
      return [];
    }
    return data || [];
  },

  async addConfigOption(tabela: string, nome: string, adminName: string) {
    const { error } = await supabase.from(tabela).insert([{ nome }]);
    if (error) throw error;
    await this.createLog(adminName, 'CONFIGURAÇÃO', tabela.toUpperCase(), `Adicionou opção: ${nome}`);
  },

  async updateConfigOption(tabela: string, id: number, nome: string, adminName: string) {
    const { error } = await supabase.from(tabela).update({ nome }).eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EDIÇÃO', tabela.toUpperCase(), `Atualizou opção ID ${id} para: ${nome}`);
  },

  async deleteConfigOption(tabela: string, id: number, nome: string, adminName: string) {
    const { error } = await supabase.from(tabela).delete().eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', tabela.toUpperCase(), `Removeu opção: ${nome}`);
  },

  // Gestão de Frequências Técnicas
  async getFrequencias(): Promise<FrequencyConfig[]> {
    const { data, error } = await supabase.from('frequencias').select('*').order('tipo', { ascending: true });
    if (error) return [];
    return data || [];
  },

  async addFrequencia(freq: Omit<FrequencyConfig, 'id'>, adminName: string) {
    const { error } = await supabase.from('frequencias').insert([freq]);
    if (error) throw error;
    await this.createLog(adminName, 'CONFIGURAÇÃO', 'FREQUENCIA', `Cadastrou frequência ${freq.tipo}: RX ${freq.rx}`);
  },

  async deleteFrequencia(id: number, adminName: string) {
    const { error } = await supabase.from('frequencias').delete().eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'FREQUENCIA', `Removeu frequência ID ${id}`);
  },

  // Solicitações
  async getSolicitacoes(): Promise<InstallationRequest[]> {
    const { data, error } = await supabase.from('solicitacoes').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(s => ({
      ...s.dados_completos,
      id: s.id,
      criadoEm: s.created_at
    }));
  },

  async saveSolicitacao(req: InstallationRequest, adminName: string) {
    const payload = {
      criado_por: req.criadoPor,
      cliente_nome: req.clienteNome,
      endereco_completo: req.enderecoCompleto,
      data_instalacao: req.dataInstalacao || null,
      horario_instalacao: req.horarioInstalacao || null,
      tipo_sistema: req.tipoSistema,
      banda_frequencia: req.bandaFrequencia,
      observacoes: req.observacoes,
      dados_completos: req
    };

    const { error } = req.id 
      ? await supabase.from('solicitacoes').update(payload).eq('id', req.id)
      : await supabase.from('solicitacoes').insert([payload]);
    
    if (error) throw error;
    await this.createLog(adminName, req.id ? 'EDIÇÃO' : 'LANÇAMENTO', 'SOLICITAÇÃO', `Pedido para ${req.clienteNome}`);
  },

  async deleteSolicitacao(id: number, adminName: string) {
    const { error } = await supabase.from('solicitacoes').delete().eq('id', id);
    if (error) throw error;
    await this.createLog(adminName, 'EXCLUSÃO', 'SOLICITAÇÃO', `Removeu protocolo ID ${id}`);
  }
};
