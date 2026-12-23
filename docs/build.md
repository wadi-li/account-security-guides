# Локальная сборка памяток

Установите зависимости командой `python -m pip install -r requirements.txt`.
Для PDF нужны шрифты DejaVu Sans Condensed и DejaVu Sans Mono. В Linux они обычно находятся в /usr/share/fonts/truetype/dejavu/. В Windows можно указать папку со шрифтами через переменную окружения DEJAVU_FONT_DIR.

Запустите `python build.py` и `python build_site_data.py`. Файлы появятся в out/ и assets/data.js.
