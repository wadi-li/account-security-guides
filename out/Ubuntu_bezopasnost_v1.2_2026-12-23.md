# Ubuntu: защита Ubuntu One и входа в систему

**Версия 1.2 от 23.12.2026** · файл `Ubuntu_bezopasnost_v1.2_2026-12-23.md`

Ubuntu One без SMS, Authenticator, бумажные коды, шифрование диска и YubiKey для входа и sudo

> Для Ubuntu 26.04 LTS (GNOME). Ubuntu One SMS не использует вообще. Важно: YubiKey Security Key NFC умеет только FIDO2/U2F, а 2FA Ubuntu One работает по OATH. Поэтому Ubuntu One защищаем Authenticator и бумажными кодами, а ключом — вход в систему, sudo, SSH и аккаунты Microsoft/Google в браузере.

## Раздел 1. Основная защита: Ubuntu One без SMS, Authenticator, система

### Минимальный

- [ ] Для аккаунта Ubuntu One откройте **login.ubuntu.com**. Войдите или создайте аккаунт.
- [ ] Установите приложение-аутентификатор на телефон. Включите автоматическую установку времени.

### Необходимый / комфортный

- [ ] В настройках Ubuntu One найдите двухэтапную проверку. Следуйте подсказкам и отсканируйте QR-код в приложении.
- [ ] Введите код из приложения на сайте. Сохраните резервные коды отдельно от телефона.
- [ ] Если вход или настройка не проходит, откройте обычное окно браузера. Если сервис доступен из вашей сети, отключите VPN и попробуйте снова. Проверьте также расширения VPN. Подробнее см. docs/vpn.md.

### Аппаратный

- [ ] Аппаратный Security Key NFC не создаёт коды для Ubuntu One. Для входа в компьютер с Ubuntu см. раздел 3.

## Раздел 2. Мастер-пароль и восстановление

### Минимальный

- [ ] Мастер-пароль менеджера паролей (например, KeePassXC) — фраза из 5–6 случайных слов, записана на бумаге, хранится отдельно.
- [ ] Бумажные коды Ubuntu One: **Add a new authentication device → Printable Backup Codes → Add device** → 25 кодов → **Print codes**. Использованный код зачёркивайте.
- [ ] Ключ восстановления шифрования диска, который показал установщик, запишите и храните офлайн.

### Необходимый / комфортный

- [ ] Новый набор бумажных кодов **отменяет старый** — распечатайте заново, старую бумагу уничтожьте.
- [ ] Без бумажных кодов и второго устройства потеря телефона означает потерю доступа к Ubuntu One.
- [ ] Отдельной защиты кодов нет: новый набор выпускает только вошедший пользователь, поэтому 2FA — в режиме Always.
- [ ] LUKS: добавьте запасную парольную фразу (`sudo cryptsetup luksAddKey <раздел>`) и сохраните копию заголовка (`sudo cryptsetup luksHeaderBackup <раздел> --header-backup-file luks-header.img`) на внешний носитель.

### Аппаратный

- [ ] Перед правкой PAM откройте отдельный терминал `sudo -i` и не закрывайте его, пока не проверите вход.
- [ ] Держите загрузочную флешку Ubuntu (Live USB) — с неё можно исправить PAM, если вход заблокирован.
- [ ] Бумажные коды, ключ восстановления диска и запасной YubiKey храните в **разных** местах.

## Раздел 3. YubiKey Security Key NFC (прошивка 5.7+) в Ubuntu: sudo, вход, SSH

### Минимальный

- [ ] Пакеты: `sudo apt install libfido2-1 yubikey-manager libpam-u2f pamu2fcfg` (правила udev для ключа ставятся вместе с libfido2).
- [ ] Прошивка: `ykman info` → строка Firmware version — 5.7 или новее.
- [ ] ПИН FIDO2: `ykman fido access change-pin`. Для каждого ключа — свой ПИН.
- [ ] Passkey для Microsoft и Google регистрируются в браузере так же, как в пакетах для этих аккаунтов: выбирайте «Ключ безопасности».

### Необходимый / комфортный — sudo

- [ ] Основной ключ: `pamu2fcfg -u $USER > u2f_mappings` → коснитесь ключа.
- [ ] Запасной ключ: `pamu2fcfg -n >> u2f_mappings` → коснитесь. В файле должна быть **одна строка** вида `пользователь:...:...`.
- [ ] Перенесите файл из домашнего каталога: `sudo mv u2f_mappings /etc/u2f_mappings`, `sudo chown root:root /etc/u2f_mappings`, `sudo chmod 644 /etc/u2f_mappings`.
- [ ] В `/etc/pam.d/sudo` **после** `@include common-auth`: `auth required pam_u2f.so authfile=/etc/u2f_mappings cue` — пароль плюс касание.
- [ ] Проверка в новом терминале: `sudo echo test` с ключом — успех, без ключа — отказ.

### Аппаратный — вход в систему и SSH

- [ ] Та же строка в `/etc/pam.d/gdm-password` после `@include common-auth` — вход в GNOME и разблокировка экрана: пароль плюс ключ.
- [ ] Проверьте: Super+L → разблокировать с ключом; затем без ключа — должен быть отказ.
- [ ] Ключ SSH на YubiKey: `ssh-keygen -t ed25519-sk` — касание при каждом подключении.
- [ ] Потеря ключа: войдите запасным, удалите фрагмент потерянного ключа из `/etc/u2f_mappings`, зарегистрируйте новый.
- [ ] Блокировка входа: Live USB → смонтируйте диск → закомментируйте строку pam_u2f.

## История версий

| Версия | Дата | Изменения |
|---|---|---|
| 1.2 | 23.12.2026 | Упрощены первые шаги. Добавлены рекомендации по подключению и отдельная инструкция по FIDO2. |
| 1.1 | 22.12.2026 | Обновлена ссылка на справку Ubuntu One: страница переехала на новый адрес. Инструкции не менялись. |
| 1.0 | 21.12.2026 | Первая редакция для Ubuntu 26.04 LTS. |

## Источники

- [Ubuntu SSO: 2-factor authentication FAQ](https://wiki.ubuntu.com/SSO/FAQs/2FA)
- [Yubico: pam-u2f](https://developers.yubico.com/pam-u2f/)
- [Yubico: Ubuntu Linux login guide (U2F)](https://support.yubico.com/s/article/Ubuntu-Linux-login-guide-U2F)
- [Ubuntu 26.04 LTS release notes](https://documentation.ubuntu.com/release-notes/26.04/summary-for-lts-users/)
- [Ubuntu Server: 2FA with TOTP/HOTP](https://ubuntu.com/server/docs/how-to/security/two-factor-authentication-with-totp-or-hotp/)
