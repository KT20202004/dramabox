"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, ArrowLeft, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { supabaseClient } from '@/lib/supabase';

export default function NewSeriesPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const cover_url = formData.get('cover_url') as string;

    try {
      // 1. Insert series
      const res = await fetch("/api/admin/series", { method: "POST", body: JSON.stringify({ title, description, cover_url }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const seriesId = data.seriesId;

      // 2. Insert dummy episodes for this series
      // Assuming a straightforward test setup where we insert a few mock episodes
      const episodesToInsert = [
        {
          series_id: seriesId,
          episode_number: 1,
          video_path: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          is_free: true,
          coin_cost: 0
        },
        {
          series_id: seriesId,
          episode_number: 2,
          video_path: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          is_free: false,
          coin_cost: 50
        },
        {
          series_id: seriesId,
          episode_number: 3,
          video_path: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          is_free: false,
          coin_cost: 50
        }
      ];

      const epRes = await fetch("/api/admin/episodes", { method: "POST", body: JSON.stringify({ episodes: episodesToInsert }) });
      const epData = await epRes.json();
      if (!epRes.ok) throw new Error(epData.error);



      router.push('/admin');
    } catch (err: unknown) {
      setError((err as Error).message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin" className="p-2 hover:bg-zinc-100 rounded-full text-zinc-600 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-2xl font-bold text-zinc-900">Add New Series</h1>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit} className="p-8">

          {error && <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-lg">{error}</div>}

          <div className="space-y-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-zinc-700 mb-2">
                Series Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-zinc-700 mb-2">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-y"
              />
            </div>

            <div>
              <label htmlFor="cover_url" className="block text-sm font-medium text-zinc-700 mb-2">
                Cover Image URL
              </label>
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <ImageIcon className="h-5 w-5 text-zinc-400" />
                  </div>
                  <input
                    type="url"
                    id="cover_url"
                    name="cover_url"
                    className="w-full pl-10 px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-zinc-200 flex justify-end gap-4">
            <Link
              href="/admin"
              className="px-6 py-2.5 text-zinc-700 font-medium hover:bg-zinc-100 rounded-lg transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Save size={20} />
              {isSubmitting ? 'Saving...' : 'Save Series'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
