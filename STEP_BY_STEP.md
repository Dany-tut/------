# 📋 Пошаговая инструкция: Установка и использование

## ❌ Проблема
Вы получили ошибку: `zsh: command not found: rar2john`

Это значит, что John the Ripper не установлен.

## ✅ Решение

### Шаг 1: Установить Homebrew

Откройте терминал и выполните:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

**Важно:**
- Система запросит пароль администратора
- При вводе пароля символы НЕ будут видны (это нормально!)
- Просто введите пароль и нажмите Enter
- Если пароль неверный, попробуйте снова

### Шаг 2: Добавить Homebrew в PATH

После установки выполните (для Apple Silicon Mac):

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Или для Intel Mac:

```bash
echo 'eval "$(/usr/local/bin/brew shellenv)"' >> ~/.zshrc
eval "$(/usr/local/bin/brew shellenv)"
```

### Шаг 3: Установить John the Ripper

```bash
brew install john-jumbo
```

Это установит John the Ripper с поддержкой RAR файлов.

### Шаг 4: Проверить установку

```bash
john --version
rar2john --help
```

Должны увидеть версию и справку.

### Шаг 5: Подобрать пароль для вашего RAR

```bash
# Перейти в директорию с файлом
cd ~/Downloads

# Извлечь хеш из RAR
rar2john Put_k_ekzemplyaru_blanka_1.rar > hash.txt

# Подобрать пароль (словарная атака)
john --wordlist=/usr/share/dict/words hash.txt

# Показать найденный пароль
john --show hash.txt
```

## 🔄 Если не можете ввести пароль для Homebrew

### Альтернатива 1: Использовать готовый бинарник

1. Скачайте готовый бинарник John the Ripper для macOS
2. Распакуйте в любую директорию
3. Используйте полный путь к командам

### Альтернатива 2: Онлайн-сервисы

Если пароль простой, используйте онлайн-сервисы:
- https://www.lostmypass.com/
- https://passwordrecovery.io/

## 💡 Советы

1. **Словарная атака быстрее** - используйте `--wordlist`
2. **Ограничьте длину** - если знаете примерную длину пароля:
   ```bash
   john --min-length=4 --max-length=6 hash.txt
   ```
3. **Используйте несколько ядер**:
   ```bash
   john --fork=4 hash.txt
   ```

## ⚠️ Важно

- Подбор пароля может занять от секунд до дней
- Чем сложнее пароль, тем дольше процесс
- Используйте только для восстановления доступа к своим файлам
















