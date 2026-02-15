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
  const [uploadingFiles, setUploadingFiles] = useState<Set<string>>(new Set());
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const buttonEffect = useHoverRadialEffect(true); // Включаем свечение только для этой кнопки
  const acceptedTypes = ['.dwg', '.pdf', '.jpg', '.jpeg', '.png', '.zip'];

  const uploadFiles = async (files: File[]) => {
    // Загружаем файлы по одному, чтобы показывать прогресс
    for (const file of files) {
      setUploadingFiles(prev => new Set(prev).add(file.name));
      setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
      
      const formData = new FormData();
      formData.append('files', file);

      try {
        // Используем XMLHttpRequest для отслеживания прогресса
        const xhr = new XMLHttpRequest();
        
        const promise = new Promise<any>((resolve, reject) => {
          xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
              const percentComplete = Math.round((e.loaded / e.total) * 100);
              setUploadProgress(prev => ({ ...prev, [file.name]: percentComplete }));
            }
          });

          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const data = JSON.parse(xhr.responseText);
                resolve(data);
              } catch (e) {
                reject(new Error('Ошибка парсинга ответа'));
              }
            } else {
              reject(new Error(`Ошибка загрузки: ${xhr.statusText}`));
            }
          });

          xhr.addEventListener('error', () => {
            reject(new Error('Ошибка сети'));
          });

          xhr.addEventListener('abort', () => {
            reject(new Error('Загрузка отменена'));
          });

          xhr.open('POST', '/api/upload');
          xhr.send(formData);
        });

        const data = await promise;
        data.files.forEach((uploadedFile: any) => {
          addFile({
            id: uploadedFile.id,
            name: uploadedFile.name,
            type: uploadedFile.type,
            size: uploadedFile.size,
            url: uploadedFile.url,
          });
        });
      } catch (error) {
        console.error('Ошибка загрузки файлов:', error);
        alert(`Ошибка загрузки файла: ${file.name}`);
      } finally {
        setUploadingFiles(prev => {
          const newSet = new Set(prev);
          newSet.delete(file.name);
          return newSet;
        });
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[file.name];
          return newProgress;
        });
      }
    }
  };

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
      await uploadFiles(files);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).filter((file) => {
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        return acceptedTypes.includes(ext);
      });
      if (files.length > 0) {
        await uploadFiles(files);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Сбрасываем input
      }
    }
  };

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

  // Обработчик вставки файлов через Ctrl+V
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      // Проверяем, что нажата комбинация Ctrl+V (или Cmd+V на Mac)
      if (!e.clipboardData) return;

      const items = Array.from(e.clipboardData.items);
      const files: File[] = [];

      for (const item of items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) {
            // Проверяем тип файла
            const fileName = file.name.toLowerCase();
            const hasValidExtension = acceptedTypes.some(ext => 
              fileName.endsWith(ext.toLowerCase())
            );
            
            // Если файл без расширения, проверяем MIME-тип
            if (hasValidExtension || file.type.startsWith('image/') || file.type === 'application/pdf') {
              files.push(file);
            }
          }
        }
      }

      if (files.length > 0) {
        e.preventDefault();
        await uploadFiles(files);
      }
    };

    // Добавляем обработчик на window для глобальной вставки
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [uploadFiles]);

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
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-2">
            Поддерживаемые форматы: {acceptedTypes.join(', ')}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
            Или вставьте файл через <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-500 dark:border dark:border-gray-400 rounded text-xs font-mono text-gray-800 dark:text-white">Ctrl+V</kbd>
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
              ...(theme === 'dark' && {
                backgroundColor: '#374151',
                border: '1px solid rgba(255,255,255,0.25)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
              }),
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
        <div className="space-y-3">
          <h3 className="font-semibold text-gray-900 dark:text-white">Загруженные файлы:</h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
            <AnimatePresence mode="popLayout">
              {files.map((file) => {
                const isUploading = uploadingFiles.has(file.name);
                const progress = uploadProgress[file.name] || 0;
                const isImage = file.type?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
                
                return (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.8,
                      filter: 'blur(4px)',
                    }}
                    transition={{
                      duration: 0.2,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                    className={`relative group ${
                      isUploading
                        ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                        : 'bg-gray-50 dark:bg-[#111111] border border-gray-200 dark:border-[#3A3A3A]'
                    } rounded-lg overflow-hidden`}
                    style={{ aspectRatio: '1' }}
                  >
                    {/* Превью изображения или иконка файла */}
                    {isImage && file.url && !isUploading ? (
                      <div className="w-full h-full relative">
                        <img
                          src={file.url}
                          alt={file.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            // Если изображение не загрузилось, показываем иконку
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-1.5">
                        {isUploading ? (
                          <div className="w-6 h-6 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <svg
                            className="w-6 h-6 text-gray-400 dark:text-gray-500"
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
                        )}
                      </div>
                    )}

                    {/* Информация о файле */}
                    <div className="absolute bottom-1 left-0 right-0 p-1.5 pb-2 bg-gradient-to-t from-black/80 to-transparent">
                      <p className={`text-[10px] font-medium truncate ${
                        isUploading
                          ? 'text-blue-200'
                          : 'text-white'
                      }`}>
                        {file.name}
                      </p>
                      {!isUploading && (
                        <p className="text-[10px] text-gray-300">
                          {(file.size / 1024 / 1024).toFixed(1)} MB
                        </p>
                      )}
                    </div>

                    {/* Кнопки действий */}
                    {!isUploading && (
                      <>
                        {/* Кнопка скачивания */}
                        <motion.button
                          onClick={(e) => {
                            e.stopPropagation();
                            const link = document.createElement('a');
                            link.href = file.url;
                            link.download = file.name;
                            link.click();
                          }}
                          className="absolute top-1 right-1 p-1 bg-green-500 hover:bg-green-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          transition={{
                            duration: 0.2,
                            ease: [0.4, 0, 0.2, 1],
                          }}
                          title="Скачать"
                        >
                          <svg
                            className="w-3 h-3"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                          </svg>
                        </motion.button>
                        {/* Кнопка удаления */}
                        <motion.button
                          onClick={() => {
                            playTrashSound();
                            removeFile(file.id);
                          }}
                          onMouseEnter={() => setHoveredDeleteFileId(file.id)}
                          onMouseLeave={() => setHoveredDeleteFileId(null)}
                          className="absolute top-1 left-1 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          transition={{
                            duration: 0.2,
                            ease: [0.4, 0, 0.2, 1],
                          }}
                          title="Удалить"
                        >
                          <svg
                            className="w-3 h-3"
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
                      </>
                    )}

                    {/* Индикатор загрузки с прогресс-баром */}
                    {isUploading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-2"></div>
                        <div className="text-xs text-white font-medium mb-1">{progress}%</div>
                        <div className="w-3/4 h-1 bg-white/20 rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-white rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
