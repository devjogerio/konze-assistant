import { describe, expect, it } from 'vitest';

import {
  PLAN_CATALOG,
  PLAN_CODES,
  isVehicleCountWithinPlan,
  planIncludesCapability,
} from './plans';

describe('planos comerciais', () => {
  it('define os limites de frota de 10, 30 e 50 veículos', () => {
    expect(PLAN_CATALOG.essential.vehicleLimit).toBe(10);
    expect(PLAN_CATALOG.fleet_complete.vehicleLimit).toBe(30);
    expect(PLAN_CATALOG.web_complete.vehicleLimit).toBe(50);
  });

  it('cobra R$ 18,00 por veículo adicional em todos os planos', () => {
    for (const code of PLAN_CODES) {
      expect(PLAN_CATALOG[code].extraVehicleMonthlyCents).toBe(1_800);
    }
  });

  it('mantém capacidades acumulativas entre as opções', () => {
    expect(planIncludesCapability('essential', 'weekly_billing')).toBe(true);
    expect(planIncludesCapability('essential', 'pix_receipt_ocr')).toBe(false);
    expect(planIncludesCapability('fleet_complete', 'pix_receipt_ocr')).toBe(true);
    expect(planIncludesCapability('fleet_complete', 'web_panel')).toBe(false);
    expect(planIncludesCapability('web_complete', 'web_panel')).toBe(true);
    expect(planIncludesCapability('web_complete', 'official_whatsapp_business')).toBe(true);
  });

  it('respeita o limite de veículos do plano', () => {
    expect(isVehicleCountWithinPlan('essential', 10)).toBe(true);
    expect(isVehicleCountWithinPlan('essential', 11)).toBe(false);
    expect(isVehicleCountWithinPlan('web_complete', 50)).toBe(true);
    expect(isVehicleCountWithinPlan('web_complete', -1)).toBe(false);
  });
});
