import { useRef, useState, useEffect } from 'react';
import { useProjectStore } from '@/store/useProjectStore';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { playTrashSound } from '@/utils/sounds';
import { motion, AnimatePresence } from 'framer-motion';
import Lottie from 'lottie-react';
import uploadAnimation from '@/assets/upload.json';
import { useTheme } from '@/hooks/useTheme';

export function FileUpload() {
  const { currentProject, addFile, removeFile } = useProjectStore();
  const { theme } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [hoveredDeleteFileId, setHoveredDeleteFileId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const buttonEffect = useHoverRadialEffect(true); // Включаем свечение только для этой кнопки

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

  const acceptedTypes = ['.dwg', '.pdf', '.jpg', '.jpeg', '.png', '.zip'];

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

    const files = Array.from(e.dataTransfer.files);
    await uploadFiles(files);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      await uploadFiles(files);
    }
  };

  const uploadFiles = async (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        data.files.forEach((file: any) => {
          addFile({
            id: file.id,
            name: file.name,
            type: file.type,
            size: file.size,
            url: file.url,
          });
        });
      }
    } catch (error) {
      console.error('Ошибка загрузки файлов:', error);
      alert('Ошибка загрузки файлов');
    }
  };

  const files = currentProject?.attachments.files || [];

  return (
    <div className="space-y-4 mt-0">
      <div
        ref={dropZoneRef}
        className={`
          border-2 border-dashed p-8 text-center relative
          ${isDragging ? 'border-black dark:border-white bg-gray-50 dark:bg-[#0A0A0A]' : 'border-transparent'}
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
        {/* Анимированный SVG контур - всегда виден, анимируется при hover */}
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
            Перетащите файлы сюда или нажмите для выбора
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
            className="relative text-white px-4 py-2 overflow-hidden"
            style={{
              ...buttonEffect.getButtonStyle(),
              borderRadius: '8px',
            }}
          >
            <span className="relative z-10">Выбрать файлы</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold">Загруженные файлы:</h3>
          <AnimatePresence mode="popLayout">
            {files.map((file) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 1, scale: 1, filter: 'blur(0px)', x: 0, y: 0, z: 0 }}
                animate={{
                  x: hoveredDeleteFileId === file.id ? [0, -1, 1, -1, 1, -0.5, 0.5, 0] : 0,
                  y: hoveredDeleteFileId === file.id ? [0, 1, -1, 1, -1, 0.5, -0.5, 0] : 0,
                  z: hoveredDeleteFileId === file.id ? [0, 0.5, -0.5, 0.5, -0.5, 0.25, -0.25, 0] : 0,
                }}
                exit={{
                  opacity: 0,
                  scale: [1, 1.1, 0.8, 0.3, 0],
                  filter: ['blur(0px)', 'blur(2px)', 'blur(4px)', 'blur(8px)', 'blur(12px)'],
                  x: [0, 10, -10, 20, -20, 0],
                  y: [0, -10, 10, -20, 20, 0],
                }}
                transition={{
                  x: {
                    duration: hoveredDeleteFileId === file.id ? 0.5 : 0,
                    ease: 'linear',
                    repeat: hoveredDeleteFileId === file.id ? Infinity : 0,
                  },
                  y: {
                    duration: hoveredDeleteFileId === file.id ? 0.5 : 0,
                    ease: 'linear',
                    repeat: hoveredDeleteFileId === file.id ? Infinity : 0,
                  },
                  z: {
                    duration: hoveredDeleteFileId === file.id ? 0.5 : 0,
                    ease: 'linear',
                    repeat: hoveredDeleteFileId === file.id ? Infinity : 0,
                  },
                  exit: {
                    duration: 0.6,
                    ease: [0.4, 0, 0.2, 1],
                    times: [0, 0.2, 0.4, 0.6, 0.8, 1],
                  },
                }}
                className="flex items-center justify-between bg-gray-50 dark:bg-[#111111] p-3"
                style={{ borderRadius: '12px' }}
              >
              <div className="flex items-center gap-3">
                <svg
                  className="w-5 h-5 text-gray-400 dark:text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <div>
                  <p className="font-medium text-black dark:text-white">{file.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <motion.button
                onClick={() => {
                  playTrashSound();
                  removeFile(file.id);
                }}
                onMouseEnter={() => setHoveredDeleteFileId(file.id)}
                onMouseLeave={() => setHoveredDeleteFileId(null)}
                className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0 }}
                transition={{
                  duration: 0.2,
                  ease: [0.4, 0, 0.2, 1],
                }}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </motion.button>
            </motion.div>
          ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
