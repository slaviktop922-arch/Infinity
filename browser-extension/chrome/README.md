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

The hosted web assistant is wired to this extension through an authenticated command queue. Keep the Ultron web tab open (it may stay in the background); the extension operates on the active website tab, asks for approval on navigation/click/type, and returns the result to the assistant. Enable **Pilot mode** in the Ultron web HUD after enabling the extension. The web server must be deployed with `OPENJARVIS_WEB_DEPLOYMENT=true` and its normal API-key authentication configured.

Chrome's own internal pages (`chrome://`), extension pages, and browser settings are not controllable by content scripts.
