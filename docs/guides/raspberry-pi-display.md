# Raspberry Pi as a Display

For a Raspberry Pi that only shows HomeGlow, with the HomeGlow server running on
another machine. The Pi's whole job is then the browser, so what matters is how
Chromium draws the page.

## Start Chromium full screen

On Raspberry Pi OS (64-bit), add this line to `~/.config/labwc/autostart`, with
your server's address, and reboot:

```bash
chromium http://YOUR-SERVER:3000 --kiosk --noerrdialogs --disable-infobars --no-first-run --force-prefers-reduced-motion &
```

This follows Raspberry Pi's own
[kiosk tutorial](https://www.raspberrypi.com/tutorials/how-to-use-a-raspberry-pi-in-kiosk-mode/).
`--force-prefers-reduced-motion` is the addition: animated themes hold still.
Leave it out if you want the motion.

Close any Chromium that is already open first. A second one joins the first and
ignores these options.

## Typing on the touchscreen

Raspberry Pi OS's own on-screen keyboard can open behind a full-screen browser,
so HomeGlow brings one. It appears when you tap a text field, and the down arrow puts it
away. Typing on a USB or Bluetooth keyboard puts it away too.

If two keyboards appear, turn one off: HomeGlow's under **Admin Panel → Displays
→ This Display → Touch**, or the Pi's in its Control Centre. HomeGlow's can't
type into text fields inside plugins.

## Check that the graphics chip is in use

Open `chrome://gpu` in Chromium on the Pi. **Compositing** and
**Rasterization** should say *Hardware accelerated*. If they say *Software only*,
the processor is drawing every pixel, and no HomeGlow setting makes up for it:

- Turn on **Settings → System → Use graphics acceleration when available**.
- Update with `sudo apt update && sudo apt full-upgrade`, then reboot.

## Settings that help

- **Theme:** Classic has no moving background. It is the lightest one.
- **Photos:** photos uploaded to HomeGlow are sent at their full size. Shrink them
  to about 1920 pixels wide before uploading, or use Immich, which sends
  a smaller preview.
- **Screensaver:** of the photo layouts, *Fit* is the lightest. *Ambient* blurs a
  full-screen copy of each photo.
- **Resolution:** 1920×1080 is plenty. A Pi 4 has four times the pixels to draw at
  4K.

## If it is still slow

Hold **Shift** and press **Esc** in Chromium for its task manager, and leave the
dashboard alone for a minute. A HomeGlow tab that stays busy while nothing is
moving usually means a plugin: turn plugins off one at a time to find it.
