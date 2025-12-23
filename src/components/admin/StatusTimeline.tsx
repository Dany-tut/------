import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProjectStatus } from '@/types';
import { STATUS_CONFIG } from './StatusSelector';

// Форматирование даты
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

interface StatusTimelineItem {
  status: ProjectStatus;
  date: string;
  label: string;
}

interface StatusTimelineProps {
  items: StatusTimelineItem[];
  currentStatus: ProjectStatus;
}

export function StatusTimeline({ items, currentStatus }: StatusTimelineProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div className="text-sm text-gray-500 dark:text-gray-400">
        Нет данных о статусах
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 relative py-2 min-h-[40px]">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const isCurrent = item.status === currentStatus;
        const config = STATUS_CONFIG[item.status];
        const isHovered = hoveredIndex === index;

        return (
          <div key={index} className="flex items-center gap-2">
            {/* Точка статуса */}
            <div className="relative">
              <motion.div
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="relative cursor-pointer"
                whileHover={{ scale: 1.2 }}
                transition={{ duration: 0.2 }}
              >
                {/* Иконка статуса */}
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isCurrent
                      ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-lg'
                      : 'bg-gray-200 dark:bg-[#1A1A1A] text-gray-600 dark:text-gray-400'
                  }`}
                  style={{ borderRadius: '50%' }}
                >
                  <div className="w-5 h-5 [&>svg]:w-5 [&>svg]:h-5">
                    {config.icon}
                  </div>
                </motion.div>

                {/* Tooltip с датой при наведении */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.2 }}
                      className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 z-30 whitespace-nowrap"
                    >
                      <div
                        className="bg-gray-900 dark:bg-gray-700 text-white text-xs rounded shadow-lg px-3 py-2"
                        style={{ borderRadius: '10px' }}
                      >
                        <div className="font-medium">{item.label}</div>
                        <div className="text-gray-300 dark:text-gray-400 mt-1">
                          {formatDate(item.date)}
                        </div>
                      </div>
                      {/* Стрелка tooltip */}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900 dark:border-t-gray-700"></div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>

            {/* Стрелка между точками */}
            {!isLast && (
              <motion.svg
                className="w-8 h-4 text-gray-400 dark:text-gray-600 flex-shrink-0"
                viewBox="0 0 24 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.4, delay: index * 0.15, ease: "easeOut" }}
              >
                <path
                  d="M0 6 L18 6 M12 0 L18 6 L12 12"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

