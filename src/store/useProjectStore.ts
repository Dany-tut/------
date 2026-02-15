import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ProjectRequest, FunctionItem, ProductDirection, SelectedFunction, PricingSettings } from '@/types';
import { calculatePricing } from '@/utils/pricing';
import { PRODUCT_DIRECTIONS, SEED_FUNCTIONS } from '@/data/seed';
import { TARIFF_PACKAGES } from '@/data/tariffs';

interface ProjectStore {
  // Текущий проект
  currentProject: ProjectRequest | null;
  
  // Данные каталога
  directions: ProductDirection[];
  functions: FunctionItem[];
  tariffPackages: import('@/data/tariffs').TariffPackage[];
  
  // Текущий шаг
  currentStep: number;
  
  // Позиции скролла для каждого шага
  scrollPositions: Record<number, number>;
  
  // Состояния UI для каждого шага (категории фильтров и т.д.)
  stepUIStates: Record<number, Record<string, any>>;
  
  // Инициализация
  initialize: (token: string) => Promise<void>;
  createNewProject: () => Promise<string>; // Создает новый проект и возвращает токен
  loadProject: (project: ProjectRequest) => void;
  /** Обновить функции с API (чтобы клиент видел изменения из админки) */
  loadFunctions: () => Promise<void>;
  /** Обновить тарифы с API (чтобы клиент видел изменения из админки) */
  loadTariffs: () => Promise<void>;
  /** Загрузить каталог (функции + тарифы) с API — единая точка обновления для клиента */
  refreshCatalog: () => Promise<void>;
  
  // Шаги
  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  
  // Сохранение и восстановление состояний UI для шагов
  saveStepUIState: (step: number, state: Record<string, any>) => void;
  getStepUIState: (step: number) => Record<string, any> | undefined;
  
  // Выбор направления
  selectDirection: (directionId: string) => void;
  
  // Обновление информации о проекте
  updateProjectInfo: (info: Partial<ProjectRequest>) => void;
  
  // Работа с функциями
  addFunction: (functionId: string) => void;
  addFunctionWithQty: (functionId: string, qty: number) => void;
  removeFunction: (functionId: string) => void;
  updateFunctionQty: (functionId: string, qty: number) => void;
  // Выбор тарифного пакета (взаимоисключающе с отдельными функциями)
  selectPackage: (packageId: string) => void;
  clearPackage: () => void;
  
  // Настройки цены
  updatePricingSettings: (settings: Partial<PricingSettings>) => void;
  recalculatePricing: () => void;
  
  // Прикрепления
  addFile: (file: ProjectRequest['attachments']['files'][0]) => void;
  removeFile: (fileId: string) => void;
  addLink: (link: string) => void;
  removeLink: (index: number) => void;
  
  // Отправка
  sendProject: () => Promise<void>;
  
  // Сохранение проекта
  saveProject: () => Promise<void>;
  
  // Сброс
  reset: () => void;
}

const STORAGE_KEY = 'project-store';

// Функция для сохранения проекта в API
async function saveProjectToAPI(project: ProjectRequest) {
  try {
    await fetch(`/api/projects/${project.token}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
  } catch (error) {
    console.error('Ошибка сохранения проекта:', error);
  }
}

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      currentProject: null,
      directions: [],
      functions: [],
      // Тарифы по умолчанию — статичный список; при успешном ответе API заменяются данными из админки
      tariffPackages: TARIFF_PACKAGES,
      currentStep: 1,
      scrollPositions: {},
      stepUIStates: {},

      initialize: async (token: string) => {
        try {
          const { currentProject: savedProject } = get();
          
          // Всегда загружаем направления, функции и тарифы (они могут обновиться)
          let directions: ProductDirection[] = [];
          let functions: FunctionItem[] = [];
          let tariffPackages = TARIFF_PACKAGES;
          
          try {
            // Пытаемся загрузить с API
            try {
              const [directionsRes, functionsRes, tariffsRes] = await Promise.all([
                fetch('/api/directions', { cache: 'no-store' }),
                fetch('/api/functions?isActive=true', { cache: 'no-store' }),
                fetch('/api/tariffs?isActive=true', { cache: 'no-store' }),
              ]);
              
              // Тарифы — всегда из API при успешном ответе (связка с админкой)
              if (tariffsRes?.ok) {
                try {
                  const fromApi = await tariffsRes.json();
                  if (Array.isArray(fromApi)) {
                    tariffPackages = fromApi.filter((p) => (p as { isActive?: boolean }).isActive !== false);
                  }
                } catch (_) {}
              }
              
              if (directionsRes.ok && functionsRes.ok) {
                directions = await directionsRes.json();
                const apiFunctions = (await functionsRes.json()) as FunctionItem[];
                // Только активные функции: в админке с галочкой «Активна» — показываем, без галочки — скрываем
                functions = apiFunctions.filter((f) => f.isActive !== false);
              } else {
                throw new Error('API недоступен');
              }
            } catch (e) {
              // Если API недоступен, используем моковые данные
              console.log('API недоступен, используем моковые данные');
              directions = PRODUCT_DIRECTIONS;
              functions = SEED_FUNCTIONS.map(f => ({
                ...f,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              })) as FunctionItem[];
            }
          } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            // В случае ошибки используем моковые данные
            directions = PRODUCT_DIRECTIONS;
            functions = SEED_FUNCTIONS.map(f => ({
              ...f,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            })) as FunctionItem[];
          }
          
          // Попытка загрузить существующий проект
          let project: ProjectRequest | null = null;
          try {
            const projectRes = await fetch(`/api/projects/${token}`);
            if (projectRes.ok) {
              project = await projectRes.json();
            }
          } catch (e) {
            // Проект не найден, создаем новый
          }
          
          // Если проект не найден, создаем новый локально
          // Проект будет создан в базе при первом сохранении через PUT /api/projects/:token
          if (!project) {
            project = {
              token,
              status: 'draft',
              clientName: '',
              company: '',
              city: '',
              phone: '',
              email: '',
              directionId: '',
              projectTitle: '',
              mainRequestText: '',
              selectedFunctions: [],
              pricing: {
                subtotal: 0,
                reserveEnabled: true,
                reservePercent: 10,
                discountPercent: 0,
                discountRub: 0,
                total: 0,
              },
              attachments: {
                files: [],
                links: [],
                history: [],
              },
            };
          }
          
          // Восстановление selectedPackageId для проектов, сохранённых до добавления поля
          if (!project.selectedPackageId && project.selectedFunctions?.length === 0 && project.pricing?.total) {
            const pkg = tariffPackages.find((p) => p.price === project!.pricing!.total);
            if (pkg) {
              project = { ...project, selectedPackageId: pkg.id };
            }
          }
          
          set({ currentProject: project, directions, functions, tariffPackages });
        } catch (error) {
          console.error('Ошибка инициализации:', error);
          // В случае ошибки используем моковые данные
          const directions = PRODUCT_DIRECTIONS;
          const functions = SEED_FUNCTIONS.map(f => ({
            ...f,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) as FunctionItem[];
          
          const newProject: ProjectRequest = {
            token,
            status: 'draft',
            clientName: '',
            company: '',
            city: '',
            phone: '',
            email: '',
            directionId: '',
            projectTitle: '',
            mainRequestText: '',
            selectedFunctions: [],
            pricing: {
              subtotal: 0,
              reserveEnabled: true,
              reservePercent: 10,
              discountPercent: 0,
              discountRub: 0,
              total: 0,
            },
            attachments: {
              files: [],
              links: [],
            },
          };
          
          set({ currentProject: newProject, directions, functions });
        }
      },

    loadProject: (project: ProjectRequest) => {
      set({ currentProject: project });
    },

    loadFunctions: async () => {
      try {
        const res = await fetch(`/api/functions?isActive=true&_t=${Date.now()}`, { cache: 'no-store', headers: { Pragma: 'no-cache' } });
        if (res.ok) {
          const apiFunctions = (await res.json()) as FunctionItem[];
          set({ functions: apiFunctions.filter((f) => f.isActive !== false) });
        }
      } catch (e) {
        if (import.meta.env.DEV) console.error('Ошибка загрузки функций:', e);
      }
    },

    loadTariffs: async () => {
      try {
        const res = await fetch(`/api/tariffs?isActive=true&_t=${Date.now()}`, { cache: 'no-store', headers: { Pragma: 'no-cache' } });
        if (res.ok) {
          const fromApi = await res.json();
          const filtered = Array.isArray(fromApi) ? fromApi.filter((p) => (p as { isActive?: boolean }).isActive !== false) : [];
          set({ tariffPackages: filtered });
        }
      } catch (e) {
        if (import.meta.env.DEV) console.error('Ошибка загрузки тарифов:', e);
      }
    },

    refreshCatalog: async () => {
      const ts = `?_t=${Date.now()}`;
      try {
        const [functionsRes, tariffsRes] = await Promise.all([
          fetch(`/api/functions?isActive=true${ts}`, { cache: 'no-store', headers: { Pragma: 'no-cache' } }),
          fetch(`/api/tariffs?isActive=true${ts}`, { cache: 'no-store', headers: { Pragma: 'no-cache' } }),
        ]);
        if (functionsRes.ok) {
          const apiFunctions = (await functionsRes.json()) as FunctionItem[];
          set((s) => ({ ...s, functions: apiFunctions.filter((f) => f.isActive !== false) }));
        }
        if (tariffsRes.ok) {
          const fromApi = await tariffsRes.json();
          const filtered = Array.isArray(fromApi) ? fromApi.filter((p) => (p as { isActive?: boolean }).isActive !== false) : [];
          set((s) => ({ ...s, tariffPackages: filtered }));
        }
      } catch (e) {
        if (import.meta.env.DEV) console.error('Ошибка обновления каталога:', e);
      }
    },

    setStep: (step: number) => {
      set({ currentStep: step });
    },

      nextStep: () => {
        const { currentStep, scrollPositions } = get();
        if (currentStep < 4) {
          // Сохраняем текущую позицию скролла перед переходом вперед
          const currentScroll = window.scrollY || window.pageYOffset || document.documentElement.scrollTop;
          const updatedPositions = {
            ...scrollPositions,
            [currentStep]: currentScroll,
          };
          set({ 
            currentStep: currentStep + 1,
            scrollPositions: updatedPositions,
          });
          // Скроллим наверх только при переходе через кнопку "Продолжить"
          setTimeout(() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 100);
        }
      },

      prevStep: () => {
        const { currentStep, scrollPositions } = get();
        if (currentStep > 1) {
          // Сохраняем текущую позицию скролла перед переходом назад
          const currentScroll = window.scrollY || window.pageYOffset || document.documentElement.scrollTop;
          const updatedPositions = {
            ...scrollPositions,
            [currentStep]: currentScroll,
          };
          set({ 
            currentStep: currentStep - 1,
            scrollPositions: updatedPositions,
          });
          // Прокручиваем наверх при переходе назад
          setTimeout(() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 100);
        }
      },

      // Сохранение состояния UI для шага
      saveStepUIState: (step: number, state: Record<string, any>) => {
        const { stepUIStates } = get();
        set({
          stepUIStates: {
            ...stepUIStates,
            [step]: state,
          },
        });
      },

      // Получение сохраненного состояния UI для шага
      getStepUIState: (step: number): Record<string, any> | undefined => {
        const { stepUIStates } = get();
        return stepUIStates[step];
      },

      selectDirection: (directionId: string) => {
        const { currentProject } = get();
        if (currentProject) {
          const updated = {
            ...currentProject,
            directionId,
          };
          set({ currentProject: updated });
          // Автосохранение
          saveProjectToAPI(updated);
        }
      },

      updateProjectInfo: (info: Partial<ProjectRequest>) => {
        const { currentProject } = get();
        if (currentProject) {
          const updated = {
            ...currentProject,
            ...info,
          };
          set({ currentProject: updated });
          // Автосохранение
          saveProjectToAPI(updated);
        }
      },

      addFunction: (functionId: string) => {
        const { currentProject, functions } = get();
        if (!currentProject) return;
        
        const existing = currentProject.selectedFunctions.find(
          (f) => f.functionId === functionId
        );
        
        if (existing) {
          get().updateFunctionQty(functionId, existing.qty + 1);
          return;
        }
        
        const newSelected = [
          ...currentProject.selectedFunctions,
          { functionId, qty: 1 },
        ];
        const updated: ProjectRequest = {
          ...currentProject,
          selectedFunctions: newSelected,
        };
        const pkg = currentProject.selectedPackageId ? get().tariffPackages.find(p => p.id === currentProject.selectedPackageId) : null;
        const packageSubtotal = pkg ? pkg.price : 0;
        const functionsResult = calculatePricing(newSelected, functions, {
          reserveEnabled: false,
          reservePercent: 0,
          discountPercent: 0,
          discountRub: 0,
        });
        const result = {
          ...functionsResult,
          subtotal: packageSubtotal + functionsResult.subtotal,
          total: packageSubtotal + functionsResult.total,
        };
        set({
          currentProject: {
            ...updated,
            pricing: { ...currentProject.pricing, ...result },
          },
        });
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      addFunctionWithQty: (functionId: string, qty: number) => {
        const { currentProject, functions } = get();
        if (!currentProject) return;
        
        const validQty = Math.max(0, qty);
        
        if (validQty === 0) {
          get().removeFunction(functionId);
          return;
        }
        
        const existing = currentProject.selectedFunctions.find(
          (f) => f.functionId === functionId
        );
        
        if (existing) {
          get().updateFunctionQty(functionId, validQty);
          return;
        }
        
        const newSelected = [
          ...currentProject.selectedFunctions,
          { functionId, qty: validQty },
        ];
        const updated: ProjectRequest = {
          ...currentProject,
          selectedFunctions: newSelected,
        };
        const pkg = currentProject.selectedPackageId ? get().tariffPackages.find(p => p.id === currentProject.selectedPackageId) : null;
        const packageSubtotal = pkg ? pkg.price : 0;
        const functionsResult = calculatePricing(newSelected, functions, {
          reserveEnabled: false,
          reservePercent: 0,
          discountPercent: 0,
          discountRub: 0,
        });
        const result = {
          ...functionsResult,
          subtotal: packageSubtotal + functionsResult.subtotal,
          total: packageSubtotal + functionsResult.total,
        };
        set({
          currentProject: {
            ...updated,
            pricing: { ...currentProject.pricing, ...result },
          },
        });
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      removeFunction: (functionId: string) => {
        const { currentProject, functions } = get();
        if (!currentProject) return;
        
        const newSelected = currentProject.selectedFunctions.filter(
          (f) => f.functionId !== functionId
        );
        const updated = { ...currentProject, selectedFunctions: newSelected };
        const pkg = currentProject.selectedPackageId ? get().tariffPackages.find(p => p.id === currentProject.selectedPackageId) : null;
        const packageSubtotal = pkg ? pkg.price : 0;
        const functionsResult = calculatePricing(newSelected, functions, {
          reserveEnabled: false,
          reservePercent: 0,
          discountPercent: 0,
          discountRub: 0,
        });
        const result = {
          ...functionsResult,
          subtotal: packageSubtotal + functionsResult.subtotal,
          total: packageSubtotal + functionsResult.total,
        };
        set({
          currentProject: {
            ...updated,
            pricing: { ...currentProject.pricing, ...result },
          },
        });
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      selectPackage: (packageId: string) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          selectedPackageId: packageId,
          // Функции не сбрасываем — пакет и функции суммируются
        };
        set({ currentProject: updated });
        
        get().recalculatePricing();
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      clearPackage: () => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          selectedPackageId: undefined,
        };
        set({ currentProject: updated });
        
        get().recalculatePricing();
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      updateFunctionQty: (functionId: string, qty: number) => {
        const { currentProject, functions } = get();
        if (!currentProject) return;
        
        if (qty <= 0) {
          get().removeFunction(functionId);
          return;
        }
        
        const validQty = Math.max(0, qty);
        const newSelected = currentProject.selectedFunctions.map((f) =>
          f.functionId === functionId ? { ...f, qty: validQty } : f
        );
        const updated = { ...currentProject, selectedFunctions: newSelected };
        const pkg = currentProject.selectedPackageId ? get().tariffPackages.find(p => p.id === currentProject.selectedPackageId) : null;
        const packageSubtotal = pkg ? pkg.price : 0;
        const functionsResult = calculatePricing(newSelected, functions, {
          reserveEnabled: false,
          reservePercent: 0,
          discountPercent: 0,
          discountRub: 0,
        });
        const result = {
          ...functionsResult,
          subtotal: packageSubtotal + functionsResult.subtotal,
          total: packageSubtotal + functionsResult.total,
        };
        set({
          currentProject: {
            ...updated,
            pricing: { ...currentProject.pricing, ...result },
          },
        });
        // Автосохранение
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      updatePricingSettings: (settings: Partial<PricingSettings>) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          pricing: {
            ...currentProject.pricing,
            ...settings,
          },
        };
        set({ currentProject: updated });
        
        get().recalculatePricing();
        // Автосохранение
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      recalculatePricing: () => {
        const { currentProject, functions } = get();
        if (!currentProject) return;
        
        const pkg = currentProject.selectedPackageId
          ? get().tariffPackages.find(p => p.id === currentProject.selectedPackageId)
          : null;
        const packageSubtotal = pkg ? pkg.price : 0;
        const functionsResult = calculatePricing(
          currentProject.selectedFunctions,
          functions,
          { reserveEnabled: false, reservePercent: 0, discountPercent: 0, discountRub: 0 }
        );
        const subtotal = packageSubtotal + functionsResult.subtotal;
        const result = {
          subtotal,
          reserve: 0,
          discount: 0,
          total: Math.max(0, subtotal),
        };
        
        const updated = {
          ...currentProject,
          pricing: {
            ...currentProject.pricing,
            ...result,
          },
        };
        set({ currentProject: updated });
      },

      addFile: (file: ProjectRequest['attachments']['files'][0]) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          attachments: {
            ...currentProject.attachments,
            files: [...currentProject.attachments.files, file],
          },
        };
        set({ currentProject: updated });
        // Автосохранение
        saveProjectToAPI(updated);
      },

      removeFile: (fileId: string) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          attachments: {
            ...currentProject.attachments,
            files: currentProject.attachments.files.filter(
              (f) => f.id !== fileId
            ),
          },
        };
        set({ currentProject: updated });
        // Автосохранение
        saveProjectToAPI(updated);
      },

      addLink: (link: string) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          attachments: {
            ...currentProject.attachments,
            links: [...currentProject.attachments.links, link],
          },
        };
        set({ currentProject: updated });
        // Автосохранение
        saveProjectToAPI(updated);
      },

      removeLink: (index: number) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          attachments: {
            ...currentProject.attachments,
            links: currentProject.attachments.links.filter(
              (_, i) => i !== index
            ),
          },
        };
        set({ currentProject: updated });
        // Автосохранение
        saveProjectToAPI(updated);
      },

      saveProject: async () => {
        const { currentProject } = get();
        if (currentProject) {
          await saveProjectToAPI(currentProject);
        }
      },

      sendProject: async () => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        try {
          const response = await fetch(`/api/projects/${currentProject.token}/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentProject),
          });
          
          if (response.ok) {
            const updated = await response.json();
            set({ currentProject: updated });
          } else {
            let errorMessage = 'Ошибка отправки проекта';
            try {
              const errorData = await response.json();
              errorMessage = errorData.error || errorData.details || errorMessage;
            } catch (e) {
              // Если ответ не JSON, используем статус код
              errorMessage = `Ошибка ${response.status}: ${response.statusText || 'Неизвестная ошибка'}`;
            }
            console.error('Ошибка отправки проекта:', {
              status: response.status,
              statusText: response.statusText,
              errorMessage
            });
            throw new Error(errorMessage);
          }
        } catch (error: any) {
          console.error('Ошибка отправки:', error);
          throw error;
        }
      },

      reset: () => {
        set({
          currentProject: null,
          currentStep: 1,
        });
      },

      createNewProject: async () => {
        const { v4: uuidv4 } = await import('uuid');
        const newToken = uuidv4();
        
        const newProject: ProjectRequest = {
          token: newToken,
          status: 'draft',
          clientName: '',
          company: '',
          city: '',
          phone: '',
          email: '',
          directionId: '',
          projectTitle: '',
          mainRequestText: '',
          selectedFunctions: [],
          pricing: {
            subtotal: 0,
            reserveEnabled: true,
            reservePercent: 10,
            discountPercent: 0,
            discountRub: 0,
            total: 0,
          },
          attachments: {
            files: [],
            links: [],
            history: [],
          },
        };
        
        set({ 
          currentProject: newProject, 
          currentStep: 1,
          scrollPositions: {},
          stepUIStates: {},
        });
        
        return newToken;
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        currentProject: state.currentProject,
        currentStep: state.currentStep,
        stepUIStates: state.stepUIStates,
        // directions, functions, tariffPackages — не сохраняем: всегда загружаем с API (изменения из админки)
      }),
    }
  )
);
