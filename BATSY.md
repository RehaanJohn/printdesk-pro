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
