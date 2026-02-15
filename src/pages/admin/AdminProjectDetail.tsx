import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { formatPrice } from '@/utils/pricing';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { StatusSelector } from '@/components/admin/StatusSelector';
import { Card } from '@/components/Card';
import { Skeleton, SkeletonCard, SkeletonText } from '@/components/Skeleton';
import { AttachmentsHistory } from '@/components/AttachmentsHistory';
import { getFaviconUrl } from '@/utils/favicon';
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
  const [selectedFile, setSelectedFile] = useState<{ url: string; name: string } | null>(null);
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

  // Обработчик ESC для закрытия просмотра файла
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedFile) {
        setSelectedFile(null);
      }
    };

    if (selectedFile) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [selectedFile]);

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
            <div className="flex justify-between text-xl font-bold pt-4 border-t border-gray-200 dark:border-[#1A1A1A] text-gray-900 dark:text-white">
              <span>Итого:</span>
              <span>{selectedProject.pricing?.total !== undefined ? formatPrice(selectedProject.pricing.total) : '-'}</span>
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
                <h3 className="font-medium mb-3 text-gray-900 dark:text-white">Файлы:</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                  {selectedProject.attachments.files.map((file) => {
                    const isImage = file.type?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
                    
                    return (
                      <div
                        key={file.id}
                        onClick={() => setSelectedFile({ url: file.url, name: file.name })}
                        className="relative group bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer"
                        style={{ aspectRatio: '1' }}
                      >
                        {/* Превью изображения или иконка файла */}
                        {isImage && file.url ? (
                          <div className="w-full h-full relative">
                            <img
                              src={file.url}
                              alt={file.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                // Если изображение не загрузилось, показываем иконку
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-1.5">
                            <svg
                              className="w-6 h-6 text-gray-400 dark:text-gray-500"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                              />
                            </svg>
                          </div>
                        )}

                        {/* Информация о файле */}
                        <div className="absolute bottom-1 left-0 right-0 p-1.5 pb-2 bg-gradient-to-t from-black/80 to-transparent">
                          <p className="text-[10px] font-medium truncate text-white">
                            {file.name}
                          </p>
                          {file.size && (
                            <p className="text-[10px] text-gray-300">
                              {(file.size / 1024 / 1024).toFixed(1)} MB
                            </p>
                          )}
                        </div>

                        {/* Иконки действий */}
                        <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {/* Кнопка скачивания */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const link = document.createElement('a');
                              link.href = file.url;
                              link.download = file.name;
                              link.click();
                            }}
                            className="p-1 bg-green-500 hover:bg-green-600 text-white rounded-full transition-colors"
                            title="Скачать"
                          >
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                              />
                            </svg>
                          </button>
                          {/* Кнопка открытия в новой вкладке */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(file.url, '_blank');
                            }}
                            className="p-1 bg-blue-500 hover:bg-blue-600 text-white rounded-full transition-colors"
                            title="Открыть в новой вкладке"
                          >
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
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
                      className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline break-all"
                    >
                      <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded overflow-hidden bg-gray-100 dark:bg-gray-800">
                        <img
                          src={getFaviconUrl(link)}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.currentTarget;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = `
                                <svg class="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                              `;
                            }
                          }}
                        />
                      </div>
                      <span>{link}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Дополнительные файлы и ссылки с хронологией */}
        {selectedProject.attachments.history && selectedProject.attachments.history.length > 0 && (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Дополнительные файлы и ссылки
              </h2>
              {(() => {
                // Считаем новые добавления за последние 24 часа
                const now = new Date();
                const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                const newCount = selectedProject.attachments.history.filter(
                  (item) => !item.removedAt && new Date(item.addedAt) > last24Hours
                ).length;
                return newCount > 0 ? (
                  <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-sm font-medium">
                    Новых: {newCount}
                  </span>
                ) : null;
              })()}
            </div>
            <AttachmentsHistory
              history={selectedProject.attachments.history}
              onRemove={async () => {
                // Обновляем проект после удаления
                if (token) {
                  await loadProject(token);
                }
              }}
              canRemove={true}
              token={selectedProject.token}
            />
          </div>
        )}

        {/* Модальное окно для просмотра файла */}
        {selectedFile && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedFile(null)}
          >
            <div
              className="relative max-w-7xl max-h-[90vh] w-full h-full flex items-center justify-center p-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Кнопка закрытия */}
              <button
                onClick={() => setSelectedFile(null)}
                className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-sm transition-colors"
                title="Закрыть (ESC)"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>

              {/* Превью файла */}
              {selectedFile.url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                <img
                  src={selectedFile.url}
                  alt={selectedFile.name}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                />
              ) : (
                <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-2xl p-8 max-w-2xl">
                  <div className="text-center">
                    <svg
                      className="w-16 h-16 mx-auto mb-4 text-gray-400 dark:text-gray-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <p className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                      {selectedFile.name}
                    </p>
                    <a
                      href={selectedFile.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      <span>Открыть файл</span>
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </a>
                  </div>
                </div>
              )}

              {/* Название файла внизу */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-lg">
                <p className="text-sm text-white font-medium">{selectedFile.name}</p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
