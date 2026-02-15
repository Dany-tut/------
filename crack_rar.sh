#!/bin/bash

# Скрипт для подбора пароля RAR файла
# Использует различные методы

RAR_FILE="$1"

if [ -z "$RAR_FILE" ]; then
    echo "❌ Использование: ./crack_rar.sh путь/к/файлу.rar"
    echo ""
    echo "Пример:"
    echo "  ./crack_rar.sh ~/Downloads/Put_k_ekzemplyaru_blanka_1.rar"
    exit 1
fi

if [ ! -f "$RAR_FILE" ]; then
    echo "❌ Файл не найден: $RAR_FILE"
    exit 1
fi

echo "🔍 Файл найден: $RAR_FILE"
echo ""

# Проверяем доступные инструменты
if command -v john &> /dev/null && command -v rar2john &> /dev/null; then
    echo "✅ Найден John the Ripper"
    echo ""
    echo "📝 Шаг 1: Извлечение хеша..."
    HASH_FILE="hash_$(basename "$RAR_FILE" .rar).txt"
    rar2john "$RAR_FILE" > "$HASH_FILE"
    
    if [ $? -eq 0 ]; then
        echo "✅ Хеш сохранён в: $HASH_FILE"
        echo ""
        echo "🔐 Шаг 2: Подбор пароля..."
        echo "   (Это может занять время...)"
        echo ""
        
        # Пробуем словарную атаку
        if [ -f "/usr/share/dict/words" ]; then
            echo "📚 Используем системный словарь..."
            john --wordlist=/usr/share/dict/words "$HASH_FILE"
        else
            echo "🔨 Используем брутфорс (медленнее)..."
            john "$HASH_FILE"
        fi
        
        echo ""
        echo "📋 Результаты:"
        john --show "$HASH_FILE"
        
    else
        echo "❌ Ошибка извлечения хеша"
    fi
    
elif command -v unrar &> /dev/null; then
    echo "⚠️  John the Ripper не найден, но есть unrar"
    echo "   Можно попробовать простой перебор вручную"
    echo ""
    echo "💡 Установите John the Ripper для автоматического подбора:"
    echo "   brew install john-jumbo"
    echo "   или"
    echo "   ./install_john_no_brew.sh"
    
elif [ -f "$HOME/john_install/john-1.9.0-jumbo-1/run/john" ]; then
    echo "✅ Найден John the Ripper в домашней директории"
    JOHN_PATH="$HOME/john_install/john-1.9.0-jumbo-1/run"
    
    echo "📝 Шаг 1: Извлечение хеша..."
    HASH_FILE="hash_$(basename "$RAR_FILE" .rar).txt"
    "$JOHN_PATH/rar2john" "$RAR_FILE" > "$HASH_FILE"
    
    if [ $? -eq 0 ]; then
        echo "✅ Хеш сохранён в: $HASH_FILE"
        echo ""
        echo "🔐 Шаг 2: Подбор пароля..."
        echo "   (Это может занять время...)"
        echo ""
        
        if [ -f "/usr/share/dict/words" ]; then
            echo "📚 Используем системный словарь..."
            "$JOHN_PATH/john" --wordlist=/usr/share/dict/words "$HASH_FILE"
        else
            echo "🔨 Используем брутфорс..."
            "$JOHN_PATH/john" "$HASH_FILE"
        fi
        
        echo ""
        echo "📋 Результаты:"
        "$JOHN_PATH/john" --show "$HASH_FILE"
    fi
    
else
    echo "❌ John the Ripper не установлен"
    echo ""
    echo "📦 Варианты установки:"
    echo "   1. Через Homebrew: brew install john-jumbo"
    echo "   2. Из исходников: ./install_john_no_brew.sh"
    echo ""
    echo "💡 Альтернатива: используйте онлайн-сервисы или другие инструменты"
fi
















