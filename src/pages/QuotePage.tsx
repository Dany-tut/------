import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/store/useProjectStore';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';
import { Step1Direction } from './steps/Step1Direction';
import { Step2ProjectInfo } from './steps/Step2ProjectInfo';
import { Step3Functions } from './steps/Step3Functions';
import { Step4Cart } from './steps/Step4Cart';

export function QuotePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { currentStep, initialize, currentProject } = useProjectStore();

  useEffect(() => {
    // Всегда инициализируем, чтобы загрузить направления и функции
    if (token) {
      initialize(token);
    } else {
      // Если токена нет, создаем новый проект для демонстрации
      // Используем дефолтный токен 'demo'
      initialize('demo');
    }
  }, [token, initialize]);

  if (!currentProject) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors" style={{ paddingTop: 'calc(64px + env(safe-area-inset-top))' }}>
        <div className="max-w-7xl mx-auto px-4 py-8 md:px-6 md:py-12">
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
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors" style={{ paddingTop: 'calc(64px + env(safe-area-inset-top))' }}>
      <div className="max-w-7xl mx-auto px-4 py-8 md:px-6 md:py-12">
        {/* Контент шага */}
        {currentStep === 1 && <Step1Direction />}
        {currentStep === 2 && <Step2ProjectInfo />}
        {currentStep === 3 && <Step3Functions />}
        {currentStep === 4 && <Step4Cart />}
      </div>
    </div>
  );
}
