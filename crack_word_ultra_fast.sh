#!/bin/bash

# МАКСИМАЛЬНО БЫСТРЫЙ скрипт для Word файлов - использует все оптимизации

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Очистка
rm -rf ~/.john 2>/dev/null
mkdir -p ~/.john
pkill -f "john.*word_hash.txt" 2>/dev/null
sleep 1

# Количество ядер
CPU_CORES=$(sysctl -n hw.ncpu 2>/dev/null || echo "4")

WORD_FILE="$1"
if [ -z "$WORD_FILE" ]; then
    echo "❌ Использование: ./crack_word_ultra_fast.sh путь/к/файлу.doc"
    echo ""
    echo "Примеры:"
    echo "  ./crack_word_ultra_fast.sh ~/Downloads/document.docx"
    echo "  ./crack_word_ultra_fast.sh document.doc"
    exit 1
fi

if [ ! -f "$WORD_FILE" ]; then
    echo "❌ Файл не найден: $WORD_FILE"
    exit 1
fi

echo "⚡ МАКСИМАЛЬНО БЫСТРЫЙ ПОДБОР ПАРОЛЯ ДЛЯ WORD"
echo "============================================="
echo ""
echo "🔧 Используется: $CPU_CORES CPU ядер"
echo "📁 Файл: $WORD_FILE"
echo ""

# Извлекаем хеш
HASH_FILE="word_hash_$(basename "$WORD_FILE" .docx | sed 's/.doc$//').txt"

echo "📝 Извлечение хеша из Word файла..."
# Исправляем проблему с getiterator в office2john.py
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
    # Пробуем стандартный способ
    office2john.py "$WORD_FILE" > "$HASH_FILE" 2>/dev/null
    if [ $? -ne 0 ] || [ ! -s "$HASH_FILE" ]; then
        echo "❌ Ошибка извлечения хеша"
        echo "   Проверьте, что файл является Word документом (.doc или .docx)"
        exit 1
    fi
fi

echo "✅ Хеш сохранён в: $HASH_FILE"
echo ""

# Определяем формат
if grep -q "office2k10" "$HASH_FILE" || grep -q "office2k13" "$HASH_FILE"; then
    FORMAT="office"
    echo "✅ Формат: Office 2010/2013"
elif grep -q "oldoffice" "$HASH_FILE"; then
    FORMAT="oldoffice"
    echo "✅ Формат: Office 97-2003"
else
    FORMAT="office"
    echo "✅ Формат: Office (по умолчанию)"
fi
echo ""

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
john --format=$FORMAT \
     --incremental=digits \
     --min-length=4 \
     --max-length=6 \
     --fork=$CPU_CORES \
     --session=word_ultra_fast \
     "$HASH_FILE"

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
    echo "💡 Пароль не найден. Попробуйте:"
    echo "   - Увеличить длину: --min-length=6 --max-length=8"
    echo "   - Использовать alnum: --incremental=alnum"
    echo "   - Или запустить: ./crack_word_fast.sh \"$WORD_FILE\""
fi

