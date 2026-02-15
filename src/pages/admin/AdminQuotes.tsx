import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { formatPrice } from '@/utils/pricing';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { Card } from '@/components/Card';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';
import { motion, AnimatePresence } from 'framer-motion';
import { playTrashSound } from '@/utils/sounds';
import { StatusTimeline } from '@/components/admin/StatusTimeline';
import type { ProjectStatus } from '@/types';

type SortOption = 'date' | 'company' | 'date-desc' | 'company-desc';

export function AdminQuotes() {
  const navigate = useNavigate();
  const { projects, loadProjects, createProject, updateProjectStatus } = useAdminStore();
  const [quotes, setQuotes] = useState(() => {
    if (!projects || !Array.isArray(projects)) return [];
    return projects.filter(p => p.status === 'quote' || p.status === 'sent');
  });
  const [filteredQuotes, setFilteredQuotes] = useState(quotes);
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [filterCompany, setFilterCompany] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedQuotes, setSelectedQuotes] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Задержка перед показом скелетона (300ms)
        const skeletonTimeout = setTimeout(() => {
          setShowSkeleton(true);
        }, 300);
        
        setIsLoading(true);
        await loadProjects();
        setIsLoading(false);
        clearTimeout(skeletonTimeout);
        setShowSkeleton(false);
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        setIsLoading(false);
        setShowSkeleton(false);
      }
    };
    loadData();
  }, [loadProjects]);

  useEffect(() => {
    if (!projects || !Array.isArray(projects)) {
      setQuotes([]);
      return;
    }
    setQuotes(projects.filter(p => p.status === 'quote' || p.status === 'sent'));
  }, [projects]);

  useEffect(() => {
    let filtered = [...quotes];

    // Фильтр по компании
    if (filterCompany) {
      filtered = filtered.filter(q => 
        q.company?.toLowerCase().includes(filterCompany.toLowerCase())
      );
    }

    // Сортировка
    filtered.sort((a, b) => {
      try {
        switch (sortBy) {
          case 'date':
            const dateA = a.updatedAt || a.createdAt;
            const dateB = b.updatedAt || b.createdAt;
            const timeA = dateA ? new Date(dateA).getTime() : 0;
            const timeB = dateB ? new Date(dateB).getTime() : 0;
            return timeA - timeB;
          case 'date-desc':
            const dateA2 = a.updatedAt || a.createdAt;
            const dateB2 = b.updatedAt || b.createdAt;
            const timeA2 = dateA2 ? new Date(dateA2).getTime() : 0;
            const timeB2 = dateB2 ? new Date(dateB2).getTime() : 0;
            return timeB2 - timeA2;
          case 'company':
            return (a.company || '').localeCompare(b.company || '');
          case 'company-desc':
            return (b.company || '').localeCompare(a.company || '');
          default:
            return 0;
        }
      } catch (e) {
        return 0;
      }
    });

    setFilteredQuotes(filtered);
  }, [quotes, sortBy, filterCompany]);

  const handleCalculate = async (token: string) => {
    if (isEditMode) return;
    try {
      const quote = quotes.find(q => q.token === token);
      if (quote && quote.status !== 'quote') {
        await updateProjectStatus(token, 'quote');
      }
      navigate(`/admin/quotes/${token}`);
    } catch (error) {
      console.error('Ошибка при открытии КП:', error);
      alert('Ошибка при открытии КП');
    }
  };

  const handleEdit = (token: string) => {
    if (isEditMode) return;
    navigate(`/admin/quotes/${token}`);
  };

  const handleCreate = async () => {
    let availableProjects = projects.filter(p => p.status === 'draft' || p.status === 'sent');
    if (availableProjects.length === 0) {
      try {
        const token = await createProject();
        await loadProjects();
        navigate(`/admin/quotes/new`);
      } catch (error) {
        console.error('Ошибка создания проекта:', error);
        alert(error instanceof Error ? error.message : 'Ошибка создания проекта');
      }
      return;
    }
    navigate(`/admin/quotes/new`);
  };

  const handleToggleSelect = (token: string) => {
    if (!isEditMode) return;
    setSelectedQuotes(prev => {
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
    if (selectedQuotes.size === 0) return;
    
    playTrashSound();
    if (confirm(`Удалить ${selectedQuotes.size} КП?`)) {
      // TODO: Реализовать удаление КП
      alert('Функция удаления КП будет реализована');
      setSelectedQuotes(new Set());
      setIsEditMode(false);
    }
  };


  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateShort = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        <div className="flex items-center justify-between mb-6" style={{ minHeight: '40px' }}>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Коммерческие предложения</h1>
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
          <div className="flex flex-wrap items-center gap-4 relative z-10">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Фильтр по компании:</label>
              <input
                type="text"
                value={filterCompany}
                onChange={(e) => setFilterCompany(e.target.value)}
                placeholder="Введите название компании..."
                className="px-3 py-2 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Сортировка:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="date-desc">Дата (новые сначала)</option>
                <option value="date">Дата (старые сначала)</option>
                <option value="company">Компания (А-Я)</option>
                <option value="company-desc">Компания (Я-А)</option>
              </select>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <motion.button
                onClick={() => {
                  setIsEditMode(!isEditMode);
                  if (isEditMode) {
                    setSelectedQuotes(new Set());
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
              {isEditMode && selectedQuotes.size > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
                  style={{ borderRadius: '10px', height: 40 }}
                >
                  Удалить ({selectedQuotes.size})
                </button>
              )}
            </div>
          </div>
        </div>

        {filteredQuotes.length === 0 ? (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-lg">Нет коммерческих предложений</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredQuotes.map((quote) => {
              if (!quote || !quote.token) return null;
              const functionsCount = quote.selectedFunctions?.length || 0;
              const isSelected = selectedQuotes.has(quote.token);
              
              return (
                <motion.div
                  key={quote.token}
                  animate={{
                    scale: isSelected ? 0.98 : 1,
                  }}
                  transition={{ duration: 0.2 }}
                >
                  <Card 
                    className={`p-6 relative cursor-pointer h-full flex flex-col transition-colors ${isSelected ? 'ring-2 ring-blue-500 dark:ring-blue-400' : 'hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'}`}
                    onClick={() => {
                      if (isEditMode) {
                        handleToggleSelect(quote.token);
                      } else {
                        handleEdit(quote.token);
                      }
                    }}
                  >
                    {/* Иконка статуса и чекбокс - фиксированная высота */}
                    <div className="flex items-center justify-between mb-4 h-6">
                      <div className="flex items-center gap-2">
                        {isEditMode && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(quote.token)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                        )}
                        <svg 
                          className="w-[22px] h-5 text-gray-900 dark:text-white" 
                          viewBox="0 0 22 20" 
                          fill="none" 
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path 
                            fillRule="evenodd" 
                            clipRule="evenodd" 
                            d="M14.1284 1.19479C14.1436 1.20833 14.159 1.22191 14.1743 1.23551L18.9502 5.46443C19.8414 6.25346 20.5801 6.90755 21.0873 7.50133C21.6204 8.12538 22 8.79726 22 9.62867C22 10.4601 21.6204 11.132 21.0873 11.756C20.5801 12.3498 19.8414 13.0039 18.9502 13.7929L14.1743 18.0218C14.159 18.0354 14.1436 18.049 14.1284 18.0626C13.7423 18.4045 13.3821 18.7236 13.0708 18.9283C12.7652 19.1293 12.2094 19.4213 11.5868 19.1428C10.9641 18.8643 10.814 18.2565 10.7617 17.8954C10.7086 17.5276 10.7086 17.0474 10.7087 16.5328C10.7087 16.5124 10.7087 16.492 10.7087 16.4715V14.6123C8.98165 14.7309 7.23151 15.1878 5.70064 15.9309C3.90045 16.8047 2.46276 18.0437 1.68252 19.5242C1.49167 19.8863 1.07741 20.072 0.678776 19.9741C0.280138 19.8762 0 19.5199 0 19.111C0 13.5153 1.64364 9.87172 3.99376 7.63174C6.04222 5.67929 8.53884 4.87812 10.7087 4.71046V2.78583C10.7087 2.76535 10.7087 2.74491 10.7087 2.72453C10.7086 2.20996 10.7086 1.72971 10.7617 1.36198C10.814 1.00085 10.9641 0.393047 11.5868 0.114524C12.2094 -0.163998 12.7652 0.12801 13.0708 0.329037C13.3821 0.533745 13.7423 0.852862 14.1284 1.19479ZM12.4972 2.13406C12.6317 2.24891 12.7923 2.39056 12.9886 2.56435L17.7151 6.74951C18.6682 7.59353 19.3114 8.16578 19.7281 8.65354C20.1282 9.12196 20.2152 9.39553 20.2152 9.62867C20.2152 9.8618 20.1282 10.1354 19.7281 10.6038C19.3114 11.0916 18.6683 11.6638 17.7151 12.5078L12.9886 16.693C12.7923 16.8668 12.6317 17.0084 12.4972 17.1233C12.4939 16.9468 12.4935 16.7331 12.4935 16.4715V13.6925C12.4935 13.2015 12.094 12.8035 11.6011 12.8035C9.32543 12.8035 6.96061 13.3416 4.91885 14.3326C3.82558 14.8633 2.80782 15.5326 1.94414 16.3336C2.38292 12.722 3.67954 10.3919 5.22764 8.91636C7.15526 7.07908 9.59076 6.4538 11.6011 6.4538C12.094 6.4538 12.4935 6.05579 12.4935 5.56483V2.78583C12.4935 2.52423 12.4939 2.31053 12.4972 2.13406Z" 
                            fill="currentColor"
                          />
                        </svg>
                        <div className="w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-600"></div>
                      </div>
                    </div>

                    {/* Название компании - фиксированная высота */}
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 h-7 flex items-center">
                      {quote.company || 'Без названия'}
                    </h3>

                    {/* Теги проекта - фиксированная высота, резервируем место даже если пусто */}
                    <div className="flex flex-wrap gap-2 mb-4 min-h-[28px] items-start">
                      {quote.projectTitle && (
                        <span className="px-3 py-1 bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 rounded-full text-sm">
                          {quote.projectTitle}
                        </span>
                      )}
                      {quote.city && (
                        <span className="px-3 py-1 bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 rounded-full text-sm">
                          {quote.city}
                        </span>
                      )}
                    </div>

                    {/* Информация о функциях и стоимости - фиксированная высота */}
                    <p className="text-gray-900 dark:text-white mb-4 h-6 flex items-center">
                      <span className="font-semibold">{functionsCount} функций</span>{' '}
                      <span className="font-bold">{quote.pricing?.total !== undefined ? formatPrice(quote.pricing.total) : '-'}</span>
                    </p>

                    {/* Дата последнего изменения - фиксированная высота */}
                    <div className="mb-4 text-sm text-gray-600 dark:text-gray-400 h-5 flex items-center">
                      Изменено: {formatDateShort(quote.updatedAt)}
                    </div>

                    {/* Визуализация пути статусов - внизу карточки */}
                    {!isEditMode && (
                      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-[#1A1A1A]">
                        <StatusTimeline
                          items={(() => {
                            const items: Array<{ status: ProjectStatus; date: string; label: string }> = [];
                            
                            // Всегда добавляем точку создания
                            const createdAt = quote.createdAt || new Date().toISOString();
                            items.push({
                              status: 'quote',
                              date: createdAt,
                              label: 'Создано',
                            });

                            // Если текущий статус 'sent', добавляем точку изменения статуса
                            if (quote.status === 'sent') {
                              const updatedAt = quote.updatedAt || createdAt;
                              items.push({
                                status: 'sent',
                                date: updatedAt,
                                label: 'Отправлена',
                              });
                            }

                            return items;
                          })()}
                          currentStatus={quote.status}
                        />
                      </div>
                    )}

                    {/* Этапы статуса - вертикальный timeline */}
                    {!isEditMode && (
                      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-[#1A1A1A]">
                        <div className="relative">
                          {/* Вертикальная линия timeline */}
                          <div 
                            className="absolute left-4 top-0 bottom-0 w-0.5"
                            style={{
                              background: quote.status === 'quote' 
                                ? 'transparent'
                                : quote.status === 'sent'
                                ? 'linear-gradient(to bottom, white 0%, white 50%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0.3) 100%)'
                                : 'white'
                            }}
                          />

                          {/* Этап 1: Просчет */}
                          <div className="relative flex items-start gap-3 pb-4">
                            {/* Кружок */}
                            <div className="relative z-10 flex-shrink-0">
                              <div 
                                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                  quote.status === 'quote'
                                    ? 'bg-blue-600'
                                    : 'bg-white dark:bg-[#0A0A0A] border-2 border-white'
                                }`}
                              >
                                {quote.status === 'quote' ? (
                                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                  </svg>
                                ) : (
                                  <div className="w-2 h-2 rounded-full bg-white" />
                                )}
                              </div>
                            </div>
                            
                            {/* Контент */}
                            <div className="flex-1 min-w-0">
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (quote.status === 'quote') {
                                    handleCalculate(quote.token);
                                  }
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                                  quote.status === 'quote'
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-50 dark:bg-[#111111] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1A1A1A]'
                                }`}
                                style={{ borderRadius: '10px' }}
                                disabled={quote.status !== 'quote'}
                              >
                                <div className="font-medium text-sm">Просчет</div>
                                {quote.status === 'quote' && (
                                  <div className="text-xs mt-0.5 opacity-90">Нажмите для начала</div>
                                )}
                              </motion.button>
                            </div>
                          </div>

                          {/* Этап 2: Сформировать КП */}
                          {(quote.status === 'sent' || quote.status === 'in_work' || quote.status === 'won' || quote.status === 'contract') && (
                            <div className="relative flex items-start gap-3 pb-4">
                              {/* Кружок */}
                              <div className="relative z-10 flex-shrink-0">
                                <div 
                                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                    quote.status === 'sent'
                                      ? 'bg-blue-600'
                                      : 'bg-white dark:bg-[#0A0A0A] border-2 border-white'
                                  }`}
                                >
                                  {quote.status === 'sent' ? (
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                  ) : (
                                    <div className="w-2 h-2 rounded-full bg-white" />
                                  )}
                                </div>
                              </div>
                              
                              {/* Контент */}
                              <div className="flex-1 min-w-0">
                                <motion.button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (quote.status === 'sent') {
                                      try {
                                        await updateProjectStatus(quote.token, 'in_work');
                                        await loadProjects();
                                      } catch (error) {
                                        console.error('Ошибка обновления статуса:', error);
                                      }
                                    }
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                                    quote.status === 'sent'
                                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                                      : 'bg-gray-50 dark:bg-[#111111] text-gray-700 dark:text-gray-300'
                                  }`}
                                  style={{ borderRadius: '10px' }}
                                  disabled={quote.status !== 'sent'}
                                >
                                  <div className="font-medium text-sm">Сформировать КП</div>
                                  {quote.status === 'sent' && (
                                    <div className="text-xs mt-0.5 opacity-90">Нажмите для формирования</div>
                                  )}
                                </motion.button>
                              </div>
                            </div>
                          )}

                          {/* Этап 3: Подготовка документов */}
                          {(quote.status === 'in_work' || quote.status === 'won' || quote.status === 'contract') && (
                            <div className="relative flex items-start gap-3">
                              {/* Кружок */}
                              <div className="relative z-10 flex-shrink-0">
                                <div 
                                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                    quote.status === 'in_work'
                                      ? 'bg-blue-600'
                                      : 'bg-white dark:bg-[#0A0A0A] border-2 border-white'
                                  }`}
                                >
                                  {quote.status === 'in_work' ? (
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                  ) : (
                                    <div className="w-2 h-2 rounded-full bg-white" />
                                  )}
                                </div>
                              </div>
                              
                              {/* Контент */}
                              <div className="flex-1 min-w-0">
                                <motion.button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (quote.status === 'in_work') {
                                      try {
                                        await updateProjectStatus(quote.token, 'won');
                                        await loadProjects();
                                      } catch (error) {
                                        console.error('Ошибка обновления статуса:', error);
                                      }
                                    }
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                                    quote.status === 'in_work'
                                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                                      : 'bg-gray-50 dark:bg-[#111111] text-gray-700 dark:text-gray-300'
                                  }`}
                                  style={{ borderRadius: '10px' }}
                                  disabled={quote.status !== 'in_work'}
                                >
                                  <div className="font-medium text-sm">Подготовка документов</div>
                                  {quote.status === 'in_work' && (
                                    <div className="text-xs mt-0.5 opacity-90">Нажмите когда готово</div>
                                  )}
                                </motion.button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
