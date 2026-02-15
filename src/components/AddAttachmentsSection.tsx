import { useState, useRef, useEffect } from 'react';
import { useHoverRadialEffect } from '@/hooks/useHoverRadialEffect';
import { motion, AnimatePresence } from 'framer-motion';
import Lottie from 'lottie-react';
import uploadAnimation from '@/assets/upload.json';
import { useTheme } from '@/hooks/useTheme';
import type { AttachmentFile, AttachmentHistoryItem } from '@/types';

interface AddAttachmentsSectionProps {
  token: string;
  onAttachmentsAdded?: () => void;
  history?: AttachmentHistoryItem[];
}

export function AddAttachmentsSection({ token, onAttachmentsAdded, history = [] }: AddAttachmentsSectionProps) {
  const { theme } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [newLink, setNewLink] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingFileIndex, setUploadingFileIndex] = useState<number | null>(null);
  const [uploadingFileName, setUploadingFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const buttonEffect = useHoverRadialEffect(true);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setSelectedFiles(prev => [...prev, ...files]);
    }
  };

  const handleAddAttachments = async () => {
    if (selectedFiles.length === 0 && !newLink.trim()) {
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Сначала загружаем файлы
      let uploadedFiles: AttachmentFile[] = [];
      if (selectedFiles.length > 0) {
        // Загружаем файлы по одному, чтобы показывать прогресс
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          setUploadingFileIndex(i);
          setUploadingFileName(file.name);

          const formData = new FormData();
          formData.append('files', file);

          const uploadResponse = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
          });

          if (uploadResponse.ok) {
            const uploadData = await uploadResponse.json();
            uploadedFiles.push(...uploadData.files);
          } else {
            throw new Error(`Ошибка загрузки файла: ${file.name}`);
          }
        }
        setUploadingFileIndex(null);
        setUploadingFileName(null);
      }

      // Затем добавляем attachments к проекту
      const links = newLink.trim() ? [newLink.trim()] : [];
      const response = await fetch(`/api/projects/${token}/add-attachments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          files: uploadedFiles,
          links: links,
        }),
      });

      if (response.ok) {
        setSelectedFiles([]);
        setNewLink('');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        if (onAttachmentsAdded) {
          onAttachmentsAdded();
        }
      } else {
        // Проверяем, что ответ - это JSON, а не HTML
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Ошибка добавления файлов');
        } else {
          const text = await response.text();
          console.error('Сервер вернул не JSON:', text.substring(0, 200));
          throw new Error(`Ошибка сервера: ${response.status} ${response.statusText}`);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка добавления файлов');
      console.error('Ошибка добавления attachments:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const acceptedTypes = ['.dwg', '.pdf', '.jpg', '.jpeg', '.png', '.zip'];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Дополнить проект
        </h3>
      </div>

      {/* Зона загрузки файлов */}
      <div
        ref={dropZoneRef}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center relative
          ${isDragging ? 'border-black dark:border-white bg-gray-50 dark:bg-[#0A0A0A]' : 'border-gray-300 dark:border-[#3A3A3A]'}
          transition-colors
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16">
            <Lottie
              animationData={uploadAnimation}
              loop={true}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Перетащите файлы сюда или
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-sm font-medium text-black dark:text-white hover:underline"
            >
              выберите файлы
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              {acceptedTypes.join(', ').toUpperCase()}
            </p>
          </div>
        </div>
      </div>

      {/* Выбранные файлы */}
      <AnimatePresence>
        {selectedFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {selectedFiles.map((file, index) => {
              const isCurrentlyUploading = uploadingFileIndex === index;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    isCurrentlyUploading
                      ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                      : 'bg-gray-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {isCurrentlyUploading ? (
                      <div className="flex-shrink-0">
                        <div className="w-5 h-5 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    ) : (
                      <svg
                        className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0"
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
                    <div className="flex-1 min-w-0">
                      <span className={`text-sm truncate block ${
                        isCurrentlyUploading
                          ? 'text-blue-700 dark:text-blue-300 font-medium'
                          : 'text-gray-900 dark:text-white'
                      }`}>
                        {file.name}
                      </span>
                      {isCurrentlyUploading && (
                        <span className="text-xs text-blue-600 dark:text-blue-400 mt-1 block">
                          Загрузка...
                        </span>
                      )}
                    </div>
                  </div>
                  {!isUploading && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSelectedFile(index)}
                      className="ml-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 flex-shrink-0"
                    >
                      ✕
                    </button>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Поле для ссылок */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-900 dark:text-white">
          Или добавьте ссылку
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={newLink}
            onChange={(e) => setNewLink(e.target.value)}
            placeholder="https://..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-[#3A3A3A] rounded-lg bg-white dark:bg-[#0A0A0A] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          />
        </div>
      </div>

      {/* Ошибка */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Кнопка добавления */}
      <button
        type="button"
        onClick={handleAddAttachments}
        disabled={isUploading || (selectedFiles.length === 0 && !newLink.trim())}
        className={`
          w-full py-3 px-4 rounded-lg font-medium transition-colors
          ${isUploading || (selectedFiles.length === 0 && !newLink.trim())
            ? 'bg-gray-300 dark:bg-[#3A3A3A] text-gray-500 dark:text-gray-500 cursor-not-allowed'
            : 'bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200'
          }
        `}
        style={buttonEffect.style}
        onMouseEnter={buttonEffect.onMouseEnter}
        onMouseLeave={buttonEffect.onMouseLeave}
      >
        {isUploading 
          ? (uploadingFileName ? `Загрузка: ${uploadingFileName}` : 'Добавление...')
          : 'Добавить'}
      </button>
    </div>
  );
}