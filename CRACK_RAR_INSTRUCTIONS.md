# 🔐 Инструкция: Подбор пароля для RAR файла

## Ваш файл
`/Users/dany/Downloads/Put_k_ekzemplyaru_blanka_1.rar`

## 🚀 Быстрый способ (если есть пароль администратора)

### Вариант 1: Установить Homebrew и John the Ripper

1. **Откройте терминал** и выполните:
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```
   - Введите пароль администратора (символы не будут видны - это нормально)
   - Нажмите Enter

2. **Добавьте Homebrew в PATH:**
```bash
eval "$(/opt/homebrew/bin/brew shellenv)"
```

3. **Установите John the Ripper:**
```bash
brew install john-jumbo
```

4. **Подберите пароль:**
```bash
cd ~/Downloads
rar2john Put_k_ekzemplyaru_blanka_1.rar > hash.txt
john --wordlist=/usr/share/dict/words hash.txt
john --show hash.txt
```

---

## 🔧 Альтернативный способ (без пароля администратора)

### Вариант 2: Использовать готовый бинарник

1. **Скачайте готовый бинарник John the Ripper для macOS:**
   - Перейдите на: https://www.openwall.com/john/k/
   - Или используйте готовые сборки для macOS

2. **Используйте скрипт:**
```bash
./crack_rar.sh ~/Downloads/Put_k_ekzemplyaru_blanka_1.rar
```

---

## 💡 Простой перебор (если пароль короткий)

Если пароль простой (4-6 символов, только цифры или простые слова), можно использовать онлайн-сервисы:
- https://www.lostmypass.com/
- https://passwordrecovery.io/

---

## 📋 Пошаговая инструкция (после установки John the Ripper)

```bash
# 1. Перейдите в директорию с файлом
cd ~/Downloads

# 2. Извлеките хеш из RAR
rar2john Put_k_ekzemplyaru_blanka_1.rar > hash.txt

# 3. Проверьте хеш
cat hash.txt

# 4. Подберите пароль (словарная атака - быстрее)
john --wordlist=/usr/share/dict/words hash.txt

# Или брутфорс (медленнее, но полнее)
john hash.txt

# 5. Покажите найденный пароль
john --show hash.txt

# 6. Если нужно продолжить позже
john --restore
```

---

## ⚡ Ускорение процесса

1. **Используйте словарь** вместо брутфорса
2. **Ограничьте длину пароля**, если знаете примерную длину:
```bash
john --min-length=4 --max-length=6 hash.txt
```
3. **Используйте несколько ядер CPU:**
```bash
john --fork=4 hash.txt
```

---

## 🆘 Если ничего не помогает

1. **Проверьте, что файл не повреждён:**
```bash
file ~/Downloads/Put_k_ekzemplyaru_blanka_1.rar
```

2. **Попробуйте другие инструменты:**
   - Hashcat (требует GPU)
   - RAR Password Recovery (платный)
   - Онлайн-сервисы

3. **Если знаете часть пароля**, используйте маску:
```bash
john --mask='?d?d?d?d' hash.txt  # для 4-значного пароля из цифр
```
















