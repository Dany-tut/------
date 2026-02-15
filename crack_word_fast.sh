#!/bin/bash

# Оптимизированный скрипт для быстрого подбора пароля Word файлов

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Очистка перед запуском
rm -rf ~/.john 2>/dev/null
mkdir -p ~/.john
pkill -f "john.*word_hash.txt" 2>/dev/null
sleep 1

# Определяем количество CPU ядер
CPU_CORES=$(sysctl -n hw.ncpu 2>/dev/null || echo "4")
echo "🔧 Оптимизация для $CPU_CORES CPU ядер"
echo ""

WORD_FILE="$1"
if [ -z "$WORD_FILE" ]; then
    echo "❌ Использование: ./crack_word_fast.sh путь/к/файлу.doc"
    echo ""
    echo "Примеры:"
    echo "  ./crack_word_fast.sh ~/Downloads/document.docx"
    echo "  ./crack_word_fast.sh document.doc"
    exit 1
fi

if [ ! -f "$WORD_FILE" ]; then
    echo "❌ Файл не найден: $WORD_FILE"
    exit 1
fi

echo "🔓 БЫСТРЫЙ подбор пароля для Word файла"
echo "📁 Файл: $WORD_FILE"
echo ""

# Извлекаем хеш из Word файла
HASH_FILE="word_hash_$(basename "$WORD_FILE" .docx | sed 's/.doc$//').txt"

echo "📝 Извлечение хеша из Word файла..."
office2john.py "$WORD_FILE" > "$HASH_FILE" 2>/dev/null

if [ $? -ne 0 ] || [ ! -s "$HASH_FILE" ]; then
    echo "❌ Ошибка извлечения хеша"
    echo "   Проверьте, что файл является Word документом (.doc или .docx)"
    exit 1
fi

echo "✅ Хеш сохранён в: $HASH_FILE"
echo ""

# Показываем первые строки хеша
echo "📋 Хеш (первые строки):"
head -2 "$HASH_FILE" | sed 's/^/   /'
echo ""

# Определяем формат хеша
if grep -q "office2k10" "$HASH_FILE" || grep -q "office2k13" "$HASH_FILE"; then
    FORMAT="office"
    echo "✅ Определён формат: Office 2010/2013"
elif grep -q "oldoffice" "$HASH_FILE"; then
    FORMAT="oldoffice"
    echo "✅ Определён формат: Office 97-2003"
else
    FORMAT="office"
    echo "⚠️  Используется формат по умолчанию: Office"
fi
echo ""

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
        john --format=$FORMAT \
             --incremental=digits \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=word_fast_crack \
             "$HASH_FILE"
        ;;
    2)
        echo ""
        echo "⚡ Запуск СРЕДНЕГО режима (буквы+цифры, 4-6 символов, $CPU_CORES ядер)..."
        echo ""
        john --format=$FORMAT \
             --incremental=alnum \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=word_medium_crack \
             "$HASH_FILE"
        ;;
    3)
        echo ""
        echo "⚡ Запуск ПОЛНОГО режима (все символы, 4-6 символов, $CPU_CORES ядер)..."
        echo ""
        john --format=$FORMAT \
             --incremental=ascii \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=word_full_crack \
             "$HASH_FILE"
        ;;
    4)
        echo ""
        echo "⚡ Запуск режима ТОЛЬКО ЦИФРЫ (максимальная скорость, $CPU_CORES ядер)..."
        echo ""
        john --format=$FORMAT \
             --incremental=digits \
             --fork=$CPU_CORES \
             --session=word_digits_crack \
             "$HASH_FILE"
        ;;
    5)
        echo ""
        echo "⚡ Запуск УМНОГО режима (сначала короткие, потом длинные, $CPU_CORES ядер)..."
        echo ""
        # Сначала пробуем короткие пароли
        echo "   Шаг 1: Пробуем 4 символа..."
        timeout 300 john --format=$FORMAT --incremental=digits --min-length=4 --max-length=4 --fork=$CPU_CORES "$HASH_FILE" 2>/dev/null
        
        if john --show "$HASH_FILE" 2>/dev/null | grep -q "1 password hash cracked"; then
            echo "   ✅ Пароль найден на шаге 1!"
        else
            echo "   Шаг 2: Пробуем 5 символов..."
            timeout 600 john --format=$FORMAT --incremental=digits --min-length=5 --max-length=5 --fork=$CPU_CORES "$HASH_FILE" 2>/dev/null
            
            if john --show "$HASH_FILE" 2>/dev/null | grep -q "1 password hash cracked"; then
                echo "   ✅ Пароль найден на шаге 2!"
            else
                echo "   Шаг 3: Пробуем 6 символов..."
                john --format=$FORMAT --incremental=digits --min-length=6 --max-length=6 --fork=$CPU_CORES "$HASH_FILE"
            fi
        fi
        ;;
    *)
        echo ""
        echo "⚡ Запуск БЫСТРОГО режима (по умолчанию)..."
        echo ""
        john --format=$FORMAT \
             --incremental=digits \
             --min-length=4 \
             --max-length=6 \
             --fork=$CPU_CORES \
             --session=word_fast_crack \
             "$HASH_FILE"
        ;;
esac

echo ""
echo "📋 Результат:"
john --show "$HASH_FILE"

if john --show "$HASH_FILE" 2>/dev/null | grep -q "1 password hash cracked"; then
    PASSWORD=$(john --show "$HASH_FILE" 2>/dev/null | cut -d: -f2)
    echo ""
    echo "🎉 ПАРОЛЬ НАЙДЕН: $PASSWORD"
    echo ""
    echo "💡 Теперь вы можете открыть файл с этим паролем:"
    echo "   $WORD_FILE"
    echo "   Пароль: $PASSWORD"
else
    echo ""
    echo "💡 Пароль не найден. Попробуйте другой режим или увеличьте длину."
fi
















