#!/bin/bash

# Финальный подбор пароля с правильными настройками

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Разблокируем recovery файл
rm -f ~/.john/john.rec.lock 2>/dev/null

echo "🔓 Подбор пароля для RAR5 файла"
echo ""

echo "📊 Доступные incremental режимы:"
john --list=inc-modes 2>/dev/null | head -10
echo ""

echo "🔐 Запуск подбора пароля..."
echo ""

# Пробуем разные стратегии по очереди
echo "1️⃣  Пробуем режим 'alnum' (буквы + цифры, 4-6 символов)..."
john --format=RAR5 --incremental=alnum --min-length=4 --max-length=6 hash.txt &
JOHN_PID=$!

# Ждём немного и проверяем
sleep 5
if kill -0 $JOHN_PID 2>/dev/null; then
    echo "   Процесс запущен. Можно остановить Ctrl+C и проверить результат позже."
    echo "   Для проверки: john --show hash.txt"
    echo "   Для продолжения: john --restore"
    wait $JOHN_PID
else
    echo "   Процесс завершился быстро. Проверяем результат..."
fi

echo ""
echo "📋 Результат:"
john --show hash.txt

# Если не найден, пробуем другие методы
if ! john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    echo ""
    echo "2️⃣  Пароль не найден. Пробуем только цифры (быстрее)..."
    john --format=RAR5 --incremental=digits hash.txt &
    JOHN_PID2=$!
    
    sleep 5
    if kill -0 $JOHN_PID2 2>/dev/null; then
        echo "   Процесс запущен..."
        wait $JOHN_PID2
    fi
    
    echo ""
    echo "📋 Результат:"
    john --show hash.txt
fi

echo ""
echo "✅ Готово!"
echo ""
echo "💡 Если пароль не найден:"
echo "   - Увеличьте длину: john --format=RAR5 --incremental=alnum --min-length=6 --max-length=8 hash.txt"
echo "   - Все ASCII символы: john --format=RAR5 --incremental=ascii --min-length=4 --max-length=6 hash.txt"
echo "   - Полный брутфорс: john --format=RAR5 hash.txt"
echo "   - Проверьте прогресс: john --status"

