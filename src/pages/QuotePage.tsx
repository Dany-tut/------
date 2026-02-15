import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/store/useProjectStore';
import { useTheme } from '@/hooks/useTheme';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';
import { Step1Direction } from './steps/Step1Direction';
import { Step2ProjectInfo } from './steps/Step2ProjectInfo';
import { Step3Functions } from './steps/Step3Functions';
import { Step4Cart } from './steps/Step4Cart';

export function QuotePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { currentStep, initialize, currentProject, createNewProject, refreshCatalog } = useProjectStore();
  const contentFadeColor = theme === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(249, 250, 251)';

  // Инициализация проекта и загрузка каталога с API (единая точка входа)
  useEffect(() => {
    if (token) {
      initialize(token);
      refreshCatalog();
    } else {
      createNewProject().then((newToken) => {
        navigate(`/quote/${newToken}`, { replace: true });
      });
    }
  }, [token, initialize, createNewProject, navigate, refreshCatalog]);

  // При возврате на вкладку или фокус окна — заново подтягиваем каталог (правки из админки)
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && token) refreshCatalog();
    };
    const onFocus = () => {
      if (token) refreshCatalog();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, [token, refreshCatalog]);

  if (!currentProject) {
    return (
      <div
        className="min-h-screen bg-gray-50 dark:bg-black transition-colors"
        style={{ paddingTop: 'calc(64px + env(safe-area-inset-top))', position: 'relative', zIndex: 45 }}
      >
        <div className="max-w-7xl mx-auto px-4 py-8 md:px-6 md:py-12 relative">
          <div className="space-y-6">
            <Skeleton variant="text" height="2rem" width="300px" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen transition-colors"
      style={{
        paddingTop: 'calc(64px + env(safe-area-inset-top))',
        position: 'relative',
        zIndex: 45,
        /* Прозрачно до ~200px — блюр цельный от шапки до категорий; заголовок и категории поверх */
        background: `linear-gradient(to bottom, transparent 0px, transparent 180px, ${contentFadeColor} 220px)`,
      }}
    >
      <div className="max-w-7xl mx-auto px-4 py-8 md:px-6 md:py-12 relative">
        {/* Контент шага */}
        {currentStep === 1 && <Step1Direction />}
        {currentStep === 2 && <Step2ProjectInfo />}
        {currentStep === 3 && <Step3Functions />}
        {currentStep === 4 && <Step4Cart />}
      </div>
    </div>
  );
}