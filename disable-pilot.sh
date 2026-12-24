#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
ANDROID="$ROOT/android/src-tauri/gen/android"

MANIFEST="$ANDROID/app/src/main/AndroidManifest.xml"
PLUGIN="$ANDROID/app/src/main/java/com/ultron/phone/PilotPlugin.kt"

if [[ ! -f "$MANIFEST" ]]; then
    echo "ERROR: AndroidManifest.xml not found: $MANIFEST"
    exit 1
fi

python3 - "$MANIFEST" <<'PY'
import sys
import xml.etree.ElementTree as ET

path = sys.argv[1]
tree = ET.parse(path)
root = tree.getroot()

android = "{http://schemas.android.com/apk/res/android}"

# Remove the Accessibility service declaration.
for service in list(root.findall("application/service")):
    if service.get(android + "name", "").endswith(".PilotService"):
        root.find("application").remove(service)

# Remove the launcher-app query used only by Pilot.
queries = root.find("queries")
if queries is not None:
    for intent in list(queries.findall("intent")):
        actions = [
            a.get(android + "name", "")
            for a in intent.findall("action")
        ]
        categories = [
            c.get(android + "name", "")
            for c in intent.findall("category")
        ]
        if (
            "android.intent.action.MAIN" in actions
            and "android.intent.category.LAUNCHER" in categories
        ):
            queries.remove(intent)

ET.indent(tree, space="    ")
tree.write(path, encoding="utf-8", xml_declaration=True)
print("Pilot Accessibility service removed from AndroidManifest.xml")
PY

# Make Pilot unavailable through its native plugin.
if [[ -f "$PLUGIN" ]]; then
    python3 - "$PLUGIN" <<'PY'
import sys

path = sys.argv[1]
with open(path, encoding="utf-8") as f:
    source = f.read()

source = source.replace(
    'put("state", if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) "old" else if (PilotService.on == null) "off" else "ready")',
    'put("state", "off")'
)

source = source.replace(
    'activity.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))\n        invoke.resolve()',
    'invoke.reject("Pilot is disabled in this Lite build")'
)

source = source.replace(
    'val service = PilotService.on ?: return invoke.reject("off")',
    'return invoke.reject("Pilot is disabled in this Lite build")'
)

with open(path, "w", encoding="utf-8") as f:
    f.write(source)

print("Pilot native commands disabled")
PY
fi

echo "Ultron Lite preparation completed."
