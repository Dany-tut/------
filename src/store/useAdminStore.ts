import { create } from 'zustand';
import type { FunctionItem, ProjectRequest } from '@/types';
import type { TariffPackage } from '@/data/tariffs';
import { SEED_FUNCTIONS } from '@/data/seed';
import { TARIFF_PACKAGES } from '@/data/tariffs';

const TARIFF_LOCAL_KEY = 'admin_tariffs_local';
function getLocalTariffs(): Record<string, TariffPackage> {
  try {
    const raw = localStorage.getItem(TARIFF_LOCAL_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
function setLocalTariff(id: string, pkg: TariffPackage) {
  const map = getLocalTariffs();
  map[id] = pkg;
  localStorage.setItem(TARIFF_LOCAL_KEY, JSON.stringify(map));
}

interface AdminStore {
  isAuthenticated: boolean;
  token: string | null;
  
  // Функции
  functions: FunctionItem[];
  selectedFunction: FunctionItem | null;
  
  // Тарифы
  tariffPackages: TariffPackage[];
  
  // Проекты
  projects: ProjectRequest[];
  selectedProject: ProjectRequest | null;
  
  // Авторизация
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  
  // Функции
  loadFunctions: () => Promise<void>;
  createFunction: (func: Omit<FunctionItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateFunction: (id: string, func: Partial<FunctionItem>) => Promise<void>;
  deleteFunction: (id: string) => Promise<void>;
  setSelectedFunction: (func: FunctionItem | null) => void;
  
  // Тарифы
  loadTariffs: () => Promise<void>;
  createTariff: (data: Omit<TariffPackage, 'id'>) => Promise<void>;
  updateTariff: (id: string, data: Partial<TariffPackage>) => Promise<void>;
  
  // Проекты
  loadProjects: () => Promise<void>;
  loadProject: (token: string) => Promise<void>;
  createProject: () => Promise<string>;
  deleteProject: (token: string) => Promise<void>;
  updateProjectStatus: (token: string, status: ProjectRequest['status']) => Promise<void>;
  setSelectedProject: (project: ProjectRequest | null) => void;
}

export const useAdminStore = create<AdminStore>((set, get) => ({
  isAuthenticated: false,
  token: null,
  functions: [],
  selectedFunction: null,
  tariffPackages: TARIFF_PACKAGES,
  projects: [],
  selectedProject: null,

  login: async (password: string) => {
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      
      if (response.ok) {
        const data = await response.json();
        set({ isAuthenticated: true, token: data.token });
        localStorage.setItem('admin_token', data.token);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Ошибка входа:', error);
      return false;
    }
  },

  logout: () => {
    set({ isAuthenticated: false, token: null });
    localStorage.removeItem('admin_token');
  },

  loadFunctions: async () => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch('/api/admin/functions', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const apiFunctions = await response.json();
        const seedAddons = SEED_FUNCTIONS
          .filter((f) => f.category === 'addons')
          .map((f) => ({
            ...f,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) as FunctionItem[];
        const seedEquipment = SEED_FUNCTIONS
          .filter((f) => f.category === 'equipment')
          .map((f) => ({
            ...f,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) as FunctionItem[];
        // База — только из API; оборудование и допы — из API по id при наличии, иначе SEED (редактирование в админке сохраняется в API)
        const base = (apiFunctions as FunctionItem[]).filter((f) => f.category !== 'addons' && f.category !== 'equipment');
        const apiEquipment = (apiFunctions as FunctionItem[]).filter((f) => f.category === 'equipment');
        const apiAddons = (apiFunctions as FunctionItem[]).filter((f) => f.category === 'addons');
        const equipment = [
          ...seedEquipment.map((s) => apiEquipment.find((a) => a.id === s.id) || s),
          ...apiEquipment.filter((a) => !seedEquipment.some((s) => s.id === a.id)),
        ];
        const addons = [
          ...seedAddons.map((s) => apiAddons.find((a) => a.id === s.id) || s),
          ...apiAddons.filter((a) => !seedAddons.some((s) => s.id === a.id)),
        ];
        set({ functions: base.concat(equipment).concat(addons) });
      }
    } catch (error) {
      console.error('Ошибка загрузки функций:', error);
    }
  },

  createFunction: async (func) => {
    const token = get().token || localStorage.getItem('admin_token');
    if (!token) {
      throw new Error('Вы не авторизованы. Войдите в админку заново.');
    }
    let response: Response;
    try {
      response = await fetch('/api/admin/functions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(func),
    });
    } catch (err) {
      throw new Error('Не удалось связаться с сервером. Запущен ли бэкенд? (npm run dev)');
    }

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('text/html')) {
      throw new Error('Сервер вернул страницу вместо данных. Проверьте, что бэкенд запущен и доступен по /api (при деплое задайте URL бэкенда).');
    }

    if (!response.ok) {
      let message = 'Ошибка создания функции';
      try {
        const body = await response.json();
        message = body.details ? `${body.error || message}: ${body.details}` : (body.error || message);
      } catch {
        message = `${message} (${response.status})`;
      }
      throw new Error(message);
    }
    const created = await response.json();
    const newFunc: FunctionItem = {
      id: created.id,
      title: created.title ?? func.title ?? '',
      shortDescription: created.shortDescription ?? func.shortDescription ?? '',
      fullDescription: created.fullDescription ?? func.fullDescription ?? '',
      category: (created.category ?? func.category ?? 'base') as FunctionItem['category'],
      tags: Array.isArray(created.tags) ? created.tags : (Array.isArray(func.tags) ? func.tags : []),
      priceRub: created.priceRub ?? func.priceRub ?? 0,
      previewMedia: created.previewMedia ?? func.previewMedia ?? '',
      isActive: created.isActive !== undefined ? created.isActive : (func.isActive ?? true),
      createdAt: created.createdAt ?? new Date().toISOString(),
      updatedAt: created.updatedAt ?? new Date().toISOString(),
    };
    set((state) => ({ functions: [newFunc, ...state.functions] }));
    try {
      await get().loadFunctions();
    } catch (_) {
      // Уже добавили в store выше
    }
  },

  updateFunction: async (id, func) => {
    const token = get().token || localStorage.getItem('admin_token');
    const response = await fetch(`/api/admin/functions/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(func),
    });

    if (!response.ok) {
      let message = 'Ошибка обновления функции';
      try {
        const body = await response.json();
        message = body.details ? `${body.error || message}: ${body.details}` : (body.error || message);
      } catch {
        message = `${message} (${response.status})`;
      }
      throw new Error(message);
    }
    await get().loadFunctions();
  },

  deleteFunction: async (id) => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch(`/api/admin/functions/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        await get().loadFunctions();
      }
    } catch (error) {
      console.error('Ошибка удаления функции:', error);
      throw error;
    }
  },

  setSelectedFunction: (func) => {
    set({ selectedFunction: func });
  },

  loadTariffs: async () => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch('/api/admin/tariffs', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      let list: TariffPackage[];
      if (response.ok) {
        const fromApi = await response.json();
        list = Array.isArray(fromApi) && fromApi.length > 0 ? fromApi : TARIFF_PACKAGES;
      } else {
        list = [...TARIFF_PACKAGES];
      }
      const local = getLocalTariffs();
      if (Object.keys(local).length > 0) {
        list = list.map((p) => (local[p.id] ? { ...p, ...local[p.id], id: p.id } : p));
        const localIds = Object.keys(local).filter((id) => !list.some((p) => p.id === id));
        localIds.forEach((id) => list.push(local[id]));
      }
      set({ tariffPackages: list });
    } catch (error) {
      console.error('Ошибка загрузки тарифов:', error);
      let list = [...TARIFF_PACKAGES];
      const local = getLocalTariffs();
      if (Object.keys(local).length > 0) {
        list = list.map((p) => (local[p.id] ? { ...p, ...local[p.id], id: p.id } : p));
        Object.keys(local).forEach((id) => {
          if (!list.some((p) => p.id === id)) list.push(local[id]);
        });
      }
      set({ tariffPackages: list });
    }
  },

  createTariff: async (data) => {
    const token = get().token || localStorage.getItem('admin_token');
    const response = await fetch('/api/admin/tariffs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('text/html')) {
      throw new Error('Сервер вернул страницу вместо данных. Проверьте, что бэкенд запущен и доступен по /api (при деплое задайте URL бэкенда).');
    }

    if (!response.ok) {
      let message = 'Ошибка создания тарифа';
      try {
        const body = await response.json();
        message = body.details ? `${body.error}: ${body.details}` : (body.error || message);
      } catch {
        message = `${message} (${response.status})`;
      }
      throw new Error(message);
    }
    await get().loadTariffs();
  },

  updateTariff: async (id, data) => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch(`/api/admin/tariffs/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        await get().loadTariffs();
        return;
      }
      if (response.status === 404) {
        const createResponse = await fetch('/api/admin/tariffs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ ...data, id }),
        });
        if (createResponse.ok) {
          await get().loadTariffs();
          return;
        }
        // Сервер недоступен (404 на POST) — сохраняем локально
        const current = get().tariffPackages.find((p) => p.id === id);
        const fullPkg: TariffPackage = {
          ...(current || { id, name: '', description: '', price: 0, items: [], gradient: ['#475569', '#64748b', '#94a3b8'], glowColor: '', accentColor: '' }),
          ...data,
          id,
        };
        setLocalTariff(id, fullPkg);
        set((state) => ({
          tariffPackages: state.tariffPackages.some((p) => p.id === id)
            ? state.tariffPackages.map((p) => (p.id === id ? fullPkg : p))
            : [...state.tariffPackages, fullPkg],
        }));
        return;
      }
      let message = 'Ошибка обновления тарифа';
      try {
        const body = await response.json();
        message = body.details ? `${body.error}: ${body.details}` : (body.error || message);
      } catch {
        message = `${message} (${response.status})`;
      }
      throw new Error(message);
    } catch (error) {
      console.error('Ошибка обновления тарифа:', error);
      throw error;
    }
  },

  loadProjects: async () => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch('/api/admin/projects', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const projects = await response.json();
        // Убеждаемся, что projects - это массив
        set({ projects: Array.isArray(projects) ? projects : [] });
      } else {
        console.error('Ошибка загрузки проектов:', response.status, response.statusText);
        set({ projects: [] });
      }
    } catch (error) {
      console.error('Ошибка загрузки проектов:', error);
      set({ projects: [] });
    }
  },

  createProject: async () => {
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
    const adminToken = get().token || localStorage.getItem('admin_token');
    const response = await fetch(`/api/projects/${newToken}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
      },
      body: JSON.stringify(newProject),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.details || err.error || 'Ошибка создания проекта');
    }
    await get().loadProjects();
    return newToken;
  },

  deleteProject: async (token) => {
    const adminToken = get().token || localStorage.getItem('admin_token');
    const response = await fetch(`/api/admin/projects/${token}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    if (!response.ok) {
      const text = await response.text();
      let err: { details?: string; error?: string } = {};
      try {
        err = JSON.parse(text);
      } catch {
        err = { error: text || `HTTP ${response.status}` };
      }
      const msg = err.details || err.error || 'Ошибка удаления проекта';
      throw new Error(msg);
    }
    await get().loadProjects();
  },

  loadProject: async (token) => {
    try {
      const adminToken = get().token || localStorage.getItem('admin_token');
      const response = await fetch(`/api/admin/projects/${token}`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });
      
      if (response.ok) {
        const project = await response.json();
        set({ selectedProject: project });
      }
    } catch (error) {
      console.error('Ошибка загрузки проекта:', error);
    }
  },

  updateProjectStatus: async (token, status) => {
    try {
      const adminToken = get().token || localStorage.getItem('admin_token');
      const response = await fetch(`/api/admin/projects/${token}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      
      if (response.ok) {
        await get().loadProjects();
        if (get().selectedProject?.token === token) {
          await get().loadProject(token);
        }
      }
    } catch (error) {
      console.error('Ошибка обновления статуса:', error);
      throw error;
    }
  },

  setSelectedProject: (project) => {
    set({ selectedProject: project });
  },
}));
