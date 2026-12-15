# Batsy in DreamForge

Batsy (Jonathan's assistant on the workstation, `batsy/shop/` in the batsy repo) runs the printing side:

- **Virtual Slicer** (`/slicer`): drop a customer's STL/3MF/OBJ/STEP; Batsy measures it, slices it with OrcaSlicer
  (material, layer height, infill, walls, supports, brim, scale, orientation, copies per plate) and prices it with
  the Pricing page's rates. Confirm and it's queued, and it appears on the order board.
- **Slice with Batsy** on a pending order card: links that order to Batsy to add its files.
- **Printer** (`/printer`): Batsy's print queue (drag to reorder), the printer live, print / pause / stop, reprints.
  Only the admin (Jonathan) prints. A stopped or failed print's real filament and hours are worked out from the
  G-code and written to the order's **failed prints** and **production cost**.
- **Ask Batsy** (`/brain`): the local model answers quick questions, Claude on the workstation the hard ones.

These pages need Batsy, so they work on the workstation's copy of the site (http://workstation:3000 over
Tailscale), not on Vercel. Batsy knows who you are by your Tailscale login; the admin adds staff with
`batsy shop staff add their-login@gmail.com Name`.

## Workstation setup (once)
```sh
cd ~/elco/printdesk-pro && npm install && npm run build
batsy shop supabase --env ~/elco/printdesk-pro/.env   # Batsy writes orders/costs/failures back, reads prices
cp deploy/dreamforge.service ~/.config/systemd/user/ && systemctl --user daemon-reload
systemctl --user enable --now dreamforge
```
`npm run dev` runs it with hot reload (and Batsy); `npm run dev:next` is plain `next dev` without Batsy.

## The Vercel copy (printdesk-pro.vercel.app)
Vercel serves only the app. It has no database access and no Batsy: every visitor's *browser* calls the workstation over Tailscale
HTTPS, and Batsy identifies them there (Tailscale tells it who they are). Off Tailscale, or not on the team list, the page says why
and shows nothing from the ERP.
```sh
# on the workstation, once (also enable "HTTPS Certificates" under DNS in the Tailscale admin console)
tailscale serve --bg --https=443 3000          # -> https://<workstation>.<tailnet>.ts.net  (tailnet only; do NOT use `funnel`)
systemctl --user restart dreamforge            # picks up ALLOWED_ORIGINS from the service file
# in Vercel (Project -> Settings -> Environment Variables), then redeploy:
#   NEXT_PUBLIC_WORKSTATION_URL = https://<workstation>.<tailnet>.ts.net
```
Each browser can also be pointed at the workstation from the "can't reach" screen (saved in that browser).
- Who is it: `tailscale serve` adds `Tailscale-User-Login`; server.mjs believes it only on a loopback connection (edge.mjs), Batsy only
  with the proxy key. A loopback request that came through any other proxy (Funnel, a tunnel) is refused, not treated as you.
- Which sites may call the workstation: `ALLOWED_ORIGINS` (exact origins; default the Vercel site). No cookies, never `*`.
- Devices shared into the tailnet from another account, or tagged devices, don't get a `Tailscale-User-Login`: use the direct address.
- The offline cache (`df-sw.js`) also covers the Vercel copy's calls; the page shell itself comes from Vercel.

## Install DreamForge on a phone

Connect the phone to the workstation's Tailscale network and open the HTTPS address shown by `tailscale serve status`. Use the same address each time so the installed app shares the intended workstation origin and storage. The phone needs a Tailscale login that Batsy recognizes as staff or admin.

- **iPhone and iPad.** Open the URL in Safari, tap Share → Add to Home Screen, and enable Open as Web App if shown.
- **Android.** Open the URL in Chrome and choose Install app or Add to Home screen. When Chrome offers an install prompt, DreamForge also exposes it in Settings.

The home-screen icon opens the dashboard. Swipe the dock or use its page controls to reach the other modules and activity. The centre Find button opens workspace search. Existing cached reads can remain available when the connection drops. Live operations and unsaved changes require a workstation connection.

## The database goes through the workstation
No logins: Batsy knows you by Tailscale address, and the browser never talks to Supabase. `/api/db/*` on the
workstation (`db-gateway.mjs`) checks who you are, then talks to Supabase with `SUPABASE_SERVICE_ROLE_KEY`
(put it in `.env.local`, which git ignores; `.env` is committed). It caches everything in `~/.local/share/dreamforge/db.sqlite`:
- a full copy of every table, kept live by Supabase Realtime, that answers reads when Supabase is down;
- writes made while Supabase is down are applied locally at once and replayed in order when it's back;
- product pictures, and who each address is (so a Batsy restart doesn't lock anyone out).
The browser also keeps the last pages and data it saw (`public/df-sw.js`), so it still shows them read-only
if the workstation itself is unreachable. Health: `curl http://workstation:3000/api/db/_status`.
