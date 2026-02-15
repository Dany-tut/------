# Руководство по использованию John the Ripper для RAR файлов

## 🚀 Быстрая установка

### Автоматическая установка (рекомендуется)

```bash
./install_john.sh
```

Скрипт автоматически:
- Установит Homebrew (если не установлен)
- Установит John the Ripper с поддержкой RAR
- Проверит установку

**Примечание:** При установке Homebrew потребуется ввести пароль администратора.

### Ручная установка

```bash
# 1. Установка Homebrew
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. Добавление в PATH (для Apple Silicon)
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
eval "$(/opt/homebrew/bin/brew shellenv)"

# 3. Установка John the Ripper
brew install john-jumbo
```

## 📖 Использование

### Шаг 1: Извлечение хеша из RAR файла

```bash
# Извлечь хеш пароля из RAR архива
rar2john ваш_файл.rar > hash.txt

# Проверить содержимое хеша
cat hash.txt
```

### Шаг 2: Подбор пароля

#### Метод 1: Словарная атака (быстрее)

```bash
# Использовать системный словарь
john --wordlist=/usr/share/dict/words hash.txt

# Использовать пользовательский словарь
john --wordlist=мой_словарь.txt hash.txt

# С правилами (модификация слов: заглавные буквы, цифры и т.д.)
john --wordlist=мой_словарь.txt --rules hash.txt
```

#### Метод 2: Брутфорс (медленнее, но полнее)

```bash
# Полный перебор (может занять очень много времени)
john hash.txt

# С ограничениями длины
john --min-length=4 --max-length=8 hash.txt

# Только цифры
john --incremental=digits hash.txt

# Только буквы
john --incremental=alpha hash.txt
```

#### Метод 3: Гибридная атака

```bash
# Комбинация словаря и брутфорса
john --wordlist=словарь.txt --rules --incremental hash.txt
```

### Шаг 3: Просмотр результатов

```bash
# Показать все найденные пароли
john --show hash.txt

# Показать прогресс атаки
john --status

# Показать статистику
john --status | grep "C/s"
```

## 🎯 Полезные опции

```bash
# Ограничение длины пароля
john --min-length=6 --max-length=12 hash.txt

# Использование нескольких словарей
john --wordlist=dict1.txt,dict2.txt hash.txt

# Показать прогресс в реальном времени
john --progress=60 hash.txt

# Сохранить сессию и продолжить позже
john --session=my_session hash.txt
john --restore=my_session

# Использовать все доступные CPU ядра
john --fork=4 hash.txt

# Показать формат хеша
john --list=formats | grep RAR
```

## 📝 Примеры словарей

### Создание простого словаря

```bash
# Создать файл словаря
cat > словарь.txt << EOF
password
123456
qwerty
admin
test
EOF
```

### Скачать популярные словари

```bash
# RockYou словарь (очень популярный)
# Скачать можно с: https://github.com/brannondorsey/naive-hashcat/releases/download/data/rockyou.txt

# Использование
john --wordlist=rockyou.txt hash.txt
```

## ⚡ Ускорение процесса

1. **Используйте GPU** (если доступен):
   ```bash
   # John the Ripper не поддерживает GPU напрямую
   # Для GPU используйте Hashcat (альтернатива)
   ```

2. **Ограничьте длину пароля** - если знаете примерную длину

3. **Используйте правила** - для модификации слов из словаря

4. **Используйте несколько ядер CPU**:
   ```bash
   john --fork=8 hash.txt
   ```

## 🔍 Проверка установки

```bash
# Проверить версию
john --version

# Проверить поддержку RAR
john --list=formats | grep -i rar

# Проверить доступные утилиты
ls -la /opt/homebrew/bin/john* 2>/dev/null || ls -la /usr/local/bin/john*
```

## ⚠️ Важные замечания

1. **Легальность**: Используйте только для восстановления доступа к своим архивам
2. **Время**: Подбор пароля может занять от секунд до лет в зависимости от сложности
3. **Ресурсы**: Процесс может сильно нагружать CPU
4. **Пароли**: Чем длиннее и сложнее пароль, тем дольше подбор

## 🆘 Решение проблем

### Проблема: "rar2john: command not found"
```bash
# Убедитесь, что установлена jumbo версия
brew install john-jumbo
```

### Проблема: "No password hashes loaded"
```bash
# Проверьте формат хеша
cat hash.txt
# Убедитесь, что хеш начинается с $RAR3$ или $RAR5$
```

### Проблема: Медленная работа
```bash
# Используйте меньше ядер или ограничьте длину пароля
john --fork=2 --min-length=4 --max-length=6 hash.txt
```

## 📚 Дополнительные ресурсы

- Официальный сайт: https://www.openwall.com/john/
- Документация: https://www.openwall.com/john/doc/
- Форум: https://www.openwall.com/lists/john-users/
















