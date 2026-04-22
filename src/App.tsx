import { HashRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import KuenstlerPage from '@/pages/KuenstlerPage';
import CdKatalogPage from '@/pages/CdKatalogPage';
import TitellistePage from '@/pages/TitellistePage';
import PublicFormKuenstler from '@/pages/public/PublicForm_Kuenstler';
import PublicFormCdKatalog from '@/pages/public/PublicForm_CdKatalog';
import PublicFormTitelliste from '@/pages/public/PublicForm_Titelliste';
// <public:imports>
// </public:imports>
// <custom:imports>
const CdErfassenPage = lazy(() => import('@/pages/intents/CdErfassenPage'));
// </custom:imports>

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/69e88971f7e38233ae3158da" element={<PublicFormKuenstler />} />
              <Route path="public/69e88975a10bc7d3dc08a8e5" element={<PublicFormCdKatalog />} />
              <Route path="public/69e88976a82fe5690592689e" element={<PublicFormTitelliste />} />
              {/* <public:routes> */}
              {/* </public:routes> */}
              <Route element={<Layout />}>
                <Route index element={<DashboardOverview />} />
                <Route path="kuenstler" element={<KuenstlerPage />} />
                <Route path="cd-katalog" element={<CdKatalogPage />} />
                <Route path="titelliste" element={<TitellistePage />} />
                <Route path="admin" element={<AdminPage />} />
                {/* <custom:routes> */}
                <Route path="intents/cd-erfassen" element={<Suspense fallback={null}><CdErfassenPage /></Suspense>} />
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
