#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
ANDROID="$ROOT/android/src-tauri/gen/android"
MANIFEST="$ANDROID/app/src/main/AndroidManifest.xml"

if [[ ! -f "$MANIFEST" ]]; then
    echo "ERROR: AndroidManifest.xml not found"
    exit 1
fi

python3 - "$MANIFEST" <<'PY'
import re
import sys

path = sys.argv[1]

with open(path, "r", encoding="utf-8") as f:
    xml = f.read()

# Remove only the Pilot Accessibility service.
pattern = (
    r'\s*<!-- Pilot: off until you switch it on.*?-->\s*'
    r'<service\b(?=[^>]*android:name="\.(?:PilotService)")'
    r'[^>]*>.*?</service>'
)

xml_new, count = re.subn(
    pattern,
    "",
    xml,
    count=1,
    flags=re.DOTALL
)

if count != 1:
    raise SystemExit(
        "ERROR: PilotService declaration not found. "
        "Manifest was not changed."
    )

# Remove the launcher-app query used by Pilot.
xml_new = re.sub(
    r'\s*<!-- Pilot: find and open the app you name\. -->\s*'
    r'<intent>\s*'
    r'<action android:name="android.intent.action.MAIN"\s*/>\s*'
    r'<category android:name="android.intent.category.LAUNCHER"\s*/>\s*'
    r'</intent>',
    '',
    xml_new,
    count=1
)

# Keep the original XML namespace declaration and formatting.
with open(path, "w", encoding="utf-8") as f:
    f.write(xml_new)

print("Pilot Accessibility service removed.")
print("Android XML namespace preserved.")
PY

# Verify that PilotService is no longer declared.
if grep -q 'android:name=".PilotService"' "$MANIFEST"; then
    echo "ERROR: PilotService is still present!"
    exit 1
fi

echo "Ultron Lite preparation completed successfully."
