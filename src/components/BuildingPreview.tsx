import { useState, useEffect } from 'react';
import { cropImageByPolygon } from '@/utils/imageCrop';
import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

export function BuildingPreview({ imageUrl, selection, buildingTitle, className = '', onClick }: BuildingPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const createPreview = async () => {
      if (!selection.points || selection.points.length < 3) {
        setError('Недостаточно точек для создания превью');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Загружаем изображение для получения размеров
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        await new Promise((resolve, reject) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
          img.src = imageUrl;
        });

        // Создаем BuildingSelection для обрезки
        const buildingSelection: BuildingSelection = {
          id: `preview-${Date.now()}`,
          points: selection.points,
          category: (selection.category as any) || 'building',
          comment: selection.comment || '',
        };

        const croppedUrl = await cropImageByPolygon(
          imageUrl,
          buildingSelection,
          img.naturalWidth,
          img.naturalHeight
        );

        setPreviewUrl(croppedUrl);
      } catch (err) {
        console.error('Ошибка создания превью:', err);
        setError('Не удалось создать превью');
      } finally {
        setIsLoading(false);
      }
    };

    createPreview();
  }, [imageUrl, selection.points]);

  const handleClick = () => {
    if (previewUrl && onClick) {
      onClick(previewUrl);
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !previewUrl) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative group bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer ${className}`}
      style={{ aspectRatio: '1', width: '60px', height: '60px' }}
      onClick={handleClick}
    >
      <img
        src={previewUrl}
        alt={`Превью ${buildingTitle}`}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}


import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

export function BuildingPreview({ imageUrl, selection, buildingTitle, className = '', onClick }: BuildingPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const createPreview = async () => {
      if (!selection.points || selection.points.length < 3) {
        setError('Недостаточно точек для создания превью');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Загружаем изображение для получения размеров
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        await new Promise((resolve, reject) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
          img.src = imageUrl;
        });

        // Создаем BuildingSelection для обрезки
        const buildingSelection: BuildingSelection = {
          id: `preview-${Date.now()}`,
          points: selection.points,
          category: (selection.category as any) || 'building',
          comment: selection.comment || '',
        };

        const croppedUrl = await cropImageByPolygon(
          imageUrl,
          buildingSelection,
          img.naturalWidth,
          img.naturalHeight
        );

        setPreviewUrl(croppedUrl);
      } catch (err) {
        console.error('Ошибка создания превью:', err);
        setError('Не удалось создать превью');
      } finally {
        setIsLoading(false);
      }
    };

    createPreview();
  }, [imageUrl, selection.points]);

  const handleClick = () => {
    if (previewUrl && onClick) {
      onClick(previewUrl);
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !previewUrl) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative group bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer ${className}`}
      style={{ aspectRatio: '1', width: '60px', height: '60px' }}
      onClick={handleClick}
    >
      <img
        src={previewUrl}
        alt={`Превью ${buildingTitle}`}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}


import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

export function BuildingPreview({ imageUrl, selection, buildingTitle, className = '', onClick }: BuildingPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const createPreview = async () => {
      if (!selection.points || selection.points.length < 3) {
        setError('Недостаточно точек для создания превью');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Загружаем изображение для получения размеров
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        await new Promise((resolve, reject) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
          img.src = imageUrl;
        });

        // Создаем BuildingSelection для обрезки
        const buildingSelection: BuildingSelection = {
          id: `preview-${Date.now()}`,
          points: selection.points,
          category: (selection.category as any) || 'building',
          comment: selection.comment || '',
        };

        const croppedUrl = await cropImageByPolygon(
          imageUrl,
          buildingSelection,
          img.naturalWidth,
          img.naturalHeight
        );

        setPreviewUrl(croppedUrl);
      } catch (err) {
        console.error('Ошибка создания превью:', err);
        setError('Не удалось создать превью');
      } finally {
        setIsLoading(false);
      }
    };

    createPreview();
  }, [imageUrl, selection.points]);

  const handleClick = () => {
    if (previewUrl && onClick) {
      onClick(previewUrl);
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !previewUrl) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative group bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer ${className}`}
      style={{ aspectRatio: '1', width: '60px', height: '60px' }}
      onClick={handleClick}
    >
      <img
        src={previewUrl}
        alt={`Превью ${buildingTitle}`}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}


import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}

export function BuildingPreview({ imageUrl, selection, buildingTitle, className = '', onClick }: BuildingPreviewProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const createPreview = async () => {
      if (!selection.points || selection.points.length < 3) {
        setError('Недостаточно точек для создания превью');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        // Загружаем изображение для получения размеров
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        await new Promise((resolve, reject) => {
          img.onload = () => resolve(undefined);
          img.onerror = () => reject(new Error('Ошибка загрузки изображения'));
          img.src = imageUrl;
        });

        // Создаем BuildingSelection для обрезки
        const buildingSelection: BuildingSelection = {
          id: `preview-${Date.now()}`,
          points: selection.points,
          category: (selection.category as any) || 'building',
          comment: selection.comment || '',
        };

        const croppedUrl = await cropImageByPolygon(
          imageUrl,
          buildingSelection,
          img.naturalWidth,
          img.naturalHeight
        );

        setPreviewUrl(croppedUrl);
      } catch (err) {
        console.error('Ошибка создания превью:', err);
        setError('Не удалось создать превью');
      } finally {
        setIsLoading(false);
      }
    };

    createPreview();
  }, [imageUrl, selection.points]);

  const handleClick = () => {
    if (previewUrl && onClick) {
      onClick(previewUrl);
    }
  };

  if (isLoading) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !previewUrl) {
    return (
      <div className={`bg-gray-100 dark:bg-[#111111] rounded-lg border border-gray-200 dark:border-[#3A3A3A] flex items-center justify-center ${className}`} style={{ aspectRatio: '1', width: '60px', height: '60px' }}>
        <svg className="w-6 h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative group bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A] rounded-lg overflow-hidden hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer ${className}`}
      style={{ aspectRatio: '1', width: '60px', height: '60px' }}
      onClick={handleClick}
    >
      <img
        src={previewUrl}
        alt={`Превью ${buildingTitle}`}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}


import type { BuildingSelection } from '@/components/BuildingSelector';

interface BuildingPreviewProps {
  imageUrl: string;
  selection: {
    points: Array<{ x: number; y: number }>;
    category?: string;
    comment?: string;
  };
  buildingTitle: string;
  className?: string;
  onClick?: (previewUrl: string) => void;
}
