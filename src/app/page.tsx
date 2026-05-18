import Link from 'next/link';
import { LayoutDashboard, ShoppingCart, Instagram, CreditCard, ListOrdered, Settings } from 'lucide-react';

export default function HomePage() {
  const pages = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, description: 'Overview of your PrintDesk Pro metrics and activities.' },
    { name: 'Orders', path: '/orders', icon: ShoppingCart, description: 'Manage and track all customer print orders.' },
    { name: 'Instagram', path: '/instagram', icon: Instagram, description: 'Connect and manage Instagram interactions and orders.' },
    { name: 'Pricing', path: '/pricing', icon: CreditCard, description: 'Configure pricing models for different print services.' },
    { name: 'Queue', path: '/queue', icon: ListOrdered, description: 'View the active printing queue and job statuses.' },
    { name: 'Settings', path: '/settings', icon: Settings, description: 'Configure application preferences and settings.' },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-900/50 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
            DREAMFORGE3DPRINT
          </h1>
          <p className="mt-4 text-xl text-gray-500 dark:text-gray-400">
            Welcome to the central hub. Select a module to get started.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mt-10">
          {pages.map((page) => {
            const Icon = page.icon;
            return (
              <Link
                key={page.name}
                href={page.path}
                className="group relative rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 p-6 shadow-sm hover:shadow-md transition-all hover:border-blue-500/30 dark:hover:border-blue-500/30 flex flex-col gap-4"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
                  <Icon size={24} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {page.name}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    {page.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
