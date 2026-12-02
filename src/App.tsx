import { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Navigation } from './components/Navigation';
import { Footer } from './components/Footer';
import { useTranslation } from './i18n';
import { AnalyzePage } from './pages/AnalyzePage';
import { PortfolioPage } from './pages/PortfolioPage';
import { JournalPage } from './pages/JournalPage';

function App() {
  const { t, lang } = useTranslation();

  // Titolo della scheda browser tradotto (default EN)
  useEffect(() => {
    document.title = t('app.title');
  }, [t, lang]);

  return (
    <HashRouter>
      {/* flex-col + main flex-1: il footer resta in basso alla pagina anche con poco contenuto */}
      <div className="min-h-screen flex flex-col transition-colors duration-200">
        <Navigation />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<AnalyzePage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/journal" element={<JournalPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </HashRouter>
  );
}

export default App;
