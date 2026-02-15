#!/bin/bash

# Агрессивный подбор пароля для RAR файла

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Разблокируем recovery файл
rm -f ~/.john/john.rec.lock 2>/dev/null

echo "🔓 Агрессивный подбор пароля для RAR5"
echo ""

echo "📊 Текущий статус:"
john --status
echo ""

echo "🔐 Запуск брутфорса с разными стратегиями..."
echo ""

# Метод 1: Incremental mode (полный перебор)
echo "1️⃣  Запуск incremental mode (полный перебор 4-6 символов)..."
echo "    Это может занять время, но находит большинство паролей"
echo "    Нажмите Ctrl+C для остановки"
echo ""

john --format=RAR5 --incremental=LowerNum --min-length=4 --max-length=6 hash.txt

# Проверяем результат
echo ""
echo "📋 Проверка результата:"
john --show hash.txt

# Если не найден, пробуем другие методы
if ! john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    echo ""
    echo "2️⃣  Пароль не найден. Пробуем только цифры..."
    john --format=RAR5 --incremental=digits hash.txt
    
    echo ""
    echo "📋 Проверка результата:"
    john --show hash.txt
fi

echo ""
echo "✅ Готово!"
echo ""
echo "💡 Если пароль всё ещё не найден:"
echo "   - Попробуйте увеличить длину: john --format=RAR5 --min-length=6 --max-length=8 hash.txt"
echo "   - Или полный брутфорс: john --format=RAR5 hash.txt"
echo "   - Проверьте прогресс: john --status"
















