import { describe, expect, it } from 'vitest';

import {
  DEMO_TEMPLATES,
  DEMO_THREADS,
  DEMO_VEHICLES,
  DEPOSIT_INSTALLMENTS,
  DEPOSIT_INSTALLMENT_CENTS,
  DEPOSIT_TOTAL_CENTS,
  KM_INCLUDED,
  EXTRA_KM_CENTS,
  depositInstallmentCents,
  summarizeFleet,
  type DemoThread,
  type DemoVehicle,
  type MessageTemplate,
} from './data';
import {
  DEFAULT_SAMPLE_VARS,
  TEMPLATE_VARIABLES,
  buildPixPayload,
  createInitialState,
  demoReducer,
  excessBreakdown,
  findTemplateByKind,
  mockPanelReading,
  previewExcessInvoice,
  pseudoQrMatrix,
  renderTemplate,
  ruleDraftFromSettings,
  sampleVarsFor,
  threadActionBody,
  threadActionPresentation,
  unknownTemplateVariables,
  validateIncidentDraft,
  validatePaymentAmount,
  validateRuleDraft,
  validateTemplateDraft,
  validateVehicleDraft,
  type DemoAction,
  type DemoState,
} from './operations';

const plain = (value: string): string => value.replace(/\u00a0/g, ' ');

function getVehicle(state: DemoState, id: string): DemoVehicle {
  const vehicle = state.vehicles.find((item) => item.id === id);
  if (!vehicle) throw new Error(`Veículo ausente no estado: ${id}`);
  return vehicle;
}

function getThread(state: DemoState, id: string): DemoThread {
  const thread = state.threads.find((item) => item.id === id);
  if (!thread) throw new Error(`Conversa ausente no estado: ${id}`);
  return thread;
}

function findDemoVehicle(id: string): DemoVehicle {
  const vehicle = DEMO_VEHICLES.find((item) => item.id === id);
  if (!vehicle) throw new Error(`Veículo demo ausente: ${id}`);
  return vehicle;
}

function findDemoThread(id: string): DemoThread {
  const thread = DEMO_THREADS.find((item) => item.id === id);
  if (!thread) throw new Error(`Conversa demo ausente: ${id}`);
  return thread;
}

describe('templates de mensagem', () => {
  it('substitui variáveis com chaves duplas, simples e parênteses', () => {
    const vars = { nome_motorista: 'Ana', placa: 'ABC-1D23', valor_pix: 'R$ 10,00' };
    expect(
      renderTemplate('Oi {{ nome_motorista }}, {placa} e (valor_pix) / {{nome_motorista}}.', vars),
    ).toBe('Oi Ana, ABC-1D23 e R$ 10,00 / Ana.');
  });

  it('usa os valores de exemplo para variáveis ausentes e preserva desconhecidas', () => {
    expect(DEFAULT_SAMPLE_VARS).toMatchObject({
      nome_motorista: 'João Silva',
      placa: 'ABC-1D23',
      valor_pix: 'R$ 1.150,00',
    });
    expect(TEMPLATE_VARIABLES.map((variable) => variable.key)).toEqual([
      'nome_motorista',
      'placa',
      'valor_pix',
    ]);
    expect(renderTemplate('Oi {{nome_motorista}} de {{placa}}')).toBe('Oi João Silva de ABC-1D23');
    expect(renderTemplate('Oi {{outra}}', {})).toBe('Oi {{outra}}');
  });

  it('lista variáveis desconhecidas sem repetição nem falsos positivos', () => {
    expect(unknownTemplateVariables('{{nome_motorista}} {{foo}} {{ foo }} {{placa}}')).toEqual([
      'foo',
    ]);
    expect(unknownTemplateVariables('{placa} (valor_pix) texto')).toEqual([]);
  });

  it('monta variáveis reais de um veículo', () => {
    const vars = sampleVarsFor(findDemoVehicle('v6'));
    expect(vars.nome_motorista).toBe('Carlos Eduardo');
    expect(vars.placa).toBe('UBJ-6D92');
    expect(plain(vars.valor_pix ?? '')).toBe(plain('R$ 650,00'));
  });

  it('encontra o template preferido para cada ação de WhatsApp', () => {
    expect(findTemplateByKind(DEMO_TEMPLATES, 'reminder')?.id).toBe('tpl-cobranca');
    expect(findTemplateByKind(DEMO_TEMPLATES, 'pix_confirm')?.id).toBe('tpl-pix');
    expect(findTemplateByKind(DEMO_TEMPLATES, 'photo_request')?.id).toBe('tpl-painel');
    expect(findTemplateByKind(DEMO_TEMPLATES, 'loyalty')?.id).toBe('tpl-fidelidade');
    expect(findTemplateByKind([], 'reminder')).toBeUndefined();
  });

  it('renderiza o corpo da mensagem da conversa com os dados do veículo', () => {
    const thread = findDemoThread('t-amanda');
    const body = plain(threadActionBody('reminder', thread, findDemoVehicle('v5'), DEMO_TEMPLATES));
    expect(body).toContain('Amanda Costa');
    expect(body).toContain('KWD-2E34');
    expect(body).toContain(plain(formatBRLTest(80_000)));
  });

  it('usa os dados da conversa quando o veículo não está disponível', () => {
    const thread = findDemoThread('t-fernando');
    const body = threadActionBody('reminder', thread, undefined, DEMO_TEMPLATES);
    expect(body).toContain('Fernando Souza');
    expect(body).toContain('XYZ-9A88');
  });

  it('define apresentação das ações rápidas de WhatsApp', () => {
    const thread = findDemoThread('t-amanda');
    const vehicle = findDemoVehicle('v5');
    const reminder = threadActionPresentation('reminder', thread, vehicle);
    expect(reminder).toMatchObject({
      title: 'Lembrete de Cobrança',
      state: 'Lembrete enviado agora',
      tone: 'warn',
    });
    expect(plain(reminder.meta)).toBe('Renault Kwid E-Tech - R$ 800,00');
    expect(threadActionPresentation('weekly_charge', thread, vehicle).title).toBe(
      'Lembrete de Cobrança',
    );
    expect(threadActionPresentation('pix_confirm', thread, vehicle)).toMatchObject({
      title: 'Comprovante PIX validado',
      tone: 'ok',
      state: 'Confirmação enviada',
    });
    expect(threadActionPresentation('photo_request', thread, vehicle)).toMatchObject({
      title: 'Foto do Painel',
      tone: 'info',
    });
    expect(threadActionPresentation('loyalty', thread, vehicle)).toMatchObject({
      title: 'Aviso 26ª Semana Grátis',
      tone: 'ok',
    });
    expect(threadActionPresentation('send_now', thread, vehicle)).toEqual({
      title: thread.title,
      meta: thread.meta,
      state: 'Mensagem disparada agora',
      tone: thread.tone,
    });
    expect(threadActionPresentation('message', thread, vehicle)).toEqual({
      title: thread.title,
      meta: thread.meta,
      state: 'Mensagem enviada',
      tone: thread.tone,
    });
  });
});

function formatBRLTest(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

describe('validações de formulários', () => {
  it('valida o cadastro de veículo', () => {
    const valid = {
      plate: 'abc-1e23',
      model: 'BYD Dolphin',
      driver: 'Ana Lima',
      status: 'locado' as const,
      battery: '90',
      kmWeek: '120',
    };
    expect(validateVehicleDraft(valid)).toEqual({});
    expect(validateVehicleDraft({ ...valid, plate: '' }).plate).toMatch(/Informe a placa/);
    expect(validateVehicleDraft({ ...valid, plate: '1234' }).plate).toMatch(/Placa inválida/);
    expect(validateVehicleDraft({ ...valid, model: 'X' }).model).toMatch(/modelo/);
    expect(validateVehicleDraft({ ...valid, driver: '' }).driver).toMatch(/motorista/);
    expect(validateVehicleDraft({ ...valid, status: 'disponivel', driver: '' }).driver).toBeUndefined();
    expect(validateVehicleDraft({ ...valid, battery: '101' }).battery).toMatch(/Bateria/);
    expect(validateVehicleDraft({ ...valid, battery: '-1' }).battery).toMatch(/Bateria/);
    expect(validateVehicleDraft({ ...valid, kmWeek: '-5' }).kmWeek).toMatch(/Quilometragem/);
  });

  it('valida templates e variáveis desconhecidas', () => {
    expect(validateTemplateDraft('Cobrança', 'Olá {{nome_motorista}}, tudo bem?')).toEqual({});
    expect(validateTemplateDraft('Oi', 'mensagem longa o suficiente').name).toMatch(/nome/);
    expect(validateTemplateDraft('Nome', 'curta').content).toMatch(/mensagem/);
    expect(validateTemplateDraft('Nome', 'Olá {{motorista_desconhecido}}').content).toBe(
      'Variável desconhecida: {{motorista_desconhecido}}.',
    );
  });

  it('valida regras operacionais e converte a partir das configurações', () => {
    const valid = {
      depositValue: '1.500,00',
      depositMethods: 'PIX ou Cartão de crédito',
      freeWeekAfterWeeks: '25',
      loyaltyEnabled: true,
    };
    expect(validateRuleDraft(valid)).toEqual({});
    expect(validateRuleDraft({ ...valid, depositValue: '0' }).depositValue).toMatch(/válido/);
    expect(validateRuleDraft({ ...valid, depositValue: '10001,00' }).depositValue).toMatch(
      /máximo/,
    );
    expect(validateRuleDraft({ ...valid, freeWeekAfterWeeks: '0' }).freeWeekAfterWeeks).toMatch(
      /entre 1 e 52/,
    );
    expect(validateRuleDraft({ ...valid, freeWeekAfterWeeks: '25.5' }).freeWeekAfterWeeks).toMatch(
      /inteiro/,
    );
    expect(validateRuleDraft({ ...valid, depositMethods: 'PI' }).depositMethods).toMatch(
      /formas de pagamento/,
    );
    const draft = ruleDraftFromSettings({
      depositValueCents: 150_000,
      depositMethods: 'PIX',
      freeWeekAfterWeeks: 25,
      loyaltyEnabled: true,
      weeklyReminder: true,
      closingDay: 'sábado',
      closingTime: '18:00',
    });
    expect(draft).toEqual({
      depositValue: '1500,00',
      depositMethods: 'PIX',
      freeWeekAfterWeeks: '25',
      loyaltyEnabled: true,
    });
  });

  it('valida ocorrências e valores de pagamento', () => {
    expect(validateIncidentDraft('sinistro', 'Colisão leve na traseira.')).toEqual({});
    expect(validateIncidentDraft('manutencao', 'Troca de pneus dianteiros.').type).toBeUndefined();
    expect(validateIncidentDraft('outro', 'Colisão leve na traseira.').type).toMatch(/tipo/);
    expect(validateIncidentDraft('sinistro', 'curta').description).toMatch(/pelo menos 8/);
    expect(validatePaymentAmount('650,00')).toEqual({});
    expect(validatePaymentAmount('0').amount).toMatch(/maior que zero/);
    expect(validatePaymentAmount('').amount).toMatch(/maior que zero/);
  });
});

describe('PIX, QR demonstrativo e leitura do painel', () => {
  it('monta o payload PIX com placa normalizada e valor em reais', () => {
    expect(buildPixPayload('abc-1d23', 65_000)).toBe(
      'PIX-KONZE|financeiro@konzelocadora.com.br|ABC1D23|650.00',
    );
  });

  it('gera matriz de QR determinística com três marcadores de canto', () => {
    const first = pseudoQrMatrix('PIX-KONZE|abc');
    const second = pseudoQrMatrix('PIX-KONZE|abc');
    expect(first).toEqual(second);
    expect(first).toHaveLength(21);
    expect(first[0]).toHaveLength(21);
    for (const [top, left] of [
      [0, 0],
      [0, 14],
      [14, 0],
    ] as const) {
      const row = first[top];
      expect(row?.[left]).toBe(true);
      expect(row?.[left + 6]).toBe(true);
      expect(first[top + 1]?.[left]).toBe(true);
      expect(first[top + 1]?.[left + 1]).toBe(false);
      expect(first[top + 3]?.[left + 3]).toBe(true);
    }
    expect(pseudoQrMatrix('outro seed')).not.toEqual(first);
  });

  it('simula a leitura do painel de forma determinística e varia a cada tentativa', () => {
    const vehicle = findDemoVehicle('v2');
    const first = mockPanelReading(vehicle, 0);
    const again = mockPanelReading(vehicle, 0);
    const second = mockPanelReading(vehicle, 1);
    expect(first).toEqual(again);
    expect(first.ok).toBe(true);
    expect(first.odometerKm).toBeGreaterThan(vehicle.odometerKm);
    expect(first.kmWeek).toBe(vehicle.kmWeek + (first.odometerKm - vehicle.odometerKm));
    expect(first.battery).toBe(vehicle.battery - 2);
    expect(first.confidence).toBe(96);
    expect(second.odometerKm).not.toBe(first.odometerKm);
    expect(second.confidence).toBe(95);
    expect(second.battery).toBe(vehicle.battery);
    expect(mockPanelReading({ ...vehicle, battery: 100 }, 1).battery).toBe(100);
    expect(mockPanelReading({ ...vehicle, battery: 5 }, 1).battery).toBe(5);
  });

  it('calcula excedente e prévia da fatura com excedente', () => {
    const vehicle = findDemoVehicle('v6');
    expect(vehicle.kmWeek).toBe(1_950);
    expect(KM_INCLUDED).toBe(1_800);
    expect(EXTRA_KM_CENTS).toBe(88);
    const preview = previewExcessInvoice(vehicle);
    expect(preview).toEqual({
      km: 150,
      cents: 13_200,
      baseCents: 65_000,
      totalCents: 78_200,
    });
    expect(plain(excessBreakdown(vehicle.kmWeek))).toBe('150 km x R$ 0,88 / km = R$ 132,00');
    expect(plain(excessBreakdown(1_200))).toBe('0 km x R$ 0,88 / km = R$ 0,00');
  });
});

describe('summarizeFleet', () => {
  it('consolida os indicadores da semana a partir da frota demo', () => {
    const summary = summarizeFleet();
    expect(summary.totalVehicles).toBe(10);
    expect(summary.billedCents).toBe(950_000);
    expect(summary.paidCents).toBe(605_000);
    expect(summary.openCents).toBe(345_000);
    expect(summary.paidCount).toBe(6);
    expect(summary.openCount).toBe(3);
    expect(summary.overdueVehicles.map((vehicle) => vehicle.id)).toEqual(['v2', 'v5']);
    expect(summary.pendingVehicles.map((vehicle) => vehicle.id)).toEqual(['v9']);
    expect(summary.openVehicles.map((vehicle) => vehicle.id)).toEqual(['v2', 'v5', 'v9']);
    expect(summary.paidPercent).toBe(64);
    expect(summary.batteryAverage).toBe(88);
    expect(summary.photosReceived).toBe(6);
    expect(summary.photosPending).toBe(4);
    expect(summary.loyaltyEligible).toBe(4);
    expect(summary.depositPaidTotal).toBe(62);
    expect(summary.depositSlots).toBe(81);
    expect(summary.depositPaidAverage).toBe(77);
    expect(summary.blockedCount).toBe(0);
    expect(summary.revenueCents).toBe(605_000);
    expect(summary.costCents).toBe(103_500);
    expect(summary.netCents).toBe(501_500);
  });

  it('calcula indicadores para uma frota reduzida', () => {
    const summary = summarizeFleet([findDemoVehicle('v9')]);
    expect(summary.totalVehicles).toBe(1);
    expect(summary.billedCents).toBe(145_000);
    expect(summary.paidCents).toBe(0);
    expect(summary.openCents).toBe(145_000);
    expect(summary.paidCount).toBe(0);
    expect(summary.openCount).toBe(1);
    expect(summary.paidPercent).toBe(0);
    expect(summary.batteryAverage).toBe(96);
    expect(summary.blockedCount).toBe(0);
    expect(summary.netCents).toBe(-11_500);
  });

  it('mantém a caução padrão de R$ 1.500,00 com parcelas de R$ 150,00', () => {
    expect(DEPOSIT_INSTALLMENTS).toBe(9);
    expect(DEPOSIT_INSTALLMENT_CENTS).toBe(15_000);
    expect(DEPOSIT_TOTAL_CENTS).toBe(150_000);
    expect(depositInstallmentCents(150_000)).toBe(15_000);
    expect(depositInstallmentCents(135_000)).toBe(13_500);
  });
});

describe('demoReducer', () => {
  it('cria o estado inicial sem compartilhar referências mutáveis', () => {
    const state = createInitialState();
    expect(state.vehicles).toHaveLength(10);
    expect(state.threads).toHaveLength(6);
    expect(state.templates).toHaveLength(4);
    expect(state.incidents).toHaveLength(1);
    expect(state.activities).toHaveLength(4);
    expect(state.settings.depositValueCents).toBe(150_000);
    expect(state).not.toBe(createInitialState());
    expect(state.vehicles[0]).not.toBe(DEMO_VEHICLES[0]);

    const blocked = demoReducer(state, { type: 'TOGGLE_BLOCK', id: 'v1' });
    expect(blocked).not.toBe(state);
    expect(getVehicle(state, 'v1').blocked).toBe(false);
    expect(getVehicle(blocked, 'v1').blocked).toBe(true);
  });

  it('adiciona e remove veículos com registro de atividade', () => {
    const state = createInitialState();
    const added = demoReducer(state, {
      type: 'ADD_VEHICLE',
      draft: {
        plate: 'abc-1e23',
        model: ' BYD Teste ',
        driver: ' Ana Lima ',
        status: 'locado',
        battery: 90,
        kmWeek: 100,
      },
    });
    expect(added.vehicles).toHaveLength(11);
    const vehicle = added.vehicles[0];
    expect(vehicle).toMatchObject({
      plate: 'ABC-1E23',
      model: 'BYD Teste',
      driver: 'Ana Lima',
      billing: 'pago',
      billingAmountCents: 115_000,
      billingNote: 'Pago',
      status: 'locado',
      battery: 90,
      kmWeek: 100,
      odometerKm: 100,
      panelPhoto: true,
      chargerSerial: 'EV-CH-220V-110',
      chargerDelivered: true,
      loyaltyWeeks: 0,
      depositPaid: 0,
      blocked: false,
    });
    expect(added.activities[0]?.text).toContain('ABC-1E23');

    const available = demoReducer(state, {
      type: 'ADD_VEHICLE',
      draft: {
        plate: 'abc-1e24',
        model: 'BYD Teste 2',
        driver: '',
        status: 'disponivel',
        battery: 100,
        kmWeek: 0,
      },
    });
    expect(available.vehicles[0]).toMatchObject({
      billingAmountCents: 0,
      billingNote: 'Disponível',
      chargerDelivered: false,
    });

    const removed = demoReducer(added, { type: 'DELETE_VEHICLE', id: 'v2' });
    expect(removed.vehicles).toHaveLength(10);
    expect(removed.vehicles.some((item) => item.id === 'v2')).toBe(false);
    expect(removed.activities[0]).toMatchObject({ tone: 'warn' });
    expect(removed.activities[0]?.text).toContain('XYZ-9A88');
    expect(demoReducer(state, { type: 'DELETE_VEHICLE', id: 'inexistente' })).toBe(state);
  });

  it('alterna bloqueio do veículo com auditoria', () => {
    const state = createInitialState();
    const blocked = demoReducer(state, { type: 'TOGGLE_BLOCK', id: 'v1' });
    expect(getVehicle(blocked, 'v1').blocked).toBe(true);
    expect(blocked.activities[0]?.text).toContain('bloqueado');
    expect(blocked.activities[0]?.tone).toBe('warn');

    const unblocked = demoReducer(blocked, { type: 'TOGGLE_BLOCK', id: 'v1' });
    expect(getVehicle(unblocked, 'v1').blocked).toBe(false);
    expect(unblocked.activities[0]?.text).toContain('desbloqueado');
    expect(unblocked.activities[0]?.tone).toBe('ok');
    expect(demoReducer(state, { type: 'TOGGLE_BLOCK', id: 'inexistente' })).toBe(state);
  });

  it('solicita foto do painel e confirma a vistoria com leitura da IA', () => {
    const state = createInitialState();
    const requested = demoReducer(state, { type: 'REQUEST_PANEL_PHOTO', id: 'v1' });
    expect(getVehicle(requested, 'v1').panelPhoto).toBe(false);
    expect(requested.activities[0]?.text).toContain('João Silva');
    expect(demoReducer(state, { type: 'REQUEST_PANEL_PHOTO', id: 'inexistente' })).toBe(state);

    const confirmed = demoReducer(state, {
      type: 'CONFIRM_VISTORIA',
      id: 'v2',
      odometerKm: 9_000,
      battery: 30,
      kmWeek: 120,
    });
    expect(getVehicle(confirmed, 'v2')).toMatchObject({
      panelPhoto: true,
      odometerKm: 9_000,
      battery: 30,
      kmWeek: 120,
    });
    expect(confirmed.activities[0]?.text).toContain('XYZ-9A88');
    expect(confirmed.activities[0]?.tone).toBe('ok');

    const clamped = demoReducer(state, {
      type: 'CONFIRM_VISTORIA',
      id: 'v2',
      odometerKm: 9_000,
      battery: 30,
      kmWeek: -10,
    });
    expect(getVehicle(clamped, 'v2').kmWeek).toBe(0);
    expect(demoReducer(state, { type: 'CONFIRM_VISTORIA', id: 'x', odometerKm: 0, battery: 0, kmWeek: 0 })).toBe(state);
  });

  it('atualiza dados cadastrais do veículo', () => {
    const state = createInitialState();
    const updated = demoReducer(state, {
      type: 'UPDATE_VEHICLE',
      id: 'v1',
      patch: { driver: 'Novo Motorista', battery: 80, status: 'devolucao' },
    });
    expect(getVehicle(updated, 'v1')).toMatchObject({
      driver: 'Novo Motorista',
      battery: 80,
      status: 'devolucao',
    });
    expect(updated.activities[0]?.text).toContain('ABC-1D23');
    expect(demoReducer(state, { type: 'UPDATE_VEHICLE', id: 'x', patch: {} })).toBe(state);
  });

  it('registra pagamento desbloqueando o veículo e preservando o valor por padrão', () => {
    const state = createInitialState();
    const blocked = demoReducer(state, { type: 'TOGGLE_BLOCK', id: 'v2' });
    const paid = demoReducer(blocked, {
      type: 'REGISTER_PAYMENT',
      id: 'v2',
      method: 'PIX',
    });
    expect(getVehicle(paid, 'v2')).toMatchObject({
      billing: 'pago',
      billingAmountCents: 120_000,
      billingNote: 'Recebido hoje, agora',
      paidVia: 'PIX',
      blocked: false,
    });
    expect(paid.activities[0]?.text).toContain('PIX');
    expect(paid.activities[0]?.text).toContain('XYZ-9A88');

    const withAmount = demoReducer(state, {
      type: 'REGISTER_PAYMENT',
      id: 'v9',
      method: 'Cartão',
      amountCents: 150_000,
    });
    expect(getVehicle(withAmount, 'v9')).toMatchObject({
      billing: 'pago',
      billingAmountCents: 150_000,
      paidVia: 'Cartão',
    });
    expect(demoReducer(state, { type: 'REGISTER_PAYMENT', id: 'x', method: 'PIX' })).toBe(state);
  });

  it('edita, isenta, cancela e prorroga faturas', () => {
    const state = createInitialState();

    const edited = demoReducer(state, {
      type: 'UPDATE_INVOICE',
      id: 'v9',
      amountCents: 150_000,
      billing: 'pendente',
    });
    expect(getVehicle(edited, 'v9')).toMatchObject({
      billing: 'pendente',
      billingAmountCents: 150_000,
      billingNote: 'Pendente',
    });

    const editedNote = demoReducer(state, {
      type: 'UPDATE_INVOICE',
      id: 'v1',
      amountCents: 115_000,
      billing: 'atrasado',
      note: 'Cobrança reaberta',
    });
    expect(getVehicle(editedNote, 'v1')).toMatchObject({
      billing: 'atrasado',
      billingNote: 'Cobrança reaberta',
      paidVia: undefined,
    });

    const waived = demoReducer(state, { type: 'WAIVE_INVOICE', id: 'v2' });
    expect(getVehicle(waived, 'v2')).toMatchObject({
      billing: 'pago',
      billingNote: 'Isento pelo gestor',
      billingAmountCents: 120_000,
      paidVia: undefined,
    });
    expect(waived.activities[0]?.text).toContain('isentada');

    const cancelled = demoReducer(state, { type: 'CANCEL_INVOICE', id: 'v2' });
    expect(getVehicle(cancelled, 'v2')).toMatchObject({
      billing: 'pago',
      billingAmountCents: 0,
      billingNote: 'Fatura cancelada',
      paidVia: undefined,
    });
    expect(cancelled.activities[0]?.tone).toBe('warn');

    const postponed = demoReducer(state, { type: 'POSTPONE_INVOICE', id: 'v2', days: 2 });
    expect(getVehicle(postponed, 'v2')).toMatchObject({
      billing: 'pendente',
      billingNote: 'Prorrogado por 2 dias',
    });
    expect(postponed.activities[0]?.text).toContain('2 dias');

    const oneDay = demoReducer(state, { type: 'POSTPONE_INVOICE', id: 'v5', days: 1 });
    expect(getVehicle(oneDay, 'v5').billingNote).toBe('Prorrogado por 1 dia');
    expect(demoReducer(state, { type: 'POSTPONE_INVOICE', id: 'x', days: 1 })).toBe(state);
  });

  it('inclui o excedente de quilometragem na fatura apenas uma vez', () => {
    const state = createInitialState();
    const withExcess = demoReducer(state, { type: 'INCLUDE_EXCESS', id: 'v6' });
    const vehicle = getVehicle(withExcess, 'v6');
    expect(vehicle.billingAmountCents).toBe(78_200);
    expect(vehicle.billing).toBe('pendente');
    expect(vehicle.excessInvoiced).toBe(true);
    expect(plain(vehicle.billingNote)).toContain('150 km');
    expect(plain(vehicle.billingNote)).toContain('R$ 132,00');
    expect(withExcess.activities[0]?.text).toContain('Excedente de 150 km');
    expect(demoReducer(withExcess, { type: 'INCLUDE_EXCESS', id: 'v6' })).toBe(withExcess);
    expect(demoReducer(state, { type: 'INCLUDE_EXCESS', id: 'v4' })).toBe(state);
    expect(demoReducer(state, { type: 'INCLUDE_EXCESS', id: 'x' })).toBe(state);
  });

  it('envia mensagens em conversas e marca como lidas', () => {
    const state = createInitialState();
    const sent = demoReducer(state, {
      type: 'ADD_THREAD_MESSAGE',
      threadId: 't-amanda',
      from: 'assistant',
      text: 'Mensagem de teste',
      patch: {
        title: 'Lembrete de Cobrança',
        meta: 'R$ 800,00',
        state: 'Lembrete enviado agora',
        tone: 'warn',
      },
    });
    const thread = getThread(sent, 't-amanda');
    expect(thread.messages).toHaveLength(getThread(state, 't-amanda').messages.length + 1);
    expect(thread.messages[thread.messages.length - 1]).toMatchObject({
      from: 'assistant',
      text: 'Mensagem de teste',
    });
    expect(thread.messages[thread.messages.length - 1]?.time).toMatch(/^\d{2}:\d{2}$/);
    expect(thread).toMatchObject({
      state: 'Lembrete enviado agora',
      tone: 'warn',
      unread: false,
    });
    expect(sent.activities[0]?.text).toContain('Mensagem do assistente');
    expect(sent.threads[0]).toBe(state.threads[0]);

    const read = demoReducer(state, { type: 'MARK_THREAD_READ', threadId: 't-amanda' });
    expect(getThread(read, 't-amanda').unread).toBe(false);
    expect(getThread(read, 't-fernando')).toBe(getThread(state, 't-fernando'));
  });

  it('cria, edita e exclui modelos de mensagem', () => {
    const state = createInitialState();
    const template: MessageTemplate = {
      id: 'tpl-novo',
      name: 'Novo Modelo',
      content: 'Olá {{nome_motorista}}, tudo certo com {{placa}}?',
    };
    const created = demoReducer(state, { type: 'SAVE_TEMPLATE', template, isNew: true });
    expect(created.templates).toHaveLength(5);
    expect(created.templates[4]).toEqual(template);
    expect(created.activities[0]?.text).toContain('criado');

    const edited = demoReducer(state, {
      type: 'SAVE_TEMPLATE',
      template: { ...template, id: 'tpl-pix', name: 'PIX Atualizado' },
      isNew: false,
    });
    expect(edited.templates).toHaveLength(4);
    expect(edited.templates.find((item) => item.id === 'tpl-pix')?.name).toBe('PIX Atualizado');
    expect(edited.activities[0]?.text).toContain('atualizado');

    const removed = demoReducer(state, { type: 'DELETE_TEMPLATE', id: 'tpl-pix' });
    expect(removed.templates).toHaveLength(3);
    expect(removed.templates.some((item) => item.id === 'tpl-pix')).toBe(false);
    expect(removed.activities[0]?.text).toContain('excluído');
    expect(demoReducer(state, { type: 'DELETE_TEMPLATE', id: 'x' })).toBe(state);
  });

  it('atualiza regras operacionais', () => {
    const state = createInitialState();
    const settings = {
      ...state.settings,
      depositValueCents: 200_000,
      depositMethods: 'PIX',
      freeWeekAfterWeeks: 30,
      loyaltyEnabled: false,
    };
    const updated = demoReducer(state, { type: 'UPDATE_SETTINGS', settings });
    expect(updated.settings).toEqual(settings);
    expect(updated.settings).not.toBe(state.settings);
    expect(updated.activities[0]?.text).toContain('Regras operacionais');
  });

  it('registra e atualiza ocorrências de sinistro e manutenção', () => {
    const state = createInitialState();
    const registered = demoReducer(state, {
      type: 'REGISTER_INCIDENT',
      draft: {
        vehicleId: 'v1',
        type: 'sinistro',
        description: '  Colisão no para-choque dianteiro.  ',
      },
    });
    expect(registered.incidents).toHaveLength(2);
    const incident = registered.incidents[0];
    expect(incident).toMatchObject({
      vehicleId: 'v1',
      plate: 'ABC-1D23',
      driver: 'João Silva',
      type: 'sinistro',
      description: 'Colisão no para-choque dianteiro.',
      status: 'aberto',
      gps: true,
      photos: 0,
      bulletin: true,
    });
    expect(incident?.protocol).toMatch(/^PROT-\d{4}-\d{4}$/);
    expect(incident?.date).toMatch(/^\d{2}\/\d{2} \d{2}:\d{2}$/);
    expect(registered.activities[0]?.text).toContain('Sinistro');

    const maintenance = demoReducer(state, {
      type: 'REGISTER_INCIDENT',
      draft: { vehicleId: 'v5', type: 'manutencao', description: 'Troca de pneus dianteiros.' },
    });
    expect(maintenance.incidents[0]?.bulletin).toBe(false);
    expect(maintenance.activities[0]?.text).toContain('Manutenção');
    expect(
      demoReducer(state, {
        type: 'REGISTER_INCIDENT',
        draft: { vehicleId: 'x', type: 'sinistro', description: 'Descrição válida aqui.' },
      }),
    ).toBe(state);

    const updated = demoReducer(state, {
      type: 'UPDATE_INCIDENT',
      id: 'inc-1',
      status: 'concluído',
    });
    expect(updated.incidents[0]?.status).toBe('concluído');
    expect(updated.incidents[0]?.protocol).toBe(state.incidents[0]?.protocol);
  });

  it('controla a entrega e devolução do carregador portátil', () => {
    const state = createInitialState();
    const returned = demoReducer(state, {
      type: 'SET_CHARGER_DELIVERED',
      id: 'v1',
      delivered: false,
    });
    expect(getVehicle(returned, 'v1').chargerDelivered).toBe(false);
    expect(returned.activities[0]?.text).toContain('devolvido');

    const delivered = demoReducer(state, {
      type: 'SET_CHARGER_DELIVERED',
      id: 'v9',
      delivered: true,
    });
    expect(getVehicle(delivered, 'v9')).toMatchObject({
      chargerDelivered: true,
      chargerOk: true,
    });
    expect(delivered.activities[0]?.text).toContain('entregue');
    expect(demoReducer(state, { type: 'SET_CHARGER_DELIVERED', id: 'x', delivered: true })).toBe(
      state,
    );
  });

  it('adiciona atividades limitando o histórico e reseta o estado', () => {
    let state = createInitialState();
    state = demoReducer(state, { type: 'ADD_ACTIVITY', text: 'Nova atividade', tone: 'warn' });
    expect(state.activities[0]).toMatchObject({
      text: 'Nova atividade',
      tone: 'warn',
      time: 'agora',
    });
    expect(state.activities).toHaveLength(5);

    for (let index = 0; index < 12; index += 1) {
      state = demoReducer(state, { type: 'ADD_ACTIVITY', text: `Atividade ${index}` });
    }
    expect(state.activities).toHaveLength(8);
    expect(state.activities[0]?.text).toBe('Atividade 11');
    expect(state.activities[0]?.tone).toBe('info');

    const reset = demoReducer(state, { type: 'RESET' });
    expect(reset).toEqual(createInitialState());
  });

  it('ignora ações desconhecidas preservando o estado', () => {
    const state = createInitialState();
    const unknownAction = { type: 'NAO_EXISTE' } as unknown as DemoAction;
    expect(demoReducer(state, unknownAction)).toBe(state);
  });
});
