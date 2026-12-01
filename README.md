# MAWA KART — build 26.11.30-03

3D arcade racing game for PC and mobile. Three.js ES modules; Google login and Firebase Realtime Database.

## Play
GitHub Pages: https://mawasetiawan.github.io/gokart-game/ (enable Pages from main / root in Settings if not already enabled). Offline practice is available without an account.

## First-time setup
1. Upload the original supplied GLB as assets/karts/junior.glb. Alternatively import it in the garage for a local session.
2. In the existing mawa-game Firebase console, Realtime Database > Rules, merge the **gokart_v1** object from firebase/gokart-rules-fragment.json inside the existing top-level rules object. Do not replace or remove any existing game rules. Publish only after testing. The game does not modify Firebase rules automatically. No billing changes are needed.
3. Ensure Google sign-in is enabled and mawasetiawan.github.io is an authorized domain in Firebase Authentication (already used by the earlier game).
4. Pages: Settings > Pages > Deploy from a branch > main > /(root) > Save.

## Controls
WASD: acceleration, steering and reverse. Hold Space to brake; tap twice to jump. Shift: boost. R: reset. Mobile touch buttons supported.

## Architecture
- src/catalog.mjs: vehicle/map catalog and tuning
- src/physics.mjs: arcade handling and lap checkpoints
- src/graphics.mjs: Three.js scene / GLB loader and preview
- src/input.mjs: keyboard and multitouch
- src/race.mjs: game loop, HUD, chase camera and remote interpolation
- src/online.mjs: auth, presence, invites, host party and room replication
- assets/ui: local licensed SVG artwork, see ASSETS.md

Two procedural prototype circuits, three laps. Online client-authoritative movement, not anti-cheat hardened. Real multi-account testing is required after enabling the rules. The existing game's database paths remain unchanged.

## Race HUD update
Live HUD shows position, lap, speed, boost and map. All racers finish or 30 seconds after first finish (10 minute hard limit); unfinished racers are DNF. Results order uses millisecond finish times encoded in the existing validated progress field, no Firebase rules change needed. Client-authoritative; disconnection or lost packets can affect completion visibility. Finished position records are retained in the race room for results.

## Developer Mode
Owner Google account + local 3×3 pattern. Pattern is a UI lock, not a server authorization. Connect a fine-grained GitHub token limited to this repo (Contents read/write, expiry). Token is held in memory and cleared on close. Connect before editing; import GLB, optional thumbnail, adjust sliders and Publish. Atomic commit stores catalog and assets. Avoid deleting while racing. Updated Firebase rules are required for non-Junior IDs. No billing changes.

## Remember GitHub token (v06)
Opt-in checkbox defaults on for this owner-requested workflow. Once a token connects successfully, AES-GCM ciphertext is stored in localStorage per Google UID, with a unique random salt and PBKDF2-SHA256 (600,000 iterations) derived from the unlocked pattern. The token is decrypted and connected only after pattern unlock. Closing the editor clears plaintext session state; Forget Token removes the saved ciphertext and disconnects. A 3x3 pattern has low entropy and a static website cannot protect credentials from malicious same-origin scripts or a compromised browser. Use only a trusted private device, a fine-grained repository-limited expiring token, and revoke if compromised. No tokens in repo, Firebase, or URLs. Existing token cannot be recovered from v05; paste once in v06.

## Map Editor (v07)
Developer > Map Editor. Pen click/drag, Select/Shift, Box Select, pan and zoom, undo/redo, local/global point smoothing, curve tension, start point and reverse direction. Close loop and publish to assets/maps/catalog.json. Custom maps use shared sampled spline for 3D road, race physics, minimap and lap progress. Area 100–1600m per axis, road 5–40m, 4–160 points. New Firebase rules required for multiplayer custom map IDs and extended x/z bounds. Do not update/delete maps during a race; clients need the latest deployed map catalog. Built-in maps unchanged. No billing.
