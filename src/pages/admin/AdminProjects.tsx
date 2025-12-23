import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { formatPrice } from '@/utils/pricing';
import type { ProjectStatus } from '@/types';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { StatusSelector } from '@/components/admin/StatusSelector';
import { Skeleton, SkeletonTable } from '@/components/Skeleton';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { playTrashSound } from '@/utils/sounds';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: 'Черновик',
  sent: 'Отправлена',
  in_work: 'В работе',
  won: 'Выиграна',
  lost: 'Проиграна',
  quote: 'КП',
  contract: 'Договор',
};

export function AdminProjects() {
  const navigate = useNavigate();
  const { projects, loadProjects, updateProjectStatus } = useAdminStore();
  const [hasGeneratedProjects, setHasGeneratedProjects] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      // Задержка перед показом скелетона (300ms)
      const skeletonTimeout = setTimeout(() => {
        setShowSkeleton(true);
      }, 300);
      
      setIsLoading(true);
      await loadProjects();
      
      // Автоматически создаем 10 тестовых проектов один раз
      if (!hasGeneratedProjects) {
        try {
          const adminToken = localStorage.getItem('admin_token');
          const response = await fetch('/api/admin/generate-test-projects', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${adminToken}`,
            },
            body: JSON.stringify({ count: 10 }),
          });
          
          if (response.ok) {
            setHasGeneratedProjects(true);
            await loadProjects(); // Перезагружаем список проектов
          }
        } catch (error) {
          console.error('Ошибка генерации тестовых проектов:', error);
          // Не показываем ошибку пользователю, просто логируем
        }
      }
      
      setIsLoading(false);
      clearTimeout(skeletonTimeout);
      setShowSkeleton(false);
    };
    loadData();
  }, [loadProjects, hasGeneratedProjects]);

  const handleView = (token: string) => {
    navigate(`/admin/projects/${token}`);
  };

  const handleCreate = () => {
    // TODO: Реализовать создание проекта
    alert('Функция создания проекта будет реализована');
  };

  const handleStatusChange = async (token: string, status: ProjectStatus) => {
    if (isEditMode) return;
    try {
      await updateProjectStatus(token, status);
      // Если статус изменен на 'quote', проект автоматически появится во вкладке КП
    } catch (error) {
      console.error('Ошибка изменения статуса:', error);
      alert('Ошибка изменения статуса');
    }
  };

  const handleToggleSelect = (token: string) => {
    if (!isEditMode) return;
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(token)) {
        next.delete(token);
      } else {
        next.add(token);
      }
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedProjects.size === 0) return;
    
    playTrashSound();
    if (confirm(`Удалить ${selectedProjects.size} проект(ов)?`)) {
      // TODO: Реализовать удаление проектов
      alert('Функция удаления проектов будет реализована');
      setSelectedProjects(new Set());
      setIsEditMode(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        <div className="flex items-center justify-between mb-6" style={{ minHeight: '40px' }}>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Список проектов</h1>
        </div>
        
        <AdminTabs onCreate={handleCreate} />

        {/* Блок фильтров */}
        <div
          data-admin-filters
          className="sticky relative"
          style={{
            top: 'calc(80px + 4px)',
            paddingBottom: '16px',
            marginBottom: '24px',
            overflow: 'visible',
            zIndex: 60,
          }}
        >
          {/* Blur подложка */}
          <div 
            className="absolute pointer-events-none hidden md:block"
            style={{
              top: '-24px',
              left: '-24px',
              right: '-24px',
              bottom: '-24px',
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              zIndex: -1,
            }}
          />
          <div className="flex flex-wrap items-center gap-3 relative z-10">
            <div className="ml-auto flex items-center gap-2">
              <motion.button
                onClick={() => {
                  setIsEditMode(!isEditMode);
                  if (isEditMode) {
                    setSelectedProjects(new Set());
                  }
                }}
                className={`flex items-center justify-center bg-white dark:bg-[#0A0A0A] border border-gray-300 dark:border-[#1A1A1A] text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] transition-colors ${
                  isEditMode
                    ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:border-blue-600'
                    : ''
                }`}
                style={{ borderRadius: '10px', height: 40, width: 40, padding: 0 }}
                whileHover={{ scale: 1.02 }}
                title={isEditMode ? 'Отменить' : 'Изменить'}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </motion.button>
              {isEditMode && selectedProjects.size > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
                  style={{ borderRadius: '10px', height: 40 }}
                >
                  Удалить ({selectedProjects.size})
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] overflow-hidden" style={{ position: 'relative', zIndex: 1, isolation: 'isolate' }}>
          {showSkeleton && isLoading ? (
            <div className="p-6">
              <SkeletonTable rows={8} />
            </div>
          ) : (
          <table className="w-full table-fixed">
            <colgroup>
              {isEditMode && <col style={{ width: '48px' }} />}
              <col />
              <col />
              <col />
              <col />
              <col />
              <col />
              <col />
            </colgroup>
            <thead className="bg-gray-50 dark:bg-[#111111]">
              <tr>
                {isEditMode && (
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white w-12"></th>
                )}
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Дата</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Название проекта</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Компания</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Итого</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Ссылки</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Файлы</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">Статус</th>
              </tr>
            </thead>
            <LayoutGroup>
            <tbody>
              {projects.map((project) => {
                const isSelected = selectedProjects.has(project.token);
                
                return (
                  <motion.tr 
                    key={project.token} 
                    layout
                    className={`border-t border-gray-200 dark:border-[#1A1A1A] ${
                      isSelected 
                        ? 'bg-blue-50 dark:bg-blue-900/20' 
                        : 'hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                    } ${!isEditMode ? 'cursor-pointer' : ''}`}
                    onClick={(e) => {
                      if (!isEditMode) {
                        const target = e.target as HTMLElement;
                        // Не переходим, если клик был на StatusSelector или его дочерних элементах
                        if (target.closest('[data-status-selector]')) {
                          return;
                        }
                        handleView(project.token);
                      }
                    }}
                    animate={{
                      scale: isSelected ? 0.98 : 1,
                    }}
                    transition={{ 
                      duration: 0.2,
                      layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
                    }}
                  >
                      <AnimatePresence>
                        {isEditMode && (
                          <motion.td
                            key="checkbox-cell"
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ 
                              duration: 0.3, 
                              ease: [0.16, 1, 0.3, 1],
                              layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] }
                            }}
                            className="px-4 py-3"
                            style={{ width: '48px', minWidth: '48px' }}
                          >
                            <label 
                              className="relative inline-flex items-center cursor-pointer"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelect(project.token)}
                                className="sr-only"
                              />
                              <motion.div
                                className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-all ${
                                  isSelected
                                    ? 'bg-blue-600 dark:bg-blue-500 border-blue-600 dark:border-blue-500'
                                    : 'bg-white dark:bg-[#0A0A0A] border-gray-300 dark:border-[#3A3A3A]'
                                }`}
                                animate={{
                                  scale: isSelected ? [1, 1.1, 1] : 1,
                                }}
                                transition={{ duration: 0.2 }}
                                style={{ borderRadius: '6px' }}
                              >
                                {isSelected && (
                                  <motion.svg
                                    initial={{ scale: 0, rotate: -180 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    exit={{ scale: 0, rotate: 180 }}
                                    transition={{ duration: 0.2 }}
                                    className="w-3 h-3 text-white"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    style={{ strokeWidth: 3 }}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M5 13l4 4L19 7"
                                    />
                                  </motion.svg>
                                )}
                              </motion.div>
                            </label>
                          </motion.td>
                        )}
                      </AnimatePresence>
                      <motion.td 
                        layout
                        className="px-4 py-3 text-gray-900 dark:text-white font-medium"
                        transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        {project.createdAt
                          ? new Date(project.createdAt).toLocaleDateString('ru-RU')
                          : '-'}
                      </motion.td>
                      <motion.td 
                        layout
                        className="px-4 py-3 text-gray-900 dark:text-white font-medium"
                        transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        {project.projectTitle || '-'}
                      </motion.td>
                      <motion.td 
                        layout
                        className="px-4 py-3 text-gray-900 dark:text-white font-medium"
                        transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        {project.company || '-'}
                      </motion.td>
                      <motion.td 
                        layout
                        className="px-4 py-3 text-gray-900 dark:text-white font-medium"
                        transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        {formatPrice(project.pricing.total)}
                      </motion.td>
                      <motion.td 
                        layout
                        className="px-4 py-3"
                        transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        <div className="flex items-center gap-1 text-gray-900 dark:text-white">
                          <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                          </svg>
                          <span className="font-medium">{project.attachments?.links?.length || 0}</span>
                        </div>
                      </motion.td>
                      <motion.td 
                        layout
                        className="px-4 py-3"
                        transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        <div className="flex items-center gap-1 text-gray-900 dark:text-white">
                          <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                          <span className="font-medium">{project.attachments?.files?.length || 0}</span>
                        </div>
                      </motion.td>
                  <motion.td 
                    layout
                    className="px-4 py-3 relative text-right"
                    transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }} 
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                    }}
                    onMouseEnter={(e) => {
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                    }}
                    onMouseLeave={(e) => {
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                    }}
                    onPointerEnter={(e) => {
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                    }}
                    onPointerLeave={(e) => {
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation();
                    }}
                    style={{ 
                      pointerEvents: 'auto',
                      position: 'relative',
                      zIndex: 1
                    }}
                  >
                    {/* Радиальное свечение под StatusSelector */}
                    <div
                      className="absolute bottom-0 right-0 w-24 h-24 pointer-events-none"
                      style={{
                        background: (() => {
                          const statusColors: Record<ProjectStatus, string> = {
                            draft: 'radial-gradient(circle at bottom right, rgba(107, 114, 128, 0.12) 0%, rgba(107, 114, 128, 0.08) 25%, rgba(107, 114, 128, 0.04) 50%, transparent 75%)',
                            sent: 'radial-gradient(circle at bottom right, rgba(59, 130, 246, 0.12) 0%, rgba(59, 130, 246, 0.08) 25%, rgba(59, 130, 246, 0.04) 50%, transparent 75%)',
                            in_work: 'radial-gradient(circle at bottom right, rgba(234, 179, 8, 0.12) 0%, rgba(234, 179, 8, 0.08) 25%, rgba(234, 179, 8, 0.04) 50%, transparent 75%)',
                            won: 'radial-gradient(circle at bottom right, rgba(34, 197, 94, 0.12) 0%, rgba(34, 197, 94, 0.08) 25%, rgba(34, 197, 94, 0.04) 50%, transparent 75%)',
                            lost: 'radial-gradient(circle at bottom right, rgba(239, 68, 68, 0.12) 0%, rgba(239, 68, 68, 0.08) 25%, rgba(239, 68, 68, 0.04) 50%, transparent 75%)',
                            quote: 'radial-gradient(circle at bottom right, rgba(168, 85, 247, 0.12) 0%, rgba(168, 85, 247, 0.08) 25%, rgba(168, 85, 247, 0.04) 50%, transparent 75%)',
                            contract: 'radial-gradient(circle at bottom right, rgba(59, 130, 246, 0.12) 0%, rgba(59, 130, 246, 0.08) 25%, rgba(59, 130, 246, 0.04) 50%, transparent 75%)',
                          };
                          return statusColors[project.status] || statusColors.draft;
                        })(),
                        zIndex: 0,
                      }}
                    />
                    <div className="relative z-10 flex justify-end">
                      <StatusSelector
                        currentStatus={project.status}
                        onStatusChange={(status) => handleStatusChange(project.token, status)}
                      />
                    </div>
                  </motion.td>
                </motion.tr>
                );
              })}
            </tbody>
            </LayoutGroup>
          </table>
          )}
        </div>
      </div>
    </div>
  );
}
