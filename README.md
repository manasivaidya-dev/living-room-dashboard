# Living Room Dashboard

A full-screen web page for a Fire TV. It shows the time, New York City weather, chores and commute times over a sky that follows the sun. You can swap the sky for a picture from a gallery by typing or speaking a command.

**Status:** step 1 built (clock, weather, chores, sky). The rest is planned.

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
| Chores | Today's list, which can be ticked off with the remote | `chores.json` |
| Commute | Minutes to work, and when that was last checked | `commute.json`, made by a scheduled job |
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
| "show chores" / "hide chores" | Shows or hides the chore list |
| "show commute" / "hide commute" | Shows or hides commute times |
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

## Commute times without publishing addresses

Home address, work address and maps key are **never** written in this repository. They are stored as encrypted GitHub Actions secrets:

| Secret | Contents |
|---|---|
| `MAPS_API_KEY` | Key from the maps service |
| `HOME_LOCATION` | Starting point |
| `WORK_LOCATION` | Destination |

How it works:

1. A scheduled GitHub job reads the secrets.
2. It asks the maps service for the current travel time.
3. It publishes only the result, for example:

```json
{ "label": "Work", "minutes": 34, "checkedAt": "2027-01-04T08:10:00-05:00" }
```

Safeguards:

- Use a nearby intersection or station instead of an exact address
- Never print locations, routes or the maps service's reply in the job log, because logs of a public repository are public
- Don't publish street names, distance or route
- Publish the result with the site instead of committing it, so no history builds up
- Limit the maps key to the one service it needs, and set a spending cap

Scheduled jobs can run late, so the page always shows when the time was checked.

**Subway option:** showing service status for chosen lines would need no addresses at all, though it would publish which lines you follow.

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
├── chores.json             chore list
├── gallery.json            picture list and tags
├── images/                 gallery pictures
└── .github/workflows/
    └── publish.yml         gets commute times, publishes the site
```

Example `chores.json`:

```json
[
  { "name": "Take out recycling", "days": ["Tue"] },
  { "name": "Water the plants", "days": ["Wed", "Sun"] }
]
```

## Build plan

- [x] **1. Basics:** clock, weather, chores and sky (GitHub Pages not enabled yet)
- [ ] **2. TV check:** readability, remote control, screensaver, opening by voice
- [ ] **3. Gallery and command box**
- [ ] **4. Commute times**
- [ ] **5. Optional:** private Alexa skill for hands-free commands

## Still to decide

- Fire TV model
- Commute by car, subway or something else
- Which pictures go in the gallery
