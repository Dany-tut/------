import { useEffect, useState, useMemo, useRef } from 'react';
import { useAdminStore } from '@/store/useAdminStore';
import type { FunctionItem, FunctionCategory } from '@/types';
import { formatPrice } from '@/utils/pricing';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { Card } from '@/components/Card';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';
import { motion, AnimatePresence } from 'framer-motion';
import { playTrashSound } from '@/utils/sounds';

const CATEGORY_LABELS: Record<FunctionCategory, string> = {
  base: 'Базовый функционал',
  interface: 'Интерфейс',
  interiors: 'Интерьеры',
  equipment: 'Оборудование',
  addons: 'Допы',
};

export function AdminFunctions() {
  const {
    functions,
    selectedFunction,
    loadFunctions,
    createFunction,
    updateFunction,
    deleteFunction,
    setSelectedFunction,
  } = useAdminStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<FunctionItem>>({
    title: '',
    shortDescription: '',
    fullDescription: '',
    category: 'base',
    tags: [],
    priceRub: 0,
    isActive: true,
    previewMedia: '',
  });
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewType, setPreviewType] = useState<'image' | 'video'>('image');
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedFunctions, setSelectedFunctions] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FunctionCategory | 'all'>('all');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [showCaret, setShowCaret] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<'bottom' | 'top'>('bottom');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const categoryButtonRef = useRef<HTMLButtonElement>(null);
  const saveButtonEffect = useHoverRadialEffect();

  const [isLoading, setIsLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      // Задержка перед показом скелетона (300ms)
      const skeletonTimeout = setTimeout(() => {
        setShowSkeleton(true);
      }, 300);
      
      setIsLoading(true);
      await loadFunctions();
      setIsLoading(false);
      clearTimeout(skeletonTimeout);
      setShowSkeleton(false);
    };
    loadData();
  }, [loadFunctions]);

  // Определение позиции выпадающего списка
  useEffect(() => {
    if (isCategoryDropdownOpen && categoryButtonRef.current) {
      const buttonRect = categoryButtonRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;
      const dropdownHeight = 300; // Примерная высота выпадающего списка

      // Если внизу достаточно места, открываем вниз, иначе вверх
      if (spaceBelow >= dropdownHeight || spaceBelow > spaceAbove) {
        setDropdownPosition('bottom');
      } else {
        setDropdownPosition('top');
      }
    }
  }, [isCategoryDropdownOpen]);

  // Закрытие выпадающего списка категорий при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current && 
        !categoryDropdownRef.current.contains(event.target as Node) &&
        categoryButtonRef.current &&
        !categoryButtonRef.current.contains(event.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
    };

    if (isCategoryDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCategoryDropdownOpen]);

  // Закрытие поиска по Escape и клику вне
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchExpanded) {
        setIsSearchExpanded(false);
        setSearchQuery('');
      }
    };
    const onDown = (e: PointerEvent) => {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node) &&
        isSearchExpanded &&
        !searchQuery
      ) {
        setIsSearchExpanded(false);
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [isSearchExpanded, searchQuery]);

  // Delayed caret (важно для плавности)
  useEffect(() => {
    if (!isSearchExpanded) {
      setShowCaret(false);
      return;
    }
    const t = setTimeout(() => {
      searchInputRef.current?.focus();
      setShowCaret(true);
    }, 70);
    return () => clearTimeout(t);
  }, [isSearchExpanded]);

  // Закрытие модального окна по Escape
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isModalOpen) {
        handleCloseModal();
      }
    };

    if (isModalOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isModalOpen, previewUrl]);

  // Фильтрация и группировка функций
  const filteredAndGroupedFunctions = useMemo(() => {
    let filtered = functions;

    // Фильтр по поисковому запросу
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(func =>
        func.title.toLowerCase().includes(query) ||
        func.shortDescription?.toLowerCase().includes(query) ||
        func.fullDescription?.toLowerCase().includes(query) ||
        CATEGORY_LABELS[func.category]?.toLowerCase().includes(query)
      );
    }

    // Фильтр по категории
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(func => func.category === selectedCategory);
    }

    // Группировка по категориям
    const grouped = filtered.reduce((acc, func) => {
      const category = func.category;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(func);
      return acc;
    }, {} as Record<FunctionCategory, FunctionItem[]>);

    return grouped;
  }, [functions, searchQuery, selectedCategory]);

  const handleCreate = () => {
    setFormData({
      title: '',
      shortDescription: '',
      fullDescription: '',
      category: 'base',
      tags: [],
      priceRub: 0,
      isActive: true,
      previewMedia: '',
    });
    setPreviewUrl('');
    setPreviewType('image');
    setSelectedFunction(null);
    setIsModalOpen(true);
  };

  const handleEdit = (func: FunctionItem) => {
    setFormData(func);
    const mediaUrl = func.previewMedia || '';
    setPreviewUrl(mediaUrl);
    // Определяем тип по расширению или URL
    if (mediaUrl.match(/\.(mp4|webm)$/i)) {
      setPreviewType('video');
    } else {
      setPreviewType('image');
    }
    setSelectedFunction(func);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Проверяем тип файла
      const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
      if (!validTypes.includes(file.type)) {
        alert('Поддерживаются только изображения (JPEG, PNG, GIF, WebP) и видео (MP4, WebM)');
        return;
      }

      // Определяем тип медиа
      const isVideo = file.type.startsWith('video/');
      setPreviewType(isVideo ? 'video' : 'image');

      // Создаем URL для предпросмотра
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setFormData({ ...formData, previewMedia: url });
    }
  };

  const handleRemoveMedia = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    setPreviewType('image');
    setFormData({ ...formData, previewMedia: '' });
  };

  const handleSave = async () => {
    try {
      if (selectedFunction) {
        await updateFunction(selectedFunction.id, formData);
      } else {
        await createFunction(formData as Omit<FunctionItem, 'id' | 'createdAt' | 'updatedAt'>);
      }
      // Освобождаем blob URL если он был создан
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setIsModalOpen(false);
      setSelectedFunction(null);
      setPreviewUrl('');
      setPreviewType('image');
    } catch (error) {
      alert('Ошибка сохранения');
    }
  };

  const handleCloseModal = () => {
    // Освобождаем blob URL если он был создан
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setIsModalOpen(false);
    setSelectedFunction(null);
    setPreviewUrl('');
  };

  const handleToggleSelect = (id: string) => {
    if (!isEditMode) return;
    setSelectedFunctions(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCardClick = (func: FunctionItem) => {
    if (isEditMode) {
      handleToggleSelect(func.id);
    } else {
      handleEdit(func);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedFunctions.size === 0) return;
    
    playTrashSound();
    if (confirm(`Удалить ${selectedFunctions.size} функцию(ий)?`)) {
      for (const id of selectedFunctions) {
        await deleteFunction(id);
      }
      setSelectedFunctions(new Set());
      setIsEditMode(false);
    }
  };

  const toggleTag = (tag: string) => {
    const tags = formData.tags || [];
    if (tags.includes(tag as any)) {
      setFormData({ ...formData, tags: tags.filter((t) => t !== tag) });
    } else {
      setFormData({ ...formData, tags: [...tags, tag as any] });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        <div className="flex items-center justify-between mb-6" style={{ minHeight: '40px' }}>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Каталог функций</h1>
        </div>
        
        <AdminTabs onCreate={handleCreate} />

        {/* Поиск и фильтр по категории */}
        <div
          data-admin-filters
          className="sticky relative"
          style={{
            top: 'calc(80px + 4px)',
            paddingBottom: '16px',
            marginBottom: '24px',
            overflow: 'visible',
            zIndex: 60, // Выше AdminTabs (z-50), чтобы элементы были поверх размытия
          }}
        >
          {/* Blur подложка - такой же стиль как в Header */}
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
          {/* Кнопка категорий */}
          <div className="relative" ref={categoryDropdownRef}>
            <motion.button
              ref={categoryButtonRef}
              onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#0A0A0A] border border-gray-300 dark:border-[#1A1A1A] text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] transition-colors"
              style={{ borderRadius: '10px', height: 40 }}
              whileHover={{ scale: 1.02 }}
            >
              <span className="text-sm font-medium">Категории</span>
              <motion.svg
                className="w-4 h-4 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                animate={{ rotate: isCategoryDropdownOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                style={{ marginLeft: '0' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </motion.svg>
            </motion.button>

            <AnimatePresence>
              {isCategoryDropdownOpen && (
                <motion.div
                  initial={{ 
                    opacity: 0, 
                    y: dropdownPosition === 'bottom' ? -10 : 10, 
                    scale: 0.95 
                  }}
                  animate={{ 
                    opacity: 1, 
                    y: 0, 
                    scale: 1 
                  }}
                  exit={{ 
                    opacity: 0, 
                    y: dropdownPosition === 'bottom' ? -10 : 10, 
                    scale: 0.95 
                  }}
                  transition={{ duration: 0.2 }}
                  className={`fixed bg-white dark:bg-[#0A0A0A] border border-gray-200 dark:border-[#1A1A1A] shadow-2xl overflow-hidden`}
                  style={{
                    borderRadius: '10px',
                    zIndex: 9999999,
                    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05)',
                    width: 'fit-content',
                    minWidth: 'fit-content',
                  }}
                  ref={(el) => {
                    if (el && categoryButtonRef.current) {
                      const buttonRect = categoryButtonRef.current.getBoundingClientRect();
                      if (dropdownPosition === 'bottom') {
                        el.style.top = `${buttonRect.bottom + 8}px`;
                        el.style.transform = 'none';
                      } else {
                        el.style.top = `${buttonRect.top - 8}px`;
                        el.style.transform = 'translateY(-100%)';
                      }
                      el.style.left = `${buttonRect.left}px`;
                    }
                  }}
                >
                  <div style={{ padding: '2px' }}>
                    <button
                      onClick={() => {
                        setSelectedCategory('all');
                        setIsCategoryDropdownOpen(false);
                      }}
                      className={`text-left text-sm transition-colors ${
                        selectedCategory === 'all'
                          ? 'bg-gray-100 dark:bg-[#1F1F1F] dark:border-[#3A3A3A] text-gray-900 dark:text-white font-medium'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                      }`}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '10px',
                        display: 'block',
                        width: '100%',
                        boxSizing: 'border-box'
                      }}
                    >
                      Все категории
                    </button>
                    {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                      <button
                        key={value}
                        onClick={() => {
                          setSelectedCategory(value as FunctionCategory);
                          setIsCategoryDropdownOpen(false);
                        }}
                        className={`text-left text-sm transition-colors ${
                          selectedCategory === value
                            ? 'bg-gray-100 dark:bg-[#1F1F1F] dark:border-[#3A3A3A] text-gray-900 dark:text-white font-medium'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                        }`}
                        style={{
                          padding: '10px 16px',
                          borderRadius: '10px',
                          display: 'block',
                          width: '100%',
                          boxSizing: 'border-box'
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Liquid Glass Search */}
          <div ref={searchWrapRef} className="relative">
            <motion.div
              layout
              animate={{
                width: isSearchExpanded ? 300 : 40,
              }}
              transition={{ 
                type: 'spring', 
                stiffness: 260, 
                damping: 28,
                mass: 1.2,
                layout: { 
                  type: 'spring',
                  stiffness: 260,
                  damping: 28,
                  mass: 1.2
                }
              }}
              onClick={() => setIsSearchExpanded(true)}
              className="flex items-center bg-white dark:bg-[#0A0A0A] border border-gray-300 dark:border-[#1A1A1A] overflow-hidden"
              style={{
                borderRadius: '10px',
                height: 40,
                padding: '8px',
                paddingLeft: '8px',
                paddingRight: isSearchExpanded ? '12px' : '8px',
                gap: isSearchExpanded ? 10 : 0,
                cursor: isSearchExpanded ? 'text' : 'pointer',
                transformOrigin: 'left center',
                justifyContent: 'flex-start',
              }}
            >

              {/* Иконка поиска */}
              <motion.div
                layout
                className="flex-shrink-0"
                style={{
                  width: 24,
                  height: 24,
                  display: 'grid',
                  placeItems: 'center',
                }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              >
                <svg 
                  width="16"
                  height="16"
                  viewBox="0 0 24 24" 
                  fill="none" 
                  className="dark:hidden"
                >
                  <path
                    d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="text-gray-700"
                  />
                  <path
                    d="M16.5 16.5 21 21"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    className="text-gray-700"
                  />
                </svg>
                <svg 
                  width="16"
                  height="16"
                  viewBox="0 0 24 24" 
                  fill="none" 
                  className="hidden dark:block"
                >
                  <path
                    d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
                    stroke="white"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M16.5 16.5 21 21"
                    stroke="white"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </motion.div>

              {/* Поле ввода */}
              <AnimatePresence>
                {isSearchExpanded && (
                  <motion.input
                    key="search-input"
                    layout
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Поиск..."
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ 
                      duration: 0.3, 
                      ease: [0.4, 0, 0.2, 1],
                      layout: { 
                        type: 'spring',
                        stiffness: 260,
                        damping: 28,
                        mass: 1.2
                      }
                    }}
                    className="bg-transparent border-none outline-none text-gray-900 dark:text-white text-base flex-1"
                    style={{
                      caretColor: showCaret ? (document.documentElement.classList.contains('dark') ? 'white' : 'black') : 'transparent',
                      minWidth: 0,
                    }}
                    onFocus={() => setIsSearchExpanded(true)}
                  />
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <motion.button
              onClick={() => {
                setIsEditMode(!isEditMode);
                if (isEditMode) {
                  setSelectedFunctions(new Set());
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
            {isEditMode && selectedFunctions.size > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
                style={{ borderRadius: '10px', height: 40 }}
              >
                Удалить ({selectedFunctions.size})
              </button>
            )}
          </div>
          </div>
        </div>

        {/* Функции по категориям */}
        {showSkeleton && isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, categoryIndex) => (
              <div key={categoryIndex}>
                <Skeleton variant="text" height="1.5rem" width="200px" className="mb-3" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : Object.keys(filteredAndGroupedFunctions).length === 0 ? (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-lg">Функции не найдены</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(filteredAndGroupedFunctions).map(([category, categoryFunctions]) => (
              <div key={category}>
                <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                  {CATEGORY_LABELS[category as FunctionCategory]}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {categoryFunctions.map((func) => {
                    const isSelected = selectedFunctions.has(func.id);
                    
                    return (
                      <motion.div
                        key={func.id}
                        onClick={() => handleCardClick(func)}
                        animate={{
                          scale: isSelected ? 0.98 : 1,
                        }}
                        transition={{ duration: 0.2 }}
                        whileHover={!isEditMode ? {
                          scale: 1.02,
                          transition: { duration: 0.2 }
                        } : {}}
                        className="cursor-pointer"
                      >
                        <Card className={`p-4 transition-colors h-full flex flex-col relative overflow-hidden ${
                          isSelected 
                            ? 'ring-2 ring-blue-500 dark:ring-blue-400' 
                            : !isEditMode 
                              ? 'hover:bg-gray-50 dark:hover:bg-[#1F1F1F] hover:shadow-md dark:hover:border-[#3A3A3A] dark:hover:shadow-lg' 
                              : ''
                        }`}>
                          {/* Радиальное свечение в левом нижнем углу карточки */}
                          <div
                            className="absolute bottom-0 left-0 w-32 h-32 pointer-events-none"
                            style={{
                              background: func.isActive
                                ? 'radial-gradient(circle at bottom left, rgba(34, 197, 94, 0.12) 0%, rgba(34, 197, 94, 0.08) 25%, rgba(34, 197, 94, 0.04) 50%, transparent 75%)'
                                : 'radial-gradient(circle at bottom left, rgba(107, 114, 128, 0.12) 0%, rgba(107, 114, 128, 0.08) 25%, rgba(107, 114, 128, 0.04) 50%, transparent 75%)',
                              zIndex: 0,
                            }}
                          />
                          <div className="flex items-start justify-between mb-2 flex-shrink-0 relative z-10">
                            <AnimatePresence>
                              {isEditMode && (
                                <motion.label 
                                  initial={{ opacity: 0, x: -20, scale: 0.9 }}
                                  animate={{ opacity: 1, x: 0, scale: 1 }}
                                  exit={{ opacity: 0, x: -20, scale: 0.9 }}
                                  transition={{ 
                                    duration: 0.3, 
                                    ease: [0.16, 1, 0.3, 1],
                                    opacity: { duration: 0.25 },
                                    scale: { duration: 0.25 },
                                    x: { duration: 0.3 }
                                  }}
                                  className="relative inline-flex items-center cursor-pointer mr-2 flex-shrink-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleSelect(func.id);
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {}}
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
                                </motion.label>
                              )}
                            </AnimatePresence>
                            <div className="flex-1 min-w-0 relative z-10">
                              <h3 className="font-semibold text-gray-900 dark:text-white text-sm truncate mb-1">
                                {func.title}
                              </h3>
                              <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mb-2" style={{
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                minHeight: '2.5rem'
                              }}>
                                {func.shortDescription || func.fullDescription}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between mt-auto pt-3 flex-shrink-0 relative z-10">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-xs ${
                                  func.isActive
                                    ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                                    : 'bg-gray-100 dark:bg-[#111111] text-gray-800 dark:text-gray-400'
                                }`}
                              >
                                {func.isActive ? 'Активна' : 'Неактивна'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                {formatPrice(func.priceRub)}
                              </span>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {isModalOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4"
            style={{ zIndex: 99999999 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                handleCloseModal();
              }
            }}
          >
            <div 
              className="bg-white dark:bg-[#0A0A0A] max-w-2xl w-full max-h-[90vh] flex flex-col border border-gray-200 dark:border-[#1A1A1A]"
              style={{ borderRadius: '10px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div 
                className="flex-shrink-0 p-6 border-b border-gray-200 dark:border-[#1A1A1A] rounded-t-lg relative"
                style={{
                  backdropFilter: 'blur(20px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                }}
              >
                {/* Blur подложка - такой же стиль как в AdminTabs */}
                <div 
                  className="absolute pointer-events-none"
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
                <div className="relative z-10">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedFunction ? 'Редактировать функцию' : 'Создать функцию'}
                  </h2>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-hide" style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                padding: 'calc(1.5rem + 2px)',
              }}>
                <style>{`
                  .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                  }
                `}</style>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Название</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Краткое описание</label>
                  <input
                    type="text"
                    value={formData.shortDescription}
                    onChange={(e) =>
                      setFormData({ ...formData, shortDescription: e.target.value })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Полное описание</label>
                  <textarea
                    value={formData.fullDescription}
                    onChange={(e) =>
                      setFormData({ ...formData, fullDescription: e.target.value })
                    }
                    rows={4}
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 transition-all resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">
                    Превью (фото, видео, GIF)
                  </label>
                  {previewUrl ? (
                    <div className="relative mb-3">
                      <div className="relative rounded-lg overflow-hidden border border-gray-300 dark:border-[#1A1A1A]">
                        {previewType === 'video' ? (
                          <video
                            src={previewUrl}
                            className="w-full h-48 object-cover"
                            controls
                            loop
                            muted
                          />
                        ) : (
                          <img
                            src={previewUrl}
                            alt="Preview"
                            className="w-full h-48 object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={handleRemoveMedia}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm"
                    onChange={handleFileChange}
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-gray-100 dark:file:bg-[#111111] file:text-gray-700 dark:file:text-gray-300 hover:file:bg-gray-200 dark:hover:file:bg-[#1A1A1A] cursor-pointer focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 transition-all"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Поддерживаются: JPEG, PNG, GIF, WebP (изображения), MP4, WebM (видео)
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Категория</label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as FunctionCategory })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 transition-all cursor-pointer"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Теги</label>
                  <div className="flex gap-2.5">
                    {['presentation', 'show', 'sale'].map((tag) => (
                      <button
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className={`
                          px-3 py-1 rounded-lg text-sm transition-colors
                          ${
                            formData.tags?.includes(tag as any)
                              ? 'bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50'
                              : 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300'
                          }
                        `}
                      >
                        {tag === 'presentation' ? 'Презентация' : tag === 'show' ? 'Показ' : 'Продажа'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Цена (руб.)</label>
                  <input
                    type="number"
                    value={formData.priceRub}
                    onChange={(e) =>
                      setFormData({ ...formData, priceRub: Number(e.target.value) })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-400 dark:focus:ring-gray-500 transition-all"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <div className="relative">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) =>
                        setFormData({ ...formData, isActive: e.target.checked })
                      }
                        className="sr-only"
                    />
                      <div
                        className={`
                          w-5 h-5 border-2 rounded flex items-center justify-center transition-all
                          ${formData.isActive 
                            ? 'bg-black dark:bg-gray-500 border-black dark:border-gray-500' 
                            : 'bg-white dark:bg-[#0A0A0A] border-gray-300 dark:border-[#1A1A1A]'
                          }
                        `}
                        style={{ borderRadius: '6px' }}
                      >
                        {formData.isActive && (
                          <svg
                            className="w-3 h-3 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            strokeWidth={3}
                            style={{
                              strokeLinecap: 'round',
                              strokeLinejoin: 'round',
                            }}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className="text-gray-900 dark:text-white">Активна</span>
                  </label>
                </div>
              </div>
              <div 
                className="flex-shrink-0 p-6 border-t border-gray-200 dark:border-[#1A1A1A] rounded-b-lg relative"
                style={{
                  backdropFilter: 'blur(20px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                }}
              >
                {/* Blur подложка - такой же стиль как в AdminTabs */}
                <div 
                  className="absolute pointer-events-none"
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
                <div className="relative z-10 flex gap-3 justify-end w-full">
                <button
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 border border-gray-300 dark:border-[#1A1A1A] rounded-lg text-gray-900 dark:text-white bg-white dark:bg-[#0A0A0A] hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] transition-colors font-medium"
                >
                  Отмена
                </button>
                <button
                  ref={saveButtonEffect.buttonRef}
                  onClick={handleSave}
                  onMouseEnter={(e) => saveButtonEffect.handleMouseEnter(e)}
                  onMouseLeave={(e) => saveButtonEffect.handleMouseLeave(e)}
                  onMouseMove={saveButtonEffect.handleMouseMove}
                  onWheel={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="px-5 py-2.5 bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50 rounded-lg overflow-hidden font-medium"
                  style={saveButtonEffect.getButtonStyle()}
                >
                  <span className="relative z-10">Сохранить</span>
                </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

