#!/bin/bash

# МАКСИМАЛЬНО БЫСТРЫЙ скрипт - использует все оптимизации

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Очистка
rm -rf ~/.john 2>/dev/null
mkdir -p ~/.john
pkill -f "john.*hash.txt" 2>/dev/null
sleep 1

# Количество ядер
CPU_CORES=$(sysctl -n hw.ncpu 2>/dev/null || echo "4")

RAR_FILE="$1"
if [ -z "$RAR_FILE" ]; then
    RAR_FILE="Put_k_ekzemplyaru_blanka_1.rar"
fi

echo "⚡ МАКСИМАЛЬНО БЫСТРЫЙ ПОДБОР ПАРОЛЯ"
echo "===================================="
echo ""
echo "🔧 Используется: $CPU_CORES CPU ядер"
echo "📁 Файл: $RAR_FILE"
echo ""

# Извлекаем хеш если нужно
if [ ! -f "hash.txt" ]; then
    echo "📝 Извлечение хеша..."
    rar2john "$RAR_FILE" > hash.txt
    echo "✅ Готово"
    echo ""
fi

echo "🚀 Запуск оптимизированного подбора..."
echo "   - Режим: только цифры (самый быстрый)"
echo "   - Длина: 4-6 символов"
echo "   - Параллелизация: $CPU_CORES ядер"
echo "   - Оптимизация: максимальная"
echo ""
echo "⏱️  Это займёт от секунд до часов в зависимости от пароля"
echo "   Нажмите Ctrl+C для остановки"
echo ""

# МАКСИМАЛЬНО ОПТИМИЗИРОВАННАЯ КОМАНДА
john --format=RAR5 \
     --incremental=digits \
     --min-length=4 \
     --max-length=6 \
     --fork=$CPU_CORES \
     --node=1-$(($CPU_CORES * 2)) \
     --session=ultra_fast \
     hash.txt

echo ""
echo "📋 Результат:"
john --show hash.txt

if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    PASSWORD=$(john --show hash.txt 2>/dev/null | cut -d: -f2)
    echo ""
    echo "🎉 ПАРОЛЬ НАЙДЕН: $PASSWORD"
    echo ""
    echo "💡 Для распаковки:"
    echo "   unrar x $RAR_FILE"
    echo "   (пароль: $PASSWORD)"
else
    echo ""
    echo "💡 Пароль не найден. Попробуйте:"
    echo "   - Увеличить длину: --min-length=6 --max-length=8"
    echo "   - Использовать alnum: --incremental=alnum"
    echo "   - Или запустить: ./crack_fast.sh"
fi
















