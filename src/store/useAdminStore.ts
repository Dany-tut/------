import { create } from 'zustand';
import type { FunctionItem, ProjectRequest } from '@/types';

interface AdminStore {
  isAuthenticated: boolean;
  token: string | null;
  
  // Функции
  functions: FunctionItem[];
  selectedFunction: FunctionItem | null;
  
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
  
  // Проекты
  loadProjects: () => Promise<void>;
  loadProject: (token: string) => Promise<void>;
  updateProjectStatus: (token: string, status: ProjectRequest['status']) => Promise<void>;
  setSelectedProject: (project: ProjectRequest | null) => void;
}

export const useAdminStore = create<AdminStore>((set, get) => ({
  isAuthenticated: false,
  token: null,
  functions: [],
  selectedFunction: null,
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
        const functions = await response.json();
        set({ functions });
      }
    } catch (error) {
      console.error('Ошибка загрузки функций:', error);
    }
  },

  createFunction: async (func) => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch('/api/admin/functions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(func),
      });
      
      if (response.ok) {
        await get().loadFunctions();
      }
    } catch (error) {
      console.error('Ошибка создания функции:', error);
      throw error;
    }
  },

  updateFunction: async (id, func) => {
    try {
      const token = get().token || localStorage.getItem('admin_token');
      const response = await fetch(`/api/admin/functions/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(func),
      });
      
      if (response.ok) {
        await get().loadFunctions();
      }
    } catch (error) {
      console.error('Ошибка обновления функции:', error);
      throw error;
    }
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
        set({ projects });
      }
    } catch (error) {
      console.error('Ошибка загрузки проектов:', error);
    }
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
