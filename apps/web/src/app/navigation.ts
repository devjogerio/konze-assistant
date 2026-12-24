export interface NavItem {
  readonly group: string;
  readonly path: string;
  readonly label: string;
  readonly phase: string;
  readonly plan: string;
  readonly summary: string;
  readonly deliverables: readonly string[];
  readonly backlogIds: readonly string[];
}

export interface NavGroup {
  readonly label: string;
  readonly items: readonly NavItem[];
}

export interface RoadmapPhase {
  readonly phase: string;
  readonly window: string;
  readonly title: string;
  readonly detail: string;
}

export const ROADMAP_PHASES: readonly RoadmapPhase[] = [
  {
    phase: 'Fase 0',
    window: 'Semana 0',
    title: 'Fundação',
    detail: 'Monorepo, schema de dados, ambientes, CI e validação das regras do contrato.',
  },
  {
    phase: 'Fase 1',
    window: 'Semanas 1–2',
    title: 'Regras & WhatsApp',
    detail: 'Acesso, frota piloto, contrato e conexão oficial com o WhatsApp Business.',
  },
  {
    phase: 'Fase 2',
    window: 'Semanas 3–6',
    title: 'Automação',
    detail: 'Fechamento de sábado, caução, OCR, PIX, fidelidade e outbox idempotente.',
  },
  {
    phase: 'Fase 3',
    window: 'Semanas 5–7',
    title: 'Operação & Painel',
    detail: 'Sinistros, carregador, multas, revisões, grupos, relatórios e painel web.',
  },
  {
    phase: 'Fase 4',
    window: 'Semanas 7–8',
    title: 'Go-live',
    detail: 'UAT em fechamentos reais, ajustes finos, treinamento e cutover assistido.',
  },
];

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: 'Operação',
    items: [
      {
        group: 'Operação',
        path: 'frota',
        label: 'Frota e contratos',
        phase: 'Fase 1',
        plan: 'Todos os planos',
        summary:
          'Veículos, motoristas e contratos com o snapshot das regras financeiras e operacionais.',
        deliverables: [
          'Cadastro e status de veículos',
          'Contrato ativo com regras versionadas',
          'Vínculo motorista ↔ veículo ↔ plano',
        ],
        backlogIds: ['KZ-211', 'KZ-212', 'KZ-213'],
      },
      {
        group: 'Operação',
        path: 'cobrancas',
        label: 'Fechamento de sábado',
        phase: 'Fase 2',
        plan: 'Todos os planos',
        summary:
          'Fatura semanal de R$ 1.150,00 com lembrete na quinta, cobrança no sábado e aviso de pendências.',
        deliverables: [
          'Lembrete de quinta e cobrança de sábado',
          'Fatura semanal e aviso de pendências',
          'Baixa manual ou por comprovante PIX',
        ],
        backlogIds: ['KZ-401', 'KZ-402', 'KZ-403', 'KZ-404'],
      },
      {
        group: 'Operação',
        path: 'caucao',
        label: 'Caução',
        phase: 'Fase 2',
        plan: 'Todos os planos',
        summary: 'Nove parcelas de R$ 150,00 controladas junto ao fechamento semanal.',
        deliverables: [
          'Cronograma de 9 parcelas',
          'Baixa e saldo devedor',
          'Registro de quitação e devolução',
        ],
        backlogIds: ['KZ-411', 'KZ-412'],
      },
      {
        group: 'Operação',
        path: 'quilometragem',
        label: 'Quilometragem',
        phase: 'Fase 2',
        plan: 'Todos os planos',
        summary:
          'Leitura de km e bateria por foto do painel, com franquia de 1.800 km e excedente de R$ 0,88/km.',
        deliverables: [
          'Pedido semanal de foto do painel',
          'OCR de quilometragem e bateria',
          'Cálculo do excedente com revisão humana',
        ],
        backlogIds: ['KZ-501', 'KZ-502', 'KZ-503'],
      },
      {
        group: 'Operação',
        path: 'fidelidade',
        label: '26ª semana grátis',
        phase: 'Fase 2',
        plan: 'Todos os planos',
        summary:
          'Acompanha 25 semanas consecutivas em dia, envia o placar e libera a 26ª semana grátis.',
        deliverables: [
          'Apuração semanal on-time',
          'Placar enviado ao motorista',
          'Elegibilidade e fatura grátis',
        ],
        backlogIds: ['KZ-701', 'KZ-702'],
      },
      {
        group: 'Operação',
        path: 'carregador',
        label: 'Carregador 220V',
        phase: 'Fase 3',
        plan: 'Escopo a confirmar',
        summary:
          'Orientação 24h sobre recarga segura, checklist fotográfico e controle de reposição de R$ 1.500,00.',
        deliverables: [
          'FAQ de recarga segura',
          'Fotos de entrega e devolução',
          'Controle de avaria ou reposição',
        ],
        backlogIds: ['KZ-811', 'KZ-812'],
      },
      {
        group: 'Operação',
        path: 'sinistros',
        label: 'Sinistros Universo',
        phase: 'Fase 3',
        plan: 'Opção 2+',
        summary:
          'Resposta imediata com 0800 222 8000 e matrícula 1641362, pedido de GPS/fotos e alerta ao gestor.',
        deliverables: [
          'Fluxo de urgência 24h',
          'Coleta de GPS e fotos',
          'Registro e alerta ao gestor',
        ],
        backlogIds: ['KZ-821', 'KZ-822'],
      },
      {
        group: 'Operação',
        path: 'oficinas',
        label: 'Oficinas e pátio',
        phase: 'Fase 3',
        plan: 'Opção 2+ (spike)',
        summary:
          'Prova técnica com a API oficial e, se viável, gestão dos grupos de oficinas e pátio.',
        deliverables: [
          'Spike de viabilidade com a API oficial',
          'Cadastro de grupos e participantes',
          'Mensagens operacionais segmentadas',
        ],
        backlogIds: ['KZ-901'],
      },
    ],
  },
  {
    label: 'Financeiro',
    items: [
      {
        group: 'Financeiro',
        path: 'pagamentos',
        label: 'Comprovantes PIX',
        phase: 'Fase 2',
        plan: 'Opção 2+',
        summary: 'Leitura de comprovantes por foto com conciliação assistida e revisão humana.',
        deliverables: [
          'OCR do comprovante PIX',
          'Fila de conciliação',
          'Baixa com trilha de auditoria',
        ],
        backlogIds: ['KZ-601', 'KZ-602'],
      },
      {
        group: 'Financeiro',
        path: 'multas',
        label: 'Multas',
        phase: 'Fase 3',
        plan: 'Opção 2+',
        summary: 'Controle de multas por veículo, motorista e contrato, com notificação e status.',
        deliverables: [
          'Registro manual ou importado',
          'Notificação ao responsável',
          'Histórico e vínculo contratual',
        ],
        backlogIds: ['KZ-911'],
      },
    ],
  },
  {
    label: 'Comunicação',
    items: [
      {
        group: 'Comunicação',
        path: 'whatsapp',
        label: 'WhatsApp',
        phase: 'Fase 1',
        plan: 'Todos · oficial na Opção 3',
        summary: 'Conexão Cloud API, webhook idempotente, templates e outbox de mensagens.',
        deliverables: [
          'Conexão Cloud API e webhook',
          'Envio por templates e outbox',
          'Mídia recebida versionada',
        ],
        backlogIds: ['KZ-301', 'KZ-302', 'KZ-303', 'KZ-304'],
      },
      {
        group: 'Comunicação',
        path: 'atendimento',
        label: 'Atendimento e FAQ',
        phase: 'Fase 2',
        plan: 'Opção 1+ (IA a confirmar)',
        summary: 'Dúvidas do contrato e recarga segura com respostas rastreáveis e handoff humano.',
        deliverables: [
          'Base de conhecimento versionada',
          'Respostas com fonte e fallback',
          'Transferência para atendente',
        ],
        backlogIds: ['KZ-801', 'KZ-802'],
      },
    ],
  },
  {
    label: 'Gestão',
    items: [
      {
        group: 'Gestão',
        path: 'revisoes',
        label: 'Revisões por km',
        phase: 'Fase 3',
        plan: 'Opção 2+',
        summary: 'Alerta de revisão preventiva a partir da quilometragem confirmada.',
        deliverables: [
          'Gatilhos por quilometragem',
          'Alerta ao gestor e à oficina',
          'Histórico de conclusão',
        ],
        backlogIds: ['KZ-921'],
      },
      {
        group: 'Gestão',
        path: 'relatorios',
        label: 'Relatórios e lucro',
        phase: 'Fase 3',
        plan: 'Opção 3',
        summary: 'Visão consolidada da frota, inadimplência, atrasos e lucro por placa.',
        deliverables: [
          'Painel de frota e financeiro',
          'Resumo gerencial no WhatsApp',
          'Relatórios filtráveis e exportáveis',
        ],
        backlogIds: ['KZ-1001', 'KZ-1002', 'KZ-1003', 'KZ-1004'],
      },
      {
        group: 'Gestão',
        path: 'configuracoes',
        label: 'Usuários e auditoria',
        phase: 'Fase 1',
        plan: 'Todos os planos',
        summary: 'Acesso ao painel por papel, com registro auditável das ações sensíveis.',
        deliverables: ['Login e papéis (RBAC)', 'Gestão de usuários', 'Trilha de auditoria'],
        backlogIds: ['KZ-201', 'KZ-202'],
      },
    ],
  },
];

export const MODULE_ROUTES: readonly NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function moduleHref(item: NavItem): string {
  return `/${item.path}`;
}
