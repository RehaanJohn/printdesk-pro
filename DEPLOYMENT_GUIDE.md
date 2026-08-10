# DreamForge 3D Print - Deployment Guide

## 📋 Prerequisites

1. **Cloudflare Account** - [Sign up](https://dash.cloudflare.com/sign-up)
2. **Supabase Project** - [Create project](https://app.supabase.com)
3. **Node.js** 18+ and npm/yarn

## 🔧 Local Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

Get your Supabase credentials:

1. Go to [app.supabase.com](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - `Project URL` → `SUPABASE_URL`
   - `Anon public key` → `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `Service role key` → `SUPABASE_SERVICE_ROLE_KEY`

Update `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Run Database Migrations

```bash
cd supabase
supabase db push
cd ..
```

Or via the Supabase Dashboard:

1. Go to **SQL Editor**
2. Create a new query
3. Paste the contents of `supabase/migrations/20260511000000_team_collaboration.sql`
4. Run the query

### 4. Start Development Server

```bash
npm run dev
```

Visit `http://localhost:5173`

## 🚀 Deploy to Cloudflare Workers

### 1. Login to Cloudflare

```bash
npx wrangler login
```

### 2. Set Secrets

```bash
npx wrangler secret put SUPABASE_URL --env production
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY --env production
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env production
```

### 3. Deploy

```bash
# Production
npm run build
npx wrangler deploy --env production

# Staging
npx wrangler deploy --env staging
```

### 4. Configure Custom Domain (Optional)

```bash
npx wrangler route create --pattern dreamforge3dprint.com/* --zone-name dreamforge3dprint.com
```

## 🔗 Database Connection Verification

Test the database connection:

```bash
# Development
curl http://localhost:5173/api/teams

# Production
curl https://your-app.workers.dev/api/teams
```

Expected response:

```json
{
  "teams": []
}
```

## 👥 Team Collaboration Features

### Create a Team

```bash
curl -X POST http://localhost:5173/api/teams \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"name": "My Team"}'
```

### Send Team Invitation

```bash
curl -X POST http://localhost:5173/api/teams/invite \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "teamId": "team-id",
    "email": "member@example.com",
    "role": "member"
  }'
```

### Accept Invitation

```bash
curl -X POST http://localhost:5173/api/teams/accept-invite \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"token": "invitation-token"}'
```

## 📝 Environment Variables Reference

| Variable                        | Environment | Required | Description               |
| ------------------------------- | ----------- | -------- | ------------------------- |
| `VITE_SUPABASE_URL`             | Client      | Yes      | Supabase project URL      |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client      | Yes      | Supabase anon key         |
| `SUPABASE_URL`                  | Server      | Yes      | Supabase project URL      |
| `SUPABASE_PUBLISHABLE_KEY`      | Server      | Yes      | Supabase anon key         |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server      | Yes      | Supabase service role key |
| `NODE_ENV`                      | Both        | No       | Environment name          |

## 🔐 Security Checklist

- [ ] `.env.local` is in `.gitignore`
- [ ] Service role key is never exposed in client code
- [ ] Environment variables are set in Cloudflare (not in wrangler.jsonc)
- [ ] Database RLS policies are enabled
- [ ] API routes require authentication

## 📦 Production Checklist

- [ ] All environment variables are set
- [ ] Database migrations are applied
- [ ] SSL/TLS is enabled (automatic with Cloudflare)
- [ ] Monitoring/logging is configured
- [ ] Backup strategy is in place
- [ ] API rate limiting is configured

## 🐛 Troubleshooting

### Missing Environment Variables

```
Error: Missing Supabase environment variable(s)
```

**Solution**: Verify all environment variables are set in `.env.local` (dev) or Cloudflare Secrets (production)

### Database Connection Failed

```
Error: Failed to connect to database
```

**Solution**:

1. Check SUPABASE_URL is correct
2. Verify service role key has access
3. Check Supabase project status

### Authentication Errors

```
Error: Unauthorized: No authorization header provided
```

**Solution**: Include `Authorization: Bearer YOUR_TOKEN` header in requests

## 🆘 Support

For issues, check:

1. [Cloudflare Docs](https://developers.cloudflare.com/)
2. [Supabase Docs](https://supabase.com/docs)
3. [TanStack Router Docs](https://tanstack.com/router/latest)
