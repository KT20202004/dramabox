import React from 'react';
import Link from 'next/link';
import { LayoutDashboard, Film, Users, Settings } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-zinc-50 text-zinc-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-zinc-200">
        <div className="h-16 flex items-center px-6 border-b border-zinc-200">
          <span className="text-xl font-bold text-zinc-800">DramaAdmin</span>
        </div>
        <nav className="p-4 space-y-1">
          <Link href="/admin" className="flex items-center gap-3 px-3 py-2 text-zinc-700 bg-zinc-100 rounded-md">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link href="/admin/series/new" className="flex items-center gap-3 px-3 py-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 rounded-md">
            <Film size={20} />
            Add Series
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-end px-8">
          <div className="w-8 h-8 bg-zinc-800 rounded-full flex items-center justify-center text-white text-sm font-bold">
            A
          </div>
        </header>
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
