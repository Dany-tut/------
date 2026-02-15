/**
 * Утилита для воспроизведения звуков
 */

// Кэш для аудио элементов
const audioCache: Record<string, HTMLAudioElement> = {};

/**
 * Воспроизводит звук добавления - легкий и приятный
 */
export function playAddSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Более высокий и легкий тон
    oscillator.frequency.value = 1200; // Высокий, легкий тон
    oscillator.type = 'sine'; // Синусоида для мягкости
    
    // Более мягкое и быстрое затухание для легкости
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime); // Меньше громкость
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.12); // Короче и быстрее
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.12);
  } catch (error) {
    console.log('Не удалось воспроизвести звук добавления:', error);
  }
}

/**
 * Воспроизводит звук удаления - мягкий нисходящий тон
 */
export function playRemoveSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Создаем осциллятор для мягкого нисходящего звука
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Начинаем с более высокого тона и опускаемся вниз (более мягкие частоты)
    oscillator.frequency.setValueAtTime(350, audioContext.currentTime); // Более низкая начальная частота
    oscillator.frequency.exponentialRampToValueAtTime(180, audioContext.currentTime + 0.2); // Более плавный нисходящий тон
    oscillator.type = 'sine'; // Мягкая синусоида
    
    const duration = 0.2; // Немного длиннее для мягкости
    const now = audioContext.currentTime;
    
    // Более плавное нарастание и затухание
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.15, now + 0.03); // Более медленное и мягкое нарастание
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration); // Более плавное затухание
    
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch (error) {
    console.log('Не удалось воспроизвести звук удаления:', error);
  }
}

/**
 * Воспроизводит звук вибрации для кнопок навигации
 */
export function playButtonVibrateSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Создаем осциллятор для вибрации
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Низкая частота для имитации вибрации
    oscillator.frequency.value = 140; // Средний тон для кнопок
    oscillator.type = 'sine'; // Мягкая синусоида
    
    const duration = 0.1; // Короткая длительность
    const now = audioContext.currentTime;
    
    // Простое нарастание и затухание без пульсаций
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.2, now + 0.02); // Быстрое нарастание
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration); // Быстрое затухание
    
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch (error) {
    console.log('Не удалось воспроизвести звук вибрации кнопки:', error);
  }
}

/**
 * Воспроизводит звук успешной отправки заявки
 */
export function playSuccessSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Создаем два осциллятора для более богатого звука успеха
    const oscillator1 = audioContext.createOscillator();
    const oscillator2 = audioContext.createOscillator();
    const gainNode1 = audioContext.createGain();
    const gainNode2 = audioContext.createGain();
    
    // Первый осциллятор - основной тон
    oscillator1.connect(gainNode1);
    oscillator1.frequency.value = 600; // Приятный средний тон
    oscillator1.type = 'sine';
    
    // Второй осциллятор - гармоника для глубины
    oscillator2.connect(gainNode2);
    oscillator2.frequency.value = 900; // Более высокий тон
    oscillator2.type = 'sine';
    
    gainNode1.connect(audioContext.destination);
    gainNode2.connect(audioContext.destination);
    
    const duration = 0.3; // Средняя длительность
    const now = audioContext.currentTime;
    
    // Плавное нарастание и затухание для приятного звука
    gainNode1.gain.setValueAtTime(0, now);
    gainNode1.gain.linearRampToValueAtTime(0.25, now + 0.05);
    gainNode1.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    gainNode2.gain.setValueAtTime(0, now);
    gainNode2.gain.linearRampToValueAtTime(0.15, now + 0.05);
    gainNode2.gain.exponentialRampToValueAtTime(0.01, now + duration * 0.8);
    
    oscillator1.start(now);
    oscillator2.start(now);
    oscillator1.stop(now + duration);
    oscillator2.stop(now + duration * 0.8);
  } catch (error) {
    console.log('Не удалось воспроизвести звук успеха:', error);
  }
}

/**
 * Короткий звук «поп» для появления пунктов (чипсов допов)
 */
export function playChipPopSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 880;
    oscillator.type = 'sine';

    const duration = 0.07;
    const now = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.15, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch (e) {
    console.log('Не удалось воспроизвести звук чипа:', e);
  }
}

/**
 * Воспроизводит звук выбора карточки направления - имитация вибрации
 */
export function playDirectionSelectSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Создаем осциллятор для вибрации
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Низкая частота для имитации вибрации
    oscillator.frequency.value = 150; // Низкий тон, как вибрация
    oscillator.type = 'sine'; // Мягкая синусоида
    
    const duration = 0.1; // Короткая длительность
    const now = audioContext.currentTime;
    
    // Быстрые пульсации для имитации вибрации
    // Создаем несколько быстрых импульсов
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.2, now + 0.01); // Быстрое нарастание
    gainNode.gain.setValueAtTime(0.15, now + 0.02); // Первая пульсация
    gainNode.gain.setValueAtTime(0.2, now + 0.03); // Вторая пульсация
    gainNode.gain.setValueAtTime(0.1, now + 0.04); // Третья пульсация
    gainNode.gain.setValueAtTime(0.15, now + 0.05); // Четвертая пульсация
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration); // Быстрое затухание
    
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch (error) {
    console.log('Не удалось воспроизвести звук выбора направления:', error);
  }
}

/**
 * Предзагружает звук корзины для быстрого воспроизведения
 */
function preloadTrashSound() {
  const soundKey = 'trash-sound';
  if (!audioCache[soundKey]) {
    const audioPath = '/trash-sound.mp3';
    audioCache[soundKey] = new Audio(audioPath);
    audioCache[soundKey].volume = 0.7;
    audioCache[soundKey].preload = 'auto';
    
    // Принудительно загружаем файл сразу
    audioCache[soundKey].load();
    
    // Обработка ошибок загрузки
    audioCache[soundKey].addEventListener('error', (e) => {
      console.error('Ошибка загрузки звука корзины:', e, 'Путь:', audioPath);
      delete audioCache[soundKey];
    });
  }
}

// Предзагружаем звук при инициализации модуля
if (typeof window !== 'undefined') {
  // Предзагружаем звук после небольшой задержки, чтобы не блокировать загрузку страницы
  setTimeout(() => {
    preloadTrashSound();
  }, 100);
}

/**
 * Воспроизводит звук удаления карточки из корзины - мягкий синтетический звук
 */
export function playTrashSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Создаем два осциллятора для более сложного звука
    const oscillator1 = audioContext.createOscillator();
    const oscillator2 = audioContext.createOscillator();
    const gainNode1 = audioContext.createGain();
    const gainNode2 = audioContext.createGain();
    
    // Первый осциллятор - низкий тон для глубины (более мягкий)
    oscillator1.connect(gainNode1);
    oscillator1.frequency.value = 160; // Более низкий и мягкий тон
    oscillator1.type = 'sine'; // Мягкая синусоида вместо sawtooth
    
    // Второй осциллятор - более высокий тон (более мягкий)
    oscillator2.connect(gainNode2);
    oscillator2.frequency.value = 320; // Более низкий тон
    oscillator2.type = 'sine'; // Мягкая синусоида вместо square
    
    gainNode1.connect(audioContext.destination);
    gainNode2.connect(audioContext.destination);
    
    const duration = 0.28; // Немного длиннее для мягкости
    const now = audioContext.currentTime;
    
    // Более плавное начало и затухание
    gainNode1.gain.setValueAtTime(0, now);
    gainNode1.gain.linearRampToValueAtTime(0.18, now + 0.03); // Плавное нарастание
    gainNode1.gain.exponentialRampToValueAtTime(0.01, now + duration); // Плавное затухание
    
    gainNode2.gain.setValueAtTime(0, now);
    gainNode2.gain.linearRampToValueAtTime(0.12, now + 0.03); // Плавное нарастание
    gainNode2.gain.exponentialRampToValueAtTime(0.01, now + duration * 0.85); // Плавное затухание
    
    oscillator1.start(now);
    oscillator2.start(now);
    oscillator1.stop(now + duration);
    oscillator2.stop(now + duration * 0.85);
  } catch (error) {
    console.error('Не удалось воспроизвести звук корзины:', error);
    // Используем fallback в случае ошибки
    playFallbackSound();
  }
}

/**
 * Воспроизводит синтетический звук корзины (fallback) - мягкий звук
 */
function playFallbackSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Создаем два осциллятора для более сложного звука
    const oscillator1 = audioContext.createOscillator();
    const oscillator2 = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    const gainNode2 = audioContext.createGain();
    
    // Первый осциллятор - низкий тон (более мягкий)
    oscillator1.connect(gainNode);
    oscillator1.frequency.value = 140; // Более низкий тон
    oscillator1.type = 'sine'; // Мягкая синусоида
    
    // Второй осциллятор - более высокий тон (более мягкий)
    oscillator2.connect(gainNode2);
    oscillator2.frequency.value = 280; // Более низкий тон
    oscillator2.type = 'sine'; // Мягкая синусоида
    
    gainNode.connect(audioContext.destination);
    gainNode2.connect(audioContext.destination);
    
    // Плавное начало и затухание
    const now = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.18, now + 0.03);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
    
    gainNode2.gain.setValueAtTime(0, now);
    gainNode2.gain.linearRampToValueAtTime(0.12, now + 0.03);
    gainNode2.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
    
    oscillator1.start(now);
    oscillator2.start(now);
    oscillator1.stop(now + 0.22);
    oscillator2.stop(now + 0.18);
  } catch (fallbackError) {
    console.error('Не удалось воспроизвести fallback звук:', fallbackError);
  }
}

