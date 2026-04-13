"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { supabaseClient } from '@/lib/supabase';

interface Series {
  id: string;
  title: string;
  description: string;
  episodes_count?: number;
}

export default function AdminDashboard() {
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const { data, error } = await supabaseClient
        .from('series')
        .select(`
          id,
          title,
          description,
          episodes (count)
        `)
        .order('created_at', { ascending: false });

      if (data && !error) {
        setSeriesList(data.map(s => ({
          ...s,
          episodes_count: s.episodes[0]?.count || 0
        })));
      }
      setLoading(false);
    };

    fetchStats();
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this series?")) {
      await supabaseClient.from('series').delete().eq('id', id);
      setSeriesList(seriesList.filter(s => s.id !== id));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-zinc-900">Dashboard</h1>
        <Link
          href="/admin/series/new"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2 transition-colors"
        >
          <Plus size={20} />
          Add New Series
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg border border-zinc-200 shadow-sm">
          <h3 className="text-sm font-medium text-zinc-500 mb-1">Total Series</h3>
          <p className="text-3xl font-bold text-zinc-900">{seriesList.length}</p>
        </div>
        <div className="bg-white p-6 rounded-lg border border-zinc-200 shadow-sm">
          <h3 className="text-sm font-medium text-zinc-500 mb-1">Total Episodes</h3>
          <p className="text-3xl font-bold text-zinc-900">
            {seriesList.reduce((acc, curr) => acc + (curr.episodes_count || 0), 0)}
          </p>
        </div>
      </div>

      {/* Series List */}
      <div className="bg-white rounded-lg border border-zinc-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-zinc-50 border-b border-zinc-200">
            <tr>
              <th className="px-6 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Title</th>
              <th className="px-6 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">Episodes</th>
              <th className="px-6 py-3 text-xs font-medium text-zinc-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {loading ? (
              <tr><td colSpan={3} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : seriesList.map(series => (
              <tr key={series.id}>
                <td className="px-6 py-4 font-medium">{series.title}</td>
                <td className="px-6 py-4">{series.episodes_count}</td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-3">
                    <button onClick={() => handleDelete(series.id)} className="text-red-600 hover:text-red-900">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && seriesList.length === 0 && (
              <tr><td colSpan={3} className="px-6 py-4 text-center text-zinc-500">No series found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
