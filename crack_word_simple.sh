#!/bin/bash

# Простой скрипт для подбора пароля Word файла

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

WORD_FILE="$1"
if [ -z "$WORD_FILE" ]; then
    echo "❌ Использование: ./crack_word_simple.sh путь/к/файлу.doc"
    exit 1
fi

if [ ! -f "$WORD_FILE" ]; then
    echo "❌ Файл не найден: $WORD_FILE"
    exit 1
fi

echo "🔓 Подбор пароля для Word файла: $WORD_FILE"
echo ""

# Извлекаем хеш
HASH_FILE="word_hash_$(basename "$WORD_FILE" .docx | sed 's/.doc$//').txt"
office2john.py "$WORD_FILE" > "$HASH_FILE" 2>/dev/null

if [ $? -ne 0 ] || [ ! -s "$HASH_FILE" ]; then
    echo "❌ Ошибка извлечения хеша"
    exit 1
fi

echo "✅ Хеш извлечён"
echo ""

# Определяем формат
if grep -q "office2k10\|office2k13" "$HASH_FILE"; then
    FORMAT="office"
elif grep -q "oldoffice" "$HASH_FILE"; then
    FORMAT="oldoffice"
else
    FORMAT="office"
fi

CPU_CORES=$(sysctl -n hw.ncpu 2>/dev/null || echo "4")

echo "🔐 Запуск подбора пароля..."
echo ""

john --format=$FORMAT \
     --incremental=digits \
     --min-length=4 \
     --max-length=6 \
     --fork=$CPU_CORES \
     "$HASH_FILE"

echo ""
echo "📋 Результат:"
john --show "$HASH_FILE"
















