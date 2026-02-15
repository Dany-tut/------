#!/bin/bash

# Скрипт установки John the Ripper для macOS

echo "🔍 Проверка установки Homebrew..."

if ! command -v brew &> /dev/null; then
    echo "📦 Homebrew не найден. Установка Homebrew..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    
    # Добавление Homebrew в PATH (для Apple Silicon Mac)
    if [ -f /opt/homebrew/bin/brew ]; then
        echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
        eval "$(/opt/homebrew/bin/brew shellenv)"
    fi
else
    echo "✅ Homebrew уже установлен"
fi

echo ""
echo "🔧 Установка John the Ripper (jumbo версия с поддержкой RAR)..."
brew install john-jumbo

echo ""
echo "✅ Установка завершена!"
echo ""
echo "📝 Проверка установки:"
john --version

echo ""
echo "💡 Примеры использования:"
echo "   1. Извлечь хеш из RAR: rar2john файл.rar > hash.txt"
echo "   2. Подбор пароля: john --wordlist=/usr/share/dict/words hash.txt"
echo "   3. Показать найденные пароли: john --show hash.txt"
















