import { useEffect, useState } from 'react';
import { App as AntApp, ConfigProvider } from 'antd';
import { Navigate, RouterProvider, createHashRouter, createRoutesFromElements, Route } from 'react-router-dom';
import { ThemeProvider, useTheme } from './theme/ThemeProvider';
import { createRasoiTheme } from './theme/antdTheme';
import { BusyIndicatorProvider } from './components/common/BusyIndicator';
import { ToastProvider } from './components/common/toast/ToastProvider';
import { UpdateProvider } from './context/UpdateContext';
import AppLoadingScreen from './components/common/AppLoadingScreen';
import TitleBar from './components/layout/TitleBar';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import RecipesPage from './pages/RecipesPage';
import RecipeDetailPage from './pages/RecipeDetailPage';
import RecipeFormPage from './pages/RecipeFormPage';
import RecipeCookModePage from './pages/RecipeCookModePage';
import CollectionsPage from './pages/CollectionsPage';
import CollectionDetailPage from './pages/CollectionDetailPage';
import FavouritesPage from './pages/FavouritesPage';
import MealPlannerPage from './pages/MealPlannerPage';
import SettingsPage from './pages/SettingsPage';
import { useI18n } from './i18n';
import RouteErrorBoundary from './components/common/RouteErrorBoundary';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { CookModeSettingsProvider } from './context/CookModeSettingsContext';

const router = createHashRouter(
  createRoutesFromElements(
    <>
      <Route path="recipes/:id/cook" element={<RecipeCookModePage />} errorElement={<RouteErrorBoundary />} />
      <Route path="recipes/:id/print" element={<RecipeDetailPage />} errorElement={<RouteErrorBoundary />} />
      <Route element={<Layout />} errorElement={<RouteErrorBoundary />}>
        <Route index element={<HomePage />} />
        <Route path="meal-planner" element={<MealPlannerPage />} />
        <Route path="recipes" element={<RecipesPage />} />
        <Route path="recipes/new" element={<RecipeFormPage />} />
        <Route path="recipes/:id/edit" element={<RecipeFormPage />} />
        <Route path="recipes/:id" element={<RecipeDetailPage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="collections/:id" element={<CollectionDetailPage />} />
        <Route path="favourites" element={<FavouritesPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </>
  )
);

function BootGate() {
  const [ready, setReady] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) {
    return <AppLoadingScreen message={t('common.loading')} />;
  }

  return <RouterProvider router={router} />;
}

function ThemedApplication() {
  const { theme } = useTheme();
  const { settings } = useSettings();

  return (
    <ConfigProvider
      theme={createRasoiTheme(theme, settings.fontSize, settings.boldText)}
      componentSize="middle"
      modal={{ styles: { body: { maxHeight: 'calc(100vh - 220px)', overflowY: 'auto', paddingRight: 8 } } }}
    >
      <AntApp>
        <BusyIndicatorProvider>
          <ToastProvider>
            <UpdateProvider>
              <TitleBar />
              <BootGate />
            </UpdateProvider>
          </ToastProvider>
        </BusyIndicatorProvider>
      </AntApp>
    </ConfigProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <CookModeSettingsProvider>
          <ThemedApplication />
        </CookModeSettingsProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}
