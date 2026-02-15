import { Routes, Route, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { QuotePage } from './pages/QuotePage';
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminFunctions } from './pages/admin/AdminFunctions';
import { AdminProjects } from './pages/admin/AdminProjects';
import { AdminQuotes } from './pages/admin/AdminQuotes';
import { AdminQuoteEdit } from './pages/admin/AdminQuoteEdit';
import { AdminProjectDetail } from './pages/admin/AdminProjectDetail';
import { QuoteViewPage } from './pages/QuoteViewPage';
import { AIAssistant } from './pages/AIAssistant';
import { TrainingDataManager } from './pages/admin/TrainingDataManager';
import { AutoCollectionManager } from './pages/admin/AutoCollectionManager';
import { FaviconUpdater } from './components/FaviconUpdater';
import { ErrorBoundary } from './components/ErrorBoundary';
import AvalinPage from './pages/AvalinPage';

function App() {
  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
      <FaviconUpdater />
      <Routes>
        {/* Клиентские маршруты */}
        <Route
          path="/quote/:token"
          element={
            <>
              <Header />
              <QuotePage />
            </>
          }
        />
        {/* Клиентская страница без токена (для демонстрации) */}
        <Route
          path="/quote"
          element={
            <>
              <Header />
              <QuotePage />
            </>
          }
        />

        {/* Админские маршруты */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/functions" element={<ErrorBoundary><AdminFunctions /></ErrorBoundary>} />
        <Route path="/admin/projects" element={<ErrorBoundary><AdminProjects /></ErrorBoundary>} />
        <Route path="/admin/quotes" element={<ErrorBoundary><AdminQuotes /></ErrorBoundary>} />
        <Route path="/admin/quotes/:token" element={<AdminQuoteEdit />} />
        <Route path="/admin/projects/:token" element={<AdminProjectDetail />} />
        <Route path="/admin/training-data" element={<TrainingDataManager />} />
        <Route path="/admin/auto-collect" element={<AutoCollectionManager />} />

        {/* Клиентская страница просмотра КП */}
        <Route
          path="/quote/:token/view"
          element={
            <>
              <Header />
              <QuoteViewPage />
            </>
          }
        />

        {/* AI Ассистент */}
        <Route
          path="/ai-assistant"
          element={
            <ErrorBoundary>
              <Header />
              <AIAssistant />
            </ErrorBoundary>
          }
        />

        {/* Страница Авалин */}
        <Route
          path="/avalin"
          element={
            <>
              <Header />
              <AvalinPage />
            </>
          }
        />

        {/* Редирект на клиентскую страницу по умолчанию */}
        <Route path="/" element={<Navigate to="/quote" replace />} />
      </Routes>
    </div>
  );
}

export default App;