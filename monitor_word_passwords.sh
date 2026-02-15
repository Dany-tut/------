#!/bin/bash

# Монитор для отслеживания подбора паролей Word файлов
# Оповещает, когда пароль найден

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Функция для уведомления macOS
notify() {
    local title="$1"
    local message="$2"
    osascript -e "display notification \"$message\" with title \"$title\" sound name \"Glass\""
    echo "🔔 УВЕДОМЛЕНИЕ: $title - $message"
}

# Функция для звукового сигнала
beep() {
    # Звуковой сигнал через системный звук
    afplay /System/Library/Sounds/Glass.aiff 2>/dev/null || say "Пароль найден" 2>/dev/null
}

# Функция проверки файла
check_file() {
    local HASH_FILE="$1"
    local FILE_NAME="$2"
    
    if [ ! -f "$HASH_FILE" ]; then
        return 1
    fi
    
    RESULT=$(john --show "$HASH_FILE" 2>/dev/null)
    
    if echo "$RESULT" | grep -q "1 password hash cracked"; then
        PASSWORD=$(echo "$RESULT" | cut -d: -f2 | tr -d ' ')
        echo ""
        echo "🎉🎉🎉 ПАРОЛЬ НАЙДЕН! 🎉🎉🎉"
        echo "================================"
        echo "📄 Файл: $FILE_NAME"
        echo "🔑 Пароль: $PASSWORD"
        echo "================================"
        echo ""
        
        # Уведомления
        notify "Пароль найден!" "Файл: $FILE_NAME\nПароль: $PASSWORD"
        beep
        
        return 0
    fi
    
    return 1
}

echo "👀 МОНИТОР ПОДБОРА ПАРОЛЕЙ"
echo "=========================="
echo ""
echo "🔍 Отслеживаю файлы:"
echo ""

# Список файлов для проверки
FILES=(
    "word_hash_Put_k_samozachetu_2.txt:Put_k_samozachetu_2.docx"
    "word_hash_Put_k_samozachetu_5.txt:Put_k_samozachetu_5.docx"
)

# Показываем, какие файлы отслеживаются
for FILE_INFO in "${FILES[@]}"; do
    HASH_FILE="${FILE_INFO%%:*}"
    FILE_NAME="${FILE_INFO##*:}"
    if [ -f "$HASH_FILE" ]; then
        echo "   ✅ $FILE_NAME"
    else
        echo "   ⚠️  $FILE_NAME (файл хеша не найден)"
    fi
done

echo ""
echo "⏱️  Проверка каждые 30 секунд..."
echo "   Нажмите Ctrl+C для остановки"
echo ""

# Счетчик проверок
CHECK_COUNT=0
FOUND_COUNT=0

# Бесконечный цикл проверки
while true; do
    CHECK_COUNT=$((CHECK_COUNT + 1))
    
    # Проверяем каждый файл
    for FILE_INFO in "${FILES[@]}"; do
        HASH_FILE="${FILE_INFO%%:*}"
        FILE_NAME="${FILE_INFO##*:}"
        
        if check_file "$HASH_FILE" "$FILE_NAME"; then
            FOUND_COUNT=$((FOUND_COUNT + 1))
            
            # Если все пароли найдены, можно выйти
            if [ $FOUND_COUNT -ge ${#FILES[@]} ]; then
                echo ""
                echo "✅ Все пароли найдены!"
                exit 0
            fi
        fi
    done
    
    # Показываем статус каждые 10 проверок (5 минут)
    if [ $((CHECK_COUNT % 10)) -eq 0 ]; then
        echo "[$(date '+%H:%M:%S')] Проверка #$CHECK_COUNT - пароли пока не найдены, продолжаю отслеживание..."
    fi
    
    # Ждем 30 секунд перед следующей проверкой
    sleep 30
done
















