import { useEffect, useState } from 'react';
import { App as AntApp, ConfigProvider } from 'antd';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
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
import FavouritesPage from './pages/FavouritesPage';
import SettingsPage from './pages/SettingsPage';
import { useI18n } from './i18n';
import { SettingsProvider, useSettings } from './context/SettingsContext';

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

  return (
    <HashRouter>
      <Routes>
        <Route path="recipes/:id/cook" element={<RecipeCookModePage />} />
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="recipes" element={<RecipesPage />} />
          <Route path="recipes/new" element={<RecipeFormPage />} />
          <Route path="recipes/:id/edit" element={<RecipeFormPage />} />
          <Route path="recipes/:id" element={<RecipeDetailPage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="favourites" element={<FavouritesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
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
        <ThemedApplication />
      </SettingsProvider>
    </ThemeProvider>
  );
}
