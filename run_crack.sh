#!/bin/bash

# Запуск подбора пароля с разблокированным recovery файлом

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Разблокируем recovery файл
rm -f ~/.john/john.rec.lock 2>/dev/null

echo "🔓 Запуск подбора пароля для RAR5"
echo "   Режим: alnum (буквы + цифры)"
echo "   Длина: 4-6 символов"
echo ""
echo "⚠️  Это может занять время (минуты или часы)"
echo "   Нажмите Ctrl+C для остановки"
echo "   Для продолжения позже: john --restore"
echo ""

# Запускаем подбор
john --format=RAR5 --incremental=alnum --min-length=4 --max-length=6 hash.txt

echo ""
echo "📋 Результат:"
john --show hash.txt

echo ""
echo "💡 Если пароль не найден:"
echo "   - Попробуйте только цифры: john --format=RAR5 --incremental=digits hash.txt"
echo "   - Увеличьте длину: john --format=RAR5 --incremental=alnum --min-length=6 --max-length=8 hash.txt"
echo "   - Проверьте прогресс: john --status"
















