import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAdminStore } from '@/store/useAdminStore';
import { formatPrice } from '@/utils/pricing';
import { AdminTabs } from '@/components/admin/AdminTabs';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { calculateQuote, type QuoteCalculatorParams, type ComplexityLevel } from '@/utils/quoteCalculator';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { Skeleton, SkeletonCard } from '@/components/Skeleton';
import { playAddSound, playRemoveSound, playTrashSound } from '@/utils/sounds';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProjectRequest, CostCalculation, ProjectStatus } from '@/types';

export function AdminQuoteEdit() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { projects, loadProjects, functions, loadFunctions, updateProjectStatus } = useAdminStore();
  const saveButtonEffect = useHoverRadialEffect();
  const sendButtonEffect = useHoverRadialEffect();

  const [project, setProject] = useState<ProjectRequest | null>(null);
  
  // Параметры калькулятора
  const [calculatorParams, setCalculatorParams] = useState<QuoteCalculatorParams>({
    buildingCount: 1,
    courtyardComplexity: 'Просто',
    environmentComplexity: 'Просто',
    facadeComplexity: 'Просто',
    territoryArea: { min: 1, max: 3 },
    projectDuration: 90,
    baseCost: 0,
  });

  const [costCalculation, setCostCalculation] = useState<CostCalculation>({
    productCost: 0,
    overheadPercent: 20,
    overheadAmount: 0,
    profitPercent: 30,
    profitAmount: 0,
    finalPrice: 0,
    marginPercent: 0,
  });

  const [hoveredDeleteId, setHoveredDeleteId] = useState<string | null>(null);
  const [qtyDirections, setQtyDirections] = useState<Record<string, 'up' | 'down'>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const isLoadingRef = useRef(false);
  const skeletonTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadProjects();
    loadFunctions();
  }, [loadProjects, loadFunctions]);

  useEffect(() => {
    if (token && token !== 'new') {
      const loadProjectData = async () => {
        // Сбрасываем состояние скелетона
        setShowSkeleton(false);
        
        // Очищаем предыдущий таймаут, если есть
        if (skeletonTimeoutRef.current) {
          clearTimeout(skeletonTimeoutRef.current);
          skeletonTimeoutRef.current = null;
        }
        
        isLoadingRef.current = true;
        setIsLoading(true);
        
        // Задержка перед показом скелетона (500ms) - чтобы не мешал при быстрой навигации
        skeletonTimeoutRef.current = setTimeout(() => {
          // Показываем скелетон только если все еще загружается
          if (isLoadingRef.current) {
            setShowSkeleton(true);
          }
        }, 500);
        
        try {
          const adminToken = localStorage.getItem('admin_token');
          const response = await fetch(`/api/admin/projects/${token}`, {
            headers: {
              'Authorization': `Bearer ${adminToken}`,
            },
          });
          
          if (response.ok) {
            const loadedProject = await response.json();
            setProject(loadedProject);
            
            // Устанавливаем базовую стоимость
            const baseCost = loadedProject.pricing.subtotal || 0;
            
            // Если есть сохраненные параметры калькулятора, загружаем их
            if (loadedProject.calculatorParams) {
              const params = { ...loadedProject.calculatorParams, baseCost };
              setCalculatorParams(params);
              recalculateCosts(params);
            } else {
              const params = { ...calculatorParams, baseCost };
              setCalculatorParams(params);
              recalculateCosts(params);
            }
          }
        } catch (error) {
          console.error('Ошибка загрузки проекта:', error);
        } finally {
          isLoadingRef.current = false;
          setIsLoading(false);
          if (skeletonTimeoutRef.current) {
            clearTimeout(skeletonTimeoutRef.current);
            skeletonTimeoutRef.current = null;
          }
          setShowSkeleton(false);
        }
      };
      loadProjectData();
    }
  }, [token]);

  const recalculateCosts = (params: QuoteCalculatorParams) => {
    const quoteResult = calculateQuote(params);
    
    // Обновляем costCalculation на основе результатов калькулятора
    const overheadAmount = quoteResult.developmentCost * 0.2;
    const profitAmount = (quoteResult.developmentCost + overheadAmount) * 0.3;
    const finalPrice = quoteResult.developmentCost + overheadAmount + profitAmount;
    const marginPercent = finalPrice > 0 ? (profitAmount / finalPrice) * 100 : 0;

    setCostCalculation({
      productCost: quoteResult.developmentCost,
      overheadPercent: 20,
      overheadAmount,
      profitPercent: 30,
      profitAmount,
      finalPrice,
      marginPercent,
    });
  };

  const handleParamChange = (key: keyof QuoteCalculatorParams, value: any) => {
    const newParams = { ...calculatorParams, [key]: value };
    setCalculatorParams(newParams);
    recalculateCosts(newParams);
  };

  const handleUpdateQty = async (functionId: string, newQty: number) => {
    if (!project || !token || !project.selectedFunctions) return;
    
    const validQty = Math.max(1, Math.min(10, newQty));
    
    // Обновляем количество в локальном состоянии
    const updatedFunctions = project.selectedFunctions.map(sf =>
      sf.functionId === functionId ? { ...sf, qty: validQty } : sf
    );
    
    const updatedProject = {
      ...project,
      selectedFunctions: updatedFunctions,
      pricing: {
        ...project.pricing,
        subtotal: updatedFunctions.reduce((sum, sf) => {
          const func = functions.find(f => f.id === sf.functionId);
          return sum + (func ? func.priceRub * sf.qty : 0);
        }, 0),
      },
    };
    
    // Пересчитываем pricing
    updatedProject.pricing.total = updatedProject.pricing.subtotal;
    
    setProject(updatedProject);
    
    // Обновляем базовую стоимость в калькуляторе
    const newBaseCost = updatedProject.pricing.subtotal;
    const newParams = { ...calculatorParams, baseCost: newBaseCost };
    setCalculatorParams(newParams);
    recalculateCosts(newParams);
    
    // Сохраняем на сервере
    try {
      const adminToken = localStorage.getItem('admin_token');
      await fetch(`/api/admin/projects/${token}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(updatedProject),
      });
    } catch (error) {
      console.error('Ошибка обновления количества:', error);
    }
  };

  const handleRemoveFunction = async (functionId: string) => {
    if (!project || !token) return;
    
    playTrashSound();
    setHoveredDeleteId(null);
    
    if (!confirm('Удалить функцию из проекта?')) {
      return;
    }
    
    const updatedFunctions = (project?.selectedFunctions || []).filter(sf => sf.functionId !== functionId);
    
    const updatedProject = {
      ...project,
      selectedFunctions: updatedFunctions,
      pricing: {
        ...project.pricing,
        subtotal: updatedFunctions.reduce((sum, sf) => {
          const func = functions.find(f => f.id === sf.functionId);
          return sum + (func ? func.priceRub * sf.qty : 0);
        }, 0),
      },
    };
    
    updatedProject.pricing.total = updatedProject.pricing.subtotal;
    
    setProject(updatedProject);
    
    // Обновляем базовую стоимость в калькуляторе
    const newBaseCost = updatedProject.pricing.subtotal;
    const newParams = { ...calculatorParams, baseCost: newBaseCost };
    setCalculatorParams(newParams);
    recalculateCosts(newParams);
    
    // Сохраняем на сервере
    try {
      const adminToken = localStorage.getItem('admin_token');
      await fetch(`/api/admin/projects/${token}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(updatedProject),
      });
    } catch (error) {
      console.error('Ошибка удаления функции:', error);
    }
  };

  const handleSave = async () => {
    if (!project || !token) return;
    
    try {
      const adminToken = localStorage.getItem('admin_token');
      const response = await fetch(`/api/admin/projects/${token}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          ...project,
          status: 'quote',
          costCalculation,
          calculatorParams, // Сохраняем параметры калькулятора
        }),
      });

      if (response.ok) {
        alert('КП сохранено');
        navigate('/admin/quotes');
      }
    } catch (error) {
      console.error('Ошибка сохранения КП:', error);
      alert('Ошибка сохранения');
    }
  };

  const handleSend = async () => {
    if (!project || !token) return;
    
    try {
      await handleSave();
      const quoteLink = `${window.location.origin}/quote/${token}/view`;
      navigator.clipboard.writeText(quoteLink);
      alert(`КП отправлено! Ссылка скопирована: ${quoteLink}`);
      navigate('/admin/quotes');
    } catch (error) {
      console.error('Ошибка отправки КП:', error);
      alert('Ошибка отправки');
    }
  };

  const handleStatusChange = async (status: ProjectStatus) => {
    if (!project || !token) return;
    try {
      await updateProjectStatus(token, status);
      setProject({ ...project, status });
    } catch (error) {
      console.error('Ошибка изменения статуса:', error);
      alert('Ошибка изменения статуса');
    }
  };

  const handleCopyLink = () => {
    if (!token) return;
    const quoteLink = `${window.location.origin}/quote/${token}/view`;
    navigator.clipboard.writeText(quoteLink);
    alert('Ссылка скопирована в буфер обмена');
  };

  if ((isLoading || !project) && token !== 'new' && showSkeleton) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
        <AdminTabs />
        <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
          {/* Skeleton для заголовка */}
          <Skeleton variant="text" height="2rem" width="250px" className="mb-6" />
          
          {/* Skeleton для двухколоночного layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Левая колонка - калькулятор */}
            <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6">
              <Skeleton variant="text" height="1.5rem" width="200px" className="mb-4" />
              <div className="space-y-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i}>
                    <Skeleton variant="text" height="0.875rem" width="150px" className="mb-2" />
                    <Skeleton variant="rectangular" height="2.5rem" className="w-full rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
            
            {/* Правая колонка - функции */}
            <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6">
              <Skeleton variant="text" height="1.5rem" width="180px" className="mb-4" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (token === 'new') {
    const availableProjects = projects.filter(p => p.status === 'draft' || p.status === 'sent');
    
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
        <AdminTabs />
        <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
          <AdminPageHeader
            title="Создать КП"
            onBack={() => navigate('/admin/quotes')}
          />
          
          <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Выберите проект</h2>
            {availableProjects.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400">Нет доступных проектов</p>
            ) : (
              <div className="space-y-2">
                {availableProjects.map((p) => (
                  <button
                    key={p.token}
                    onClick={async () => {
                      // Меняем статус на 'quote' и переходим к редактированию
                      await updateProjectStatus(p.token, 'quote');
                      navigate(`/admin/quotes/${p.token}`);
                    }}
                    className="w-full text-left p-4 border border-gray-200 dark:border-[#1A1A1A] rounded-lg hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">{p.projectTitle || 'Без названия'}</h3>
                        <p className="text-sm text-gray-700 dark:text-gray-400">{p.company} • {formatPrice(p.pricing.total)}</p>
                      </div>
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const selectedFunctions = project?.selectedFunctions
    ?.map((sf) => {
      const func = functions.find((f) => f.id === sf.functionId);
      return func ? { ...func, qty: sf.qty } : null;
    })
    .filter((f): f is NonNullable<typeof f> => f !== null) || [];

  const complexityOptions: ComplexityLevel[] = ['Просто', 'Средне', 'Сложно', 'Очень сложно'];

  if (!project) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors">
      <AdminTabs />

      <div className="max-w-7xl mx-auto p-6" style={{ paddingTop: 'calc(1.5rem + 80px)' }}>
        <AdminPageHeader
          title="Редактирование КП"
          status={project.status}
          onStatusChange={handleStatusChange}
          onCopyLink={handleCopyLink}
          onBack={() => navigate('/admin/quotes')}
        />

        {/* Разделенный экран: калькулятор слева, информация справа */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Левая часть: Калькулятор */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-6">
              <h2 className="text-xl font-semibold mb-6 text-gray-900 dark:text-white">Калькулятор проекта</h2>
              
              <div className="space-y-6">
                {/* Количество зданий */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Количество зданий: {calculatorParams.buildingCount}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={calculatorParams.buildingCount}
                    onChange={(e) => handleParamChange('buildingCount', Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span>1</span>
                    <span>30</span>
                  </div>
                </div>

                {/* Внутренний двор */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Внутренний двор
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {complexityOptions.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleParamChange('courtyardComplexity', option)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          calculatorParams.courtyardComplexity === option
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Окружение */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Окружение
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {complexityOptions.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleParamChange('environmentComplexity', option)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          calculatorParams.environmentComplexity === option
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Фасады */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Фасады
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {complexityOptions.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleParamChange('facadeComplexity', option)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          calculatorParams.facadeComplexity === option
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-[#111111] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A]'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Площадь территории */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Площадь территории: {calculatorParams.territoryArea.min}-{calculatorParams.territoryArea.max} зданий
                  </label>
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="1"
                      max="30"
                      value={calculatorParams.territoryArea.min}
                      onChange={(e) => handleParamChange('territoryArea', {
                        ...calculatorParams.territoryArea,
                        min: Number(e.target.value),
                      })}
                      className="w-full"
                    />
                    <input
                      type="range"
                      min="1"
                      max="30"
                      value={calculatorParams.territoryArea.max}
                      onChange={(e) => handleParamChange('territoryArea', {
                        ...calculatorParams.territoryArea,
                        max: Number(e.target.value),
                      })}
                      className="w-full"
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span>1</span>
                    <span>30</span>
                  </div>
                </div>

                {/* Срок реализации проекта */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Срок реализации проекта (дней): {calculatorParams.projectDuration}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="365"
                    value={calculatorParams.projectDuration}
                    onChange={(e) => handleParamChange('projectDuration', Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span>1</span>
                    <span>365</span>
                  </div>
                </div>

                {/* Себестоимость разработки */}
                <div className="border-t border-gray-200 dark:border-[#1A1A1A] pt-6">
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-white">
                    Себестоимость разработки (руб.)
                  </label>
                  <div className="p-4 bg-gray-50 dark:bg-[#111111] rounded-lg">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {formatPrice(costCalculation.productCost)}
                    </p>
                  </div>
                </div>

                {/* Итоговая стоимость */}
                <div className="border-t border-gray-200 dark:border-[#1A1A1A] pt-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-700 dark:text-gray-400">Итоговая стоимость</span>
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">
                      {formatPrice(costCalculation.finalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-700 dark:text-gray-400">Маржинальность</span>
                    <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                      {costCalculation.marginPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Кнопки действий */}
            <div className="flex gap-4">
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
                className="flex-1 px-4 py-2 bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50 rounded-lg overflow-hidden"
                style={saveButtonEffect.getButtonStyle()}
              >
                <span className="relative z-10">Сохранить</span>
              </button>
              <button
                ref={sendButtonEffect.buttonRef}
                onClick={handleSend}
                onMouseEnter={(e) => sendButtonEffect.handleMouseEnter(e)}
                onMouseLeave={(e) => sendButtonEffect.handleMouseLeave(e)}
                onMouseMove={sendButtonEffect.handleMouseMove}
                onWheel={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="flex-1 px-4 py-2 bg-gray-900 dark:bg-gray-400 text-white shadow-lg dark:shadow-gray-600/50 rounded-lg overflow-hidden"
                style={sendButtonEffect.getButtonStyle()}
              >
                <span className="relative z-10">Отправить клиенту</span>
              </button>
            </div>
          </div>

          {/* Правая часть: Информация о проекте */}
          <div className="space-y-6">
            {/* Информация о проекте - компактная версия */}
            <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-4">
              <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">Информация о проекте</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-gray-700 dark:text-gray-400 mb-0.5">Название проекта</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{project.projectTitle || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-700 dark:text-gray-400 mb-0.5">Компания</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{project.company || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-700 dark:text-gray-400 mb-0.5">Клиент</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{project.clientName || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-700 dark:text-gray-400 mb-0.5">Email</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{project.email || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-700 dark:text-gray-400 mb-0.5">Город</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{project.city || '-'}</p>
                </div>
              </div>
            </div>

            {/* Выбранные функции - карточки в grid */}
            <div className="bg-white dark:bg-[#0A0A0A] rounded-lg shadow-sm border border-gray-200 dark:border-[#1A1A1A] p-4">
              <h2 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">Выбранный функционал</h2>
              
              {/* Группировка по категориям */}
              {(() => {
                const CATEGORY_LABELS: Record<string, string> = {
                  base: 'Базовый функционал',
                  interface: 'Интерфейс',
                  interiors: 'Интерьеры',
                  equipment: 'Оборудование',
                  addons: 'Допы',
                };

                const grouped = selectedFunctions.reduce((acc, func) => {
                  const category = func.category || 'base';
                  if (!acc[category]) {
                    acc[category] = [];
                  }
                  acc[category].push(func);
                  return acc;
                }, {} as Record<string, typeof selectedFunctions>);

                return (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {Object.entries(grouped).map(([category, categoryFunctions]) => (
                      <div key={category} className="space-y-2">
                        <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-400 uppercase tracking-wide">
                          {CATEGORY_LABELS[category] || category}
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {categoryFunctions.map((func) => (
                            <div
                              key={func.id}
                              className="flex flex-col p-2 border border-gray-200 dark:border-[#1A1A1A] rounded-lg hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] transition-colors relative"
                              style={{ borderRadius: '10px' }}
                            >
                              <div className="flex-1 min-w-0 mb-2 pr-6">
                                <p className="font-medium text-gray-900 dark:text-white text-xs truncate mb-0.5">{func.title}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-500 line-clamp-2">{func.shortDescription || func.fullDescription}</p>
                              </div>
                              
                              {/* Цена и количество внизу */}
                              <div className="flex items-center justify-between mt-auto">
                                <div className="text-xs font-semibold text-gray-900 dark:text-white">
                                  <AnimatedNumber value={formatPrice(func.priceRub * func.qty)} direction="up" />
                                </div>
                                
                                {/* Селектор количества */}
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setQtyDirections(prev => ({ ...prev, [func.id]: 'down' }));
                                      playRemoveSound();
                                      handleUpdateQty(func.id, func.qty - 1);
                                    }}
                                    disabled={func.qty <= 1}
                                    className={`w-6 h-6 flex items-center justify-center border border-gray-300 dark:border-[#3A3A3A] ${
                                      func.qty <= 1
                                        ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border-gray-200 dark:border-[#2A2A2A]'
                                        : 'bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#2A2A2A] dark:hover:border-[#3A3A3A]'
                                    }`}
                                    style={{ borderRadius: '6px' }}
                                  >
                                    <svg
                                      className="w-3 h-3"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                      style={{ strokeWidth: 2.5 }}
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M20 12H4"
                                      />
                                    </svg>
                                  </button>
                                  <span className="w-5 text-center">
                                    <AnimatedNumber 
                                      value={func.qty} 
                                      direction={qtyDirections[func.id] || 'up'} 
                                      className="text-gray-900 dark:text-white font-semibold text-xs"
                                    />
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (func.qty < 10) {
                                        setQtyDirections(prev => ({ ...prev, [func.id]: 'up' }));
                                        playAddSound();
                                        handleUpdateQty(func.id, func.qty + 1);
                                      }
                                    }}
                                    disabled={func.qty >= 10}
                                    className={`w-6 h-6 flex items-center justify-center border border-gray-300 dark:border-[#3A3A3A] ${
                                      func.qty >= 10
                                        ? 'bg-gray-100 dark:bg-[#1A1A1A] text-gray-300 dark:text-gray-600 cursor-not-allowed border-gray-200 dark:border-[#2A2A2A]'
                                        : 'bg-white dark:bg-[#1A1A1A] text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#2A2A2A] dark:hover:border-[#3A3A3A]'
                                    }`}
                                    style={{ borderRadius: '6px' }}
                                  >
                                    <svg
                                      className="w-3 h-3"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                      style={{ strokeWidth: 2.5 }}
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M12 4v16m8-8H4"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </div>

                              {/* Иконка удаления - в правом верхнем углу */}
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveFunction(func.id);
                                }}
                                onMouseEnter={() => setHoveredDeleteId(func.id)}
                                onMouseLeave={() => setHoveredDeleteId(null)}
                                className="absolute top-1 right-1 p-1 rounded-lg transition-colors"
                                title="Удалить"
                                style={{ width: '20px', height: '20px' }}
                              >
                                <AnimatePresence mode="wait">
                                  {hoveredDeleteId === func.id ? (
                                    <motion.div
                                      key="cross"
                                      initial={{ rotate: -90, opacity: 0 }}
                                      animate={{ rotate: 0, opacity: 1 }}
                                      exit={{ rotate: 90, opacity: 0 }}
                                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                                      style={{
                                        position: 'absolute',
                                        width: '18px',
                                        height: '18px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        top: '50%',
                                        left: '50%',
                                        transform: 'translate(-50%, -50%)',
                                      }}
                                    >
                                      <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        style={{
                                          strokeWidth: 2.5,
                                          color: '#dc2626',
                                        }}
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          d="M6 18L18 6M6 6l12 12"
                                        />
                                      </svg>
                                    </motion.div>
                                  ) : (
                                    <motion.div
                                      key="trash"
                                      initial={{ rotate: 90, opacity: 0 }}
                                      animate={{ rotate: 0, opacity: 1 }}
                                      exit={{ rotate: -90, opacity: 0 }}
                                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                                      style={{
                                        position: 'absolute',
                                        width: '18px',
                                        height: '18px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        top: '50%',
                                        left: '50%',
                                        transform: 'translate(-50%, -50%)',
                                      }}
                                    >
                                      <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        style={{
                                          strokeWidth: 2,
                                          color: '#f87171',
                                        }}
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                        />
                                      </svg>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </motion.button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
              
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-[#1A1A1A]">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-700 dark:text-gray-400">Базовая стоимость</span>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    <AnimatedNumber value={formatPrice(project.pricing.subtotal)} direction="up" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
