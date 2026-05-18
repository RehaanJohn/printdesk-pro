# 📋 Pre-Deployment Checklist

## Before Going Live

### Supabase Setup ✅

- [ ] Supabase project created
- [ ] Database name confirmed (project_id: `osllcbpskwaynaiwxaqx`)
- [ ] Authentication enabled
- [ ] RLS policies created
- [ ] Database migrations applied

### Environment Configuration ✅

- [ ] `.env.local` created with all required variables
- [ ] `.env.local` is in `.gitignore`
- [ ] `SUPABASE_URL` verified
- [ ] `VITE_SUPABASE_PUBLISHABLE_KEY` (anon key) obtained
- [ ] `SUPABASE_PUBLISHABLE_KEY` (anon key) for server
- [ ] `SUPABASE_SERVICE_ROLE_KEY` obtained (keep secret!)

### Application ✅

- [ ] Dependencies installed (`npm install`)
- [ ] Development server tested (`npm run dev`)
- [ ] Database migrations applied (`supabase db push`)
- [ ] API endpoints tested
- [ ] Team collaboration features working

### Cloudflare Setup ✅

- [ ] Cloudflare account created
- [ ] Wrangler CLI installed (`npm install -g wrangler`)
- [ ] Wrangler authenticated (`wrangler login`)
- [ ] `wrangler.jsonc` configured with correct project name
- [ ] Environment secrets ready

### Deployment Configuration ✅

- [ ] `wrangler.jsonc` has production environment
- [ ] Secrets configured in Cloudflare
- [ ] Custom domain ready (optional)
- [ ] Git repository initialized (if applicable)

### Security Review ✅

- [ ] No secrets in wrangler.jsonc
- [ ] No sensitive keys in repository
- [ ] RLS policies restrict data access
- [ ] API authentication middleware active
- [ ] CORS configured (if needed)

### Testing ✅

- [ ] Login/authentication works
- [ ] Orders CRUD operations work
- [ ] Team creation works
- [ ] Invitations send successfully
- [ ] Accept invitation flow works
- [ ] Pricing calculations accurate

### Performance ✅

- [ ] Build completes without errors
- [ ] Bundle size reasonable
- [ ] Images optimized
- [ ] API response times acceptable

### Monitoring ✅

- [ ] Error logging configured
- [ ] Database monitoring enabled
- [ ] Cloudflare analytics enabled
- [ ] Alert notifications set up (optional)

### Documentation ✅

- [ ] README.md complete
- [ ] DEPLOYMENT_GUIDE.md updated
- [ ] API documentation available
- [ ] Environment variables documented

---

## Deployment Steps

### 1. Final Code Preparation

```bash
npm run lint          # Check code quality
npm run build         # Build production version
npm run preview       # Preview production build locally
```

### 2. Git Setup (if not done)

```bash
git init
git add .
git commit -m "Initial commit: DreamForge 3D Print with team collaboration"
git remote add origin https://github.com/YOUR_USERNAME/dreamforge3dprint.git
git branch -M main
git push -u origin main
```

### 3. Cloudflare Deployment

```bash
# Login if not already done
wrangler login

# Set environment secrets (production)
wrangler secret put SUPABASE_URL --env production
wrangler secret put SUPABASE_PUBLISHABLE_KEY --env production
wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env production

# Deploy to production
npx wrangler deploy --env production
```

### 4. Verify Deployment

```bash
# Check deployment status
wrangler deployments list

# Test API endpoint
curl https://your-app.workers.dev/api/teams
```

### 5. Post-Deployment

- [ ] Test all features in production
- [ ] Monitor error logs
- [ ] Check Cloudflare analytics
- [ ] Set up custom domain (if applicable)
- [ ] Configure email notifications (if applicable)

---

## Troubleshooting Deployment

### Issue: Secrets not recognized

**Solution**:

```bash
# Verify secrets are set
wrangler secret list --env production

# Re-add if missing
wrangler secret put SUPABASE_URL --env production
```

### Issue: Database connection fails

**Solution**:

1. Verify SUPABASE_URL is correct in Cloudflare secrets
2. Check Supabase project is active
3. Verify service role key has correct permissions
4. Run: `wrangler tail` to see logs

### Issue: CORS errors

**Solution**:

1. Check request origin is allowed
2. Update CORS settings in Cloudflare if needed
3. Verify API routes allow the request origin

### Issue: Build fails

**Solution**:

1. Run `npm install` to ensure dependencies
2. Check `npm run build` locally for errors
3. Review error logs from wrangler
4. Verify Node.js version compatibility

---

## Post-Deployment Monitoring

### Daily

- [ ] Check error logs
- [ ] Monitor database connections
- [ ] Review API response times

### Weekly

- [ ] Analyze Cloudflare analytics
- [ ] Review usage patterns
- [ ] Check for security issues

### Monthly

- [ ] Review performance metrics
- [ ] Plan capacity upgrades if needed
- [ ] Update dependencies if available

---

**Ready to deploy? Follow the Deployment Steps above!**
