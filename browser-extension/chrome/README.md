# Ultron Browser Pilot for Chrome

This is the Chrome Manifest V3 extension for the web Browser Pilot.

## Install for local testing

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select this `browser-extension/chrome` folder and accept Chrome's site-access permission.
5. Open the extension menu and enable **Ultron Browser Pilot**.
6. Reload the Ultron web tab once so its content script can connect.

The extension injects a small content script into ordinary HTTP/HTTPS pages. It can display a red cursor and execute explicitly dispatched click, type, scroll, and read commands. It asks before actions by default. Password, PIN, OTP, CVV, and card fields are blocked.

The experimental setting is deliberately limited: it may skip confirmation for scrolling only. It does not bypass confirmation for typing or high-impact actions.

## Current integration status

The extension scaffold is separate from the hosted assistant. The web app still needs its authenticated command/approval bridge and UI wiring before Ultron can dispatch model-generated browser actions to this extension. Installing the extension alone does not enable remote AI control.

Chrome's own internal pages (`chrome://`), extension pages, and browser settings are not controllable by content scripts.
