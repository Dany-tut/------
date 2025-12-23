import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { formatPrice } from '@/utils/pricing';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { StatusSelector } from '@/components/admin/StatusSelector';
import { Card } from '@/components/Card';
import { Skeleton, SkeletonCard, SkeletonText } from '@/components/Skeleton';
import type { ProjectStatus } from '@/types';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'Черновик',
  sent: 'Отправлена',
  in_work: 'В работе',
  won: 'Выиграна',
  lost: 'Проиграна',
  quote: 'КП',
  contract: 'Договор',
};

export function AdminProjectDetail() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const copyLinkButtonEffect = useHoverRadialEffect();
  const {
    selectedProject,
    functions,
    loadProject,
    loadFunctions,
    updateProjectStatus,
    logout,
  } = useAdminStore();

  useEffect(() => {
    if (token) {
      loadProject(token);
      loadFunctions();
    }
  }, [token, loadProject, loadFunctions]);

  if (!selectedProject) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
        <AdminTabs />
        <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
          <div className="mb-6">
            <Skeleton variant="text" height="2rem" width="200px" />
          </div>
          {/* Skeleton для заголовка */}
          <div className="mb-6">
            <Skeleton variant="text" height="2rem" width="200px" className="mb-4" />
            <Skeleton variant="rectangular" height="3rem" width="150px" className="rounded-lg" />
          </div>

          {/* Skeleton для информации о проекте */}
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <Skeleton variant="text" height="1.5rem" width="180px" className="mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  <Skeleton variant="text" height="0.875rem" width="100px" className="mb-2" />
                  <Skeleton variant="text" height="1rem" width="150px" />
                </div>
              ))}
            </div>
          </div>

          {/* Skeleton для функций */}
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <Skeleton variant="text" height="1.5rem" width="100px" className="mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>

          {/* Skeleton для итогов */}
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6">
            <Skeleton variant="text" height="1.5rem" width="80px" className="mb-4" />
            <div className="space-y-2">
              <Skeleton variant="text" height="1rem" width="200px" />
              <Skeleton variant="text" height="1rem" width="180px" />
              <Skeleton variant="text" height="1.5rem" width="150px" className="mt-4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const selectedFunctions = selectedProject.selectedFunctions
    .map((sf) => {
      const func = functions.find((f) => f.id === sf.functionId);
      return func ? { ...func, qty: sf.qty } : null;
    })
    .filter((f): f is NonNullable<typeof f> => f !== null);

  const handleStatusChange = async (status: ProjectStatus) => {
    if (token) {
      await updateProjectStatus(token, status);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <AdminTabs />

      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        <AdminPageHeader
          title="Детали проекта"
          onCopyLink={() => {
            navigator.clipboard.writeText(
              `${window.location.origin}/quote/${selectedProject.token}`
            );
            alert('Ссылка скопирована');
          }}
          onBack={() => navigate('/admin/projects')}
        />
        {/* Информация о проекте */}
        <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-4 mb-6 relative overflow-hidden">
          {/* Радиальное свечение в правом верхнем углу (где StatusSelector) */}
          <div
            className="absolute top-0 right-0 w-32 h-32 pointer-events-none"
            style={{
              background: (() => {
                const statusColors: Record<ProjectStatus, string> = {
                  draft: 'radial-gradient(circle at top right, rgba(107, 114, 128, 0.12) 0%, rgba(107, 114, 128, 0.08) 25%, rgba(107, 114, 128, 0.04) 50%, transparent 75%)',
                  sent: 'radial-gradient(circle at top right, rgba(59, 130, 246, 0.12) 0%, rgba(59, 130, 246, 0.08) 25%, rgba(59, 130, 246, 0.04) 50%, transparent 75%)',
                  in_work: 'radial-gradient(circle at top right, rgba(234, 179, 8, 0.12) 0%, rgba(234, 179, 8, 0.08) 25%, rgba(234, 179, 8, 0.04) 50%, transparent 75%)',
                  won: 'radial-gradient(circle at top right, rgba(34, 197, 94, 0.12) 0%, rgba(34, 197, 94, 0.08) 25%, rgba(34, 197, 94, 0.04) 50%, transparent 75%)',
                  lost: 'radial-gradient(circle at top right, rgba(239, 68, 68, 0.12) 0%, rgba(239, 68, 68, 0.08) 25%, rgba(239, 68, 68, 0.04) 50%, transparent 75%)',
                  quote: 'radial-gradient(circle at top right, rgba(168, 85, 247, 0.12) 0%, rgba(168, 85, 247, 0.08) 25%, rgba(168, 85, 247, 0.04) 50%, transparent 75%)',
                  contract: 'radial-gradient(circle at top right, rgba(59, 130, 246, 0.12) 0%, rgba(59, 130, 246, 0.08) 25%, rgba(59, 130, 246, 0.04) 50%, transparent 75%)',
                };
                return statusColors[selectedProject.status] || statusColors.draft;
              })(),
              zIndex: 0,
            }}
          />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Информация о проекте</h2>
            <StatusSelector
              currentStatus={selectedProject.status}
              onStatusChange={handleStatusChange}
            />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 relative z-10">
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A]">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Название проекта</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">{selectedProject.projectTitle || '-'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A]">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Компания</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{selectedProject.company || '-'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A]">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Клиент</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{selectedProject.clientName || '-'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A]">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Город</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{selectedProject.city || '-'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A]">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Телефон</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{selectedProject.phone || '-'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A]">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Email</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1 break-all">{selectedProject.email || '-'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-[#111111] rounded-lg p-2 border border-gray-200 dark:border-[#1A1A1A] col-span-2 md:col-span-3 lg:col-span-2">
              <label className="text-xs text-gray-600 dark:text-gray-400 mb-0.5 block">Основной запрос</label>
              <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">{selectedProject.mainRequestText || '-'}</p>
            </div>
          </div>
        </div>

        {/* Функции */}
        <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Функции</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {selectedFunctions.map((func) => (
              <Card key={func.id} className="p-3">
                <div className="flex flex-col h-full">
                  <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-1 line-clamp-1">
                    {func.title}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-2 flex-grow">
                    {func.shortDescription}
                  </p>
                  <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-200 dark:border-[#1A1A1A]">
                    <span className="text-xs text-gray-500 dark:text-gray-500">x{func.qty}</span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {formatPrice(func.priceRub * func.qty)}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Итоги */}
        <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Итоги</h2>
          <div className="space-y-2">
            <div className="flex justify-between text-gray-900 dark:text-white">
              <span>Подытог:</span>
              <span>{formatPrice(selectedProject.pricing.subtotal)}</span>
            </div>
            {selectedProject.pricing.reserveEnabled && (
              <div className="flex justify-between text-gray-700 dark:text-gray-400">
                <span>Резерв ({selectedProject.pricing.reservePercent}%):</span>
                <span>{formatPrice(selectedProject.pricing.reserve || 0)}</span>
              </div>
            )}
            {(selectedProject.pricing.discountPercent > 0 ||
              selectedProject.pricing.discountRub > 0) && (
              <div className="flex justify-between text-green-600 dark:text-green-400">
                <span>Скидка:</span>
                <span>-{formatPrice(selectedProject.pricing.discount || 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-xl font-bold pt-4 border-t border-gray-200 dark:border-[#1A1A1A] text-gray-900 dark:text-white">
              <span>Итого:</span>
              <span>{formatPrice(selectedProject.pricing.total)}</span>
            </div>
          </div>
        </div>

        {/* Прикрепления */}
        {(selectedProject.attachments.files.length > 0 ||
          selectedProject.attachments.links.length > 0) && (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Прикрепления</h2>
            {selectedProject.attachments.files.length > 0 && (
              <div className="mb-4">
                <h3 className="font-medium mb-2 text-gray-900 dark:text-white">Файлы:</h3>
                <div className="space-y-2">
                  {selectedProject.attachments.files.map((file) => (
                    <a
                      key={file.id}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {file.name}
                    </a>
                  ))}
                </div>
              </div>
            )}
            {selectedProject.attachments.links.length > 0 && (
              <div>
                <h3 className="font-medium mb-2 text-gray-900 dark:text-white">Ссылки:</h3>
                <div className="space-y-2">
                  {selectedProject.attachments.links.map((link, index) => (
                    <a
                      key={index}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {link}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
