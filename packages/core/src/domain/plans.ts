export const PLAN_CODES = ['essential', 'fleet_complete', 'web_complete'] as const;

export type PlanCode = (typeof PLAN_CODES)[number];

export const PLAN_CAPABILITIES = [
  'weekly_billing',
  'security_deposit',
  'panel_photo_mileage',
  'loyalty_26th_week',
  'contract_faq',
  'group_management',
  'pix_receipt_ocr',
  'claim_protocol_universo',
  'fines_control',
  'maintenance_alerts',
  'web_panel',
  'reports_and_profit_per_vehicle',
  'official_whatsapp_business',
] as const;

export type PlanCapability = (typeof PLAN_CAPABILITIES)[number];

export interface PlanDefinition {
  readonly code: PlanCode;
  readonly name: string;
  readonly vehicleLimit: number;
  readonly extraVehicleMonthlyCents: number;
  readonly capabilities: readonly PlanCapability[];
}

const ESSENTIAL_CAPABILITIES: readonly PlanCapability[] = [
  'weekly_billing',
  'security_deposit',
  'panel_photo_mileage',
  'loyalty_26th_week',
  'contract_faq',
];

const FLEET_CAPABILITIES: readonly PlanCapability[] = [
  ...ESSENTIAL_CAPABILITIES,
  'group_management',
  'pix_receipt_ocr',
  'claim_protocol_universo',
  'fines_control',
  'maintenance_alerts',
];

const WEB_CAPABILITIES: readonly PlanCapability[] = [
  ...FLEET_CAPABILITIES,
  'web_panel',
  'reports_and_profit_per_vehicle',
  'official_whatsapp_business',
];

/**
 * Catálogo funcional dos planos descritos na proposta.
 * Preços de implantação/mensalidade ficam fora do código: são dados comerciais.
 */
export const PLAN_CATALOG: Readonly<Record<PlanCode, PlanDefinition>> = {
  essential: {
    code: 'essential',
    name: 'Essencial',
    vehicleLimit: 10,
    extraVehicleMonthlyCents: 1_800,
    capabilities: ESSENTIAL_CAPABILITIES,
  },
  fleet_complete: {
    code: 'fleet_complete',
    name: 'Frota Completa',
    vehicleLimit: 30,
    extraVehicleMonthlyCents: 1_800,
    capabilities: FLEET_CAPABILITIES,
  },
  web_complete: {
    code: 'web_complete',
    name: 'Completa + Gestão Web',
    vehicleLimit: 50,
    extraVehicleMonthlyCents: 1_800,
    capabilities: WEB_CAPABILITIES,
  },
};

/** Recupera a definição funcional do plano contratado. */
export function getPlanDefinition(code: PlanCode): PlanDefinition {
  return PLAN_CATALOG[code];
}

/** Centraliza o feature gating para não espalhar regras de plano pelos módulos. */
export function planIncludesCapability(code: PlanCode, capability: PlanCapability): boolean {
  return PLAN_CATALOG[code].capabilities.includes(capability);
}

/** Valida a quantidade de veículos ativos contra o limite do plano. */
export function isVehicleCountWithinPlan(code: PlanCode, vehicleCount: number): boolean {
  return (
    Number.isInteger(vehicleCount) &&
    vehicleCount >= 0 &&
    vehicleCount <= PLAN_CATALOG[code].vehicleLimit
  );
}
