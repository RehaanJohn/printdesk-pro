# 🖨️ DreamForge 3D Print - 3D Print Management System

A full-stack web application for managing 3D print orders, pricing calculations, social media tracking, and team collaboration built with TanStack Start, React, Supabase, and Cloudflare Workers.

## ✨ Features

- 📊 **Dashboard** - Revenue stats and past orders overview
- 🛒 **Order Management** - Create and track print orders with pricing
- 💰 **Pricing Calculator** - Dynamic pricing based on materials, time, and overhead
- 📸 **Social Media Integration** - Track Instagram posts
- 👥 **Team Collaboration** - Send invitations and manage team members
- 🔐 **Secure Authentication** - Supabase Auth with RLS
- 🌐 **Global Deployment** - Cloudflare Workers edge deployment

## 🛠️ Tech Stack

- **Frontend**: React 18, TanStack Router, TanStack Query
- **Styling**: Tailwind CSS, Radix UI
- **Backend**: Node.js, TanStack Start
- **Database**: Supabase (PostgreSQL)
- **Deployment**: Cloudflare Workers
- **Form Handling**: React Hook Form
- **UI Components**: Shadcn/ui

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Cloudflare account

### Installation

1. **Clone and Install**

```bash
npm install
```

1. **Setup Environment Variables**

```bash
cp .env.example .env.local
```

Update `.env.local` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

1. **Run Database Migrations**

```bash
cd supabase
supabase db push
cd ..
```

1. **Start Development Server**

```bash
npm run dev
```

Visit `http://localhost:5173`

## 📦 Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
```

## 🔗 API Endpoints

### Teams & Collaboration

- `GET /api/teams` - Get user's teams
- `POST /api/teams` - Create new team
- `POST /api/teams/invite` - Send team invitation
- `POST /api/teams/accept-invite` - Accept invitation
- `GET /api/teams/:id/members` - Get team members

### Orders

- `GET /api/orders` - List orders
- `POST /api/orders` - Create order
- `PUT /api/orders/:id` - Update order
- `DELETE /api/orders/:id` - Delete order

### Pricing

- `GET /api/pricing-rates` - Get pricing configuration
- `PUT /api/pricing-rates` - Update pricing

## 🗄️ Database Schema

### Tables

- `orders` - Print orders with specifications
- `pricing_rates` - Pricing configuration
- `teams` - Team/workspace management
- `team_members` - Team member assignments
- `team_invitations` - Pending team invitations

## 🔐 Authentication & Security

- Supabase Auth with JWT tokens
- Row Level Security (RLS) policies
- Service role for admin operations
- Public key for client-side auth

## 📝 Environment Variables

| Variable                        | Environment | Required |
| ------------------------------- | ----------- | -------- |
| `VITE_SUPABASE_URL`             | Client      | Yes      |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client      | Yes      |
| `SUPABASE_URL`                  | Server      | Yes      |
| `SUPABASE_PUBLISHABLE_KEY`      | Server      | Yes      |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server      | Yes      |

## 🚀 Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for complete deployment instructions.

### Quick Deploy to Cloudflare Workers

```bash
# 1. Build the app
npm run build

# 2. Login to Cloudflare
npx wrangler login

# 3. Set secrets
npx wrangler secret put SUPABASE_URL --env production
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY --env production
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env production

# 4. Deploy
npx wrangler deploy --env production
```

## 📂 Project Structure

```
src/
├── components/        # React components
│   ├── ui/           # Shadcn UI components
│   ├── dashboard/    # Dashboard components
│   ├── orders/       # Order management
│   └── collaboration/# Team collaboration
├── routes/           # TanStack Router routes
│   ├── api/         # API endpoints
│   └── pages/       # Page routes
├── hooks/            # Custom React hooks
├── integrations/     # External integrations
│   └── supabase/    # Supabase setup
├── lib/              # Utilities
└── pages/            # Page components
```

## 🤝 Team Collaboration

### Invite Team Members

1. Go to Settings
2. Click "Invite Member"
3. Enter email and select role
4. Send invitation

### Accept Invitation

Members receive an email with an invitation link. Click the link to join the team.

### Manage Team

View and manage team members in Settings → Team Members

## 🐛 Troubleshooting

### Cannot connect to database

- Verify SUPABASE_URL and keys in .env.local
- Check Supabase project is active
- Ensure network access is allowed

### Authentication errors

- Clear browser localStorage
- Verify auth tokens are valid
- Check RLS policies are correct

### Deployment issues

- Ensure all secrets are set in Cloudflare
- Check wrangler.jsonc configuration
- Verify Node.js version compatibility

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [TanStack Router](https://tanstack.com/router/latest)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Tailwind CSS](https://tailwindcss.com/)

## 📄 License

MIT License - see LICENSE file for details

## 💡 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 🆘 Support

For support, please create an issue in the GitHub repository.

---

**Made with ❤️ for the 3D printing community**
