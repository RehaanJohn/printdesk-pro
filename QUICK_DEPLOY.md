# 🚀 Quick Reference - Deployment Commands

## Pre-Deployment

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Edit .env.local with your Supabase credentials
# Then run database migrations
cd supabase
supabase db push
cd ..

# Test locally
npm run dev
```

## Cloudflare Deployment

```bash
# 1. Build the app
npm run build

# 2. Login to Cloudflare (one-time setup)
npx wrangler login

# 3. Set secrets in Cloudflare (one-time setup)
npx wrangler secret put SUPABASE_URL --env production
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY --env production
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env production

# 4. Deploy to production
npx wrangler deploy --env production

# 5. Verify deployment
npx wrangler tail          # View live logs
```

## Post-Deployment

```bash
# Check deployment status
wrangler deployments list

# View all secrets are set
wrangler secret list --env production

# Tail logs in real-time
wrangler tail --format pretty

# Rollback to previous deployment (if needed)
wrangler rollback
```

## Git Push (Optional)

```bash
# First time
git init
git add .
git commit -m "Initial commit: DreamForge 3D Print"
git remote add origin https://github.com/YOUR_USERNAME/dreamforge3dprint.git
git branch -M main
git push -u origin main

# Subsequent pushes
git add .
git commit -m "Your commit message"
git push
```

## Environment Variables Needed

Your Supabase Project: `osllcbpskwaynaiwxaqx`

Get these from <https://app.supabase.com> (Settings → API):

| Variable                        | Example                                    | Source           |
| ------------------------------- | ------------------------------------------ | ---------------- |
| `SUPABASE_URL`                  | `https://osllcbpskwaynaiwxaqx.supabase.co` | Project URL      |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `eyJ...abc123...`                          | Anon Public Key  |
| `SUPABASE_PUBLISHABLE_KEY`      | `eyJ...abc123...`                          | Anon Public Key  |
| `SUPABASE_SERVICE_ROLE_KEY`     | `eyJ...xyz789...`                          | Service Role Key |

## Common Issues & Fixes

| Issue                         | Fix                                     |
| ----------------------------- | --------------------------------------- |
| `Command not found: wrangler` | `npm install -g wrangler`               |
| `Unauthorized` when deploying | `wrangler login`                        |
| Database not connecting       | Check `.env.local` variables            |
| Secrets not found             | `wrangler secret list --env production` |
| 404 on deployment             | Clear Cloudflare cache, re-deploy       |

## Health Check URLs

After deployment, test these URLs:

```bash
# API Health
curl https://your-app.workers.dev/api/teams

# Expected response if logged in:
# {"teams": [...]}

# Expected response if not logged in:
# {"error": "Unauthorized"}
```

## Next Steps After Deployment

1. ✅ Test app in production
2. ✅ Set up custom domain (Cloudflare → DNS)
3. ✅ Configure email service for invitations
4. ✅ Set up monitoring/alerts
5. ✅ Plan regular backups

---

**Bookmark this file for quick reference!**
