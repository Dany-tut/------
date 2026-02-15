import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TariffPackage, TariffPackageItem } from '@/data/tariffs';
import { formatPrice, formatPriceThousands } from '@/utils/pricing';

interface TariffEditModalProps {
  pkg: TariffPackage;
  onClose: () => void;
  onSave: (id: string, data: Partial<TariffPackage>) => Promise<void>;
}

const SECTION_GAP = 'space-y-5';
const FIELD_GAP = 'space-y-5';

export function TariffEditModal({ pkg, onClose, onSave }: TariffEditModalProps) {
  const [name, setName] = useState(pkg.name);
  const [description, setDescription] = useState(pkg.description);
  const [price, setPrice] = useState(pkg.price);
  const [items, setItems] = useState<TariffPackageItem[]>([]);
  const [gradient, setGradient] = useState<string[]>(pkg.gradient);
  const [glowColor, setGlowColor] = useState(pkg.glowColor);
  const [accentColor, setAccentColor] = useState(pkg.accentColor);
  const [backgroundImage, setBackgroundImage] = useState(pkg.backgroundImage ?? '');
  const [isActive, setIsActive] = useState(pkg.isActive !== false);
  const [saving, setSaving] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [stylingOpen, setStylingOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    return () => {
      if (backgroundImage && backgroundImage.startsWith('blob:')) {
        URL.revokeObjectURL(backgroundImage);
      }
    };
  }, [backgroundImage]);

  useEffect(() => {
    setName(pkg.name);
    setDescription(pkg.description);
    setPrice(pkg.price);
    const mapped = pkg.items.map((i, idx) => {
      const it = i as TariffPackageItem & { name?: string };
      return {
        id: typeof it.id === 'number' ? it.id : idx + 1,
        title: String(it.title ?? it.name ?? ''),
        price: typeof it.price === 'number' ? it.price : undefined,
      };
    });
    setItems(mapped);
    setGradient([...pkg.gradient]);
    setGlowColor(pkg.glowColor);
    setAccentColor(pkg.accentColor);
    setBackgroundImage(pkg.backgroundImage ?? '');
    setIsActive(pkg.isActive !== false);
  }, [pkg]);

  const updateItem = (index: number, field: 'title' | 'price', value: string | number) => {
    setItems((prev) => {
      const next = [...prev];
      if (field === 'title') next[index] = { ...next[index], title: String(value) };
      else next[index] = { ...next[index], price: value === '' ? undefined : Number(value) };
      return next;
    });
  };

  const handleItemPriceInput = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    updateItem(index, 'price', digits === '' ? '' : Number(digits));
  };

  const addItem = () => {
    setItems((prev) => [...prev, { id: Math.max(0, ...prev.map((i) => i.id)) + 1, title: '', price: undefined }]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setBackgroundImage(url);
    }
    e.target.value = '';
  };

  const handleRemoveBackground = () => {
    if (backgroundImage && backgroundImage.startsWith('blob:')) {
      URL.revokeObjectURL(backgroundImage);
    }
    setBackgroundImage('');
  };

  const handlePriceInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    setPrice(digits === '' ? 0 : Number(digits));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Ключи совпадают с API и TariffPackage: name, description, price — не менять порядок/имена
      await onSave(pkg.id, {
        name,
        description,
        price: price || 0,
        items,
        gradient: gradient.length >= 3 ? [gradient[0], gradient[1], gradient[2]] : pkg.gradient,
        glowColor: glowColor || pkg.glowColor,
        accentColor: accentColor || pkg.accentColor,
        backgroundImage: backgroundImage.startsWith('blob:') ? undefined : (backgroundImage || ''),
        isActive,
      });
      onClose();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Ошибка сохранения тарифа';
      alert(message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-4 py-2.5 border rounded-lg bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-0 transition-all border-gray-400 dark:border-[#333333] focus:ring-gray-500 dark:focus:ring-gray-400 focus:border-gray-500 dark:focus:border-[#444444]';
  const inputInBlockClass =
    'w-full px-4 py-2.5 border-0 rounded-none bg-white dark:bg-[#111111] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none ring-0 focus:outline-none focus:ring-0 focus:border-0 focus:bg-white dark:focus:bg-[#111111] transition-colors hover:bg-gray-50 dark:hover:bg-[#1A1A1A]';

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-[99999999]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="modal-panel bg-white dark:bg-[#0A0A0A] max-w-2xl w-full max-h-[90vh] flex flex-col border border-gray-200 dark:border-[#1A1A1A] rounded-[2rem]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-200 dark:border-[#1A1A1A]">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{pkg.id === 'new' ? 'Создать тариф' : 'Редактировать тариф'}</h2>
        </div>
        <div className={`flex-1 overflow-y-auto p-6 hide-scrollbar ${SECTION_GAP}`}>
          {/* Базовый блок: поля жёстко привязаны к ключам name, description, price (API и клиент) */}
          <div className="border border-gray-300 dark:border-[#333] overflow-hidden bg-white dark:bg-[#111111]">
            <div className="mx-3 border-b border-gray-200 dark:border-[#222]">
              <label htmlFor="tariff-field-name" className="block text-xs font-medium text-gray-500 dark:text-gray-400 pt-2 pb-0.5">
                Название
              </label>
              <input
                id="tariff-field-name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Название тарифа"
                className={inputInBlockClass}
                aria-label="Название тарифа"
              />
            </div>
            <div className="mx-3 border-b border-gray-200 dark:border-[#222]">
              <label htmlFor="tariff-field-description" className="block text-xs font-medium text-gray-500 dark:text-gray-400 pt-2 pb-0.5">
                Описание
              </label>
              <input
                id="tariff-field-description"
                name="description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Что входит в тариф"
                className={inputInBlockClass}
                aria-label="Описание тарифа"
              />
            </div>
            <div className="mx-3">
              <label htmlFor="tariff-field-price" className="block text-xs font-medium text-gray-500 dark:text-gray-400 pt-2 pb-0.5">
                Цена (руб.)
              </label>
              <input
                id="tariff-field-price"
                name="price"
                type="text"
                inputMode="numeric"
                value={price ? formatPrice(price) : ''}
                onChange={handlePriceInput}
                placeholder="0"
                className={inputInBlockClass}
                aria-label="Цена в рублях"
              />
            </div>
            <div className="mx-3 pt-3 pb-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="tariff-isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-gray-400 dark:border-gray-500 text-green-600 focus:ring-green-500"
              />
              <label htmlFor="tariff-isActive" className="text-sm text-gray-700 dark:text-gray-300">
                Активен — показывать тариф на клиенте
              </label>
            </div>
          </div>

          {/* Кнопка: Пункты тарифа */}
          <div className="rounded-lg overflow-hidden border-2 border-gray-200 dark:border-[#333] bg-gray-100 dark:bg-[#1E1E1E] shadow-sm">
            <button
              type="button"
              onClick={() => setItemsOpen((o) => !o)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left bg-gray-100 dark:bg-[#1E1E1E] hover:bg-gray-200 dark:hover:bg-[#282828] transition-colors text-gray-900 dark:text-white font-semibold"
            >
              <span>Пункты тарифа ({items.length})</span>
              <svg
                className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform duration-200 ease-out ${itemsOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <AnimatePresence initial={false}>
              {itemsOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-1 border-t border-gray-200 dark:border-[#1A1A1A]">
                    <div className="space-y-3 max-h-52 overflow-y-auto pr-1 hide-scrollbar">
                      <div className="flex gap-3 items-center text-xs text-gray-500 dark:text-gray-400 pb-1">
                        <span className="flex-1 min-w-0">Название пункта</span>
                        <span className="w-10 flex-shrink-0" aria-hidden />
                      </div>
                      {items.map((item, index) => (
                        <div key={`${pkg.id}-${index}-${item.id}`} className="flex gap-3 items-center">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateItem(index, 'title', e.target.value)}
                            placeholder="Название пункта"
                            className={`${inputClass} flex-1 min-w-0`}
                            aria-label="Название пункта"
                          />
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex-shrink-0"
                            aria-label="Удалить"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="pt-3 mt-1 border-t border-gray-200 dark:border-[#1A1A1A]">
                      <button type="button" onClick={addItem} className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium">
                        + Добавить пункт
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Кнопка: Оформление */}
          <div className="rounded-lg overflow-hidden border-2 border-gray-200 dark:border-[#333] bg-gray-100 dark:bg-[#1E1E1E] shadow-sm">
            <button
              type="button"
              onClick={() => setStylingOpen((o) => !o)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left bg-gray-100 dark:bg-[#1E1E1E] hover:bg-gray-200 dark:hover:bg-[#282828] transition-colors text-gray-900 dark:text-white font-semibold"
            >
              <span>Оформление</span>
              <svg
                className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform duration-200 ease-out ${stylingOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <AnimatePresence initial={false}>
              {stylingOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <div className={`px-4 pb-4 pt-1 border-t border-gray-200 dark:border-[#1A1A1A] ${FIELD_GAP}`}>
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">Фото на фон карточки</label>
                {backgroundImage ? (
                  <div className="space-y-2">
                    <div className="relative rounded-lg overflow-hidden border border-gray-400 dark:border-[#333333] aspect-video max-h-40 bg-gray-100 dark:bg-[#111111]">
                      <img src={backgroundImage} alt="Фон" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={handleRemoveBackground}
                        className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                      >
                        Удалить
                      </button>
                    </div>
                    <input
                      type="text"
                      value={backgroundImage.startsWith('blob:') ? '' : backgroundImage}
                      onChange={(e) => setBackgroundImage(e.target.value)}
                      placeholder="или вставьте URL картинки"
                      className={inputClass}
                    />
                  </div>
                ) : null}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {!backgroundImage && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-4 py-3 border border-dashed border-gray-400 dark:border-[#444444] rounded-lg bg-gray-50 dark:bg-[#111111] text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-[#1A1A1A] hover:border-gray-500 dark:hover:border-[#555555] transition-colors text-sm font-medium"
                  >
                    Выберите изображение для фона
                  </button>
                )}
                {backgroundImage && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Заменить изображение
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">Градиент 1</label>
                  <input type="text" value={gradient[0] || ''} onChange={(e) => setGradient((g) => [e.target.value, g[1], g[2]])} className={inputClass} placeholder="#hex" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">Градиент 2</label>
                  <input type="text" value={gradient[1] || ''} onChange={(e) => setGradient((g) => [g[0], e.target.value, g[2]])} className={inputClass} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">Градиент 3</label>
                  <input type="text" value={gradient[2] || ''} onChange={(e) => setGradient((g) => [g[0], g[1], e.target.value])} className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">Цвет свечения (glowColor)</label>
                  <input type="text" value={glowColor} onChange={(e) => setGlowColor(e.target.value)} className={inputClass} placeholder="rgba(...)" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">Акцентный цвет (accentColor)</label>
                  <input type="text" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className={inputClass} placeholder="#hex" />
                </div>
              </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="p-6 pt-5 border-t border-gray-200 dark:border-[#1A1A1A] flex gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-5 py-2.5 border border-gray-400 dark:border-gray-400 rounded-lg text-gray-900 dark:text-white bg-gray-100 dark:bg-[#2A2A2A] hover:bg-gray-200 dark:hover:bg-[#333] font-medium transition-colors"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-5 py-2.5 bg-gray-900 dark:bg-gray-400 text-white dark:text-black rounded-lg font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {saving ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
