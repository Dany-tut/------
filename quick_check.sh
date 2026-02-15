#!/bin/bash

# Быстрая проверка результатов с уведомлениями

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "🔍 Быстрая проверка результатов..."
echo ""

FOUND_ANY=false

# Проверяем первый файл
if [ -f "word_hash_Put_k_samozachetu_2.txt" ]; then
    RESULT=$(john --show word_hash_Put_k_samozachetu_2.txt 2>/dev/null)
    if echo "$RESULT" | grep -q "1 password hash cracked"; then
        PASSWORD=$(echo "$RESULT" | cut -d: -f2 | tr -d ' ')
        echo "🎉 Put_k_samozachetu_2.docx: ПАРОЛЬ НАЙДЕН - $PASSWORD"
        osascript -e "display notification \"Пароль: $PASSWORD\" with title \"Put_k_samozachetu_2.docx\" sound name \"Glass\"" 2>/dev/null
        FOUND_ANY=true
    else
        echo "⏳ Put_k_samozachetu_2.docx: пароль пока не найден"
    fi
fi

# Проверяем второй файл
if [ -f "word_hash_Put_k_samozachetu_5.txt" ]; then
    RESULT=$(john --show word_hash_Put_k_samozachetu_5.txt 2>/dev/null)
    if echo "$RESULT" | grep -q "1 password hash cracked"; then
        PASSWORD=$(echo "$RESULT" | cut -d: -f2 | tr -d ' ')
        echo "🎉 Put_k_samozachetu_5.docx: ПАРОЛЬ НАЙДЕН - $PASSWORD"
        osascript -e "display notification \"Пароль: $PASSWORD\" with title \"Put_k_samozachetu_5.docx\" sound name \"Glass\"" 2>/dev/null
        FOUND_ANY=true
    else
        echo "⏳ Put_k_samozachetu_5.docx: пароль пока не найден"
    fi
fi

if [ "$FOUND_ANY" = false ]; then
    echo ""
    echo "💡 Для автоматического мониторинга запустите:"
    echo "   cd ~/грабер && ./monitor_word_passwords.sh"
fi
















