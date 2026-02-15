/**
 * Получить URL фавикона для заданного URL сайта
 * @param url URL сайта
 * @returns URL фавикона
 */
export function getFaviconUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname;
    
    // Используем Google Favicon API для получения фавикона
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  } catch (error) {
    // Если URL невалидный, возвращаем дефолтный фавикон
    return '/vite.svg';
  }
}

