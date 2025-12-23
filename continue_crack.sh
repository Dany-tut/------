#!/bin/bash

# Скрипт для продолжения подбора пароля RAR
# Использует уже извлечённый хеш

set -e

# Цвета
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

# Определяем пути
if [ -f "/opt/homebrew/bin/john" ]; then
    JOHN_CMD="/opt/homebrew/bin/john"
elif command -v john &> /dev/null; then
    JOHN_CMD=$(command -v john)
else
    echo -e "${RED}❌ John the Ripper не найден${NC}"
    exit 1
fi

HASH_FILE="./crack_work/rar_hash.txt"

if [ ! -f "$HASH_FILE" ]; then
    echo -e "${RED}❌ Хеш не найден: $HASH_FILE${NC}"
    echo "Сначала запустите: ./crack_rar_password.sh файл.rar"
    exit 1
fi

echo -e "${BLUE}🔓 Продолжение подбора пароля${NC}"
echo ""

# Проверяем текущий статус
echo -e "${BLUE}📊 Текущий статус:${NC}"
$JOHN_CMD --show "$HASH_FILE" 2>&1 | head -5
echo ""

# Если пароль уже найден
if $JOHN_CMD --show "$HASH_FILE" 2>&1 | grep -q "1 password hash cracked"; then
    echo -e "${GREEN}🎉 Пароль уже найден!${NC}"
    $JOHN_CMD --show "$HASH_FILE"
    exit 0
fi

echo -e "${YELLOW}Выберите стратегию продолжения:${NC}"
echo ""
echo "1) Брутфорс: только цифры (4-8 символов) - быстро"
echo "2) Брутфорс: буквы + цифры (4-6 символов) - средняя скорость"
echo "3) Брутфорс: буквы + цифры (4-7 символов) - медленнее"
echo "4) Брутфорс: все ASCII символы (4-5 символов) - очень медленно"
echo "5) Продолжить предыдущую сессию (если была)"
echo "6) Свой словарь"
echo ""
read -p "Ваш выбор (1-6): " choice

case $choice in
    1)
        echo ""
        echo -e "${BLUE}🔨 Запуск брутфорса: только цифры (4-8 символов)${NC}"
        echo -e "${YELLOW}⏱️  Это может занять от минут до часов...${NC}"
        echo ""
        $JOHN_CMD --format=RAR5 --incremental=digits --min-length=4 --max-length=8 "$HASH_FILE"
        ;;
    2)
        echo ""
        echo -e "${BLUE}🔨 Запуск брутфорса: буквы + цифры (4-6 символов)${NC}"
        echo -e "${YELLOW}⏱️  Это может занять от часов до дней...${NC}"
        echo ""
        $JOHN_CMD --format=RAR5 --incremental=Alnum --min-length=4 --max-length=6 "$HASH_FILE"
        ;;
    3)
        echo ""
        echo -e "${BLUE}🔨 Запуск брутфорса: буквы + цифры (4-7 символов)${NC}"
        echo -e "${YELLOW}⏱️  Это может занять очень долго (дни/недели)...${NC}"
        echo ""
        $JOHN_CMD --format=RAR5 --incremental=Alnum --min-length=4 --max-length=7 "$HASH_FILE"
        ;;
    4)
        echo ""
        echo -e "${BLUE}🔨 Запуск брутфорса: все ASCII (4-5 символов)${NC}"
        echo -e "${YELLOW}⏱️  Это может занять очень долго...${NC}"
        echo ""
        $JOHN_CMD --format=RAR5 --incremental=ASCII --min-length=4 --max-length=5 "$HASH_FILE"
        ;;
    5)
        echo ""
        echo -e "${BLUE}🔄 Продолжение предыдущей сессии...${NC}"
        $JOHN_CMD --restore
        ;;
    6)
        echo ""
        read -p "Введите путь к словарю: " wordlist
        if [ -f "$wordlist" ]; then
            echo -e "${BLUE}📚 Использование словаря: $wordlist${NC}"
            $JOHN_CMD --format=RAR5 --wordlist="$wordlist" --rules "$HASH_FILE"
        else
            echo -e "${RED}❌ Файл не найден: $wordlist${NC}"
            exit 1
        fi
        ;;
    *)
        echo -e "${RED}❌ Неверный выбор${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${BLUE}📋 Результат:${NC}"
$JOHN_CMD --show "$HASH_FILE"

if $JOHN_CMD --show "$HASH_FILE" 2>&1 | grep -q "1 password hash cracked"; then
    echo ""
    echo -e "${GREEN}🎉🎉🎉 ПАРОЛЬ НАЙДЕН! 🎉🎉🎉${NC}"
    echo ""
    $JOHN_CMD --show "$HASH_FILE"
else
    echo ""
    echo -e "${YELLOW}💡 Пароль пока не найден. Попробуйте:${NC}"
    echo "   - Другую стратегию (запустите скрипт снова)"
    echo "   - Проверить прогресс: $JOHN_CMD --status"
    echo "   - Продолжить позже: $JOHN_CMD --restore"
    echo "   - Увеличить длину пароля в стратегиях выше"
fi
