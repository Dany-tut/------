import { useRef, useState, useEffect } from 'react';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { useTheme } from '@/hooks/useTheme';
import Lottie from 'lottie-react';
import uploadAnimation from '@/assets/upload.json';

interface BuildingImageUploadProps {
  onFilesSelected: (files: File[]) => void;
  isAnalyzing?: boolean;
}

export function BuildingImageUpload({
  onFilesSelected,
  isAnalyzing = false,
}: BuildingImageUploadProps) {
  const { theme } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const buttonEffect = useHoverRadialEffect(true);

  // Обновление размеров при изменении размера окна
  useEffect(() => {
    const updateDimensions = () => {
      if (dropZoneRef.current) {
        const rect = dropZoneRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const acceptedTypes = ['.jpg', '.jpeg', '.png'];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files).filter((file) => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      return acceptedTypes.includes(ext);
    });

    if (files.length > 0) {
      handleFiles(files);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).filter((file) => {
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        return acceptedTypes.includes(ext);
      });
      handleFiles(files);
    }
  };

  const handleFiles = async (files: File[]) => {
    if (files.length > 0) {
      onFilesSelected(files);
      if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Сбрасываем input
      }
    }
  };

  return (
    <div className="space-y-4">
      <div
        ref={dropZoneRef}
        className={`
          border-2 border-dashed p-8 text-center relative
          ${isDragging ? 'border-black dark:border-white bg-gray-50 dark:bg-[#0A0A0A]' : 'border-transparent'}
          ${isAnalyzing ? 'opacity-50 pointer-events-none' : ''}
        `}
        style={{
          borderRadius: '10px',
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Анимированный SVG контур */}
        {dimensions.width > 0 && dimensions.height > 0 && (
          <svg
            className="absolute inset-0 pointer-events-none"
            style={{
              borderRadius: '10px',
              overflow: 'hidden',
              zIndex: 1,
            }}
            width={dimensions.width}
            height={dimensions.height}
          >
            <rect
              x="1"
              y="1"
              width={dimensions.width - 2}
              height={dimensions.height - 2}
              fill="none"
              stroke={isDragging 
                ? (theme === 'dark' ? '#fff' : '#000')
                : '#d1d5db'}
              strokeWidth="2"
              strokeDasharray="8 4"
              strokeLinecap="round"
              rx="9"
              ry="9"
              style={{
                animation: isHovered ? 'dash-rotate 2s linear infinite' : 'none',
              }}
            />
          </svg>
        )}
        <div className="relative z-10">
          <div className="w-12 h-12 mx-auto mb-4">
            <Lottie
              animationData={uploadAnimation}
              loop={true}
              style={{ 
                width: '48px', 
                height: '48px',
                filter: theme === 'dark' ? 'invert(1)' : 'none'
              }}
            />
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            {isAnalyzing 
              ? 'Анализ изображения...' 
              : 'Перетащите изображения зданий сюда или нажмите для выбора'}
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">
            Поддерживаемые форматы: {acceptedTypes.join(', ')}
          </p>
          <button
            ref={buttonEffect.buttonRef}
            onClick={() => fileInputRef.current?.click()}
            onMouseEnter={(e) => buttonEffect.handleMouseEnter(e)}
            onMouseLeave={(e) => buttonEffect.handleMouseLeave(e)}
            onMouseMove={buttonEffect.handleMouseMove}
            onWheel={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            disabled={isAnalyzing}
            className="relative text-white px-4 py-2 overflow-hidden disabled:opacity-50"
            style={{
              ...buttonEffect.getButtonStyle(),
              borderRadius: '8px',
              opacity: isAnalyzing ? 0.5 : 1,
              visibility: 'visible',
              display: 'inline-block',
              minWidth: '160px',
              zIndex: 20,
            }}
          >
            <span className="relative z-10">
              {isAnalyzing ? 'Анализ...' : 'Выбрать изображения'}
            </span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
          disabled={isAnalyzing}
        />
      </div>
      <style>{`
        @keyframes dash-rotate {
          to {
            stroke-dashoffset: -12;
          }
        }
      `}</style>
    </div>
  );
}
