#!/bin/bash

# Скрипт для проверки статуса подбора пароля

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "📊 Проверка статуса подбора пароля"
echo ""

# Проверяем, запущен ли процесс
if pgrep -f "john.*hash.txt" > /dev/null; then
    echo "✅ Процесс John the Ripper ЗАПУЩЕН"
    echo ""
    echo "📋 Информация о процессе:"
    ps aux | grep -i "john.*hash.txt" | grep -v grep
    echo ""
else
    echo "⚠️  Процесс John the Ripper НЕ запущен"
    echo ""
fi

# Проверяем статус через john
echo "📈 Статус подбора (через john --status):"
echo ""
john --status 2>/dev/null || echo "   (Статус недоступен - возможно процесс только начался)"
echo ""

# Проверяем результат
echo "🔍 Проверка найденных паролей:"
echo ""
if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    echo "🎉 ПАРОЛЬ НАЙДЕН!"
    echo ""
    john --show hash.txt
else
    echo "   Пароль пока не найден (процесс продолжается...)"
    echo ""
    john --show hash.txt 2>/dev/null
fi

echo ""
echo "💡 Полезные команды:"
echo "   - Проверить статус: john --status"
echo "   - Показать пароль: john --show hash.txt"
echo "   - Проверить процесс: ps aux | grep john"
















