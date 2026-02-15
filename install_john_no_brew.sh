#!/bin/bash

# Установка John the Ripper БЕЗ Homebrew
# Компиляция из исходников

echo "📦 Установка John the Ripper без Homebrew..."
echo ""

# Создаём директорию для работы
WORK_DIR="$HOME/john_install"
mkdir -p "$WORK_DIR"
cd "$WORK_DIR"

echo "⬇️  Скачивание исходников John the Ripper..."
echo "   (Это может занять несколько минут)"

# Скачиваем последнюю версию
JOHN_VERSION="1.9.0-jumbo-1"
JOHN_URL="https://www.openwall.com/john/k/john-${JOHN_VERSION}.tar.xz"

if command -v curl &> /dev/null; then
    curl -L -o "john-${JOHN_VERSION}.tar.xz" "$JOHN_URL"
elif command -v wget &> /dev/null; then
    wget -O "john-${JOHN_VERSION}.tar.xz" "$JOHN_URL"
else
    echo "❌ Ошибка: нужен curl или wget для скачивания"
    exit 1
fi

echo "📂 Распаковка..."
tar -xf "john-${JOHN_VERSION}.tar.xz"
cd "john-${JOHN_VERSION}/src"

echo "🔧 Конфигурация..."
./configure

echo "⚙️  Компиляция (это может занять 5-10 минут)..."
make -s clean
make -sj$(sysctl -n hw.ncpu)

echo ""
echo "✅ Компиляция завершена!"
echo ""
echo "📝 John the Ripper установлен в: $WORK_DIR/john-${JOHN_VERSION}/run"
echo ""
echo "💡 Для использования добавьте в PATH:"
echo "   export PATH=\"$WORK_DIR/john-${JOHN_VERSION}/run:\$PATH\""
echo ""
echo "   Или используйте полный путь:"
echo "   $WORK_DIR/john-${JOHN_VERSION}/run/john --version"
echo ""

# Проверяем компиляцию
if [ -f "john" ]; then
    echo "✅ Проверка:"
    ./john --version
    echo ""
    echo "🎉 Готово! John the Ripper установлен."
else
    echo "❌ Ошибка компиляции. Проверьте сообщения выше."
    exit 1
fi
















