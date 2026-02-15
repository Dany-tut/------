import { useState } from 'react';
import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AttachmentHistoryItem } from '@/types';
import { getFaviconUrl } from '@/utils/favicon';

interface AttachmentsHistoryProps {
  history: AttachmentHistoryItem[];
  onRemove?: (attachmentId: string) => void;
  canRemove?: boolean; // Может ли пользователь удалять
  token?: string; // Токен проекта для удаления
}

export function AttachmentsHistory({ history, onRemove, canRemove = false, token }: AttachmentsHistoryProps) {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<{ url: string; name: string } | null>(null);

  // Фильтруем только не удаленные элементы
  const activeHistory = history.filter(item => !item.removedAt);

  if (activeHistory.length === 0) {
    return null;
  }

  // Сортируем по времени добавления (от новых к старым)
  const sortedHistory = [...activeHistory].sort((a, b) => 
    new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
  );

  // Группируем по отправлениям (файлы, добавленные в течение 30 секунд одним пользователем, считаются одним отправлением)
  const SUBMISSION_TIME_THRESHOLD = 30 * 1000; // 30 секунд в миллисекундах

  const groupedByDateAndSubmission = sortedHistory.reduce((acc, item) => {
    const itemDate = new Date(item.addedAt);
    const date = itemDate.toLocaleDateString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    if (!acc[date]) {
      acc[date] = [];
    }

    // Проверяем, можно ли добавить к последней группе отправления на этой дате
    const lastGroup = acc[date][acc[date].length - 1];
    if (lastGroup && lastGroup.length > 0) {
      const lastItem = lastGroup[lastGroup.length - 1];
      const lastItemTime = new Date(lastItem.addedAt).getTime();
      const currentItemTime = itemDate.getTime();
      const timeDiff = Math.abs(currentItemTime - lastItemTime);
      const sameAuthor = lastItem.addedBy === item.addedBy;

      // Если разница во времени меньше порога И тот же автор, добавляем в ту же группу отправления
      if (timeDiff <= SUBMISSION_TIME_THRESHOLD && sameAuthor) {
        lastGroup.push(item);
        return acc;
      }
    }

    // Создаем новую группу отправления
    acc[date].push([item]);
    return acc;
  }, {} as Record<string, AttachmentHistoryItem[][]>);

  const handleRemove = async (attachmentId: string) => {
    if (!canRemove || !token || !onRemove) return;

    setRemovingId(attachmentId);
    try {
      const response = await fetch(`/api/projects/${token}/attachments/${attachmentId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        onRemove(attachmentId);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Ошибка удаления');
      }
    } catch (error) {
      console.error('Ошибка удаления:', error);
      alert('Ошибка удаления');
    } finally {
      setRemovingId(null);
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Обработчик ESC для закрытия просмотра файла
  React.useEffect(() => {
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

  return (
    <div className="space-y-4">
      <h4 className="text-md font-semibold text-gray-900 dark:text-white">
        История добавлений
      </h4>
      <div className="space-y-6">
        {Object.entries(groupedByDateAndSubmission).map(([date, groups]) => (
          <div key={date} className="space-y-4">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-[#3A3A3A] pb-1">
              {date}
            </div>
            {groups.map((group, groupIndex) => {
              const groupTime = formatTime(group[0].addedAt);
              const groupAuthor = group[0].addedBy === 'client' ? 'Клиент' : 'Админ';
              return (
              <div key={groupIndex} className="space-y-2 pl-4 border-l-2 border-gray-200 dark:border-[#3A3A3A]">
                {group.length > 1 && (
                  <div className="text-xs text-gray-500 dark:text-gray-500 mb-2">
                    {groupTime} • Добавлено {group.length} {group.length === 1 ? 'элемент' : group.length < 5 ? 'элемента' : 'элементов'} • {groupAuthor}
                  </div>
                )}
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
                  {group.map((item) => {
                    if (item.type === 'file') {
                      const fileData = item.data as any;
                      const isImage = fileData.type?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileData.name);
                      
                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="relative group bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer"
                          style={{ aspectRatio: '1' }}
                          onClick={() => setSelectedFile({ url: fileData.url, name: fileData.name })}
                        >
                          {/* Превью изображения или иконка файла */}
                          {isImage && fileData.url ? (
                            <div className="w-full h-full relative">
                              <img
                                src={fileData.url}
                                alt={fileData.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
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
                              {fileData.name}
                            </p>
                            {fileData.size && (
                              <p className="text-[10px] text-gray-300">
                                {(fileData.size / 1024 / 1024).toFixed(1)} MB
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
                                link.href = fileData.url;
                                link.download = fileData.name;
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
                                window.open(fileData.url, '_blank');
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

                          {/* Кнопка удаления */}
                          {canRemove && (item.addedBy === 'client' || item.addedBy === 'admin') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemove(item.id);
                              }}
                              disabled={removingId === item.id}
                              className="absolute top-1.5 left-1.5 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                              title="Удалить"
                            >
                              {removingId === item.id ? (
                                <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                              ) : (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              )}
                            </button>
                          )}
                        </motion.div>
                      );
                    } else {
                      // Ссылки отображаем в старом формате
                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#0A0A0A] rounded-lg group col-span-full"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded overflow-hidden">
                              <img
                                src={getFaviconUrl(item.data as string)}
                                alt=""
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // Fallback на SVG иконку при ошибке загрузки фавикона
                                  const target = e.currentTarget;
                                  target.style.display = 'none';
                                  const parent = target.parentElement;
                                  if (parent) {
                                    parent.innerHTML = `
                                      <svg class="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                      </svg>
                                    `;
                                  }
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <a
                                href={item.data as string}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline truncate block"
                              >
                                {item.data as string}
                              </a>
                              {group.length === 1 && (
                                <p className="text-xs text-gray-500 dark:text-gray-500">
                                  {formatTime(item.addedAt)} • {item.addedBy === 'client' ? 'Клиент' : 'Админ'}
                                </p>
                              )}
                            </div>
                          </div>
                          {(canRemove && (item.addedBy === 'client' || item.addedBy === 'admin')) && (
                            <button
                              type="button"
                              onClick={() => handleRemove(item.id)}
                              disabled={removingId === item.id}
                              className="ml-2 flex-shrink-0 p-1 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                              title="Удалить"
                            >
                              {removingId === item.id ? (
                                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                              ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              )}
                            </button>
                          )}
                        </motion.div>
                      );
                    }
                  })}
                </div>
              </div>
              );
            })}
          </div>
        ))}
      </div>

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
  );
}
