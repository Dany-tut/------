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

function App() {
  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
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
        <Route path="/admin/functions" element={<AdminFunctions />} />
        <Route path="/admin/projects" element={<AdminProjects />} />
        <Route path="/admin/quotes" element={<AdminQuotes />} />
        <Route path="/admin/quotes/:token" element={<AdminQuoteEdit />} />
        <Route path="/admin/projects/:token" element={<AdminProjectDetail />} />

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

        {/* Редирект на клиентскую страницу по умолчанию */}
        <Route path="/" element={<Navigate to="/quote" replace />} />
      </Routes>
    </div>
  );
}

export default App;
