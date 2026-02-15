#!/bin/bash

# Параллельный подбор паролей для нескольких Word файлов

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

CPU_CORES=$(sysctl -n hw.ncpu 2>/dev/null || echo "4")
CORES_PER_FILE=$((CPU_CORES / 3))  # Делим ядра между файлами
if [ $CORES_PER_FILE -lt 1 ]; then
    CORES_PER_FILE=1
fi

echo "⚡ ПАРАЛЛЕЛЬНЫЙ ПОДБОР ПАРОЛЕЙ ДЛЯ НЕСКОЛЬКИХ WORD ФАЙЛОВ"
echo "======================================================"
echo ""
echo "🔧 Всего CPU ядер: $CPU_CORES"
echo "🔧 Ядер на файл: $CORES_PER_FILE"
echo ""

# Функция для обработки одного файла
process_file() {
    local WORD_FILE="$1"
    local FILE_NUM="$2"
    
    if [ ! -f "$WORD_FILE" ]; then
        echo "❌ Файл не найден: $WORD_FILE"
        return 1
    fi
    
    echo "📁 Обработка файла $FILE_NUM: $(basename "$WORD_FILE")"
    
    # Извлекаем хеш
    HASH_FILE="word_hash_$(basename "$WORD_FILE" .docx | sed 's/.doc$//')_$FILE_NUM.txt"
    
    echo "   📝 Извлечение хеша..."
    python3 -c "
import sys
sys.path.insert(0, '/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john')
import xml.etree.ElementTree as ET
if not hasattr(ET.ElementTree, 'getiterator'):
    ET.ElementTree.getiterator = ET.ElementTree.iter
import office2john
office2john.process_file('$WORD_FILE')
" > "$HASH_FILE" 2>/dev/null
    
    if [ $? -ne 0 ] || [ ! -s "$HASH_FILE" ]; then
        office2john.py "$WORD_FILE" > "$HASH_FILE" 2>/dev/null
        if [ $? -ne 0 ] || [ ! -s "$HASH_FILE" ]; then
            echo "   ❌ Ошибка извлечения хеша для: $WORD_FILE"
            return 1
        fi
    fi
    
    echo "   ✅ Хеш сохранён"
    
    # Определяем формат
    if grep -q "office2k10\|office2k13" "$HASH_FILE"; then
        FORMAT="office"
    elif grep -q "oldoffice" "$HASH_FILE"; then
        FORMAT="oldoffice"
    else
        FORMAT="office"
    fi
    
    echo "   🔐 Запуск подбора пароля (формат: $FORMAT, ядер: $CORES_PER_FILE)..."
    
    # Запускаем подбор в фоне
    john --format=$FORMAT \
         --incremental=digits \
         --min-length=4 \
         --max-length=6 \
         --fork=$CORES_PER_FILE \
         --session="word_crack_$FILE_NUM" \
         "$HASH_FILE" > /dev/null 2>&1 &
    
    local PID=$!
    echo "   ✅ Процесс запущен (PID: $PID)"
    echo ""
    
    return 0
}

# Получаем список файлов
if [ $# -eq 0 ]; then
    echo "❌ Использование: ./crack_multiple_word.sh файл1.docx файл2.docx [файл3.docx ...]"
    echo ""
    echo "Примеры:"
    echo "  ./crack_multiple_word.sh file1.docx file2.docx"
    echo "  ./crack_multiple_word.sh ~/Downloads/doc1.docx ~/Downloads/doc2.docx"
    exit 1
fi

echo "📋 Файлы для обработки:"
for i in "$@"; do
    echo "   - $i"
done
echo ""

# Обрабатываем каждый файл
FILE_NUM=1
PIDS=()

for WORD_FILE in "$@"; do
    process_file "$WORD_FILE" "$FILE_NUM"
    if [ $? -eq 0 ]; then
        PIDS+=($!)
    fi
    FILE_NUM=$((FILE_NUM + 1))
done

echo "=========================================="
echo "✅ Все процессы запущены!"
echo ""
echo "📊 Запущено процессов: ${#PIDS[@]}"
echo ""

# Функция для проверки результатов
check_results() {
    echo "📋 Проверка результатов..."
    echo ""
    
    FILE_NUM=1
    for WORD_FILE in "$@"; do
        HASH_FILE="word_hash_$(basename "$WORD_FILE" .docx | sed 's/.doc$//')_$FILE_NUM.txt"
        
        if [ -f "$HASH_FILE" ]; then
            echo "📄 Файл $FILE_NUM: $(basename "$WORD_FILE")"
            RESULT=$(john --show "$HASH_FILE" 2>/dev/null)
            
            if echo "$RESULT" | grep -q "1 password hash cracked"; then
                PASSWORD=$(echo "$RESULT" | cut -d: -f2)
                echo "   🎉 ПАРОЛЬ НАЙДЕН: $PASSWORD"
            else
                echo "   ⏳ Пароль пока не найден (процесс продолжается...)"
            fi
            echo ""
        fi
        FILE_NUM=$((FILE_NUM + 1))
    done
}

# Показываем начальные результаты
check_results "$@"

echo "💡 Команды для проверки:"
echo "   cd ~/грабер && ./check_multiple_word.sh"
echo ""
echo "   Или вручную:"
echo "   cd ~/Downloads"
echo "   john --show word_hash_имя_файла_1.txt"
echo "   john --show word_hash_имя_файла_2.txt"
echo ""
















