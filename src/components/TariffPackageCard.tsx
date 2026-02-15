import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { TariffPackage } from '@/data/tariffs';
import { formatPrice } from '@/utils/pricing';
import { useProjectStore } from '@/store/useProjectStore';
import { useTheme } from '@/hooks/useTheme';

// Траектории: speed = доля цикла в секунду (0.2 ≈ цикл за 5 сек)
const ORB_TRAJECTORIES = [
  { speed: 0.22, x: [0, 55, -35, 70, 0], y: [0, -70, 50, 60, 0] },
  { speed: 0.18, x: [0, -80, 40, 0], y: [0, -55, 90, 0] },
  { speed: 0.2, x: [0, -95, -50, 65, 45, 0], y: [0, 45, -65, -40, 80, 0] },
  { speed: 0.25, x: [0, -60, 0], y: [0, -95, 0] },
  { speed: 0.15, x: [0, 75, -60, 45, 0], y: [0, 55, -45, -70, 0] },
];

// Цвета кругов по id пакета
const ORB_COLORS: Record<string, string[]> = {
  standard: [
    'rgba(45, 212, 191, 0.55)',
    'rgba(20, 184, 166, 0.5)',
    'rgba(13, 148, 136, 0.45)',
    'rgba(94, 234, 212, 0.4)',
    'rgba(20, 184, 166, 0.5)',
  ],
  premium: [
    'rgba(251, 191, 36, 0.6)',
    'rgba(245, 158, 11, 0.55)',
    'rgba(217, 119, 6, 0.5)',
    'rgba(253, 224, 71, 0.5)',
    'rgba(251, 146, 60, 0.55)',
  ],
  minimal: [
    'rgba(148, 163, 184, 0.5)',
    'rgba(100, 116, 139, 0.45)',
    'rgba(71, 85, 105, 0.5)',
    'rgba(203, 213, 225, 0.4)',
    'rgba(100, 116, 139, 0.45)',
  ],
};

function hexToRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function interpolate(t: number, values: number[]): number {
  const n = values.length - 1;
  const i = Math.min(Math.floor(t * n), n - 1);
  const local = (t * n) % 1;
  return values[i] + (values[i + 1] - values[i]) * local;
}

interface TariffPackageCardProps {
  pkg: TariffPackage;
  index: number;
  isSelected: boolean;
  hasSelection?: boolean;
  onSelect: () => void;
}

export function TariffPackageCard({ pkg, index, isSelected, hasSelection = false, onSelect }: TariffPackageCardProps) {
  const { theme } = useTheme();
  const [mousePosition, setMousePosition] = useState({ x: 0.5, y: 0.5 });
  const [isHovered, setIsHovered] = useState(false);
  const [orbPhases, setOrbPhases] = useState(ORB_TRAJECTORIES.map(() => 0));
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  // JS-анимация кругов (requestAnimationFrame)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let start: number;
    const animate = (ts: number) => {
      if (!start) start = ts;
      const elapsed = (ts - start) / 1000;
      setOrbPhases(ORB_TRAJECTORIES.map((t) => (elapsed * t.speed) % 1));
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMousePosition({ x, y });
  };

  // Динамический градиент под карточкой — подстраивается под позицию курсора
  const dynamicGradient = `radial-gradient(
    ellipse 80% 60% at ${mousePosition.x * 100}% ${mousePosition.y * 100}%,
    ${pkg.glowColor}40 0%,
    ${pkg.accentColor}20 40%,
    transparent 70%
  )`;

  const isDark = theme === 'dark';

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseMove={handleMouseMove}
      onClick={onSelect}
      className="relative cursor-pointer group h-full flex"
      style={{ perspective: '1000px' }}
    >
      {/* Динамический градиент под карточкой — размытый край сразу при ховере */}
      <div
        className="absolute -inset-4 opacity-0 group-hover:opacity-100 transition-opacity duration-75 pointer-events-none"
        style={{
          background: dynamicGradient,
          filter: 'blur(24px)',
          zIndex: 0,
        }}
        aria-hidden
      />

      <motion.div
        className="relative overflow-hidden flex-1 flex flex-col min-h-0 rounded-2xl"
        whileHover={{
          scale: 1.03,
          transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
        }}
        whileTap={{ scale: 0.98 }}
        style={{
          background: pkg.id === 'premium'
            ? (isDark
                ? 'linear-gradient(135deg, #2d1a04 0%, #5c2e0a 35%, #924f0e 65%, #d97706 100%)'
                : 'linear-gradient(135deg, #422006 0%, #78350f 30%, #b45309 60%, #f59e0b 100%)')
            : pkg.id === 'minimal' && isDark
              ? 'linear-gradient(135deg, #334155 0%, #475569 50%, #64748b 100%)'
              : `linear-gradient(135deg, ${pkg.gradient[0]} 0%, ${pkg.gradient[1]} 50%, ${pkg.gradient[2]} 100%)`,
          opacity: hasSelection && !isSelected ? 0.6 : 1,
          transition: 'opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: isDark
            ? (isHovered || isSelected
                ? `0 0 40px ${pkg.glowColor}, 0 25px 50px -12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.12)`
                : '0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)')
            : (isHovered || isSelected
                ? `0 0 40px ${pkg.glowColor}, 0 25px 50px -12px rgba(0, 0, 0, 0.4)`
                : '0 4px 6px -1px rgba(0, 0, 0, 0.2), 0 2px 4px -2px rgba(0, 0, 0, 0.1)'),
          border: isSelected
            ? `2px solid ${pkg.accentColor}`
            : isDark
              ? '1px solid rgba(255,255,255,0.18)'
              : '1px solid rgba(0,0,0,0.08)',
          zIndex: 1,
        }}
      >
        {/* Ambient light — мягкое внутреннее свечение (опущено, чтобы не перекрывать заголовок и текст) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? `
                  radial-gradient(ellipse 80% 50% at 20% 32%, rgba(255,255,255,0.22) 0%, transparent 50%),
                  radial-gradient(ellipse 60% 40% at 80% 90%, rgba(255,255,255,0.08) 0%, transparent 45%),
                  radial-gradient(ellipse 50% 80% at 50% 62%, rgba(255,255,255,0.06) 0%, transparent 60%)
                `
              : `
                  radial-gradient(ellipse 80% 50% at 20% 32%, rgba(255,255,255,0.18) 0%, transparent 50%),
                  radial-gradient(ellipse 60% 40% at 80% 90%, rgba(255,255,255,0.06) 0%, transparent 45%),
                  radial-gradient(ellipse 50% 80% at 50% 62%, rgba(255,255,255,0.06) 0%, transparent 60%)
                `,
          }}
          aria-hidden
        />

        {/* Верхний слой с градиентным оверлеем для глубины (светлая полоса опущена ниже текста) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(
              180deg,
              transparent 0%,
              transparent 25%,
              rgba(255,255,255,${isDark ? 0.03 : 0.08}) 35%,
              transparent 55%,
              transparent 70%,
              rgba(0,0,0,${isDark ? 0.2 : 0.05}) 100%
            )`,
          }}
          aria-hidden
        />

        {/* Диагональная плашка «Скидка» только для Премиум */}
        {pkg.id === 'premium' && (
          <div
            className="absolute top-0 right-0 pointer-events-none z-[3] origin-top-right"
            style={{
              transform: 'translate(calc(14% + 10px), calc(14% + 50px)) rotate(45deg)',
              width: 110,
            }}
            aria-hidden
          >
            <div
              className="flex items-center justify-center w-full py-2 px-4 text-center text-[11px] font-bold uppercase text-white box-border"
              style={{
                background: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #ef4444 100%)',
                boxShadow: '0 2px 6px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.2)',
                letterSpacing: '0.08em',
              }}
            >
              Скидка
            </div>
          </div>
        )}

        {/* Анимированные размытые круги на всех карточках (JS-driven) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-[2]" aria-hidden>
          {(ORB_COLORS[pkg.id] ?? ORB_COLORS.standard).map((bg, i) => {
            const t = ORB_TRAJECTORIES[i];
            const phase = orbPhases[i] ?? 0;
            const x = interpolate(phase, t.x);
            const y = interpolate(phase, t.y);
            const positions = [
              { top: '8%', left: '12%' },
              { top: '55%', left: '2%' },
              { top: '25%', right: '8%' },
              { bottom: '18%', right: '22%' },
              { top: '42%', left: '35%' },
            ][i];
            return (
              <div
                key={i}
                className="absolute rounded-full"
                style={{
                  ...positions,
                  width: 180 + i * 15,
                  height: 180 + i * 15,
                  background: bg,
                  filter: 'blur(60px)',
                  transform: `translate(${x}px, ${y}px)`,
                  willChange: 'transform',
                }}
              />
            );
          })}
        </div>

        {/* Анимированное свечение при ховере */}
        {isHovered && (
          <div
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(
                circle at ${mousePosition.x * 100}% ${mousePosition.y * 100}%,
                ${pkg.glowColor}30 0%,
                transparent 50%
              )`,
              zIndex: 1,
            }}
            aria-hidden
          />
        )}

        <div className={`tariff-card-content relative z-10 p-5 md:p-6 flex flex-col flex-1 min-h-0 min-w-0 ${pkg.id === 'premium' ? 'pt-7 pl-5 pr-6' : ''}`}>
          {/* Заголовок по центру — фиксированная высота описания для выравнивания карточек */}
          <div className="mb-4 flex-shrink-0 overflow-visible">
            <h3 className="text-center text-xl md:text-2xl font-bold text-white px-3 overflow-visible">
              {pkg.name}
            </h3>
            {/* Описание всегда из API (админка) — без захардкоженных подписей */}
            {pkg.description ? (
              <div className="flex min-h-[2.5em] mt-2 items-center justify-center">
                <p className="text-sm text-white/70 line-clamp-2 text-center">
                  {pkg.description}
                </p>
              </div>
            ) : null}
          </div>

          {/* Разделитель — ровная линия (без скругления) */}
          <div
            className="tariff-divider flex-shrink-0"
            style={{ width: '100%', height: 1, background: 'rgba(255,255,255,0.1)', marginBottom: 16 }}
            aria-hidden
          />

          {/* Список пунктов — flex-1 занимает всё свободное место, выравнивая цену по низу */}
          <ul 
            className="flex-1 space-y-2 text-sm text-white/85 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden pr-1 tariff-package-list"
          >
            {pkg.items.map((item) => (
              <li key={item.id} className="flex items-start gap-2 min-w-0">
                <span
                  className="flex-shrink-0 w-1.5 h-1.5 rounded-full mt-1.5"
                  style={{ backgroundColor: pkg.accentColor }}
                  aria-hidden
                />
                <span className="min-w-0" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{item.title}</span>
              </li>
            ))}
          </ul>

          {/* Разделитель — ровная линия (без скругления) */}
          <div
            className="tariff-divider flex-shrink-0"
            style={{ width: '100%', height: 1, background: 'rgba(255,255,255,0.1)', marginTop: 16, marginBottom: 16 }}
            aria-hidden
          />

          {/* Цена — прижата к низу за счёт flex-1 у списка выше */}
          <div className="pt-0 flex-shrink-0 mt-auto">
            <span className="text-2xl md:text-3xl font-bold text-white">
              {formatPrice(pkg.price)}
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
