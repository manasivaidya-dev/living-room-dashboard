# Living Room Dashboard

A full-screen web page for a Fire TV. It shows the time, New York City weather and subway times over a sky that follows the sun. You can swap the sky for a picture from a gallery by typing or speaking a command.

**Status:** step 1 built (clock, weather, sky). The rest is planned.

## Where it lives

- **Code:** https://github.com/manasivaidya-dev/living-room-dashboard
- **Live page:** GitHub Pages, at `https://manasivaidya-dev.github.io/living-room-dashboard/` (not enabled yet)
- **Runs in:** the web browser on the Fire TV

The page is static, meaning there is no server of our own to run. No home computer needs to stay on.

## The default display

| Part | What it shows | Where it comes from |
|---|---|---|
| Clock | Time and date, New York time | The TV's clock |
| Weather | Current conditions, next hours, next days | Open-Meteo (no key needed) |
| Subway | Next 3 trains per line at a station you choose (kept private, see below) | MTA live feeds (no key needed) |
| News | Top 5 headlines, NYT or Tech (Hacker News); Left/Right on the remote switches | NYT RSS, Hacker News API |
| Art | One public-domain painting per day, linked to its Met page | Met Museum Open Access API |
| Background | Sky that changes with sunrise and sunset | Calculated in the page |
| Picture | A gallery image in place of the sky, on request | `gallery.json` and `images/` |

Design rules:

- Readable from across the room
- Works with only the arrow keys and Select
- Keeps text away from the screen edges, which some TVs crop
- If a source fails, that part says so and the rest keeps working

## Voice and commands

The microphone on the Fire TV remote goes to Alexa, not to the web page. Voice therefore works in two separate steps.

### 1. Opening the dashboard

Create a routine in the Alexa app:

- **When you say:** "switch to my default display"
- **Action:** a custom action, "open Silk" (Silk is Amazon's browser)

Set up Silk so the dashboard is what appears, by leaving it as the open tab.

**To test on the TV:** whether Silk returns to the dashboard every time. If it doesn't, the fallback is a private Alexa skill that opens the address directly.

### 2. Commands inside the dashboard

**First version: a command box.** Select the box, then hold the mic button and speak, or type. This needs no extra services.

**To test on the TV:** whether the mic button dictates into the box on this model.

| Command | Result |
|---|---|
| "picture of the beach" | Shows a gallery image tagged `beach` |
| "next picture" | Shows another image with the same tag |
| "show the sky" | Goes back to the changing sky |
| | "show subway" / "hide subway" | Shows or hides subway times |
| "default display" | Resets everything |

If nothing matches, the page says so and lists the tags it does have.

**Later version: hands-free.** A private Alexa skill could take commands such as "Alexa, ask my display for the beach". It needs an Amazon developer account and a small online relay to pass the command to the page.

## Picture gallery

Pictures go in `images/` and are described in `gallery.json`:

```json
[
  { "file": "images/beach-01.jpg", "tags": ["beach", "ocean", "summer"] },
  { "file": "images/skyline-01.jpg", "tags": ["city", "skyline", "new york"] }
]
```

Only pictures in this list can be shown. Use pictures you took or have permission to publish.

## Subway times

The page reads the MTA's public GTFS-realtime feeds directly (no key, no secrets). Times refresh every 30 seconds.

Which station is shown is deliberately **not in this repository**. Open the page once as `<site-url>/#<code>`; the setting is saved in that browser only (localStorage) and the code is removed from the address bar. The format is documented in `app.js`. Without it the panel says "Subway not set up on this device."

## What is public

Assume anyone can read everything in this repository and on the live page. Keep these out:

- Addresses, keys and passwords
- Family photos
- Full names, and when the home will be empty

## Files

```text
living-room-dashboard/
├── README.md
├── index.html              the dashboard
├── app.js                  dashboard logic
├── gallery.json            picture list and tags
├── images/                 gallery pictures
└── .github/workflows/
    └── ci.yml              lint, secret scan, CodeQL
```

## Build plan

- [x] **1. Basics:** clock, weather and sky (GitHub Pages not enabled yet)
- [ ] **2. TV check:** readability, remote control, screensaver, opening by voice
- [ ] **3. Gallery and command box**
- [x] **4. Subway times** (live, no secrets)
- [ ] **5. Optional:** private Alexa skill for hands-free commands

## Still to decide

- Fire TV model
- Which pictures go in the gallery

## Checks and merging

Every pull request runs lint, a secret scan (gitleaks) and CodeQL. `master` is protected: changes go through a pull request with passing checks, and only the repo owner merges.
