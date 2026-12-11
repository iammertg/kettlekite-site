# kettlekite.com

Studio page for Kettlekite, an independent game studio in Leipzig.
Served by GitHub Pages from `main` (domain in `CNAME`). DNS and the support@ forwarder live at Namecheap.

Each game has its own site and repo on its own subdomain:

| Site | Repo |
| --- | --- |
| https://kettlekite.com | `iammertg/kettlekite-site` (this repo) |
| https://vanityjam.kettlekite.com | `iammertg/kettlekite-vanityjam` |
| https://sundaejam.kettlekite.com | `iammertg/kettlekite-sundaejam` |
| https://crabsiege.kettlekite.com | `iammertg/kettlekite-crabsiege` (public and on Pages since 2026-11-13) |

`assets/kk.css` (layout, type, components) and `assets/fonts/` (Fraunces + Nunito Sans, SIL OFL 1.1, self-hosted) are the shared base. After changing them run `scripts/sync-shared.sh`, which copies them into every `../kettlekite-*` site, then commit and push each site.

After changing anything in `assets/` here, run `scripts/stamp.sh`: it puts each CSS and JS file's content hash in the pages' links (`?v=…`), so a phone that cached the last deploy never runs a new script against an old stylesheet.

## Add a game
1. Copy `kettlekite-vanityjam` to `kettlekite-<slug>`, set `CNAME` to `<slug>.kettlekite.com`, change `assets/theme.css` (colour tokens only), the icon, the screenshot and every page's text. Write `privacy.html` from the game's real data practices.
2. `gh repo create iammertg/kettlekite-<slug> --public --source . --push`, then enable Pages on `main` with the custom domain.
3. Namecheap → Advanced DNS → CNAME `<slug>` → `iammertg.github.io.`
4. Add the game here, from its first TestFlight on (coming soon): a place on the wall of games at the top of `index.html` (5 tiles: one highlight clip, `wall.mp4` with its poster `wall-0.webp`, plus four stills `wall-1…4.webp`, mixing plain play with wins, level starts, rushes and menus; 480 wide for a phone game, 640 for a film game: `ffmpeg -ss <start> -i demo.mp4 -t 6 -an -vf "crop=ih*480/1044:ih,scale=480:1044,fps=24" -c:v libx264 -preset slower -crf 31 -pix_fmt yuv420p -movflags +faststart wall.mp4`. Each column holds one tile of every game, in the shared order of the other columns entered at its own place, and every column's round should add up to about the same height; `assets/home.js` then picks where each column starts so a game never sits beside itself), a row in the games list, and a showcase chapter with floating model renders and the phone film (stage colours in `assets/home.css`). The "Visit" button and the footer privacy link wait until `<slug>.kettlekite.com` answers (Crab Siege, 2026-10-29: listed before its own site went up).
5. App Store Connect: Privacy Policy URL `https://<slug>.kettlekite.com/privacy`, Support URL `https://<slug>.kettlekite.com/support`, Marketing URL `https://<slug>.kettlekite.com`.

No third-party requests anywhere: no web fonts from other hosts, no analytics, no trackers. The privacy pages promise it.
