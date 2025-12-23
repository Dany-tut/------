#!/bin/bash

# Скрипт для подбора пароля к RAR-архиву
# Использование: ./crack_rar_password.sh [путь_к_файлу.rar]

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Имя файла по умолчанию
RAR_FILE="${1:-Put_k_ekzemplyaru_blanka_1.rar}"

echo -e "${BLUE}🔓 Скрипт подбора пароля для RAR-архива${NC}"
echo ""

# Проверка существования файла
if [ ! -f "$RAR_FILE" ]; then
    echo -e "${RED}❌ Ошибка: Файл '$RAR_FILE' не найден!${NC}"
    echo ""
    echo "Использование: $0 [путь_к_файлу.rar]"
    exit 1
fi

echo -e "${GREEN}✅ Файл найден: $RAR_FILE${NC}"
echo ""

# Определяем путь к john и rar2john
JOHN_FOUND=false

# Сначала пробуем найти через command -v (если в PATH)
if command -v john &> /dev/null; then
    JOHN_CMD=$(command -v john)
    JOHN_FOUND=true
    # rar2john может быть в share/john
    if command -v rar2john &> /dev/null; then
        RAR2JOHN_CMD=$(command -v rar2john)
    else
        # Ищем rar2john в share/john рядом с john
        JOHN_DIR=$(dirname "$JOHN_CMD")
        # Если john в bin, ищем rar2john в share/john
        if [ -f "$(dirname $JOHN_DIR)/Cellar/john-jumbo" ]; then
            RAR2JOHN_CMD=$(find "$(dirname $JOHN_DIR)/Cellar/john-jumbo" -name "rar2john" 2>/dev/null | head -1)
        fi
    fi
fi

# Если не нашли через PATH, ищем в стандартных местах
if [ "$JOHN_FOUND" = false ]; then
    # Пробуем найти в стандартных местах Homebrew
    if [ -f "/opt/homebrew/bin/john" ]; then
        JOHN_CMD="/opt/homebrew/bin/john"
        # Ищем rar2john в share/john
        if [ -f "/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john/rar2john" ]; then
            RAR2JOHN_CMD="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john/rar2john"
        else
            # Пробуем найти любую версию
            RAR2JOHN_CMD=$(find /opt/homebrew/Cellar/john-jumbo -name "rar2john" 2>/dev/null | head -1)
        fi
    elif [ -f "/usr/local/bin/john" ]; then
        JOHN_CMD="/usr/local/bin/john"
        RAR2JOHN_CMD=$(find /usr/local/Cellar/john-jumbo -name "rar2john" 2>/dev/null | head -1)
    # Пробуем найти в скомпилированной версии
    elif [ -f "$HOME/john_install/john-1.9.0-jumbo-1/run/john" ]; then
        JOHN_CMD="$HOME/john_install/john-1.9.0-jumbo-1/run/john"
        RAR2JOHN_CMD="$HOME/john_install/john-1.9.0-jumbo-1/run/rar2john"
    else
        echo -e "${RED}❌ Не удалось найти John the Ripper${NC}"
        echo ""
        echo "Установите его одним из способов:"
        echo "  1. ./install_john.sh (с Homebrew)"
        echo "  2. ./install_john_no_brew.sh (компиляция из исходников)"
        echo ""
        echo "Или добавьте Homebrew в PATH:"
        echo "  eval \"\$(/opt/homebrew/bin/brew shellenv)\""
        exit 1
    fi
fi

# Проверяем, что файлы действительно существуют (включая символические ссылки)
if [ ! -f "$JOHN_CMD" ] && [ ! -L "$JOHN_CMD" ]; then
    echo -e "${RED}❌ Файл john не найден: $JOHN_CMD${NC}"
    exit 1
fi

# Проверяем, что john действительно исполняемый
if [ ! -x "$JOHN_CMD" ]; then
    echo -e "${RED}❌ Файл john не является исполняемым: $JOHN_CMD${NC}"
    exit 1
fi

if [ -z "$RAR2JOHN_CMD" ] || ([ ! -f "$RAR2JOHN_CMD" ] && [ ! -L "$RAR2JOHN_CMD" ]); then
    echo -e "${RED}❌ Файл rar2john не найден: $RAR2JOHN_CMD${NC}"
    echo ""
    echo "Попробуйте найти вручную:"
    echo "  find /opt/homebrew -name rar2john"
    exit 1
fi

echo -e "${GREEN}✅ Найден John the Ripper: $JOHN_CMD${NC}"
echo ""

echo -e "${BLUE}📦 Извлечение хеша из RAR-архива...${NC}"

# Создаём временную директорию для работы
WORK_DIR="./crack_work"
mkdir -p "$WORK_DIR"
HASH_FILE="$WORK_DIR/rar_hash.txt"

# Извлекаем хеш
if ! $RAR2JOHN_CMD "$RAR_FILE" > "$HASH_FILE" 2>/dev/null; then
    echo -e "${RED}❌ Ошибка при извлечении хеша${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Хеш извлечён: $HASH_FILE${NC}"
echo ""

# Показываем информацию о хеше
echo -e "${BLUE}📋 Информация о хеше:${NC}"
head -1 "$HASH_FILE" | cut -d: -f1
echo ""

# Проверяем, не найден ли уже пароль
if $JOHN_CMD --show "$HASH_FILE" 2>/dev/null | grep -q "$RAR_FILE"; then
    echo -e "${GREEN}🎉 Пароль уже найден ранее!${NC}"
    echo ""
    $JOHN_CMD --show "$HASH_FILE"
    exit 0
fi

# Функция для создания базового словаря
create_basic_dict() {
    local dict_file="$WORK_DIR/basic_dict.txt"
    cat > "$dict_file" << 'EOF'
password
123456
12345678
qwerty
abc123
password1
admin
letmein
welcome
monkey
1234567890
dragon
1234
sunshine
princess
football
qwerty123
superman
qazwsx
trustno1
000000
password123
12345
iloveyou
1234567
rockyou
123456789
654321
jordan23
harley
password12
shadow
master
michael
jennifer
joshua
michelle
charlie
111111
dallas
qwertyuiop
baseball
mustang
access
yankees
buster
dragon1
jordan
michael1
EOF
    echo "$dict_file"
}

# Функция для создания русского словаря
create_russian_dict() {
    local dict_file="$WORK_DIR/russian_dict.txt"
    cat > "$dict_file" << 'EOF'
пароль
password
123456
qwerty
admin
тест
test
пустой
пусто
blank
бланк
бланк1
бланк_1
бланк1
ekzemplyar
экземпляр
пример
example
sample
образец
EOF
    echo "$dict_file"
}

echo -e "${BLUE}📚 Создание словарей...${NC}"
BASIC_DICT=$(create_basic_dict)
RUSSIAN_DICT=$(create_russian_dict)
echo -e "${GREEN}✅ Словари созданы${NC}"
echo ""

# Функция для попытки подбора пароля
try_crack() {
    local method="$1"
    local description="$2"
    shift 2
    local args="$@"
    
    echo -e "${YELLOW}🔍 Попытка: $description${NC}"
    echo "   Команда: $JOHN_CMD $args $HASH_FILE"
    echo ""
    echo -e "${YELLOW}💡 Нажмите Ctrl+C для остановки и перехода к следующей стратегии${NC}"
    echo ""
    
    # Запускаем john (на macOS timeout может быть недоступен, используем альтернативу)
    if command -v gtimeout &> /dev/null; then
        # Если установлен coreutils с gtimeout
        gtimeout 300 $JOHN_CMD $args "$HASH_FILE" 2>&1 || true
    elif command -v timeout &> /dev/null; then
        # Стандартный timeout (Linux)
        timeout 300 $JOHN_CMD $args "$HASH_FILE" 2>&1 || true
    else
        # Без timeout (macOS) - можно прервать через Ctrl+C
        $JOHN_CMD $args "$HASH_FILE" 2>&1 || true
    fi
    
    # Проверяем результат
    if $JOHN_CMD --show "$HASH_FILE" 2>/dev/null | grep -q "$RAR_FILE"; then
        echo ""
        echo -e "${GREEN}🎉 ПАРОЛЬ НАЙДЕН!${NC}"
        echo ""
        $JOHN_CMD --show "$HASH_FILE"
        return 0
    fi
    
    echo -e "${RED}❌ Пароль не найден этим методом${NC}"
    echo ""
    return 1
}

# Стратегия 1: Русский словарь (наиболее вероятно для русского файла)
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${BLUE}СТРАТЕГИЯ 1: Русский словарь${NC}"
echo -e "${BLUE}════════════════════════════════════════${NC}"
if try_crack "russian_dict" "Русский словарь" "--wordlist=$RUSSIAN_DICT"; then
    exit 0
fi

# Стратегия 2: Русский словарь с правилами
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${BLUE}СТРАТЕГИЯ 2: Русский словарь + правила${NC}"
echo -e "${BLUE}════════════════════════════════════════${NC}"
if try_crack "russian_dict_rules" "Русский словарь с правилами" "--wordlist=$RUSSIAN_DICT --rules"; then
    exit 0
fi

# Стратегия 3: Базовый словарь
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${BLUE}СТРАТЕГИЯ 3: Базовый словарь${NC}"
echo -e "${BLUE}════════════════════════════════════════${NC}"
if try_crack "basic_dict" "Базовый словарь" "--wordlist=$BASIC_DICT"; then
    exit 0
fi

# Стратегия 4: Базовый словарь с правилами
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${BLUE}СТРАТЕГИЯ 4: Базовый словарь + правила${NC}"
echo -e "${BLUE}════════════════════════════════════════${NC}"
if try_crack "basic_dict_rules" "Базовый словарь с правилами" "--wordlist=$BASIC_DICT --rules"; then
    exit 0
fi

# Стратегия 5: Системный словарь (если доступен)
if [ -f "/usr/share/dict/words" ]; then
    echo -e "${BLUE}════════════════════════════════════════${NC}"
    echo -e "${BLUE}СТРАТЕГИЯ 5: Системный словарь${NC}"
    echo -e "${BLUE}════════════════════════════════════════${NC}"
    if try_crack "system_dict" "Системный словарь" "--wordlist=/usr/share/dict/words"; then
        exit 0
    fi
fi

# Стратегия 6: Брутфорс коротких паролей (4-6 символов, только цифры)
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${BLUE}СТРАТЕГИЯ 6: Брутфорс (цифры, 4-6 символов)${NC}"
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${YELLOW}⚠️  Это может занять много времени...${NC}"
if try_crack "bruteforce_digits" "Брутфорс цифр" "--incremental=digits --min-length=4 --max-length=6"; then
    exit 0
fi

# Стратегия 7: Брутфорс коротких паролей (4-5 символов, буквы и цифры)
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${BLUE}СТРАТЕГИЯ 7: Брутфорс (буквы+цифры, 4-5 символов)${NC}"
echo -e "${BLUE}════════════════════════════════════════${NC}"
echo -e "${YELLOW}⚠️  Это может занять очень много времени...${NC}"
if try_crack "bruteforce_alnum" "Брутфорс букв и цифр" "--incremental=Alnum --min-length=4 --max-length=5"; then
    exit 0
fi

# Если ничего не помогло
echo ""
echo -e "${RED}════════════════════════════════════════${NC}"
echo -e "${RED}❌ Пароль не найден автоматически${NC}"
echo -e "${RED}════════════════════════════════════════${NC}"
echo ""
echo "Возможные варианты:"
echo "1. Пароль слишком сложный или длинный"
echo "2. Нужен более полный словарь"
echo "3. Попробуйте запустить вручную:"
echo ""
echo "   # Продолжить подбор с сохранением прогресса:"
echo "   $JOHN_CMD --restore $HASH_FILE"
echo ""
echo "   # Или использовать свой словарь:"
echo "   $JOHN_CMD --wordlist=ваш_словарь.txt $HASH_FILE"
echo ""
echo "   # Просмотреть найденные пароли:"
echo "   $JOHN_CMD --show $HASH_FILE"
echo ""
echo "Хеш сохранён в: $HASH_FILE"
echo "Рабочая директория: $WORK_DIR"

