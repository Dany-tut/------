#!/bin/bash

# Оптимизированный скрипт для быстрого подбора пароля RAR

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Очистка перед запуском
rm -rf ~/.john 2>/dev/null
mkdir -p ~/.john
pkill -f "john.*hash.txt" 2>/dev/null
sleep 1

# Определяем количество CPU ядер
CPU_CORES=$(sysctl -n hw.ncpu 2>/dev/null || echo "4")
echo "🔧 Оптимизация для $CPU_CORES CPU ядер"
echo ""

RAR_FILE="$1"
if [ -z "$RAR_FILE" ]; then
    RAR_FILE="Put_k_ekzemplyaru_blanka_1.rar"
fi

echo "🔓 БЫСТРЫЙ подбор пароля для: $RAR_FILE"
echo ""

# Проверяем, есть ли hash.txt
if [ ! -f "hash.txt" ]; then
    echo "📝 Извлечение хеша из RAR..."
    rar2john "$RAR_FILE" > hash.txt
    if [ $? -ne 0 ]; then
        echo "❌ Ошибка извлечения хеша"
        exit 1
    fi
    echo "✅ Хеш сохранён"
    echo ""
fi

echo "⚡ ОПТИМИЗИРОВАННЫЙ РЕЖИМ ПОДБОРА"
echo "=================================="
echo ""
echo "Выберите стратегию:"
echo ""
echo "1️⃣  БЫСТРЫЙ (рекомендуется) - только цифры, параллельно, 4-6 символов"
echo "2️⃣  СРЕДНИЙ - буквы + цифры, параллельно, 4-6 символов"
echo "3️⃣  ПОЛНЫЙ - все символы, параллельно, 4-6 символов"
echo "4️⃣  ТОЛЬКО ЦИФРЫ - максимальная скорость, любые цифры"
echo "5️⃣  УМНЫЙ - сначала короткие, потом длинные"
echo ""

read -p "Выберите вариант (1-5, по умолчанию 1): " choice
choice=${choice:-1}

case $choice in
    1)
        echo ""
        echo "⚡ Запуск БЫСТРОГО режима (цифры, 4-6 символов, $CPU_CORES ядер)..."
        echo ""
        # Используем все ядра, только цифры, ограниченная длина
        john --format=RAR5 \
             --incremental=digits \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=fast_crack \
             hash.txt
        ;;
    2)
        echo ""
        echo "⚡ Запуск СРЕДНЕГО режима (буквы+цифры, 4-6 символов, $CPU_CORES ядер)..."
        echo ""
        john --format=RAR5 \
             --incremental=alnum \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=medium_crack \
             hash.txt
        ;;
    3)
        echo ""
        echo "⚡ Запуск ПОЛНОГО режима (все символы, 4-6 символов, $CPU_CORES ядер)..."
        echo ""
        john --format=RAR5 \
             --incremental=ascii \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=full_crack \
             hash.txt
        ;;
    4)
        echo ""
        echo "⚡ Запуск режима ТОЛЬКО ЦИФРЫ (максимальная скорость, $CPU_CORES ядер)..."
        echo ""
        john --format=RAR5 \
             --incremental=digits \
             --fork=$CPU_CORES \
             --session=digits_crack \
             hash.txt
        ;;
    5)
        echo ""
        echo "⚡ Запуск УМНОГО режима (сначала короткие, потом длинные, $CPU_CORES ядер)..."
        echo ""
        # Сначала пробуем короткие пароли
        echo "   Шаг 1: Пробуем 4 символа..."
        timeout 300 john --format=RAR5 --incremental=digits --min-length=4 --max-length=4 --fork=$CPU_CORES hash.txt 2>/dev/null
        
        if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
            echo "   ✅ Пароль найден на шаге 1!"
        else
            echo "   Шаг 2: Пробуем 5 символов..."
            timeout 600 john --format=RAR5 --incremental=digits --min-length=5 --max-length=5 --fork=$CPU_CORES hash.txt 2>/dev/null
            
            if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
                echo "   ✅ Пароль найден на шаге 2!"
            else
                echo "   Шаг 3: Пробуем 6 символов..."
                john --format=RAR5 --incremental=digits --min-length=6 --max-length=6 --fork=$CPU_CORES hash.txt
            fi
        fi
        ;;
    *)
        echo ""
        echo "⚡ Запуск БЫСТРОГО режима (по умолчанию)..."
        echo ""
        john --format=RAR5 \
             --incremental=digits \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=fast_crack \
             hash.txt
        ;;
esac

echo ""
echo "📋 Результат:"
john --show hash.txt

if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    echo ""
    echo "🎉 ПАРОЛЬ НАЙДЕН!"
    echo ""
    echo "💡 Для распаковки используйте:"
    echo "   unrar x $RAR_FILE"
else
    echo ""
    echo "💡 Пароль не найден. Попробуйте другой режим или увеличьте длину."
fi
















