# Glyph Garden

A browser new tab page where animals made of character tiles travel across a grid together, behind a clock, a greeting and a search box.

<!-- Screenshot placeholder: docs/screenshot.png -->

## Using it

- **Pick an animal** from the bar at the top, or press 1–9 and 0.
- **Move the cursor** near them, or **click**. Every animal reacts in its own way; finding out how is part of the fun.
- **Search box:** Enter searches, Shift+Enter adds a line, and the box grows as you type. Text that looks like an address opens directly. The **Search with …** button in the box switches between Google, DuckDuckGo, Kagi and Startpage.
- **Tweaks** (top right) changes how the group moves and looks. Each animal keeps its own settings. Double-click a setting's name to reset it; **Reset** resets them all and **Copy** copies them as text.

## The animals

Butterfly, Jellyfish, Dragonfly, Koi, Frog, Crane, Crab, Betta, Bees, Gecko, Swifts, Manta and Firefly, in picker order.

## The Tweaks

| Setting                   | What it does                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Density                   | How many are on screen                                                                                    |
| Corner to corner          | Travel along the screen diagonal instead of the set direction                                             |
| Direction (°)             | Which way the group travels. 0 is right, 90 is up                                                         |
| Speed                     | How fast they travel                                                                                      |
| Sway                      | How much the whole group drifts left and right of its direction                                           |
| Spread                    | How far individuals fan out from the shared direction                                                     |
| Size                      | How big the nearest ones are                                                                              |
| Farthest depth            | How small the farthest ones get                                                                           |
| Far bias                  | Above 1 puts more of them far away                                                                        |
| Hold course               | How quickly they turn back onto the shared direction                                                      |
| Separation                | How much room they keep from each other                                                                   |
| Meander                   | How much each one wobbles around its course                                                               |
| Tail beat / Wing beat / … | How fast the body animation runs                                                                          |
| Food range (koi)          | How close a pellet must be, in pixels, before they turn toward it                                         |
| React to cursor           | Whether they notice the cursor at all. Clicks still work when it is off                                   |
| Reach                     | How far from the cursor they start to react                                                               |
| Strength                  | How strongly they react, and how many of them join in                                                     |
| Hue shift (°)             | Rotates every colour around the colour wheel                                                              |
| Shimmer                   | How much the tiles twinkle lighter and darker                                                             |
| Characters                | How visible the characters on the tiles are                                                               |
| Cell size, Show grid      | Page-wide: the size of one grid square, and the faint grid lines                                          |
| Animal of the day         | Opens with a different animal each day. If you pick one yourself, it stays until midnight. Off by default |
| Battery saver             | Draws 30 times a second instead of 60, and pauses after a minute without input. Off by default            |
| Your name                 | Adds your name to the greeting                                                                            |

## Install

Build the packages first (see [Development](#development)), or download the zips from a release. `npm run build:ext` writes `dist/chromium`, `dist/firefox` and a zip of each.

### Chrome, Edge and other Chromium browsers

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick the `dist/chromium` folder.
3. Open a new tab. Chrome adds its own bar at the bottom of any new tab page an extension provides; that bar is not part of Glyph Garden.

### Firefox

**Quick test** (removed when Firefox restarts): open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick `dist/firefox/manifest.json`.

**Permanent:** release builds of Firefox only install signed add-ons. Mozilla signs a private ("unlisted") add-on for free; it isn't published anywhere.

1. Make a free account at addons.mozilla.org and create API keys under _Developer Hub → Manage API Keys_.
2. If you build your own copy, change the add-on ID in `manifests/firefox.json` (`browser_specific_settings.gecko.id`) to something unique to you, for example `glyph-garden@yourname`, then run `npm run build:ext`.
3. Sign it:
   ```
   npx web-ext sign --channel=unlisted --source-dir dist/firefox --api-key=YOUR_KEY --api-secret=YOUR_SECRET
   ```
   Or upload `dist/glyph-garden-firefox-<version>.zip` in the Developer Hub and choose **On your own**.
4. Open the signed `.xpi` you get back in Firefox and confirm the install.

To update, bump `version` in `package.json`, rebuild and sign again.

### Zen

Zen hides the normal new tab page by default, so turn it back on first: open `about:config`, search for `zen.urlbar.replace-newtab` and set it to **false**. Then install the Firefox package exactly as above.

## Development

Needs Node LTS.

```
npm install
npm run dev            # dev server
npm run check          # format check, lint, typecheck and unit/golden tests
npm run build          # dist/web
npm run build:ext      # dist/web, dist/firefox, dist/chromium and zips
npm run lint:ext       # web-ext lint on dist/firefox
npm run start:firefox  # run Firefox with the add-on loaded
npm run test:e2e       # browser tests in Chromium and Firefox
```

To add your own animal, see [docs/adding-an-animal.md](docs/adding-an-animal.md).

## Privacy

Glyph Garden stores its settings on your device, makes no network requests and requests no permissions. Searches go straight to the search engine you choose.

## License

[MIT](LICENSE)
