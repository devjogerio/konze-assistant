import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { DashboardPage } from '../pages/DashboardPage';
import { ModulePlaceholderPage } from '../pages/ModulePlaceholderPage';
import { MobileBillingScreen } from '../pages/mobile/MobileBillingScreen';
import { MobileBillingDetailScreen } from '../pages/mobile/MobileBillingDetailScreen';
import { MobileFleetScreen } from '../pages/mobile/MobileFleetScreen';
import { MobileHomeScreen } from '../pages/mobile/MobileHomeScreen';
import { MobileModuleDetailScreen } from '../pages/mobile/MobileModuleDetailScreen';
import { MobileMoreScreen } from '../pages/mobile/MobileMoreScreen';
import { MobileOperationsScreen } from '../pages/mobile/MobileOperationsScreen';
import { MobileTemplatesScreen } from '../pages/mobile/MobileTemplatesScreen';
import { MobileVehicleDetailScreen } from '../pages/mobile/MobileVehicleDetailScreen';
import { MobileWhatsAppScreen } from '../pages/mobile/MobileWhatsAppScreen';
import { AppShell } from './AppShell';
import { MobileAppShell } from './MobileAppShell';
import { MODULE_ROUTES } from './navigation';

/** Em telas de celular a raiz abre direto o app; no desktop mostra o painel web. */
function HomeRoute() {
  const [isSmall, setIsSmall] = useState(() => window.matchMedia('(max-width: 720px)').matches);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)');
    const onChange = (event: MediaQueryListEvent) => setIsSmall(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return isSmall ? <Navigate to="/app" replace /> : <DashboardPage />;
}

/** Rotas declarativas: o painel cresce adicionando itens ao catálogo de navegação. */
export function App() {
  return (
    <Routes>
      <Route path="app" element={<MobileAppShell />}>
        <Route index element={<MobileHomeScreen />} />
        <Route path="frota" element={<MobileFleetScreen />} />
        <Route path="frota/:plate" element={<MobileVehicleDetailScreen />} />
        <Route path="cobrancas" element={<MobileBillingScreen />} />
        <Route path="cobrancas/:id" element={<MobileBillingDetailScreen />} />
        <Route path="whatsapp" element={<MobileWhatsAppScreen />} />
        <Route path="mais" element={<MobileMoreScreen />} />
        <Route path="mais/modulos/:path" element={<MobileModuleDetailScreen />} />
        <Route path="modelos" element={<MobileTemplatesScreen />} />
        <Route path="operacao/:section" element={<MobileOperationsScreen />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>

      <Route element={<AppShell />}>
        <Route index element={<HomeRoute />} />
        {MODULE_ROUTES.map((item) => (
          <Route key={item.path} path={item.path} element={<ModulePlaceholderPage item={item} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
