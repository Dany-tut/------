import { motion } from 'framer-motion';
import { StatusSelector } from './StatusSelector';
import type { ProjectStatus } from '@/types';

interface AdminPageHeaderProps {
  title: string;
  status?: ProjectStatus;
  onStatusChange?: (status: ProjectStatus) => void;
  onCopyLink?: () => void;
  onBack?: () => void;
  backLabel?: string;
  rightContent?: React.ReactNode;
}

export function AdminPageHeader({
  title,
  status,
  onStatusChange,
  onCopyLink,
  onBack,
  backLabel = 'Назад к списку',
  rightContent,
}: AdminPageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-2" style={{ minHeight: '40px' }}>
        <div className="flex items-center gap-4">
          {onBack && (
            <motion.button
              onClick={onBack}
              className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] text-gray-900 dark:text-white transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label={backLabel}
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
                  d="M15 19l-7-7 7-7" 
                />
              </svg>
            </motion.button>
          )}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
          {status && onStatusChange && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700 dark:text-gray-400">Статус:</span>
              <StatusSelector
                currentStatus={status}
                onStatusChange={onStatusChange}
              />
            </div>
          )}
        </div>
      <div className="flex items-center gap-2">
        {rightContent}
        {onCopyLink && (
          <button
            onClick={onCopyLink}
            className="px-4 py-2 border border-gray-300 dark:border-[#1A1A1A] rounded-lg hover:bg-gray-50 dark:hover:bg-[#1F1F1F] dark:hover:border-[#3A3A3A] text-gray-900 dark:text-white bg-white dark:bg-[#0A0A0A] flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Скопировать ссылку
          </button>
        )}
      </div>
    </div>
  );
}
