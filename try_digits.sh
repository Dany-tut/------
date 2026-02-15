#!/bin/bash

# Быстрый скрипт для подбора пароля только из цифр

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

# Останавливаем текущий процесс, если запущен
pkill -f "john.*hash.txt" 2>/dev/null
sleep 1

# Очищаем recovery файл
rm -rf ~/.john 2>/dev/null
mkdir -p ~/.john

echo "🔢 Подбор пароля ТОЛЬКО ИЗ ЦИФР (0-9)"
echo "   Это самый быстрый вариант!"
echo ""
echo "⚠️  Это может занять время, но быстрее чем alnum"
echo "   Нажмите Ctrl+C для остановки"
echo ""

john --format=RAR5 --incremental=digits --session=digits_crack hash.txt

echo ""
echo "📋 Результат:"
john --show hash.txt

if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    echo ""
    echo "🎉 ПАРОЛЬ НАЙДЕН!"
else
    echo ""
    echo "💡 Пароль не найден. Попробуйте другие методы:"
    echo "   cd ~/грабер && ./alternative_methods.sh"
fi
















