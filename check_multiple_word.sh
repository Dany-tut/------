#!/bin/bash

# Проверка результатов подбора паролей для нескольких Word файлов

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "📋 ПРОВЕРКА РЕЗУЛЬТАТОВ ПОДБОРА ПАРОЛЕЙ"
echo "========================================"
echo ""

# Ищем все файлы хешей
HASH_FILES=$(ls word_hash_*.txt 2>/dev/null)

if [ -z "$HASH_FILES" ]; then
    echo "❌ Файлы хешей не найдены"
    exit 1
fi

# Проверяем процессы
RUNNING=$(pgrep -f "john.*word_hash" | wc -l | tr -d ' ')
if [ "$RUNNING" -gt 0 ]; then
    echo "✅ Запущено процессов: $RUNNING"
    echo ""
fi

# Проверяем каждый файл
FILE_NUM=1
FOUND=0

for HASH_FILE in $HASH_FILES; do
    if [ ! -f "$HASH_FILE" ]; then
        continue
    fi
    
    # Извлекаем имя исходного файла из хеша
    ORIGINAL_FILE=$(head -1 "$HASH_FILE" | cut -d: -f1)
    
    echo "📄 Файл $FILE_NUM: $ORIGINAL_FILE"
    echo "   Хеш: $HASH_FILE"
    
    # Проверяем результат
    RESULT=$(john --show "$HASH_FILE" 2>/dev/null)
    
    if echo "$RESULT" | grep -q "1 password hash cracked"; then
        PASSWORD=$(echo "$RESULT" | cut -d: -f2)
        echo "   🎉 ПАРОЛЬ НАЙДЕН: $PASSWORD"
        FOUND=$((FOUND + 1))
    else
        STATUS=$(echo "$RESULT" | grep "password hash" | head -1)
        if [ -n "$STATUS" ]; then
            echo "   ⏳ $STATUS"
        else
            echo "   ⏳ Пароль пока не найден (процесс продолжается...)"
        fi
    fi
    
    # Проверяем, работает ли процесс для этого файла
    if pgrep -f "john.*$HASH_FILE" > /dev/null; then
        echo "   ✅ Процесс работает"
    fi
    
    echo ""
    FILE_NUM=$((FILE_NUM + 1))
done

echo "=========================================="
if [ $FOUND -gt 0 ]; then
    echo "🎉 Найдено паролей: $FOUND"
else
    echo "⏳ Пароли пока не найдены (процессы продолжаются...)"
fi
echo ""
















