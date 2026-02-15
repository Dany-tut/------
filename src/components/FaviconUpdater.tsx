import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Компонент для автоматического обновления фавикона в зависимости от окружения и пути
 */
export function FaviconUpdater() {
  const location = useLocation();

  useEffect(() => {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isAdmin = location.pathname.startsWith('/admin');
    const isAI = location.pathname.startsWith('/ai') || location.pathname.startsWith('/admin/training-data');
    
    let faviconPath: string;
    if (isLocal) {
      if (isAI) {
        faviconPath = '/favicon-ai-local.svg';
      } else {
        faviconPath = isAdmin ? '/favicon-admin-local.svg' : '/favicon-client-local.svg';
      }
    } else {
      if (isAI) {
        faviconPath = '/favicon-ai.svg';
      } else {
        faviconPath = isAdmin ? '/favicon-admin.svg' : '/favicon-client.svg';
      }
    }
    
    // Обновляем фавикон
    const favicon = document.getElementById('favicon') as HTMLLinkElement;
    if (favicon) {
      favicon.href = faviconPath;
    } else {
      // Создаем фавикон, если его нет
      const link = document.createElement('link');
      link.id = 'favicon';
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = faviconPath;
      document.head.appendChild(link);
    }
  }, [location.pathname]);

  return null;
}