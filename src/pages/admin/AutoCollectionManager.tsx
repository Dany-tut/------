// Страница управления автоматическим сбором данных с 5-этапным workflow
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { Card } from '@/components/Card';
import { InteractiveBBoxEditor } from '@/components/InteractiveBBoxEditor';
import { getAiServerUrl } from '@/config/api';

// Компонент красивого информационного модального окна
function InfoModal({
  isOpen,
  onClose,
  title,
  message,
  icon = 'info'
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  icon?: 'info' | 'warning' | 'error';
}) {
  if (!isOpen) return null;

  const iconConfig = {
    info: {
      bg: 'bg-blue-100 dark:bg-blue-900/30',
      color: 'text-blue-600 dark:text-blue-400',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    warning: {
      bg: 'bg-yellow-100 dark:bg-yellow-900/30',
      color: 'text-yellow-600 dark:text-yellow-400',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      )
    },
    error: {
      bg: 'bg-red-100 dark:bg-red-900/30',
      color: 'text-red-600 dark:text-red-400',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
  };

  const config = iconConfig[icon];

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[10000] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", duration: 0.3 }}
          className="modal-panel bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-2xl max-w-md w-full p-6 border border-gray-200 dark:border-gray-700"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Иконка */}
          <div className="flex justify-center mb-4">
            <div className={`w-16 h-16 ${config.bg} rounded-full flex items-center justify-center ${config.color}`}>
              {config.icon}
            </div>
          </div>

          {/* Заголовок */}
          <h3 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">
            {title}
          </h3>

          {/* Сообщение */}
          <p className="text-gray-600 dark:text-gray-300 text-center mb-6">
            {message}
          </p>

          {/* Кнопка */}
          <div className="flex w-full">
            <button
              onClick={onClose}
              className="w-full px-6 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg shadow-lg hover:from-blue-600 hover:to-blue-700 hover:shadow-xl transition-all duration-200 font-medium transform hover:scale-105 active:scale-95"
            >
              Понятно
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

// Компонент красивого модального окна подтверждения
function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  count,
  message = 'изображений'
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  count: number;
  message?: string;
}) {
  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[10000] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", duration: 0.3 }}
          className="modal-panel bg-white dark:bg-[#1A1A1A] rounded-[2rem] shadow-2xl max-w-md w-full p-6 border border-gray-200 dark:border-gray-700"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Иконка предупреждения */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>

          {/* Заголовок */}
          <h3 className="text-xl font-bold text-gray-900 dark:text-white text-left mb-2">
            Подтвердите удаление
          </h3>

          {/* Сообщение */}
          <p className="text-gray-600 dark:text-gray-300 text-left mb-6">
            Вы действительно хотите удалить <span className="font-semibold text-red-600 dark:text-red-400">{count}</span> {message}?
            <br />
            <span className="text-sm text-gray-500 dark:text-gray-400 mt-2 block">Это действие нельзя отменить.</span>
          </p>

          {/* Кнопки */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-[#2A2A2A] hover:bg-gray-200 dark:hover:bg-[#333] text-gray-700 dark:text-white rounded-lg border border-gray-300 dark:border-gray-400 transition-colors font-medium"
            >
              Отмена
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
            >
              Удалить
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

// Типы для этапов workflow
type CollectionStage = 'selection' | 'analysis' | 'reanalysis' | 'finalization';

interface CollectedImage {
  id: number;
  source: string;
  sourceUrl: string;
  imageUrl: string;
  fileName?: string;
  fileUrl?: string;
  engineerStatus: 'pending' | 'approved' | 'rejected' | 'needs_review';
  engineerConfidence?: number;
  engineerNotes?: string;
  analysisId?: number;
  autoAnalyzed: boolean;
  analysisStatus?: 'pending' | 'analyzing' | 'completed' | 'failed';
  analysisProgress?: number;
  analysisDetails?: string; // JSON string с результатами анализа
  keywords?: string;
  objectType?: string;
  qualityScore?: number;
  relevanceScore?: number;
  managerStatus?: 'pending' | 'approved' | 'needs_correction' | 'rejected';
  managerNotes?: string;
  analysisReviewed?: boolean; // Флаг, что анализ был просмотрен
  managerEditedAt?: string; // Время редактирования менеджером
  createdAt: string;
}

export function AutoCollectionManager() {
  const [currentStage, setCurrentStage] = useState<CollectionStage>('selection');
  const [images, setImages] = useState<CollectedImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  const [collectionStatus, setCollectionStatus] = useState<{
    isRunning: boolean;
    message: string;
    progress?: number;
    result?: { saved: number; skipped: number; total: number };
  } | null>(null);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    analyzed: 0,
  });

  // Загрузка данных
  useEffect(() => {
    loadData();
    loadStats();
  }, [currentStage]);

  // Автоматическое обновление данных на этапе анализа
  useEffect(() => {
    if (currentStage === 'analysis') {
      const interval = setInterval(() => {
        loadData();
        loadStats();
      }, 2000); // Обновляем каждые 2 секунды
      
      return () => clearInterval(interval);
    }
  }, [currentStage]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(getAiServerUrl(`/api/ai/collect/data?stage=${currentStage}`));
      if (response.ok) {
        const data = await response.json();
        console.log(`Ответ сервера для этапа ${currentStage}:`, data);
        const loadedImages = data.images || data.data || [];
        console.log(`Загружено ${loadedImages.length} изображений для этапа ${currentStage}`);
        setImages(Array.isArray(loadedImages) ? loadedImages : []);
      } else {
        console.error('Ошибка загрузки данных:', response.status, response.statusText);
        const errorText = await response.text().catch(() => '');
        console.error('Текст ошибки:', errorText);
        setImages([]);
      }
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
      // При ошибке подключения показываем пустой массив
      if (error instanceof Error && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
        console.warn('Сервер недоступен. Убедитесь, что сервер на порту 3002 запущен.');
      }
      setImages([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/stats'));
      if (response.ok) {
        const data = await response.json();
        console.log('Статистика загружена:', data);
        if (data.success && data.stats) {
          setStats(data.stats);
        } else {
          console.warn('Неожиданный формат ответа статистики:', data);
          // Используем значения по умолчанию, если формат неверный
          setStats({
            total: data.stats?.total || 0,
            pending: data.stats?.pending || 0,
            approved: data.stats?.approved || 0,
            rejected: data.stats?.rejected || 0,
            analyzed: data.stats?.analyzed || 0,
          });
        }
      } else {
        console.error('Ошибка загрузки статистики:', response.status, response.statusText);
        const errorText = await response.text().catch(() => '');
        console.error('Текст ошибки:', errorText);
      }
    } catch (error) {
      console.error('Ошибка загрузки статистики:', error);
      if (error instanceof Error && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
        console.warn('Сервер недоступен при загрузке статистики');
      }
    }
  };

  // Запуск сбора данных
  const [customKeywords, setCustomKeywords] = useState<string>('');
  const [customWebsites, setCustomWebsites] = useState<string>('');
  const [selectedSources, setSelectedSources] = useState<string[]>(['pexels', 'pixabay', 'yandex']);
  const [showFiltersDropdown, setShowFiltersDropdown] = useState<boolean>(false);
  const filtersButtonRef = useRef<HTMLButtonElement | null>(null);
  const filtersDropdownRef = useRef<HTMLDivElement | null>(null);
  const [filtersDropdownPosition, setFiltersDropdownPosition] = useState<'bottom' | 'top'>('bottom');

  // История запросов и ссылок
  const STORAGE_KEY_KEYWORDS = 'auto-collect-keywords-history';
  const STORAGE_KEY_WEBSITES = 'auto-collect-websites-history';
  const STORAGE_KEY_SOURCES = 'auto-collect-sources-history';
  
  const [keywordsHistory, setKeywordsHistory] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_KEYWORDS);
      const history = stored ? JSON.parse(stored) : [];
      return history.slice(0, 3); // Максимум 3 последних значения
    } catch {
      return [];
    }
  });
  
  const [websitesHistory, setWebsitesHistory] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_WEBSITES);
      const history = stored ? JSON.parse(stored) : [];
      return history.slice(0, 3); // Максимум 3 последних значения
    } catch {
      return [];
    }
  });
  
  const [sourcesHistory, setSourcesHistory] = useState<string[][]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SOURCES);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Сохранение в историю (максимум 3 последних значения)
  const saveToHistory = (keywords: string[], websites: string[], sources: string[]) => {
    if (keywords.length > 0) {
      const keywordsText = keywords.join('\n');
      const newHistory = [...new Set([keywordsText, ...keywordsHistory.filter(h => h !== keywordsText)])].slice(0, 3);
      setKeywordsHistory(newHistory);
      localStorage.setItem(STORAGE_KEY_KEYWORDS, JSON.stringify(newHistory));
    }
    if (websites.length > 0) {
      const websitesText = websites.join('\n');
      const newHistory = [...new Set([websitesText, ...websitesHistory.filter(h => h !== websitesText)])].slice(0, 3);
      setWebsitesHistory(newHistory);
      localStorage.setItem(STORAGE_KEY_WEBSITES, JSON.stringify(newHistory));
    }
    if (sources.length > 0) {
      const sourcesKey = JSON.stringify([...sources].sort());
      const newHistory = [sources, ...sourcesHistory.filter(s => JSON.stringify([...s].sort()) !== sourcesKey)].slice(0, 3);
      setSourcesHistory(newHistory);
      localStorage.setItem(STORAGE_KEY_SOURCES, JSON.stringify(newHistory));
    }
  };

  // Удаление из истории
  const removeFromKeywordsHistory = (item: string) => {
    const newHistory = keywordsHistory.filter(h => h !== item);
    setKeywordsHistory(newHistory);
    localStorage.setItem(STORAGE_KEY_KEYWORDS, JSON.stringify(newHistory));
  };

  const removeFromWebsitesHistory = (item: string) => {
    const newHistory = websitesHistory.filter(h => h !== item);
    setWebsitesHistory(newHistory);
    localStorage.setItem(STORAGE_KEY_WEBSITES, JSON.stringify(newHistory));
  };

  const removeFromSourcesHistory = (item: string[]) => {
    const itemKey = JSON.stringify([...item].sort());
    const newHistory = sourcesHistory.filter(s => JSON.stringify([...s].sort()) !== itemKey);
    setSourcesHistory(newHistory);
    localStorage.setItem(STORAGE_KEY_SOURCES, JSON.stringify(newHistory));
  };
  
  // Доступные источники
  const availableSources = [
    { id: 'pexels', name: 'Pexels', requiresKey: true },
    { id: 'pixabay', name: 'Pixabay', requiresKey: true },
    { id: 'flickr', name: 'Flickr', requiresKey: true },
    { id: 'unsplash', name: 'Unsplash', requiresKey: true },
    { id: 'yandex', name: 'Яндекс.Картинки', requiresKey: false },
    { id: 'google', name: 'Google Images', requiresKey: false },
  ];

  // Проверка, применены ли фильтры
  const defaultSources = ['pexels', 'pixabay', 'yandex'];
  const hasActiveFilters = useMemo(() => {
    const hasCustomKeywords = customKeywords && customKeywords.trim().length > 0;
    const hasCustomWebsites = customWebsites && customWebsites.trim().length > 0;
    const hasCustomSources = selectedSources.length > 0 && 
      JSON.stringify([...selectedSources].sort()) !== JSON.stringify([...defaultSources].sort());
    return hasCustomKeywords || hasCustomWebsites || hasCustomSources;
  }, [customKeywords, customWebsites, selectedSources]);

  // Определение позиции выпадающего списка для фильтров
  const updateFiltersPosition = useCallback(() => {
    if (showFiltersDropdown && filtersButtonRef.current && filtersDropdownRef.current) {
      const buttonRect = filtersButtonRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const spaceBelow = viewportHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;
      const dropdownHeight = 700; // Примерная высота выпадающего списка
      const dropdownWidth = 500;
      const padding = 16;
      
      // Определяем позицию по вертикали
      let position = 'bottom';
      if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
        position = 'top';
        setFiltersDropdownPosition('top');
      } else {
        setFiltersDropdownPosition('bottom');
      }
      
      // Обновляем позицию dropdown
      const dropdown = filtersDropdownRef.current;
      if (dropdown) {
        // Выравниваем по правому краю кнопки
        let rightPosition = viewportWidth - buttonRect.right;
        
        // Если не помещается справа, сдвигаем влево
        if (rightPosition + dropdownWidth > viewportWidth - padding) {
          rightPosition = padding;
        }
        
        if (position === 'bottom') {
          dropdown.style.top = `${buttonRect.bottom + 8}px`;
          dropdown.style.transform = 'none';
        } else {
          dropdown.style.top = `${buttonRect.top - 8}px`;
          dropdown.style.transform = 'translateY(-100%)';
        }
        dropdown.style.left = 'auto';
        dropdown.style.right = `${rightPosition}px`;
      }
    }
  }, [showFiltersDropdown]);

  useEffect(() => {
    updateFiltersPosition();
  }, [updateFiltersPosition]);

  // Обновление позиции при скролле
  useEffect(() => {
    if (showFiltersDropdown) {
      const handleScroll = () => {
        updateFiltersPosition();
      };
      
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleScroll);
      
      return () => {
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleScroll);
      };
    }
  }, [showFiltersDropdown, updateFiltersPosition]);

  // Закрытие по ESC и клику вне
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showFiltersDropdown) {
        setShowFiltersDropdown(false);
      }
    };
    
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        filtersDropdownRef.current &&
        !filtersDropdownRef.current.contains(target) &&
        filtersButtonRef.current &&
        !filtersButtonRef.current.contains(target)
      ) {
        setShowFiltersDropdown(false);
      }
    };
    
    if (showFiltersDropdown) {
      document.addEventListener('keydown', handleEscape);
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('keydown', handleEscape);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showFiltersDropdown]);

  const handleCollect = async () => {
    setIsCollecting(true);
    setCollectionStatus({
      isRunning: true,
      message: 'Запускаю сбор данных...',
      progress: 0,
    });
    
    // Парсим кастомные ключевые слова (разделенные запятыми или переносами строк)
    const keywordsArray = customKeywords
      ? customKeywords
          .split(/[,\n]/)
          .map(k => k.trim())
          .filter(k => k.length > 0)
      : null;
    
    // Парсим кастомные сайты (разделенные запятыми или переносами строк)
    const websitesArray = customWebsites
      ? customWebsites
          .split(/[,\n]/)
          .map(w => w.trim())
          .filter(w => {
            try {
              new URL(w);
              return true;
            } catch {
              return false;
            }
          })
      : null;
    
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxImages: 50, // Увеличиваем количество для получения большего разнообразия
          sources: selectedSources.length > 0 ? selectedSources : ['pexels', 'pixabay', 'yandex'], // Используем выбранные источники
          downloadImages: true,
          customKeywords: keywordsArray, // Передаем кастомные ключевые слова
          customWebsites: websitesArray, // Передаем кастомные сайты
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        const saved = data.result?.saved || 0;
        const skipped = data.result?.skipped || 0;
        
        // Сохраняем в историю при успешном сборе
        if (keywordsArray && keywordsArray.length > 0) {
          saveToHistory(keywordsArray, websitesArray || [], selectedSources);
        } else if (websitesArray && websitesArray.length > 0) {
          saveToHistory([], websitesArray, selectedSources);
        } else if (selectedSources.length > 0 && JSON.stringify(selectedSources.sort()) !== JSON.stringify(['pexels', 'pixabay', 'yandex'].sort())) {
          saveToHistory([], [], selectedSources);
        }
        
        setCollectionStatus({
          isRunning: false,
          message: `✅ Сбор завершен! Сохранено: ${saved}, Пропущено: ${skipped}`,
          result: data.result,
        });
        
        // Обновляем данные с небольшой задержкой, чтобы база успела обновиться
        setTimeout(async () => {
        await loadData();
        await loadStats();
        }, 500);
        
        // Автоматически скрываем сообщение через 5 секунд
        setTimeout(() => {
          setCollectionStatus(null);
        }, 5000);
      } else {
        let errorMessage = 'Не удалось собрать данные';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
        } catch (e) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        setCollectionStatus({
          isRunning: false,
          message: `❌ Ошибка: ${errorMessage}`,
        });
        setTimeout(() => setCollectionStatus(null), 8000);
      }
    } catch (error) {
      console.error('Ошибка сбора данных:', error);
      let errorMessage = 'Неизвестная ошибка';
      if (error instanceof Error) {
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          errorMessage = 'Сервер не запущен. Убедитесь, что сервер на порту 3002 запущен.';
        } else {
          errorMessage = error.message;
        }
      }
      setCollectionStatus({
        isRunning: false,
        message: `❌ Ошибка подключения: ${errorMessage}`,
      });
      setTimeout(() => setCollectionStatus(null), 10000);
    } finally {
      setIsCollecting(false);
    }
  };

  // Этапы workflow
  const stages: { id: CollectionStage; label: string; description: string }[] = [
    { id: 'selection', label: '1. Отбор', description: 'AI-инженер\nфильтрует изображения' },
    { id: 'analysis', label: '2. Анализ', description: 'AI анализирует\nи проверка менеджером' },
    { id: 'reanalysis', label: '3. Переанализ', description: 'AI переанализирует\nс корректировками' },
    { id: 'finalization', label: '4. Финализация', description: 'Менеджер\nфинализирует' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors">
      <AdminTabs />
      
      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Автоматический сбор данных
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Управление автоматическим сбором и обработкой изображений зданий из интернета
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <motion.button
                ref={filtersButtonRef}
                onClick={() => setShowFiltersDropdown(!showFiltersDropdown)}
                className={`flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#0A0A0A] border border-gray-300 dark:border-[#1A1A1A] text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] transition-colors relative ${
                  hasActiveFilters ? 'border-blue-300 dark:border-blue-700' : ''
                }`}
                style={{ borderRadius: '10px', height: 40 }}
                whileHover={{ scale: 1.02 }}
                  title={hasActiveFilters ? 'Фильтры применены' : 'Настроить фильтры для поиска'}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                <span className="text-sm font-medium">Фильтры</span>
                  {hasActiveFilters && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-600 dark:bg-blue-400 rounded-full border border-white dark:border-gray-900"></span>
                  )}
                <motion.svg
                  className="w-4 h-4 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  animate={{ rotate: showFiltersDropdown ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </motion.svg>
              </motion.button>
            </div>
            {showFiltersDropdown && (
              <AnimatePresence>
                <motion.div
                      initial={{ 
                        opacity: 0, 
                      y: filtersDropdownPosition === 'bottom' ? -10 : 10, 
                        scale: 0.95 
                      }}
                      animate={{ 
                        opacity: 1, 
                        y: 0, 
                        scale: 1 
                      }}
                      exit={{ 
                        opacity: 0, 
                      y: filtersDropdownPosition === 'bottom' ? -10 : 10, 
                        scale: 0.95 
                      }}
                      transition={{ duration: 0.2 }}
                    className="fixed bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-[#1A1A1A] shadow-2xl overflow-y-auto"
                    style={{
                      borderRadius: '10px',
                      zIndex: 10000,
                      boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05)',
                      width: '500px',
                      maxWidth: '90vw',
                      maxHeight: '90vh',
                    }}
                      ref={(el) => {
                        if (el) {
                          filtersDropdownRef.current = el;
                          updateFiltersPosition();
                        }
                      }}
                    >
                      <div className="p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            Фильтры для поиска
                          </h3>
                          <button
                          onClick={() => setShowFiltersDropdown(false)}
                            className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                        
                        {/* Выбор источников */}
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Источники данных
                          </label>
                          {sourcesHistory.length > 0 && (
                            <div className="mb-3">
                              <span className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 block">Последние использованные:</span>
                              <div className="flex flex-wrap gap-2">
                                {sourcesHistory.slice(0, 5).map((historySources, idx) => {
                                const sourcesNames = historySources.map(s => availableSources.find(as => as.id === s)?.name || s).join(', ');
                                return (
                                  <button
                                    key={idx}
                                    onClick={() => setSelectedSources(historySources)}
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      removeFromSourcesHistory(historySources);
                                    }}
                                    className="px-3 py-1.5 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center gap-1.5 group border border-blue-200 dark:border-blue-800"
                                    title="Клик - выбрать, ПКМ - удалить"
                                  >
                                    <span className="truncate max-w-[200px]">{sourcesNames}</span>
                                    <svg className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          )}
                          <div className="grid grid-cols-2 gap-2">
                            {availableSources.map((source) => (
                              <label
                                key={source.id}
                                className="flex items-center gap-2 p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-[#2A2A2A] cursor-pointer transition-colors"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedSources.includes(source.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedSources([...selectedSources, source.id]);
                                    } else {
                                      setSelectedSources(selectedSources.filter(s => s !== source.id));
                                    }
                                  }}
                                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                                />
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                  {source.name}
                                </span>
                                {source.requiresKey && (
                                  <span className="text-xs text-gray-400" title="Требуется API ключ">
                                    🔑
                                  </span>
                                )}
                              </label>
                            ))}
                          </div>
                          {selectedSources.length === 0 && (
                            <p className="mt-2 text-xs text-red-500">
                              Выберите хотя бы один источник
                            </p>
                          )}
                        </div>
                        
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Ключевые слова для поиска (по одному на строку или через запятую)
                        </label>
                        {keywordsHistory.length > 0 && (
                          <div className="mb-3">
                            <span className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 block">Последние использованные:</span>
                            <div className="flex flex-wrap gap-2">
                              {keywordsHistory.slice(0, 3).map((historyItem, idx) => {
                                const firstLine = historyItem.split('\n')[0].trim();
                                const linesCount = historyItem.split('\n').filter(l => l.trim()).length;
                                return (
                                  <button
                                    key={idx}
                                    onClick={() => setCustomKeywords(historyItem)}
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      removeFromKeywordsHistory(historyItem);
                                    }}
                                    className="px-3 py-1.5 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center gap-1.5 group border border-blue-200 dark:border-blue-800"
                                    title={`Клик - выбрать, ПКМ - удалить${linesCount > 1 ? ` (${linesCount} строк)` : ''}`}
                                  >
                                    <span className="truncate max-w-[200px]">{firstLine}{linesCount > 1 ? ` +${linesCount - 1}` : ''}</span>
                                    <svg className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        <textarea
                          value={customKeywords}
                          onChange={(e) => setCustomKeywords(e.target.value)}
                          placeholder="генплан жк с инфраструктурой&#10;жилой комплекс генплан&#10;планировка жилого района"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white min-h-[100px] text-sm resize-y"
                          autoFocus
                        />
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          Пример: генплан жк с инфраструктурой, жилой комплекс генплан, планировка жилого района
                          <br />
                          Если оставить пустым, будут использованы запросы по умолчанию
                        </p>
                        
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 mt-4">
                          Произвольные сайты для парсинга (по одному на строку или через запятую)
                        </label>
                        {websitesHistory.length > 0 && (
                          <div className="mb-3">
                            <span className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 block">Последние использованные:</span>
                            <div className="flex flex-wrap gap-2">
                              {websitesHistory.slice(0, 3).map((historyItem, idx) => {
                                const firstLine = historyItem.split('\n')[0].trim();
                                const linesCount = historyItem.split('\n').filter(l => l.trim()).length;
                                return (
                                  <button
                                    key={idx}
                                    onClick={() => setCustomWebsites(historyItem)}
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      removeFromWebsitesHistory(historyItem);
                                    }}
                                    className="px-3 py-1.5 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center gap-1.5 group border border-blue-200 dark:border-blue-800"
                                    title={`Клик - выбрать, ПКМ - удалить${linesCount > 1 ? ` (${linesCount} URL)` : ''}`}
                                  >
                                    <span className="truncate max-w-[200px]">{firstLine}{linesCount > 1 ? ` +${linesCount - 1}` : ''}</span>
                                    <svg className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        <textarea
                          value={customWebsites}
                          onChange={(e) => setCustomWebsites(e.target.value)}
                          placeholder="https://example.com/gallery&#10;https://another-site.com/images"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white min-h-[80px] text-sm resize-y"
                        />
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          Укажите URL сайтов, с которых нужно собрать изображения. Каждый URL на новой строке или через запятую.
                          <br />
                          Пример: https://example.com/gallery, https://another-site.com/images
                        </p>
                        
                        <div className="mt-4 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setCustomKeywords('');
                          setCustomWebsites('');
                          setSelectedSources(['pexels', 'pixabay', 'yandex']);
                        }}
                        className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                      >
                        Сбросить
                      </button>
                          <button
                            onClick={() => {
                              if (selectedSources.length === 0) {
                                alert('Выберите хотя бы один источник данных');
                                return;
                              }
                            setShowFiltersDropdown(false);
                            }}
                            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={selectedSources.length === 0}
                          >
                            Готово
                          </button>
                        </div>
                      </div>
                    </motion.div>
              </AnimatePresence>
            )}
            <button
              onClick={handleCollect}
              disabled={isCollecting}
              className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              title={isCollecting ? 'Сбор в процессе...' : 'Запустить новый сбор изображений'}
            >
              {isCollecting ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Собираю...</span>
                </>
              ) : (
                <span>+ Запустить сбор</span>
              )}
            </button>
          </div>
        </div>

        {/* Статус сбора */}
        {collectionStatus && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-4 p-4 rounded-lg ${
              collectionStatus.isRunning
                ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                : collectionStatus.message.includes('✅')
                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {collectionStatus.isRunning && (
                  <svg className="animate-spin h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                )}
                <span className={`font-medium ${
                  collectionStatus.isRunning
                    ? 'text-blue-700 dark:text-blue-300'
                    : collectionStatus.message.includes('✅')
                    ? 'text-green-700 dark:text-green-300'
                    : 'text-red-700 dark:text-red-300'
                }`}>
                  {collectionStatus.message}
                </span>
              </div>
              {!collectionStatus.isRunning && (
                <button
                  onClick={() => setCollectionStatus(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            {collectionStatus.result && (
              <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Всего обработано: {collectionStatus.result.total} • Сохранено: {collectionStatus.result.saved} • Пропущено: {collectionStatus.result.skipped}
              </div>
            )}
          </motion.div>
        )}

        {/* Статистика */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card className="p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">Всего собрано</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">На проверке</div>
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.pending}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">Одобрено</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.approved}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">Проанализировано</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.analyzed}</div>
          </Card>
        </div>

        {/* Навигация по этапам */}
        <div 
          data-admin-stages
          className="sticky relative mb-6"
          style={{
            top: 'calc(80px + 4px)',
            paddingBottom: '16px',
            marginBottom: '24px',
            overflow: 'visible',
            zIndex: 40,
          }}
        >
          {/* Blur подложка - убрана, так как блюр идет от AdminTabs */}
          <div className="grid grid-cols-4 gap-2 relative z-10">
            {stages.map((stage) => (
              <button
                key={stage.id}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Переключение на этап:', stage.id);
                  setCurrentStage(stage.id);
                }}
                type="button"
                className={`px-3 py-2 rounded-lg transition-colors w-full relative z-10 ${
                  currentStage === stage.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#2A2A2A]'
                }`}
              >
                <div className="font-medium text-sm leading-tight text-center">{stage.label}</div>
                <div className="text-xs opacity-80 whitespace-pre-line text-center leading-tight mt-1">{stage.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Контент этапа */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentStage === 'selection' && (
              <SelectionStage images={images} onUpdate={loadData} />
            )}
            {currentStage === 'analysis' && (
              <AnalysisStage images={images} onUpdate={loadData} />
            )}
            {currentStage === 'reanalysis' && (
              <ReanalysisStage images={images} onUpdate={loadData} />
            )}
            {currentStage === 'finalization' && (
              <FinalizationStage images={images} onUpdate={loadData} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// Компонент этапа 1: Отбор
function SelectionStage({ images, onUpdate }: { images: CollectedImage[]; onUpdate: () => void }) {
  const [processing, setProcessing] = useState(false);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [filteredImages, setFilteredImages] = useState<CollectedImage[]>([]);

  useEffect(() => {
    const pending = images.filter(img => img.engineerStatus === 'pending');
    setFilteredImages(pending);
    // Не выбираем автоматически - менеджер сам выбирает нужные
  }, [images]);

  const handleAnalyze = async () => {
    if (selectedImages.size === 0) return;
    
    setProcessing(true);
    try {
      // Сначала одобряем выбранные изображения
      const approveResponse = await fetch(getAiServerUrl('/api/ai/collect/approve'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          imageIds: Array.from(selectedImages),
          status: 'approved'
        }),
      });
      
      if (approveResponse.ok) {
        // Затем запускаем анализ
        const analyzeResponse = await fetch(getAiServerUrl('/api/ai/collect/analyze'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageIds: Array.from(selectedImages) }),
        });
        
        if (analyzeResponse.ok) {
          setSelectedImages(new Set());
        onUpdate();
        }
      }
    } catch (error) {
      console.error('Ошибка анализа:', error);
    } finally {
      setProcessing(false);
    }
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteSelected = async () => {
    if (selectedImages.size === 0) return;
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    setProcessing(true);
    try {
      console.log('Отправка запроса на удаление:', { imageIds: Array.from(selectedImages) });
      
      const response = await fetch(getAiServerUrl('/api/ai/collect/delete'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: Array.from(selectedImages) }),
      });
      
      console.log('Ответ получен:', { status: response.status, statusText: response.statusText });
      
      // Читаем текст ответа один раз
      const text = await response.text();
      console.log('Текст ответа:', text);
      
      let data;
      try {
        data = text ? JSON.parse(text) : { success: false, error: 'Пустой ответ сервера' };
      } catch (parseError) {
        console.error('Ошибка парсинга JSON:', parseError, 'Текст:', text);
        data = { success: false, error: 'Не удалось прочитать ответ сервера' };
      }
      
      if (response.ok && data.success) {
        console.log('Удаление завершено:', data);
        setSelectedImages(new Set());
        // Обновляем данные с небольшой задержкой, чтобы база успела обновиться
        setTimeout(() => {
          onUpdate();
        }, 100);
      } else {
        const errorMessage = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Ошибка удаления:', errorMessage, data);
        alert(`Ошибка удаления: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Ошибка удаления:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка подключения: ${errorMessage}`);
    } finally {
      setProcessing(false);
    }
  };

  const toggleImageSelection = (imageId: number) => {
    setSelectedImages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedImages(new Set(filteredImages.map(img => img.id)));
  };

  const deselectAll = () => {
    setSelectedImages(new Set());
  };

  const pendingImages = images.filter(img => img.engineerStatus === 'pending');

  return (
    <Card className="p-6" style={{ overflow: 'visible' }}>
      {/* Фиксированный заголовок и панель управления */}
      <div 
        className="sticky mb-4 -mx-6 px-6 pt-4 pb-4 relative"
        style={{
          top: 'calc(80px + 4px)',
          zIndex: 60,
        }}
      >
        {/* Blur подложка - убрана, так как единый блюр идет от AdminTabs */}
        <div className="relative z-10 pb-4">
          <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Этап 1: Отбор AI-инженером
        </h2>
            <div className="flex gap-2">
        <button
                onClick={handleAnalyze}
                disabled={processing || selectedImages.size === 0}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {processing ? (
                  <>
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Анализирую...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    <span>Анализ ({selectedImages.size})</span>
                  </>
                )}
        </button>
      </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            Выберите изображения для анализа. Нажмите "Анализ" чтобы запустить анализ выбранных фотографий через ИИ.
          </p>
          
          {filteredImages.length > 0 && (
            <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-[#1A1A1A] rounded-lg">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Выбрано: {selectedImages.size} из {filteredImages.length}
              </span>
              <button
                onClick={selectAll}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Выбрать все
              </button>
              <button
                onClick={deselectAll}
                className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
              >
                Снять выбор
              </button>
              <div className="flex-1" />
              <button
                onClick={handleDeleteSelected}
                disabled={processing || selectedImages.size === 0}
                className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg shadow-lg hover:from-red-600 hover:to-red-700 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-red-500 disabled:hover:to-red-600 disabled:hover:shadow-lg flex items-center gap-2.5 transition-all duration-200 font-medium transform hover:scale-105 active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>Удалить ({selectedImages.size})</span>
              </button>
            </div>
          )}
        </div>
      </div>
      
      <ImageGrid 
        images={filteredImages} 
        showStatus={true}
        selectedImages={selectedImages}
        onToggleSelection={toggleImageSelection}
      />
      
      {/* Модальное окно подтверждения удаления */}
      <ConfirmDeleteModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        count={selectedImages.size}
        message="изображений"
      />
    </Card>
  );
}

// Компонент этапа 2: Анализ
function AnalysisStage({ images, onUpdate }: { images: CollectedImage[]; onUpdate: () => void }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoModalData, setInfoModalData] = useState({ title: '', message: '' });

  // Показываем все одобренные изображения (включая те, что уже проанализированы)
  // Исключаем только те, что уже отправлены в переанализ
  const approvedImages = images.filter(img => 
    img.engineerStatus === 'approved' && 
    img.managerStatus !== 'needs_reanalysis'
  );

  const handleAnalyze = async () => {
    // Анализируем только те фото, которые еще не проанализированы и НЕ выбраны для удаления
    const imagesToAnalyze = approvedImages.filter(img => 
      (!img.analysisStatus || img.analysisStatus === 'pending') && 
      !selectedImages.has(img.id)
    );
    
    if (imagesToAnalyze.length === 0) {
      const pendingCount = approvedImages.filter(img => !img.analysisStatus || img.analysisStatus === 'pending').length;
      const selectedForDeletion = approvedImages.filter(img => 
        selectedImages.has(img.id) && (!img.analysisStatus || img.analysisStatus === 'pending')
      ).length;
      
      let message = 'Нет фотографий для анализа. ';
      if (selectedForDeletion > 0 && pendingCount > 0) {
        message += `Снимите выделение с ${selectedForDeletion} фотографий, выбранных для удаления, чтобы их проанализировать.`;
      } else if (pendingCount === 0) {
        message += 'Все одобренные фотографии уже проанализированы.';
      } else {
        message += 'Выберите фотографии для анализа.';
      }
      
      setInfoModalData({
        title: 'Нет фотографий для анализа',
        message: message
      });
      setShowInfoModal(true);
      return;
    }
    
    setAnalyzing(true);
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: imagesToAnalyze.map(img => img.id) }),
      });
      if (response.ok) {
        // Запускаем обновление сразу после начала анализа
        setTimeout(() => onUpdate(), 500);
        // Автоматически обновляем данные каждые 2 секунды пока идет анализ
        const interval = setInterval(() => {
        onUpdate();
          const stillAnalyzing = approvedImages.some(img => 
            imagesToAnalyze.some(a => a.id === img.id) && img.analysisStatus === 'analyzing'
          );
          if (!stillAnalyzing) {
            clearInterval(interval);
            onUpdate(); // Финальное обновление
          }
        }, 2000);
      }
    } catch (error) {
      console.error('Ошибка анализа:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleToggleSelection = (imageId: number) => {
    setSelectedImages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    setSelectedImages(new Set(approvedImages.map(img => img.id)));
  };

  const handleDeselectAll = () => {
    setSelectedImages(new Set());
  };

  const handleDelete = () => {
    if (selectedImages.size === 0) return;
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      console.log('Отправка запроса на удаление:', { imageIds: Array.from(selectedImages) });
      
      const response = await fetch(getAiServerUrl('/api/ai/collect/delete'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: Array.from(selectedImages) }),
      });
      
      console.log('Ответ получен:', { status: response.status, statusText: response.statusText });
      
      // Читаем текст ответа один раз
      const text = await response.text();
      console.log('Текст ответа:', text);
      
      let data;
      try {
        data = text ? JSON.parse(text) : { success: false, error: 'Пустой ответ сервера' };
      } catch (parseError) {
        console.error('Ошибка парсинга JSON:', parseError, 'Текст:', text);
        data = { success: false, error: 'Не удалось прочитать ответ сервера' };
      }
      
      if (response.ok && data.success) {
        console.log('Удаление успешно:', data);
        setSelectedImages(new Set());
        onUpdate();
      } else {
        const errorMessage = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Ошибка удаления:', errorMessage, data);
        alert(`Ошибка удаления: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Ошибка удаления:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка подключения: ${errorMessage}`);
    }
  };

  const [editingImage, setEditingImage] = useState<CollectedImage | null>(null);
  const [editedAnalysis, setEditedAnalysis] = useState<any>(null);

  // Определяем, какие изображения были отредактированы менеджером
  const editedByManager = (img: CollectedImage) => {
    // Если есть время редактирования менеджером - явный признак
    if ((img as any).managerEditedAt) {
      return true;
    }
    // Если есть заметки менеджера - это явный признак редактирования
    const hasManagerNotes = !!(img.managerNotes && img.managerNotes.trim().length > 0);
    // Если статус изменен с pending - тоже признак действия менеджера
    const hasStatusChanged = img.managerStatus && img.managerStatus !== 'pending';
    return hasManagerNotes || hasStatusChanged;
  };

  const handleOpenEdit = (image: CollectedImage) => {
    let analysisData = null;
    if (image.analysisDetails) {
      try {
        analysisData = JSON.parse(image.analysisDetails);
      } catch (e) {
        console.error('Ошибка парсинга analysisDetails:', e);
      }
    }
    setEditingImage(image);
    setEditedAnalysis(analysisData);
  };

  const handleSaveEdit = async (analysisToSave?: any) => {
    const analysisData = analysisToSave || editedAnalysis;
    if (!editingImage || !analysisData) {
      console.error('Нет данных для сохранения');
      setInfoModalData({
        title: 'Ошибка',
        message: 'Нет данных для сохранения. Пожалуйста, проверьте форму.'
      });
      setShowInfoModal(true);
      return;
    }
    
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/update-analysis'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageId: editingImage.id,
          analysisDetails: JSON.stringify(analysisData),
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setEditingImage(null);
        setEditedAnalysis(null);
        onUpdate();
      } else {
        const errorMessage = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Ошибка сохранения:', errorMessage, data);
        setInfoModalData({
          title: 'Ошибка сохранения',
          message: errorMessage
        });
        setShowInfoModal(true);
      }
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      setInfoModalData({
        title: 'Ошибка подключения',
        message: errorMessage
      });
      setShowInfoModal(true);
    }
  };

  const analyzingCount = images.filter(img => img.analysisStatus === 'analyzing').length;
  const completedCount = approvedImages.filter(img => img.analysisStatus === 'completed').length;
  const pendingCount = approvedImages.filter(img => !img.analysisStatus || img.analysisStatus === 'pending').length;
  
  // Количество pending фото, которые НЕ выбраны для удаления (можно анализировать)
  const availableForAnalysis = approvedImages.filter(img => 
    (!img.analysisStatus || img.analysisStatus === 'pending') && 
    !selectedImages.has(img.id)
  ).length;

  // Количество проанализированных фото, которые можно отправить в переанализ
  const availableForReanalysis = approvedImages.filter(img => 
    img.analysisStatus === 'completed' && 
    !selectedImages.has(img.id)
  ).length;

  const handleSendToReanalysis = async () => {
    // Отправляем в переанализ только те фото, которые проанализированы и НЕ выбраны для удаления
    const imagesToReanalyze = approvedImages.filter(img => 
      img.analysisStatus === 'completed' && 
      !selectedImages.has(img.id)
    );
    
    if (imagesToReanalyze.length === 0) {
      setInfoModalData({
        title: 'Нет фотографий для переанализа',
        message: 'Выберите проанализированные фотографии для отправки в переанализ (не выбранные для удаления)'
      });
      setShowInfoModal(true);
      return;
    }
    
    try {
      // Устанавливаем статус для переанализа
      const response = await fetch(getAiServerUrl('/api/ai/collect/update-status'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageIds: imagesToReanalyze.map(img => img.id),
          managerStatus: 'needs_reanalysis'
        }),
      });
      
      if (response.ok) {
        setSelectedImages(new Set());
        onUpdate();
      } else {
        setInfoModalData({
          title: 'Ошибка',
          message: 'Не удалось отправить фотографии в переанализ'
        });
        setShowInfoModal(true);
      }
    } catch (error) {
      console.error('Ошибка отправки в переанализ:', error);
      setInfoModalData({
        title: 'Ошибка',
        message: 'Ошибка подключения к серверу'
      });
      setShowInfoModal(true);
    }
  };

  return (
    <Card className="p-6" style={{ overflow: 'visible' }}>
      {/* Фиксированный заголовок и панель управления */}
      <div 
        className="sticky mb-4 -mx-6 px-6 pt-4 pb-4 relative"
        style={{
          top: 'calc(80px + 4px)',
          zIndex: 60,
        }}
      >
        {/* Blur подложка - убрана, так как единый блюр идет от AdminTabs */}
        <div className="relative z-10 pb-4">
          <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Этап 2: Анализ AI
        </h2>
            <div className="flex items-center gap-2">
        <button
          onClick={handleAnalyze}
          disabled={analyzing || availableForAnalysis === 0}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
        >
          {analyzing ? (
            <>
              <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Запускаю анализ...</span>
            </>
          ) : (
            `Проанализировать (${availableForAnalysis})`
          )}
        </button>
              {availableForReanalysis > 0 && (
                <button
                  onClick={handleSendToReanalysis}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  <span>Отправить в переанализ ({availableForReanalysis})</span>
                </button>
              )}
      </div>
      </div>
      
      {/* Панель управления с удалением */}
      {approvedImages.length > 0 && (
            <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-[#1A1A1A] rounded-lg">
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Выбрано: {selectedImages.size} из {approvedImages.length}
          </span>
          <button
            onClick={handleSelectAll}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            Выбрать все
          </button>
          <button
            onClick={handleDeselectAll}
            className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
          >
            Снять выбор
          </button>
          <div className="flex-1" />
          <button
            onClick={handleDelete}
            disabled={selectedImages.size === 0}
            className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg shadow-lg hover:from-red-600 hover:to-red-700 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-red-500 disabled:hover:to-red-600 disabled:hover:shadow-lg flex items-center gap-2.5 transition-all duration-200 font-medium transform hover:scale-105 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Удалить ({selectedImages.size})</span>
          </button>
        </div>
      )}
        </div>
      </div>
      
      {/* Статистика анализа */}
      {(analyzingCount > 0 || completedCount > 0) && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-4 text-sm">
            {analyzingCount > 0 && (
              <div className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="font-medium text-blue-700 dark:text-blue-300">AI анализирует: {analyzingCount}</span>
              </div>
            )}
            {completedCount > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-medium text-green-700 dark:text-green-300">✓ Готово к просмотру: {completedCount}</span>
              </div>
            )}
            {pendingCount > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-gray-600 dark:text-gray-400">Ожидает: {pendingCount}</span>
              </div>
            )}
          </div>
        </div>
      )}
      
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        AI анализирует одобренные изображения и определяет характеристики зданий. После анализа менеджер проверяет результаты, редактирует рамки окон и силуэт здания, затем отправляет в переанализ при необходимости.
      </p>
      <ImageGrid 
        images={approvedImages} 
        showAnalysis={true} 
        showAnalysisStatus={true}
        selectedImages={selectedImages}
        onToggleSelection={handleToggleSelection}
        onEdit={handleOpenEdit}
        editedByManager={editedByManager}
      />
      
      {/* Модальное окно редактирования */}
      {editingImage && editedAnalysis && (
        <AnalysisEditModal
          image={editingImage}
          analysis={editedAnalysis}
          onClose={() => {
            setEditingImage(null);
            setEditedAnalysis(null);
          }}
          onSave={(analysisData) => handleSaveEdit(analysisData)}
          onAnalysisChange={setEditedAnalysis}
        />
      )}
      
      {/* Модальное окно подтверждения удаления */}
      <ConfirmDeleteModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        count={selectedImages.size}
        message="изображений"
      />
      
      {/* Информационное модальное окно */}
      <InfoModal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        title={infoModalData.title}
        message={infoModalData.message}
        icon={infoModalData.title.includes('Ошибка') ? 'error' : 'warning'}
      />
    </Card>
  );
}

// Компонент этапа 3: Переанализ
function ReanalysisStage({ images, onUpdate }: { images: CollectedImage[]; onUpdate: () => void }) {
  const [reanalyzing, setReanalyzing] = useState(false);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoModalData, setInfoModalData] = useState({ title: '', message: '' });

  // Изображения, требующие переанализа
  const needsReanalysis = images.filter(img => 
    img.managerStatus === 'needs_reanalysis' || 
    (img.autoAnalyzed && img.analysisStatus === 'completed' && img.managerStatus === 'pending')
  );

  const handleToggleSelection = (imageId: number) => {
    setSelectedImages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    setSelectedImages(new Set(needsReanalysis.map(img => img.id)));
  };

  const handleDeselectAll = () => {
    setSelectedImages(new Set());
  };

  const handleDelete = () => {
    if (selectedImages.size === 0) return;
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      console.log('Отправка запроса на удаление:', { imageIds: Array.from(selectedImages) });
      
      const response = await fetch(getAiServerUrl('/api/ai/collect/delete'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: Array.from(selectedImages) }),
      });
      
      console.log('Ответ получен:', { status: response.status, statusText: response.statusText });
      
      // Читаем текст ответа один раз
      const text = await response.text();
      console.log('Текст ответа:', text);
      
      let data;
      try {
        data = text ? JSON.parse(text) : { success: false, error: 'Пустой ответ сервера' };
      } catch (parseError) {
        console.error('Ошибка парсинга JSON:', parseError, 'Текст:', text);
        data = { success: false, error: 'Не удалось прочитать ответ сервера' };
      }
      
      if (response.ok && data.success) {
        console.log('Удаление успешно:', data);
        setSelectedImages(new Set());
        onUpdate();
      } else {
        const errorMessage = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Ошибка удаления:', errorMessage, data);
        alert(`Ошибка удаления: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Ошибка удаления:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка подключения: ${errorMessage}`);
    }
  };

  // Автоматическое обновление данных на этапе переанализа
  useEffect(() => {
    const interval = setInterval(() => {
      onUpdate();
    }, 2000); // Обновляем каждые 2 секунды
    
    return () => clearInterval(interval);
  }, [onUpdate]);

  const handleReanalyze = async () => {
    // Переанализируем только те фото, которые НЕ выбраны для удаления
    const imagesToReanalyze = needsReanalysis.filter(img => !selectedImages.has(img.id));
    
    if (imagesToReanalyze.length === 0) {
      setInfoModalData({
        title: 'Нет фотографий для переанализа',
        message: 'Выберите фотографии для переанализа (не выбранные для удаления)'
      });
      setShowInfoModal(true);
      return;
    }
    
    setReanalyzing(true);
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/reanalyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: imagesToReanalyze.map(img => img.id) }),
      });
      if (response.ok) {
        setTimeout(() => onUpdate(), 500);
        // Автоматически обновляем данные каждые 2 секунды пока идет переанализ
        const interval = setInterval(() => {
        onUpdate();
          const stillAnalyzing = needsReanalysis.some(img => 
            imagesToReanalyze.some(a => a.id === img.id) && img.analysisStatus === 'analyzing'
          );
          if (!stillAnalyzing) {
            clearInterval(interval);
            onUpdate(); // Финальное обновление
          }
        }, 2000);
      }
    } catch (error) {
      console.error('Ошибка переанализа:', error);
    } finally {
      setReanalyzing(false);
    }
  };

  const analyzingCount = images.filter(img => 
    img.managerStatus === 'needs_correction' && img.analysisStatus === 'analyzing'
  ).length;
  const completedCount = images.filter(img => 
    img.managerStatus === 'needs_correction' && img.analysisStatus === 'completed'
  ).length;

  return (
    <Card className="p-6" style={{ overflow: 'visible' }}>
      {/* Фиксированный заголовок и панель управления */}
      <div 
        className="sticky mb-4 -mx-6 px-6 pt-4 pb-4 relative"
        style={{
          top: 'calc(80px + 4px)',
          zIndex: 60,
        }}
      >
        {/* Blur подложка - убрана, так как единый блюр идет от AdminTabs */}
        <div className="relative z-10 pb-4">
          <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Этап 4: Переанализ AI
        </h2>
        <button
          onClick={handleReanalyze}
          disabled={reanalyzing || needsReanalysis.length === 0 || selectedImages.size >= needsReanalysis.length}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
        >
          {reanalyzing ? (
            <>
              <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Переанализирую...</span>
            </>
          ) : (
            `Переанализировать (${needsReanalysis.length - selectedImages.size})`
          )}
        </button>
      </div>
      
      {/* Панель управления с удалением */}
      {needsReanalysis.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSelectAll}
            className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Выбрать все
          </button>
          <button
            onClick={handleDeselectAll}
            className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Снять выбор
          </button>
          <div className="flex-1" />
          <button
            onClick={handleDelete}
            disabled={selectedImages.size === 0}
            className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg shadow-lg hover:from-red-600 hover:to-red-700 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-red-500 disabled:hover:to-red-600 disabled:hover:shadow-lg flex items-center gap-2.5 transition-all duration-200 font-medium transform hover:scale-105 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Удалить ({selectedImages.size})</span>
          </button>
        </div>
      )}
        </div>
      </div>
      
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        AI переанализирует изображения с учетом корректировок менеджера
      </p>
      <ImageGrid 
        images={needsReanalysis} 
        showReanalysis={true}
        selectedImages={selectedImages}
        onToggleSelection={handleToggleSelection}
      />
      
      {/* Модальное окно подтверждения удаления */}
      <ConfirmDeleteModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        count={selectedImages.size}
        message="изображений"
      />
      
      {/* Информационное модальное окно */}
      <InfoModal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        title={infoModalData.title}
        message={infoModalData.message}
        icon="warning"
      />
    </Card>
  );
}

// Компонент этапа 5: Финализация
function FinalizationStage({ images, onUpdate }: { images: CollectedImage[]; onUpdate: () => void }) {
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [editingImage, setEditingImage] = useState<CollectedImage | null>(null);
  const [editedAnalysis, setEditedAnalysis] = useState<any>(null);

  // Определяем отфильтрованные изображения для финализации
  const finalizedImages = images.filter(img => 
    (img.managerStatus === 'approved' || img.managerStatus === 'needs_correction') &&
    img.analysisStatus === 'completed'
  );

  // Определяем, какие изображения были отредактированы менеджером
  const editedByManager = (img: CollectedImage) => {
    // Если есть время редактирования менеджером - явный признак
    if ((img as any).managerEditedAt) {
      return true;
    }
    // Если есть заметки менеджера - это явный признак редактирования
    const hasManagerNotes = !!(img.managerNotes && img.managerNotes.trim().length > 0);
    // Если статус изменен с pending - тоже признак действия менеджера
    const hasStatusChanged = img.managerStatus && img.managerStatus !== 'pending';
    return hasManagerNotes || hasStatusChanged;
  };

  const handleToggleSelection = (imageId: number) => {
    setSelectedImages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(imageId)) {
        newSet.delete(imageId);
      } else {
        newSet.add(imageId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    setSelectedImages(new Set(finalizedImages.map(img => img.id)));
  };

  const handleDeselectAll = () => {
    setSelectedImages(new Set());
  };

  const handleDelete = () => {
    if (selectedImages.size === 0) return;
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      console.log('Отправка запроса на удаление:', { imageIds: Array.from(selectedImages) });
      
      const response = await fetch(getAiServerUrl('/api/ai/collect/delete'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageIds: Array.from(selectedImages) }),
      });
      
      console.log('Ответ получен:', { status: response.status, statusText: response.statusText });
      
      // Читаем текст ответа один раз
      const text = await response.text();
      console.log('Текст ответа:', text);
      
      let data;
      try {
        data = text ? JSON.parse(text) : { success: false, error: 'Пустой ответ сервера' };
      } catch (parseError) {
        console.error('Ошибка парсинга JSON:', parseError, 'Текст:', text);
        data = { success: false, error: 'Не удалось прочитать ответ сервера' };
      }
      
      if (response.ok && data.success) {
        console.log('Удаление успешно:', data);
        setSelectedImages(new Set());
        onUpdate();
      } else {
        const errorMessage = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Ошибка удаления:', errorMessage, data);
        alert(`Ошибка удаления: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Ошибка удаления:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка подключения: ${errorMessage}`);
    }
  };

  const handleApprove = async () => {
    if (selectedImages.size === 0) return;
    
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/finalize'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          imageIds: Array.from(selectedImages),
          status: 'approved'
        }),
      });
      
      if (response.ok) {
        setSelectedImages(new Set());
        onUpdate();
      }
    } catch (error) {
      console.error('Ошибка одобрения:', error);
    }
  };

  const handleReject = async () => {
    if (selectedImages.size === 0) return;
    setShowRejectConfirm(true);
  };

  const confirmReject = async () => {
    if (selectedImages.size === 0) return;
    
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/finalize'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          imageIds: Array.from(selectedImages),
          status: 'rejected'
        }),
      });
      
      if (response.ok) {
        setSelectedImages(new Set());
        setShowRejectConfirm(false);
        onUpdate();
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Неизвестная ошибка' }));
        alert(`Ошибка отклонения: ${errorData.error || errorData.message || 'Неизвестная ошибка'}`);
      }
    } catch (error) {
      console.error('Ошибка отклонения:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка подключения: ${errorMessage}`);
    }
  };

  const handleOpenEdit = (image: CollectedImage) => {
    let analysisData = null;
    if (image.analysisDetails) {
      try {
        analysisData = JSON.parse(image.analysisDetails);
      } catch (e) {
        console.error('Ошибка парсинга analysisDetails:', e);
      }
    }
    setEditingImage(image);
    setEditedAnalysis(analysisData);
  };

  const handleSaveEdit = async (analysisToSave?: any) => {
    const analysisData = analysisToSave || editedAnalysis;
    if (!editingImage || !analysisData) {
      console.error('Нет данных для сохранения');
      alert('Нет данных для сохранения. Пожалуйста, проверьте форму.');
      return;
    }
    
    try {
      const response = await fetch(getAiServerUrl('/api/ai/collect/update-analysis'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageId: editingImage.id,
          analysisDetails: JSON.stringify(analysisData),
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setEditingImage(null);
        setEditedAnalysis(null);
        onUpdate();
      } else {
        const errorMessage = data.error || data.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Ошибка сохранения:', errorMessage, data);
        alert(`Ошибка сохранения: ${errorMessage}`);
      }
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      const errorMessage = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка подключения: ${errorMessage}`);
    }
  };

  return (
    <Card className="p-6" style={{ overflow: 'visible' }}>
      {/* Фиксированный заголовок и панель управления */}
      <div 
        className="sticky mb-4 -mx-6 px-6 pt-4 pb-4 relative"
        style={{
          top: 'calc(80px + 4px)',
          zIndex: 60,
        }}
      >
        {/* Blur подложка - убрана, так как единый блюр идет от AdminTabs */}
        <div className="relative z-10 pb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
        Этап 5: Финализация менеджером
      </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
        Менеджер финализирует и одобряет готовые данные для обучения ИИ. Отклоненные фото не попадут в базу.
      </p>
      
      {/* Панель управления */}
      {finalizedImages.length > 0 && (
            <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-[#1A1A1A] rounded-lg">
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Выбрано: {selectedImages.size} из {finalizedImages.length}
          </span>
          <button
            onClick={handleSelectAll}
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            Выбрать все
          </button>
          <button
            onClick={handleDeselectAll}
            className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
          >
            Снять выбор
          </button>
          <div className="flex-1" />
          <button
            onClick={handleApprove}
            disabled={selectedImages.size === 0}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>Одобрить для ИИ ({selectedImages.size})</span>
          </button>
          <button
            onClick={handleReject}
            disabled={selectedImages.size === 0}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span>Отклонить ({selectedImages.size})</span>
          </button>
          <button
            onClick={handleDelete}
            disabled={selectedImages.size === 0}
            className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg shadow-lg hover:from-red-600 hover:to-red-700 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-red-500 disabled:hover:to-red-600 disabled:hover:shadow-lg flex items-center gap-2.5 transition-all duration-200 font-medium transform hover:scale-105 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Удалить ({selectedImages.size})</span>
          </button>
        </div>
      )}
        </div>
      </div>
      
      <ImageGrid 
        images={finalizedImages} 
        showFinalization={true}
        showReview={true}
        onUpdate={onUpdate}
        selectedImages={selectedImages}
        onToggleSelection={handleToggleSelection}
        onEdit={handleOpenEdit}
        editedByManager={editedByManager}
      />
      
      {/* Модальное окно подтверждения удаления */}
      <ConfirmDeleteModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={confirmDelete}
        count={selectedImages.size}
        message="изображений"
      />
      
      {/* Модальное окно подтверждения отклонения */}
      <ConfirmDeleteModal
        isOpen={showRejectConfirm}
        onClose={() => setShowRejectConfirm(false)}
        onConfirm={confirmReject}
        count={selectedImages.size}
        message="изображений (они не попадут в базу ИИ)"
      />
      
      {/* Модальное окно просмотра анализа */}
      {editingImage && editedAnalysis && (
        <AnalysisEditModal
          image={editingImage}
          analysis={editedAnalysis}
          onClose={() => {
            setEditingImage(null);
            setEditedAnalysis(null);
          }}
          onSave={handleSaveEdit}
          onSaveWithComments={handleSaveEdit}
          onAnalysisChange={setEditedAnalysis}
          allowComments={false}
        />
      )}
    </Card>
  );
}

// Компонент сетки изображений
function ImageGrid({ 
  images, 
  showStatus, 
  showAnalysis, 
  showReview, 
  showReanalysis, 
  showFinalization,
  onUpdate,
  selectedImages,
  onToggleSelection,
  showAnalysisStatus,
  onEdit,
  editedByManager
}: { 
  images: CollectedImage[];
  showStatus?: boolean;
  showAnalysis?: boolean;
  showReview?: boolean;
  showReanalysis?: boolean;
  showFinalization?: boolean;
  onUpdate?: () => void;
  selectedImages?: Set<number>;
  onToggleSelection?: (imageId: number) => void;
  showAnalysisStatus?: boolean;
  onEdit?: (image: CollectedImage) => void;
  editedByManager?: (image: CollectedImage) => boolean;
}) {
  if (images.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        Нет изображений на этом этапе
      </div>
    );
  }

  const isSelectable = selectedImages !== undefined && onToggleSelection !== undefined;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {images.map((image) => {
        const isSelected = selectedImages?.has(image.id) || false;
        
        return (
          <Card 
            key={image.id} 
            className={`p-4 relative cursor-pointer transition-all ${
              isSelectable 
                ? isSelected 
                  ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                  : 'hover:ring-2 hover:ring-gray-300 dark:hover:ring-gray-600'
                : ''
            } ${
              editedByManager && editedByManager(image)
                ? 'border-2 border-green-400 dark:border-green-600 bg-green-50/30 dark:bg-green-900/10'
                : ''
            }`}
            onClick={() => isSelectable && onToggleSelection?.(image.id)}
          >
            {/* Индикатор редактирования менеджером */}
            {editedByManager && editedByManager(image) && (
              <div className="absolute top-2 left-2 z-10 flex items-center gap-1 px-2 py-1 bg-green-500 dark:bg-green-600 text-white text-xs font-medium rounded-full shadow-lg">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Отредактировано</span>
              </div>
            )}
            {isSelectable && (
              <div className="absolute top-2 right-2 z-10">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  isSelected 
                    ? 'bg-blue-600 border-blue-600' 
                    : 'bg-white dark:bg-[#1A1A1A] border-gray-300 dark:border-gray-600'
                }`}>
                  {isSelected && (
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
            )}
          <img
            src={image.imageUrl}
            alt={image.fileName || 'Image'}
            className="w-full h-32 object-cover rounded-lg mb-2"
          />
          <div className="text-xs text-gray-600 dark:text-gray-400">
            {image.source} • {new Date(image.createdAt).toLocaleDateString()}
          </div>
          {showStatus && (
            <div className="mt-2 text-xs">
              <span className={`px-2 py-1 rounded ${
                  image.engineerStatus === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                  image.engineerStatus === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
              }`}>
                {image.engineerStatus}
              </span>
            </div>
          )}
            {showAnalysisStatus && image.analysisStatus && (
              <div className="mt-2">
                {image.analysisStatus === 'analyzing' && (
                  <div className="flex items-center gap-2">
                    <svg className="animate-spin h-3 w-3 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-xs text-blue-600 dark:text-blue-400">AI анализирует {image.analysisProgress || 0}%</span>
                    {image.analysisProgress !== undefined && (
                      <div className="flex-1 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-600 transition-all duration-300"
                          style={{ width: `${image.analysisProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
                {image.analysisStatus === 'completed' && (
                  <div className="space-y-1">
                    {image.analysisReviewed ? (
                      <div className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Проверено</span>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit?.(image);
                        }}
                        className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer w-full"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span>Посмотреть анализ</span>
                      </button>
                    )}
                  </div>
                )}
                {image.analysisStatus === 'failed' && (
                  <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span>Ошибка анализа</span>
                  </div>
                )}
              </div>
            )}
            {(showReview || showFinalization) && image.analysisDetails && (
              <div className="mt-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit?.(image);
                  }}
                  className="w-full px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-900/50 flex items-center justify-center gap-1"
                >
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Просмотреть анализ
                </button>
            </div>
          )}
          </Card>
        );
      })}
    </div>
  );
}

// Модальное окно для редактирования результатов анализа
function AnalysisEditModal({
  image,
  analysis,
  onClose,
  onSave,
  onAnalysisChange,
  allowComments = false,
  onSaveWithComments,
}: {
  image: CollectedImage;
  analysis: any;
  onClose: () => void;
  onSave: (analysis?: any) => void | Promise<void>;
  onAnalysisChange: (analysis: any) => void;
  allowComments?: boolean;
  onSaveWithComments?: (comments: string) => void;
}) {
  const [localAnalysis, setLocalAnalysis] = useState(analysis);
  const [comments, setComments] = useState(image.managerNotes || '');
  const [isImageEnlarged, setIsImageEnlarged] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [imageNaturalSize, setImageNaturalSize] = useState({ width: 0, height: 0 });
  const [selectedBuildingIndex, setSelectedBuildingIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'buildings' | 'territory' | 'facades'>('buildings');

  useEffect(() => {
    setLocalAnalysis(analysis);
  }, [analysis]);

  // Обработчик ESC для закрытия увеличенного изображения
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isImageEnlarged) {
        setIsImageEnlarged(false);
      }
    };
    
    if (isImageEnlarged) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isImageEnlarged]);

  const handleChange = (path: (string | number)[], value: any) => {
    const newAnalysis = JSON.parse(JSON.stringify(localAnalysis)); // Глубокое копирование
    let current: any = newAnalysis;
    for (let i = 0; i < path.length - 1; i++) {
      const key = path[i];
      if (!current[key]) {
        // Определяем, массив ли следующий элемент
        const nextKey = path[i + 1];
        current[key] = typeof nextKey === 'number' ? [] : {};
      }
      current = current[key];
    }
    current[path[path.length - 1]] = value;
    setLocalAnalysis(newAnalysis);
    onAnalysisChange(newAnalysis);
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]" onClick={onClose}>
      <div className="bg-white dark:bg-[#1A1A1A] rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col m-4" onClick={(e) => e.stopPropagation()}>
        <div className="overflow-y-auto hide-scrollbar flex-1 p-6 pb-24">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Результаты анализа ИИ
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 relative">
          <div className="relative w-full h-64 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
            {localAnalysis?.buildings && localAnalysis.buildings.some((b: any) => b.bbox) && (
              <div className="absolute top-2 left-2 z-20 bg-blue-500/90 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
                💡 Перетащите рамки для перемещения, потяните за углы для изменения размера
              </div>
            )}
            {/* Интерактивный редактор bbox */}
            {localAnalysis?.buildings && localAnalysis.buildings.some((b: any) => b.bbox) && imageDimensions.width > 0 && imageNaturalSize.width > 0 ? (
              <InteractiveBBoxEditor
                imageUrl={image.imageUrl}
                imageWidth={imageNaturalSize.width}
                imageHeight={imageNaturalSize.height}
                displayWidth={imageDimensions.width}
                displayHeight={imageDimensions.height}
                buildings={localAnalysis.buildings}
                facadeElements={localAnalysis.facadeElements}
                onBBoxChange={(buildingIndex, bbox) => {
                  handleChange(['buildings', buildingIndex, 'bbox'], bbox);
                  // Сохраняем размеры изображения для правильного масштабирования
                  handleChange(['buildings', buildingIndex, 'imageWidth'], imageNaturalSize.width);
                  handleChange(['buildings', buildingIndex, 'imageHeight'], imageNaturalSize.height);
                }}
                onBBoxSelect={setSelectedBuildingIndex}
                editable={true}
                showFacadeElements={true}
              />
            ) : (
              <img
                onLoad={(e) => {
                  const img = e.currentTarget;
                  setImageDimensions({ width: img.offsetWidth, height: img.offsetHeight });
                  setImageNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
                }}
                src={image.imageUrl}
                alt={image.fileName || 'Image'}
                className="w-full h-full object-contain cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => setIsImageEnlarged(true)}
              />
            )}
          </div>
          
          {/* Легенда и статистика */}
          {localAnalysis?.buildings && localAnalysis.buildings.length > 0 && (
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-blue-500 rounded"></div>
                  <span className="text-gray-600 dark:text-gray-400">Здания ({localAnalysis.buildings.length})</span>
                </div>
                {(() => {
                  const totalWindows = localAnalysis.buildings.reduce((sum: number, b: any) => sum + (b.windows || 0), 0) || 
                    (localAnalysis.facadeElements?.windows?.length || 0);
                  if (totalWindows > 0) {
                    return (
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                        <span className="text-gray-600 dark:text-gray-400">Окна ({totalWindows})</span>
                      </div>
                    );
                  }
                  return null;
                })()}
                {(() => {
                  const totalDoors = localAnalysis.buildings.reduce((sum: number, b: any) => sum + (b.doors || 0), 0) || 
                    (localAnalysis.facadeElements?.doors?.length || 0);
                  if (totalDoors > 0) {
                    return (
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-red-500 rounded"></div>
                        <span className="text-gray-600 dark:text-gray-400">Двери ({totalDoors})</span>
                      </div>
                    );
                  }
                  return null;
                })()}
                {localAnalysis.facadeElements?.balconies && localAnalysis.facadeElements.balconies.length > 0 && (
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 bg-green-500 rounded"></div>
                    <span className="text-gray-600 dark:text-gray-400">Балконы ({localAnalysis.facadeElements.balconies.length})</span>
                  </div>
                )}
              </div>
              {/* Детальная статистика по каждому зданию */}
              {localAnalysis.buildings.some((b: any) => b.windows || b.floors || b.height || b.doors) && (
                <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1 pt-2 border-t border-gray-200 dark:border-gray-700">
                  {localAnalysis.buildings.map((building: any, idx: number) => {
                    const info = [
                      building.floors && `${building.floors} этажей`,
                      building.windows && `${building.windows} окон`,
                      building.doors && `${building.doors} дверей`,
                      building.height && `высота ${building.height}м`,
                    ].filter(Boolean);
                    if (info.length === 0) return null;
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="font-medium text-gray-700 dark:text-gray-300">{building.type || `Здание ${idx + 1}`}:</span>
                        <span>{info.join(', ')}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Полноразмерное изображение */}
        {isImageEnlarged && createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[10001] flex items-center justify-center p-4"
              onClick={() => setIsImageEnlarged(false)}
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                transition={{ type: "spring", duration: 0.3 }}
                className="relative max-w-[95vw] max-h-[95vh]"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={image.imageUrl}
                  alt={image.fileName || 'Image'}
                  className="max-w-full max-h-[95vh] object-contain rounded-lg"
                />
                <button
                  onClick={() => setIsImageEnlarged(false)}
                  className="absolute top-4 right-4 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-colors backdrop-blur-sm"
                  aria-label="Закрыть"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white/70 text-sm bg-black/30 px-3 py-1 rounded backdrop-blur-sm">
                  Нажмите ESC или кликните вне изображения для закрытия
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}

        {/* Сводная статистика */}
        {localAnalysis?.summary && (
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Сводная статистика
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Всего зданий:</span>
                <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.totalBuildings || localAnalysis.buildings?.length || 0}</span>
              </div>
              {localAnalysis.summary.totalWindows && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Всего окон:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.totalWindows}</span>
                </div>
              )}
              {localAnalysis.summary.totalFloors && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Всего этажей:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.totalFloors}</span>
                </div>
              )}
              {localAnalysis.summary.residentialQuarters !== undefined && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Жилые кварталы:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.residentialQuarters}</span>
                </div>
              )}
              {localAnalysis.summary.educationalBuildings !== undefined && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Образовательные:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.educationalBuildings}</span>
                </div>
              )}
              {localAnalysis.summary.commercialBuildings !== undefined && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Коммерческие:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.commercialBuildings}</span>
                </div>
              )}
              {localAnalysis.summary.schoolsCount !== undefined && (
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Количество школ:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">{localAnalysis.summary.schoolsCount}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Вкладки для навигации */}
        {(localAnalysis?.buildings?.length > 0 || localAnalysis?.territory || localAnalysis?.facadeElements) && (
          <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex gap-1 -mb-px">
              {localAnalysis?.buildings && localAnalysis.buildings.length > 0 && (
                <button
                  onClick={() => setActiveTab('buildings')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'buildings'
                      ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  Здания ({localAnalysis.buildings.length})
                </button>
              )}
              {localAnalysis?.territory && (
                <button
                  onClick={() => setActiveTab('territory')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'territory'
                      ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  Территория
                </button>
              )}
              {localAnalysis?.facadeElements && (
                <button
                  onClick={() => setActiveTab('facades')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === 'facades'
                      ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  Фасады
                </button>
              )}
            </div>
          </div>
        )}

        {/* Контент вкладки "Здания" */}
        {activeTab === 'buildings' && localAnalysis?.buildings && localAnalysis.buildings.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Обнаруженные объекты ({localAnalysis.buildings.length})
            </h3>
            {localAnalysis.buildings.map((building: any, index: number) => (
              <Card key={index} className="p-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Тип здания
                    </label>
                    <select
                      value={building.type || building.category || ''}
                      onChange={(e) => handleChange(['buildings', index, 'type'], e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    >
                      <option value="жилой дом">Жилой дом</option>
                      <option value="жилой квартал">Жилой квартал</option>
                      <option value="школа">Школа</option>
                      <option value="детский сад">Детский сад</option>
                      <option value="коммерция">Коммерция</option>
                      <option value="офис">Офис</option>
                      <option value="спорт">Спорт</option>
                      <option value="инфраструктура">Инфраструктура</option>
                      <option value="building">Здание (общее)</option>
                      <option value="territory">Территория</option>
                      <option value="social">Социальное (сад/школа)</option>
                      <option value="greenery">Зеленая зона</option>
                      <option value="sports">Спорт/развлечения</option>
                    </select>
                  </div>
                  {building.description && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Описание
                      </label>
                      <input
                        type="text"
                        value={building.description || ''}
                        onChange={(e) => handleChange(['buildings', index, 'description'], e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                  {building.shape && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Форма здания
                      </label>
                      <input
                        type="text"
                        value={building.shape || ''}
                        onChange={(e) => handleChange(['buildings', index, 'shape'], e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                  {building.windows !== undefined && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Количество окон
                      </label>
                      <input
                        type="number"
                        value={building.windows || ''}
                        onChange={(e) => handleChange(['buildings', index, 'windows'], parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                  {building.hasBalconies !== undefined && (
                    <div>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={building.hasBalconies || false}
                          onChange={(e) => handleChange(['buildings', index, 'hasBalconies'], e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Есть балконы/лоджии
                        </span>
                      </label>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Площадь (м²)
                    </label>
                    <input
                      type="number"
                      value={building.area || ''}
                      onChange={(e) => handleChange(['buildings', index, 'area'], parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Этажность (можно указать промежуток, например: 5-7)
                    </label>
                    <input
                      type="text"
                      value={building.floors || ''}
                      onChange={(e) => handleChange(['buildings', index, 'floors'], e.target.value)}
                      placeholder="Например: 5 или 5-7"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Цвет
                    </label>
                    <input
                      type="text"
                      value={building.color || ''}
                      onChange={(e) => handleChange(['buildings', index, 'color'], e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Материал
                    </label>
                    <input
                      type="text"
                      value={building.material || ''}
                      onChange={(e) => handleChange(['buildings', index, 'material'], e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    />
                  </div>
                  {building.height !== undefined && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Высота здания (м)
                      </label>
                      <input
                        type="number"
                        value={building.height || ''}
                        onChange={(e) => handleChange(['buildings', index, 'height'], parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                  {building.entrances !== undefined && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Количество входов/подъездов
                      </label>
                      <input
                        type="number"
                        value={building.entrances || ''}
                        onChange={(e) => handleChange(['buildings', index, 'entrances'], parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
        </Card>
      ))}
          </div>
        )}

        {/* Контент вкладки "Территория" */}
        {activeTab === 'territory' && localAnalysis?.territory && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Информация о территории
            </h3>
            <Card className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {localAnalysis.territory.layoutType && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Тип планировки
                    </label>
                    <input
                      type="text"
                      value={localAnalysis.territory.layoutType || ''}
                      onChange={(e) => handleChange(['territory', 'layoutType'], e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    />
                  </div>
                )}
                {localAnalysis.territory.buildingDensity && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Плотность застройки
                    </label>
                    <select
                      value={localAnalysis.territory.buildingDensity || ''}
                      onChange={(e) => handleChange(['territory', 'buildingDensity'], e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    >
                      <option value="">Не указано</option>
                      <option value="высокая">Высокая</option>
                      <option value="средняя">Средняя</option>
                      <option value="низкая">Низкая</option>
                    </select>
                  </div>
                )}
                {localAnalysis.territory.parking && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Тип парковки
                      </label>
                      <select
                        value={localAnalysis.territory.parking.type || ''}
                        onChange={(e) => handleChange(['territory', 'parking', 'type'], e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                      >
                        <option value="">Не указано</option>
                        <option value="наземная">Наземная</option>
                        <option value="подземная">Подземная</option>
                        <option value="отсутствует">Отсутствует</option>
                      </select>
                    </div>
                    {localAnalysis.territory.parking.spaces !== undefined && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Количество парковочных мест
                        </label>
                        <input
                          type="number"
                          value={localAnalysis.territory.parking.spaces || ''}
                          onChange={(e) => handleChange(['territory', 'parking', 'spaces'], parseInt(e.target.value) || null)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                        />
                      </div>
                    )}
                  </>
                )}
                {localAnalysis.territory.playgrounds && (
                  <>
                    {localAnalysis.territory.playgrounds.children !== undefined && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Детские площадки (количество)
                        </label>
                        <input
                          type="number"
                          value={localAnalysis.territory.playgrounds.children || ''}
                          onChange={(e) => handleChange(['territory', 'playgrounds', 'children'], parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                        />
                      </div>
                    )}
                    {localAnalysis.territory.playgrounds.sports !== undefined && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Спортивные площадки (количество)
                        </label>
                        <input
                          type="number"
                          value={localAnalysis.territory.playgrounds.sports || ''}
                          onChange={(e) => handleChange(['territory', 'playgrounds', 'sports'], parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                        />
                      </div>
                    )}
                  </>
                )}
                {localAnalysis.territory.greenery && (
                  <>
                    {localAnalysis.territory.greenery.percentage !== undefined && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Процент озеленения (%)
                        </label>
                        <input
                          type="number"
                          value={localAnalysis.territory.greenery.percentage || ''}
                          onChange={(e) => handleChange(['territory', 'greenery', 'percentage'], parseInt(e.target.value) || 0)}
                          min="0"
                          max="100"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                        />
                      </div>
                    )}
                    {localAnalysis.territory.greenery.hasPedestrianZones !== undefined && (
                      <div>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={localAnalysis.territory.greenery.hasPedestrianZones || false}
                            onChange={(e) => handleChange(['territory', 'greenery', 'hasPedestrianZones'], e.target.checked)}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Есть пешеходные зоны
                          </span>
                        </label>
                      </div>
                    )}
                  </>
                )}
                {localAnalysis.territory.siteArea !== undefined && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Площадь участка (м²)
                    </label>
                    <input
                      type="number"
                      value={localAnalysis.territory.siteArea || ''}
                      onChange={(e) => handleChange(['territory', 'siteArea'], parseInt(e.target.value) || null)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white"
                    />
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}

        {allowComments && (
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Комментарии менеджера
            </label>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Введите комментарии и корректировки для ИИ..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white min-h-[100px]"
            />
          </div>
        )}
        </div>

        {/* Sticky footer с кнопками */}
        <div className="sticky bottom-0 left-0 right-0 bg-gray-50/80 dark:bg-black/80 backdrop-blur-md border-t border-gray-200 dark:border-[#1A1A1A] px-6 py-4 rounded-b-lg">
          {/* Blur подложка для нижней панели */}
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              backdropFilter: 'blur(20px) saturate(180%)',
              WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.15) 3%, rgba(0,0,0,0.3) 6%, rgba(0,0,0,0.5) 10%, rgba(0,0,0,0.7) 15%, rgba(0,0,0,0.9) 20%, black 30%, black 70%, rgba(0,0,0,0.9) 80%, rgba(0,0,0,0.7) 85%, rgba(0,0,0,0.5) 90%, rgba(0,0,0,0.3) 94%, rgba(0,0,0,0.15) 97%, transparent 100%)',
              zIndex: -1,
            }}
          />
          <div className="relative z-10 flex w-full gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-5 py-2.5 border border-gray-300 dark:border-gray-400 rounded-lg text-gray-900 dark:text-white bg-gray-100 dark:bg-[#2A2A2A] hover:bg-gray-200 dark:hover:bg-[#333] font-medium transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={async () => {
                if (isSaving) return;
                
                setIsSaving(true);
                try {
                  // Обновляем родительский компонент с актуальными данными перед сохранением
                  onAnalysisChange(localAnalysis);
                  
                  // Небольшая задержка, чтобы состояние успело обновиться
                  await new Promise(resolve => setTimeout(resolve, 10));
                  
                  if (allowComments && onSaveWithComments) {
                    await onSaveWithComments(comments);
                  } else {
                    // Передаем актуальные данные из модального окна
                    await onSave(localAnalysis);
                  }
                } catch (error) {
                  console.error('Ошибка при сохранении:', error);
                } finally {
                  setIsSaving(false);
                }
              }}
              disabled={isSaving}
              className="flex-1 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Сохранение...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                  <span>Сохранить</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

