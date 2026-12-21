import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { GuidesPage } from './pages/GuidesPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { PlaybooksPage } from './pages/PlaybooksPage';
import { DiagramsPage } from './pages/DiagramsPage';

export function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/guias" element={<GuidesPage />} />
              <Route path="/guias/:guideId" element={<GuidesPage />} />
              <Route path="/simulador" element={<SimulatorPage />} />
              <Route path="/playbooks" element={<PlaybooksPage />} />
              <Route path="/playbooks/:playbookId" element={<PlaybooksPage />} />
              <Route path="/diagramas" element={<DiagramsPage />} />
              <Route path="/diagramas/:moduleId" element={<DiagramsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
