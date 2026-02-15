#!/bin/bash

# Проверка результата подбора пароля для Word файла

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

HASH_FILE="word_hash_Put_k_samozachetu_2.txt"

if [ ! -f "$HASH_FILE" ]; then
    echo "❌ Файл хеша не найден: $HASH_FILE"
    exit 1
fi

echo "📋 Проверка результата подбора пароля..."
echo ""

# Проверяем, запущен ли процесс
if pgrep -f "john.*word_hash" > /dev/null; then
    echo "✅ Процесс работает..."
    echo ""
    PROCESS_COUNT=$(pgrep -f "john.*word_hash" | wc -l | tr -d ' ')
    echo "   Запущено процессов: $PROCESS_COUNT"
    echo ""
fi

# Показываем результат
echo "🔍 Результат подбора:"
echo ""
john --show "$HASH_FILE"

if john --show "$HASH_FILE" 2>/dev/null | grep -q "1 password hash cracked"; then
    PASSWORD=$(john --show "$HASH_FILE" 2>/dev/null | cut -d: -f2)
    echo ""
    echo "🎉 ПАРОЛЬ НАЙДЕН!"
    echo ""
    echo "📄 Файл: Put_k_samozachetu_2.docx"
    echo "🔑 Пароль: $PASSWORD"
    echo ""
    echo "💡 Теперь вы можете открыть файл с этим паролем"
else
    echo ""
    echo "⏳ Пароль пока не найден (процесс продолжается...)"
    echo ""
    echo "💡 Проверьте снова через несколько минут:"
    echo "   cd ~/грабер && ./check_word_password.sh"
fi
















