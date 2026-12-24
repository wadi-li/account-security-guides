"""Создаёт локальную JS-копию JSON для работы через file://."""
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]
data = json.loads((root / "assets/yubikey.json").read_text(encoding="utf-8-sig"))
assert all(len(s["states"]) == 6 and set(s["states"]) <= set("ypnu") for s in data["services"])
(root / "assets/yubikey-data.js").write_text("window.KEY_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")

