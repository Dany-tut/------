import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import type { FunctionItem, FunctionCategory, AddonGroup } from '@/types';
import { formatPrice } from '@/utils/pricing';
import { getApiUrl } from '@/config/api';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { Card } from '@/components/Card';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';
import { motion, AnimatePresence } from 'framer-motion';
import { playTrashSound, playButtonVibrateSound, playRemoveSound } from '@/utils/sounds';
import type { TariffPackage } from '@/data/tariffs';
import { TariffEditModal } from '@/components/admin/TariffEditModal';

const CATEGORY_LABELS: Record<FunctionCategory, string> = {
  base: 'Базовый функционал',
  equipment: 'Оборудование',
  addons: 'Допы',
};

const ADDON_GROUP_LABELS: Record<AddonGroup, string> = {
  extra: 'Доп функционал',
  interior: 'Интерьеры',
  environment: 'Экстерьеры',
};

type AdminCategory = FunctionCategory | 'tariffs' | 'all' | AddonGroup;

function getSectionLabel(categoryKey: string, selectedCat: AdminCategory): string {
  if (categoryKey === 'addons' && (selectedCat === 'extra' || selectedCat === 'interior' || selectedCat === 'environment')) {
    return ADDON_GROUP_LABELS[selectedCat];
  }
  return CATEGORY_LABELS[categoryKey as FunctionCategory] ?? categoryKey;
}

const ADMIN_FILTERS: Array<{ value: AdminCategory; label: string }> = [
  { value: 'all', label: 'Все категории' },
  { value: 'tariffs', label: 'Тарифы' },
  { value: 'base', label: 'Базовый функционал' },
  { value: 'equipment', label: 'Оборудование' },
  { value: 'extra', label: 'Доп функционал' },
  { value: 'interior', label: 'Интерьеры' },
  { value: 'environment', label: 'Экстерьеры' },
];

const TARIFF_ITEMS_VISIBLE = 3;

/** Подсветка совпадений запроса в тексте (регистронезависимо). */
function highlightMatches(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const parts: Array<{ str: string; match: boolean }> = [];
  let i = 0;
  while (i < text.length) {
    const idx = lower.indexOf(qLower, i);
    if (idx === -1) {
      parts.push({ str: text.slice(i), match: false });
      break;
    }
    if (idx > i) parts.push({ str: text.slice(i, idx), match: false });
    parts.push({ str: text.slice(idx, idx + q.length), match: true });
    i = idx + q.length;
  }
  return (
    <>
      {parts.map((p, k) =>
        p.match ? (
          <mark key={k} className="bg-amber-200 dark:bg-amber-500/50 text-inherit rounded px-0.5 font-medium">
            {p.str}
          </mark>
        ) : (
          <span key={k}>{p.str}</span>
        )
      )}
    </>
  );
}

function getTariffGlowGradient(pkg: TariffPackage): string {
  const glow = pkg.glowColor || '';
  const match = glow.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (match) {
    const [, r, g, b] = match;
    return `radial-gradient(circle at bottom left, rgba(${r},${g},${b},0.2) 0%, rgba(${r},${g},${b},0.12) 25%, rgba(${r},${g},${b},0.06) 50%, transparent 75%)`;
  }
  const hex = (pkg.accentColor || '#94a3b8').replace(/^#/, '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `radial-gradient(circle at bottom left, rgba(${r},${g},${b},0.2) 0%, rgba(${r},${g},${b},0.12) 25%, rgba(${r},${g},${b},0.06) 50%, transparent 75%)`;
}

function AdminTariffCard({ pkg, onEdit }: { pkg: TariffPackage; onEdit: () => void }) {
  const visibleItems = pkg.items.slice(0, TARIFF_ITEMS_VISIBLE);
  const hiddenCount = pkg.items.length - TARIFF_ITEMS_VISIBLE;

  return (
    <Card
      className="p-4 transition-colors h-full min-h-[220px] flex flex-col relative overflow-hidden cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1F1F1F] hover:shadow-md dark:hover:border-[#3A3A3A] dark:hover:shadow-lg border border-gray-200 dark:border-[#1A1A1A]"
      onClick={onEdit}
    >
      <div
        className="absolute bottom-0 left-0 w-32 h-32 pointer-events-none"
        style={{
          background: getTariffGlowGradient(pkg),
          zIndex: 0,
        }}
      />
      <div className="flex items-start justify-between mb-2 flex-shrink-0 relative z-10">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm truncate mb-1">{pkg.name}</h3>
          <p
            className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-3 min-h-[3rem]"
          >
            {pkg.description}
          </p>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs flex-shrink-0 ${pkg.isActive !== false ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-gray-100 dark:bg-[#111111] text-gray-800 dark:text-gray-400'}`}>
          {pkg.isActive !== false ? 'Активен' : 'Неактивен'}
        </span>
      </div>
      <div className="flex flex-col flex-1 min-h-[4.5rem] relative z-10">
        <ul className="text-xs text-gray-500 dark:text-gray-400 space-y-0.5 flex-1 min-h-0 overflow-y-auto pr-1">
          {visibleItems.map((item) => (
            <li key={item.id} className="grid grid-cols-[1.25rem_1fr_5.5rem] gap-x-1 gap-y-0.5 items-center min-h-[1.25rem]">
              <span className="text-center">•</span>
              <span
                className={`min-w-0 leading-tight ${item.price != null ? 'truncate' : 'col-span-2'}`}
              >
                {item.title}
              </span>
              {item.price != null && (
                <span className="text-gray-700 dark:text-gray-300 font-medium whitespace-nowrap text-right min-w-0 leading-tight">
                  {formatPrice(item.price)}
                </span>
              )}
            </li>
          ))}
        </ul>
        {hiddenCount > 0 && (
          <div className="text-gray-400 flex-shrink-0 pt-0.5">+{hiddenCount}</div>
        )}
      </div>
      <div className="flex items-center justify-between mt-auto pt-3 flex-shrink-0 relative z-10">
        <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatPrice(pkg.price)}</span>
      </div>
    </Card>
  );
}

export function AdminFunctions() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    functions,
    tariffPackages,
    selectedFunction,
    loadFunctions,
    loadTariffs,
    createTariff,
    updateTariff,
    createFunction,
    updateFunction,
    deleteFunction,
    setSelectedFunction,
  } = useAdminStore();

  const NEW_TARIFF: TariffPackage = {
    id: 'new',
    name: '',
    description: '',
    price: 0,
    items: [],
    gradient: ['#475569', '#64748b', '#94a3b8'],
    glowColor: '',
    accentColor: '',
    isActive: true,
  };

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
  const [previewUploading, setPreviewUploading] = useState(false);
  const [previewUploadError, setPreviewUploadError] = useState<string | null>(null);
  const [previewLoadError, setPreviewLoadError] = useState<boolean>(false);
  const [mediaLinkInput, setMediaLinkInput] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedFunctions, setSelectedFunctions] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AdminCategory>('all');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [showCategories, setShowCategories] = useState(true); // при закрытии поиска показываем с задержкой, чтобы не дергалось
  const [showCaret, setShowCaret] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingTariff, setEditingTariff] = useState<TariffPackage | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const skeletonTimeout = setTimeout(() => setShowSkeleton(true), 300);
      setIsLoading(true);
      await Promise.all([loadFunctions(), loadTariffs()]);
      setIsLoading(false);
      clearTimeout(skeletonTimeout);
      setShowSkeleton(false);
    };
    loadData();
  }, [loadFunctions, loadTariffs]);

  // Открытие модалки по переходу с других страниц (state: openCreateFunction / openCreateTariff)
  useEffect(() => {
    const state = location.state as { openCreateFunction?: boolean; openCreateTariff?: boolean } | null;
    if (!state?.openCreateFunction && !state?.openCreateTariff) return;
    if (state.openCreateFunction) {
      setFormData({ title: '', shortDescription: '', fullDescription: '', category: 'base', tags: [], priceRub: 0, isActive: true, previewMedia: '' });
      setPreviewUrl('');
      setPreviewType('image');
      setPreviewLoadError(false);
      setPreviewUploadError(null);
      setMediaLinkInput('');
      setSelectedFunction(null);
      setIsModalOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    } else if (state.openCreateTariff) {
      setEditingTariff({ id: 'new', name: '', description: '', price: 0, items: [], gradient: ['#475569', '#64748b', '#94a3b8'], glowColor: '', accentColor: '', isActive: true });
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);

  // Закрытие поиска по Escape, клику вне и blur — сворачиваем в мини, категории возвращаются
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchExpanded) {
        setIsSearchExpanded(false);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node) &&
        isSearchExpanded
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
  }, [isSearchExpanded]);

  // При закрытии поиска категории показываем после сужения поля, чтобы не дергалось
  useEffect(() => {
    if (isSearchExpanded) {
      setShowCategories(false);
    } else {
      const t = setTimeout(() => setShowCategories(true), 260);
      return () => clearTimeout(t);
    }
  }, [isSearchExpanded]);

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
      if (event.key === 'Escape') {
        if (editingTariff) {
          setEditingTariff(null);
        } else if (isModalOpen) {
          handleCloseModal();
        } else if (isDeleteModalOpen) {
          setIsDeleteModalOpen(false);
        }
      }
    };

    if (editingTariff || isModalOpen || isDeleteModalOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [editingTariff, isModalOpen, isDeleteModalOpen, previewUrl]);

  // Поиск всегда по всей базе: при непустом запросе игнорируем категорию и ищем по всем функциям
  const filteredAndGroupedFunctions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const hasSearch = query.length > 0;

    let filtered = functions;

    if (hasSearch) {
      filtered = filtered.filter(func =>
        func.title.toLowerCase().includes(query) ||
        func.shortDescription?.toLowerCase().includes(query) ||
        func.fullDescription?.toLowerCase().includes(query) ||
        CATEGORY_LABELS[func.category]?.toLowerCase().includes(query)
      );
    } else {
      // Без поиска — фильтр по выбранной категории
      if (selectedCategory === 'tariffs') {
        filtered = [];
      } else if (selectedCategory !== 'all') {
        if (selectedCategory === 'extra' || selectedCategory === 'interior' || selectedCategory === 'environment') {
          filtered = filtered.filter(func => func.category === 'addons' && func.addonGroup === selectedCategory);
        } else {
          filtered = filtered.filter(func => func.category === selectedCategory);
        }
      }
    }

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

  // Тарифы: при поиске фильтруем по запросу (название, описание, пункты), иначе все
  const filteredTariffPackages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return tariffPackages;
    return tariffPackages.filter(
      (pkg) =>
        pkg.name.toLowerCase().includes(query) ||
        pkg.description?.toLowerCase().includes(query) ||
        pkg.items?.some((item) => item.title?.toLowerCase().includes(query))
    );
  }, [tariffPackages, searchQuery]);

  const handleCreate = () => {
    setSaveError(null);
    setPreviewUploadError(null);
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
    setPreviewUploadError(null);
    setPreviewLoadError(false);
    const rawMedia = func.previewMedia || '';
    const mediaUrl = rawMedia ? (rawMedia.startsWith('http') ? rawMedia : getApiUrl(rawMedia)) : '';
    setPreviewUrl(mediaUrl);
    setMediaLinkInput(rawMedia.startsWith('http') ? rawMedia : '');
    if (mediaUrl && mediaUrl.match(/\.(mp4|webm)$/i)) {
      setPreviewType('video');
    } else {
      setPreviewType('image');
    }
    setSelectedFunction(func);
    setIsModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (!validTypes.includes(file.type)) {
      alert('Поддерживаются только изображения (JPEG, PNG, GIF, WebP) и видео (MP4, WebM)');
      return;
    }

    const isVideo = file.type.startsWith('video/');
    setPreviewType(isVideo ? 'video' : 'image');
    setPreviewUploadError(null);
    setPreviewLoadError(false);
    setPreviewUploading(true);

    // Показываем локальный превью сразу
    const blobUrl = URL.createObjectURL(file);
    setPreviewUrl(blobUrl);

    try {
      const token = useAdminStore.getState().token || localStorage.getItem('admin_token');
      const formDataToSend = new FormData();
      formDataToSend.append('file', file);
      const uploadUrl = getApiUrl('/api/admin/functions/upload-preview');
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formDataToSend,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.details || `Ошибка ${res.status}`);
      }
      const rawUrl = data.url;
      if (rawUrl) {
        const serverUrl = rawUrl.startsWith('http') ? rawUrl : getApiUrl(rawUrl);
        if (blobUrl && blobUrl.startsWith('blob:')) {
          URL.revokeObjectURL(blobUrl);
        }
        setPreviewUrl(serverUrl);
        setFormData((prev) => ({ ...prev, previewMedia: serverUrl }));
        setMediaLinkInput('');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка загрузки файла';
      setPreviewUploadError(msg);
      setFormData((prev) => ({ ...prev, previewMedia: '' }));
      setPreviewUrl('');
    } finally {
      setPreviewUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveMedia = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    setPreviewType('image');
    setPreviewLoadError(false);
    setPreviewUploadError(null);
    setMediaLinkInput('');
    setFormData({ ...formData, previewMedia: '' });
  };

  const handleApplyMediaLink = () => {
    const url = mediaLinkInput.trim();
    if (!url) {
      setPreviewUploadError('Введите ссылку');
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      setPreviewUploadError('Ссылка должна начинаться с http:// или https://');
      return;
    }
    setPreviewUploadError(null);
    setPreviewLoadError(false);
    setPreviewUrl(url);
    setFormData((prev) => ({ ...prev, previewMedia: url }));
    setPreviewType(url.match(/\.(mp4|webm)(\?|$)/i) ? 'video' : 'image');
  };

  const handlePreviewMediaError = () => {
    setPreviewLoadError(true);
    setPreviewUploadError('Файл не найден (404). Удалите превью и загрузите фото заново.');
  };

  const handleSave = async () => {
    setSaveError(null);
    const title = (formData.title ?? '').trim();
    if (!title) {
      setSaveError('Укажите название функции');
      return;
    }
    if (isSaving) return;
    setIsSaving(true);
    const priceRub = typeof formData.priceRub === 'number' ? formData.priceRub : Number(formData.priceRub) || 0;
    const payload = {
      title,
      shortDescription: formData.shortDescription ?? '',
      fullDescription: formData.fullDescription ?? '',
      category: (formData.category ?? 'base') as FunctionCategory,
      tags: Array.isArray(formData.tags) ? formData.tags : [],
      priceRub,
      previewMedia: formData.previewMedia ?? '',
      isActive: formData.isActive ?? true,
    };
    try {
      if (selectedFunction) {
        // Оборудование и допы: запись может быть уже в БД (после первого сохранения) — тогда обновляем, иначе создаём
        const isFromSeed = selectedFunction.category === 'equipment' || selectedFunction.category === 'addons';
        if (isFromSeed) {
          try {
            await createFunction({ ...payload, id: selectedFunction.id } as Omit<FunctionItem, 'createdAt' | 'updatedAt'>);
          } catch (createErr) {
            const msg = createErr instanceof Error ? createErr.message : String(createErr);
            if (/UNIQUE|duplicate|already exists/i.test(msg)) {
              await updateFunction(selectedFunction.id, payload);
            } else {
              throw createErr;
            }
          }
        } else {
          await updateFunction(selectedFunction.id, payload);
        }
      } else {
        await createFunction(payload as Omit<FunctionItem, 'id' | 'createdAt' | 'updatedAt'>);
      }
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setIsModalOpen(false);
      setSelectedFunction(null);
      setPreviewUrl('');
      setPreviewType('image');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Ошибка сохранения';
      setSaveError(msg);
      console.error('Create function error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCloseModal = () => {
    setSaveError(null);
    setPreviewUploadError(null);
    setPreviewLoadError(false);
    setMediaLinkInput('');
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

  const handleDeleteSelected = () => {
    if (selectedFunctions.size === 0) return;
    playTrashSound();
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    for (const id of selectedFunctions) {
      await deleteFunction(id);
    }
    setSelectedFunctions(new Set());
    setIsEditMode(false);
    setIsDeleteModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        <div className="flex items-center justify-between gap-4 mb-6" style={{ minHeight: '40px' }}>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Каталог функций</h1>
          <div className="flex items-center gap-2 flex-shrink-0">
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

        <AdminTabs
          onCreateFunction={handleCreate}
          onCreateTariff={() => setEditingTariff(NEW_TARIFF)}
        />

        {/* Фильтры: категории, поиск — sticky при скролле, z-[25] чтобы строка была выше блюра (z-[15]) */}
        <div
          data-admin-filters
          className="sticky z-[25]"
          style={{
            top: 'calc(80px + 4px)',
            paddingBottom: '16px',
            marginBottom: '24px',
            overflow: 'visible',
          }}
        >
          <div className="flex flex-nowrap items-center gap-3 overflow-x-auto overflow-y-hidden hide-scrollbar">
          {/* Поиск: иконка в фиксированном блоке 40px (никогда не двигается), справа — расширяемая часть */}
          <div ref={searchWrapRef} className="relative flex-shrink-0 flex overflow-hidden rounded-[10px] border border-gray-300 dark:border-[#1A1A1A] bg-white dark:bg-[#0A0A0A]">
            {/* Блок иконки — круг 40×40, иконка по центру круга */}
            <div
              onClick={() => {
                if (!isSearchExpanded) {
                  playButtonVibrateSound();
                  setIsSearchExpanded(true);
                  setTimeout(() => playRemoveSound(), 80);
                }
              }}
              className="flex-shrink-0 cursor-pointer rounded-full grid place-items-center"
              style={{ width: 40, height: 40 }}
            >
              <div className="relative grid place-items-center" style={{ width: 24, height: 24 }}>
                {!isSearchExpanded && searchQuery.trim() && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-blue-500 dark:bg-blue-400 ring-2 ring-white dark:ring-[#0A0A0A]"
                    title="Есть поисковый запрос"
                  />
                )}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="dark:hidden text-gray-700">
                  <path d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="hidden dark:block text-white">
                  <path d="M10.5 18.5a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            {/* Расширяемая часть с инпутом — анимируется только ширина */}
            <div
              onClick={() => isSearchExpanded && searchInputRef.current?.focus()}
              className="flex items-center overflow-hidden"
              style={{
                width: isSearchExpanded ? 260 : 0,
                minWidth: isSearchExpanded ? 260 : 0,
                height: 40,
                transition: 'min-width 0.22s ease-out, width 0.22s ease-out',
                transitionDelay: isSearchExpanded ? '120ms' : '0ms',
                cursor: isSearchExpanded ? 'text' : 'pointer',
              }}
            >
              {isSearchExpanded && (
                <>
                  <div style={{ width: 10, flexShrink: 0 }} aria-hidden />
                  <AnimatePresence>
                    <motion.input
                      key="search-input"
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Поиск..."
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      className="bg-transparent border-none outline-none text-gray-900 dark:text-white text-base flex-1 min-w-0"
                      style={{ caretColor: showCaret ? (document.documentElement.classList.contains('dark') ? 'white' : 'black') : 'transparent' }}
                      onFocus={() => setIsSearchExpanded(true)}
                      onBlur={() => setIsSearchExpanded(false)}
                    />
                  </AnimatePresence>
                  <div style={{ width: 12, flexShrink: 0 }} aria-hidden />
                </>
              )}
            </div>
          </div>

          {/* Категории в той же строке, что и поиск; при открытии поиска скрываются по очереди слева направо */}
          <AnimatePresence mode="popLayout">
            {!isSearchExpanded && showCategories && (
              <div className="flex flex-nowrap items-center gap-2 flex-shrink-0">
                {ADMIN_FILTERS.map(({ value, label }, index) => (
                  <motion.div
                    key={value}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.92,
                      x: -8,
                      transition: { duration: 0.15, delay: index * 0.045 },
                    }}
                    transition={{ duration: 0.18 }}
                    className="flex-shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(value)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        selectedCategory === value
                          ? 'bg-gray-900 dark:bg-white text-white dark:text-black'
                          : 'bg-white dark:bg-[#0A0A0A] border border-gray-300 dark:border-[#1A1A1A] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                      }`}
                      style={{ height: 40, borderRadius: '10px' }}
                    >
                      {label}
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
          </div>
        </div>

        {/* Функции по категориям: тарифы + базовый/оборудование/допы — как на клиенте */}
        {showSkeleton && isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, categoryIndex) => (
              <div key={categoryIndex}>
                <Skeleton variant="text" height="1.5rem" width="200px" className="mb-3" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : searchQuery.trim() ? (
          /* Поиск всегда по всей базе: тарифы + функции независимо от категории */
          <div className="space-y-6">
            {filteredTariffPackages.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">Тарифы</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
                  {filteredTariffPackages.map((pkg) => (
                    <motion.div
                      key={pkg.id}
                      onClick={() => setEditingTariff(pkg)}
                      whileHover={{ scale: 1.02 }}
                      transition={{ duration: 0.2 }}
                      className="cursor-pointer"
                    >
                      <AdminTariffCard pkg={pkg} onEdit={() => setEditingTariff(pkg)} />
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
            {Object.entries(filteredAndGroupedFunctions).map(([category, categoryFunctions]) => (
              <div key={category} className="mb-6">
                <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                  {getSectionLabel(category, selectedCategory)}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
                  {categoryFunctions.map((func) => {
                    const isSelected = selectedFunctions.has(func.id);
                    return (
                      <motion.div
                        key={func.id}
                        onClick={() => handleCardClick(func)}
                        animate={{ scale: isSelected ? 0.98 : 1 }}
                        transition={{ duration: 0.2 }}
                        whileHover={!isEditMode ? { scale: 1.02, transition: { duration: 0.2 } } : {}}
                        className="cursor-pointer h-full"
                      >
                        <Card className={`p-4 transition-colors h-full min-h-[160px] flex flex-col relative overflow-hidden ${
                          isSelected ? 'ring-2 ring-blue-500 dark:ring-blue-400' : !isEditMode ? 'hover:bg-gray-50 dark:hover:bg-[#1F1F1F] hover:shadow-md dark:hover:border-[#3A3A3A] dark:hover:shadow-lg' : ''
                        }`}>
                          <div className="absolute bottom-0 left-0 w-32 h-32 pointer-events-none" style={{ background: func.isActive ? 'radial-gradient(circle at bottom left, rgba(34, 197, 94, 0.12) 0%, transparent 75%)' : 'radial-gradient(circle at bottom left, rgba(107, 114, 128, 0.12) 0%, transparent 75%)', zIndex: 0 }} />
                          <div className="flex items-start justify-between mb-2 flex-shrink-0 relative z-10">
                            <AnimatePresence>
                              {isEditMode && (
                                <motion.label initial={{ opacity: 0, x: -20, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -20, scale: 0.9 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="relative inline-flex items-center cursor-pointer mr-2 flex-shrink-0" onClick={(e) => { e.stopPropagation(); handleToggleSelect(func.id); }}>
                                  <input type="checkbox" checked={isSelected} onChange={() => {}} className="sr-only" />
                                  <motion.div className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-all ${isSelected ? 'bg-blue-600 dark:bg-blue-500 border-blue-600 dark:border-blue-500' : 'bg-white dark:bg-[#0A0A0A] border-gray-300 dark:border-[#3A3A3A]'}`} style={{ borderRadius: '6px' }}>
                                    {isSelected && <motion.svg initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ strokeWidth: 3 }}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></motion.svg>}
                                  </motion.div>
                                </motion.label>
                              )}
                            </AnimatePresence>
                            <div className="flex-1 min-w-0 min-h-0 overflow-hidden relative z-10">
                              <h3 className="font-semibold text-gray-900 dark:text-white text-sm truncate mb-1">{highlightMatches(func.title, searchQuery)}</h3>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-3" style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{highlightMatches(func.shortDescription || func.fullDescription || '', searchQuery)}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 items-center gap-2 mt-auto pt-3 flex-shrink-0 relative z-10 min-h-[2rem]">
                            <div className="flex justify-start items-center">
                              <span className={`px-2 py-0.5 rounded text-xs ${func.isActive ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-gray-100 dark:bg-[#111111] text-gray-800 dark:text-gray-400'}`}>{func.isActive ? 'Активна' : 'Неактивна'}</span>
                            </div>
                            <div className="flex justify-center items-center">
                              <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatPrice(func.priceRub)}</span>
                            </div>
                            <div className="flex justify-end items-center">
                              {func.previewMedia ? (
                                <div className="w-9 h-9 rounded-md overflow-hidden flex-shrink-0 bg-gray-100 dark:bg-[#111111] border border-gray-200 dark:border-[#333]">
                                  <img src={func.previewMedia.startsWith('http') ? func.previewMedia : getApiUrl(func.previewMedia)} alt="" className="w-full h-full object-cover" />
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))}
            {filteredTariffPackages.length === 0 && Object.keys(filteredAndGroupedFunctions).length === 0 && (
              <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-12 text-center">
                <p className="text-gray-500 dark:text-gray-400 text-lg">Ничего не найдено</p>
              </div>
            )}
          </div>
        ) : selectedCategory === 'tariffs' ? (
          <div className="space-y-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">Тарифы</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
                {tariffPackages.map((pkg) => (
                  <motion.div
                    key={pkg.id}
                    onClick={() => setEditingTariff(pkg)}
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.2 }}
                    className="cursor-pointer"
                  >
                    <AdminTariffCard pkg={pkg} onEdit={() => setEditingTariff(pkg)} />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        ) : selectedCategory === 'all' ? (
          <div className="space-y-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">Тарифы</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
                {tariffPackages.map((pkg) => (
                  <motion.div
                    key={pkg.id}
                    onClick={() => setEditingTariff(pkg)}
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.2 }}
                    className="cursor-pointer"
                  >
                    <AdminTariffCard pkg={pkg} onEdit={() => setEditingTariff(pkg)} />
                  </motion.div>
                ))}
              </div>
            </div>
            {Object.entries(filteredAndGroupedFunctions).map(([category, categoryFunctions]) => (
              <div key={category} className="mb-6">
                <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                  {getSectionLabel(category, selectedCategory)}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
                  {categoryFunctions.map((func) => {
                    const isSelected = selectedFunctions.has(func.id);
                    return (
                      <motion.div
                        key={func.id}
                        onClick={() => handleCardClick(func)}
                        animate={{ scale: isSelected ? 0.98 : 1 }}
                        transition={{ duration: 0.2 }}
                        whileHover={!isEditMode ? { scale: 1.02, transition: { duration: 0.2 } } : {}}
                        className="cursor-pointer h-full"
                      >
                        <Card className={`p-4 transition-colors h-full min-h-[160px] flex flex-col relative overflow-hidden ${
                          isSelected ? 'ring-2 ring-blue-500 dark:ring-blue-400' : !isEditMode ? 'hover:bg-gray-50 dark:hover:bg-[#1F1F1F] hover:shadow-md dark:hover:border-[#3A3A3A] dark:hover:shadow-lg' : ''
                        }`}>
                          <div className="absolute bottom-0 left-0 w-32 h-32 pointer-events-none" style={{ background: func.isActive ? 'radial-gradient(circle at bottom left, rgba(34, 197, 94, 0.12) 0%, transparent 75%)' : 'radial-gradient(circle at bottom left, rgba(107, 114, 128, 0.12) 0%, transparent 75%)', zIndex: 0 }} />
                          <div className="flex items-start justify-between mb-2 flex-shrink-0 relative z-10">
                            <AnimatePresence>
                              {isEditMode && (
                                <motion.label initial={{ opacity: 0, x: -20, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -20, scale: 0.9 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="relative inline-flex items-center cursor-pointer mr-2 flex-shrink-0" onClick={(e) => { e.stopPropagation(); handleToggleSelect(func.id); }}>
                                  <input type="checkbox" checked={isSelected} onChange={() => {}} className="sr-only" />
                                  <motion.div className={`w-5 h-5 border-2 rounded flex items-center justify-center transition-all ${isSelected ? 'bg-blue-600 dark:bg-blue-500 border-blue-600 dark:border-blue-500' : 'bg-white dark:bg-[#0A0A0A] border-gray-300 dark:border-[#3A3A3A]'}`} style={{ borderRadius: '6px' }}>
                                    {isSelected && <motion.svg initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ strokeWidth: 3 }}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></motion.svg>}
                                  </motion.div>
                                </motion.label>
                              )}
                            </AnimatePresence>
                            <div className="flex-1 min-w-0 min-h-0 overflow-hidden relative z-10">
                              <h3 className="font-semibold text-gray-900 dark:text-white text-sm truncate mb-1">{highlightMatches(func.title, searchQuery)}</h3>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-3" style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{highlightMatches(func.shortDescription || func.fullDescription || '', searchQuery)}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 items-center gap-2 mt-auto pt-3 flex-shrink-0 relative z-10 min-h-[2rem]">
                            <div className="flex justify-start items-center">
                              <span className={`px-2 py-0.5 rounded text-xs ${func.isActive ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-gray-100 dark:bg-[#111111] text-gray-800 dark:text-gray-400'}`}>{func.isActive ? 'Активна' : 'Неактивна'}</span>
                            </div>
                            <div className="flex justify-center items-center">
                              <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatPrice(func.priceRub)}</span>
                            </div>
                            <div className="flex justify-end items-center">
                              {func.previewMedia ? (
                                <div className="w-9 h-9 rounded-md overflow-hidden flex-shrink-0 bg-gray-100 dark:bg-[#111111] border border-gray-200 dark:border-[#333]">
                                  <img src={func.previewMedia.startsWith('http') ? func.previewMedia : getApiUrl(func.previewMedia)} alt="" className="w-full h-full object-cover" />
                                </div>
                              ) : null}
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
        ) : Object.keys(filteredAndGroupedFunctions).length === 0 ? (
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-lg">Функции не найдены</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(filteredAndGroupedFunctions).map(([category, categoryFunctions]) => (
              <div key={category}>
                <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
                  {getSectionLabel(category, selectedCategory)}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 items-stretch">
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
                        <Card className={`p-4 transition-colors h-full min-h-[160px] flex flex-col relative overflow-hidden ${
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
                            <div className="flex-1 min-w-0 min-h-0 overflow-hidden relative z-10">
                              <h3 className="font-semibold text-gray-900 dark:text-white text-sm truncate mb-1">
                                {highlightMatches(func.title, searchQuery)}
                              </h3>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-3" style={{
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}>
                                {highlightMatches(func.shortDescription || func.fullDescription || '', searchQuery)}
                              </p>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-3 items-center gap-2 mt-auto pt-3 flex-shrink-0 relative z-10 min-h-[2rem]">
                            <div className="flex justify-start items-center">
                              <span className={`px-2 py-0.5 rounded text-xs ${func.isActive ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' : 'bg-gray-100 dark:bg-[#111111] text-gray-800 dark:text-gray-400'}`}>
                                {func.isActive ? 'Активна' : 'Неактивна'}
                              </span>
                            </div>
                            <div className="flex justify-center items-center">
                              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                {formatPrice(func.priceRub)}
                              </span>
                            </div>
                            <div className="flex justify-end items-center">
                              {func.previewMedia ? (
                                <div className="w-9 h-9 rounded-md overflow-hidden flex-shrink-0 bg-gray-100 dark:bg-[#111111] border border-gray-200 dark:border-[#333]">
                                  <img src={func.previewMedia.startsWith('http') ? func.previewMedia : getApiUrl(func.previewMedia)} alt="" className="w-full h-full object-cover" />
                                </div>
                              ) : null}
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

        {/* Модальное окно подтверждения удаления */}
        <AnimatePresence>
          {isDeleteModalOpen && (
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4"
              style={{ zIndex: 99999999 }}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setIsDeleteModalOpen(false);
                }
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="modal-panel bg-white dark:bg-[#1A1A1A] border border-gray-200 dark:border-gray-700 rounded-[2rem] p-6 max-w-md w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 text-left">
                  Подтверждение удаления
                </h3>
                <p className="text-gray-700 dark:text-gray-300 mb-6 text-left">
                  Удалить {selectedFunctions.size} функцию(ий)?
                </p>
                <div className="flex gap-3 w-full">
                      <button
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="flex-1 px-5 py-2.5 border border-gray-300 dark:border-gray-400 rounded-lg text-gray-900 dark:text-white bg-gray-100 dark:bg-[#2A2A2A] hover:bg-gray-200 dark:hover:bg-[#333] transition-colors font-medium"
                      >
                    Отмена
                      </button>
                      <button
                    onClick={confirmDelete}
                    className="flex-1 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                      >
                    OK
                      </button>
                    </div>
              </motion.div>
        </div>
          )}
        </AnimatePresence>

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
              <div className="flex-1 overflow-y-auto p-6 space-y-5 hide-scrollbar" style={{
                padding: 'calc(1.5rem + 2px)',
              }}>
                <style>{`
                  .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                  }
                `}</style>
                {/* Блок как в тарифах: название, описание, полное описание и цена в одном блоке с разделителями (отступы внутрь) */}
                <div className="border border-gray-300 dark:border-[#333] overflow-hidden bg-white dark:bg-[#111111]">
                  <div className="mx-3 border-b border-gray-200 dark:border-[#222]">
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Название"
                      className="w-full px-4 py-2.5 border-0 rounded-none bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none focus:outline-none focus:ring-0 focus:bg-white dark:focus:bg-[#111111] transition-colors hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                    />
                  </div>
                  <div className="mx-3 border-b border-gray-200 dark:border-[#222]">
                    <input
                      type="text"
                      value={formData.shortDescription}
                      onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                      placeholder="Краткое описание"
                      className="w-full px-4 py-2.5 border-0 rounded-none bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none focus:outline-none focus:ring-0 focus:bg-white dark:focus:bg-[#111111] transition-colors hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                    />
                  </div>
                  <div className="mx-3 border-b border-gray-200 dark:border-[#222]">
                    <textarea
                      value={formData.fullDescription}
                      onChange={(e) => setFormData({ ...formData, fullDescription: e.target.value })}
                      rows={3}
                      placeholder="Полное описание"
                      className="w-full px-4 py-2.5 border-0 rounded-none bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none focus:outline-none focus:ring-0 focus:bg-white dark:focus:bg-[#111111] transition-colors resize-none hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                    />
                  </div>
                  <div className="mx-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.priceRub != null ? formatPrice(Number(formData.priceRub)) : ''}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '');
                        const priceRub = digits === '' ? undefined : Number(digits);
                        setFormData({ ...formData, priceRub });
                      }}
                      placeholder="0 ₽"
                      className="w-full px-4 py-2.5 border-0 rounded-none bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none focus:outline-none focus:ring-0 focus:bg-white dark:focus:bg-[#111111] transition-colors hover:bg-gray-50 dark:hover:bg-[#1A1A1A]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">
                    Превью (фото, видео, GIF)
                  </label>
                  {previewUploadError && (
                    <p className="text-sm text-red-600 dark:text-red-400 mb-2">{previewUploadError}</p>
                  )}
                  {previewUrl ? (
                    <div className="relative mb-3">
                      <div className="relative rounded-lg overflow-hidden border border-gray-400 dark:border-[#333] bg-white dark:bg-[#111111]">
                        {previewUploading && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
                            <span className="text-white text-sm">Загрузка…</span>
                          </div>
                        )}
                        {previewLoadError ? (
                          <div className="w-full h-48 flex flex-col items-center justify-center gap-2 bg-gray-100 dark:bg-[#1A1A1A] text-red-600 dark:text-red-400">
                            <span className="text-sm font-medium">Ошибка 404</span>
                            <span className="text-xs">Файл не найден. Удалите и загрузите фото заново.</span>
                          </div>
                        ) : previewType === 'video' ? (
                          <video
                            src={previewUrl}
                            className="w-full h-48 object-cover"
                            controls
                            loop
                            muted
                            onError={handlePreviewMediaError}
                          />
                        ) : (
                          <img
                            src={previewUrl}
                            alt="Preview"
                            className="w-full h-48 object-cover"
                            onError={handlePreviewMediaError}
                          />
                        )}
                        <button
                          type="button"
                          onClick={handleRemoveMedia}
                          disabled={previewUploading}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    Поддерживаются: JPEG, PNG, GIF, WebP (изображения), MP4, WebM (видео)
                  </p>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm"
                      onChange={handleFileChange}
                      disabled={previewUploading}
                      className="flex-1 min-w-0 px-4 py-2.5 border border-gray-400 dark:border-[#333] rounded-lg bg-white dark:bg-[#111111] text-gray-900 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-gray-200 dark:file:bg-[#1E1E1E] file:text-gray-800 dark:file:text-gray-200 file:border file:border-gray-400 dark:file:border-[#333] hover:file:bg-gray-300 dark:hover:file:bg-[#282828] cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-[#444] transition-all disabled:opacity-50"
                    />
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">или по ссылке:</p>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={mediaLinkInput}
                      onChange={(e) => setMediaLinkInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleApplyMediaLink())}
                      placeholder="https://…"
                      className="flex-1 min-w-0 px-4 py-2.5 border border-gray-400 dark:border-[#333] rounded-lg bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-gray-500 dark:focus:ring-gray-400"
                    />
                    <button
                      type="button"
                      onClick={handleApplyMediaLink}
                      className="px-4 py-2.5 rounded-lg bg-gray-200 dark:bg-[#252525] text-gray-900 dark:text-white font-medium hover:bg-gray-300 dark:hover:bg-[#333] transition-colors whitespace-nowrap"
                    >
                      Применить
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2.5 text-gray-900 dark:text-white">Категория</label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as FunctionCategory })
                    }
                    className="w-full px-4 py-2.5 border border-gray-400 dark:border-[#333] rounded-lg bg-white dark:bg-[#111111] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-[#444] transition-all cursor-pointer"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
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
                <div className="relative z-10 flex flex-col gap-3">
                  {saveError && (
                    <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-red-700 dark:text-red-300 text-sm">
                      {saveError}
                    </div>
                  )}
                  <div className="flex gap-3 w-full">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="flex-1 px-5 py-2.5 border border-gray-400 dark:border-gray-400 rounded-lg text-gray-900 dark:text-white bg-gray-100 dark:bg-[#2A2A2A] hover:bg-gray-200 dark:hover:bg-[#333] font-medium transition-colors"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 px-5 py-2.5 bg-gray-900 dark:bg-gray-400 text-white dark:text-black rounded-lg font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    {isSaving ? 'Сохранение…' : 'Сохранить'}
                  </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {editingTariff && (
          <TariffEditModal
            pkg={editingTariff}
            onClose={() => setEditingTariff(null)}
            onSave={async (id, data) => {
              if (id === 'new') {
                await createTariff({
                  name: data.name ?? '',
                  description: data.description ?? '',
                  price: data.price ?? 0,
                  items: data.items ?? [],
                  gradient: (data.gradient && data.gradient.length >= 3 ? data.gradient : ['#475569', '#64748b', '#94a3b8']) as [string, string, string],
                  glowColor: data.glowColor ?? '',
                  accentColor: data.accentColor ?? '',
                  backgroundImage: data.backgroundImage,
                });
              } else {
                await updateTariff(id, data);
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

