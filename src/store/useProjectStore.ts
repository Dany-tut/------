import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ProjectRequest, FunctionItem, ProductDirection, SelectedFunction, PricingSettings } from '@/types';
import { calculatePricing } from '@/utils/pricing';
import { PRODUCT_DIRECTIONS, SEED_FUNCTIONS } from '@/data/seed';

interface ProjectStore {
  // Текущий проект
  currentProject: ProjectRequest | null;
  
  // Данные каталога
  directions: ProductDirection[];
  functions: FunctionItem[];
  
  // Текущий шаг
  currentStep: number;
  
  // Позиции скролла для каждого шага
  scrollPositions: Record<number, number>;
  
  // Состояния UI для каждого шага (категории фильтров и т.д.)
  stepUIStates: Record<number, Record<string, any>>;
  
  // Инициализация
  initialize: (token: string) => Promise<void>;
  loadProject: (project: ProjectRequest) => void;
  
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
      currentStep: 1,
      scrollPositions: {},
      stepUIStates: {},

      initialize: async (token: string) => {
        try {
          const { currentProject: savedProject } = get();
          
          // Всегда загружаем направления и функции (они могут обновиться)
          let directions: ProductDirection[] = [];
          let functions: FunctionItem[] = [];
          
          try {
            // Пытаемся загрузить с API
            try {
              const [directionsRes, functionsRes] = await Promise.all([
                fetch('/api/directions', { cache: 'no-store' }),
                fetch('/api/functions?isActive=true', { cache: 'no-store' }),
              ]);
              
              if (directionsRes.ok && functionsRes.ok) {
                directions = await directionsRes.json();
                functions = await functionsRes.json();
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
          
          // Если уже есть сохраненный проект с тем же токеном, используем его
          if (savedProject && savedProject.token === token) {
            // Обновляем только направления и функции, проект оставляем сохраненный
            set({ directions, functions });
            return; // Используем сохраненный проект, не создаем новый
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
          
          // Если проект не найден, создаем новый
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
              },
            };
            
            // Пытаемся сохранить проект в API (если доступен)
            try {
              await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(project),
              });
            } catch (e) {
              // Игнорируем ошибку, если API недоступен
              console.log('Не удалось сохранить проект в API, используем локальное хранилище');
            }
          }
          
          set({ currentProject: project, directions, functions });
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
        
        // Если функция уже есть, просто увеличиваем количество
        if (existing) {
          get().updateFunctionQty(functionId, existing.qty + 1);
          return;
        }
        
        // Проверяем, что в корзине меньше 10 товаров
        if (currentProject.selectedFunctions.length >= 10) {
          return; // Не добавляем, если уже 10 товаров
        }
        
        let updated: ProjectRequest;
        updated = {
          ...currentProject,
          selectedFunctions: [
            ...currentProject.selectedFunctions,
            { functionId, qty: 1 },
          ],
        };
        set({ currentProject: updated });
        
        get().recalculatePricing();
        // Автосохранение
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      addFunctionWithQty: (functionId: string, qty: number) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        // Ограничиваем количество от 0 до 10
        const validQty = Math.max(0, Math.min(10, qty));
        
        // Если количество 0, удаляем из корзины
        if (validQty === 0) {
          get().removeFunction(functionId);
          return;
        }
        
        const existing = currentProject.selectedFunctions.find(
          (f) => f.functionId === functionId
        );
        
        let updated: ProjectRequest;
        if (existing) {
          // Если функция уже есть, обновляем количество
          get().updateFunctionQty(functionId, validQty);
          return;
        } else {
          // Добавляем новый товар без ограничений
          updated = {
            ...currentProject,
            selectedFunctions: [
              ...currentProject.selectedFunctions,
              { functionId, qty: validQty },
            ],
          };
          set({ currentProject: updated });
        }
        
        get().recalculatePricing();
        // Автосохранение
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      removeFunction: (functionId: string) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        const updated = {
          ...currentProject,
          selectedFunctions: currentProject.selectedFunctions.filter(
            (f) => f.functionId !== functionId
          ),
        };
        set({ currentProject: updated });
        
        get().recalculatePricing();
        // Автосохранение
        setTimeout(() => {
          const { currentProject } = get();
          if (currentProject) saveProjectToAPI(currentProject);
        }, 100);
      },

      updateFunctionQty: (functionId: string, qty: number) => {
        const { currentProject } = get();
        if (!currentProject) return;
        
        if (qty <= 0) {
          get().removeFunction(functionId);
          return;
        }
        
        // Ограничиваем количество одного товара до 10
        const validQty = Math.min(10, qty);
        
        const updated = {
          ...currentProject,
          selectedFunctions: currentProject.selectedFunctions.map((f) =>
            f.functionId === functionId ? { ...f, qty: validQty } : f
          ),
        };
        set({ currentProject: updated });
        
        get().recalculatePricing();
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
        
        const result = calculatePricing(
          currentProject.selectedFunctions,
          functions,
          {
            reserveEnabled: currentProject.pricing.reserveEnabled,
            reservePercent: currentProject.pricing.reservePercent,
            discountPercent: currentProject.pricing.discountPercent,
            discountRub: currentProject.pricing.discountRub,
          }
        );
        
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
            throw new Error('Ошибка отправки проекта');
          }
        } catch (error) {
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
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        currentProject: state.currentProject,
        currentStep: state.currentStep,
        stepUIStates: state.stepUIStates,
        directions: state.directions,
        functions: state.functions,
      }),
    }
  )
);
