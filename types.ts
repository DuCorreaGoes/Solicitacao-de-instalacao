
export type UserRole = 'administrador' | 'gerente' | 'tecnico' | 'vendedor' | 'pendente';

export interface User {
  id?: string;
  email: string;
  password?: string;
  role: UserRole;
  name: string;
  approved: boolean;
  requestedAt?: string;
}

export interface AuditLog {
  id: string;
  usuario_nome: string;
  acao: string;
  entidade: string;
  detalhes: string;
  data: string;
}

export interface ConfigOption {
  id: number;
  nome: string;
}

export interface FrequencyConfig {
  id: number;
  tipo: 'Repetidora' | 'Ponto a Ponto';
  rx: string;
  tx: string;
  nome_identificador?: string;
}

export interface Address {
  id?: string;
  nome?: string;
  endereco: string;
}

export interface Client {
  id: string;
  nome: string;
  enderecos: Address[];
}

export interface RadioItem {
  id?: string;
  modelo: string;
  marca?: string;
  tecnologias_suportadas?: string[];
  bandas_suportadas?: string[];
}

export interface Repeater {
  numero: number;
  modelo: string;
  condicao: 'Nova' | 'Usada';
  duplexador: 'Com duplexador' | 'Sem duplexador';
}

export interface InstallationRequest {
  id?: number;
  responsavel: string;
  criadoPor: string;
  criadoEm: string;
  editadoEm?: string | null;
  clienteIndex: string;
  clienteNome: string;
  enderecoIndex: string;
  enderecoCompleto: string;
  dataInstalacao: string;
  horarioInstalacao: string;
  tipoSistema: string;
  bandaFrequencia: string;
  frequenciaTipo: 'Repetidora' | 'Ponto a Ponto';
  frequenciaRX: string;
  frequenciaTX: string;
  isFreqUnknown: boolean;
  bateria: string;
  quantidadeRepetidoras: number;
  repetidoras: Repeater[];
  radiosPortateis: string[];
  canaisPP: number;
  observacoes: string;
}
