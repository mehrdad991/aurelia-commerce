'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { BlogCategoryDto, BlogPostDto } from '@/types/api';

export default function AdminBlogPage() {
  const { locale, notify } = useStore();
  const [categories, setCategories] = useState<BlogCategoryDto[]>([]);
  const [posts, setPosts] = useState<BlogPostDto[]>([]);

  const [title, setTitle] = useState('');
  const [blogCategoryId, setBlogCategoryId] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');

  const load = () => {
    api.getBlogCategories().then((cats) => {
      setCategories(cats);
      if (cats[0] && !blogCategoryId) setBlogCategoryId(cats[0].id);
    });
    api.admin.getBlogPosts(1, '').then((res) => setPosts(res.items));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createBlogPost({
        blogCategoryId,
        title,
        excerpt,
        content,
        coverImageUrl: '/images/catalog/hero-desk.jpg',
        authorName: 'Aurelia Editorial',
        readingTimeMinutes: 5,
        isPublished: true,
      });
      setTitle('');
      setExcerpt('');
      setContent('');
      notify('Article published.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish article.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Editorial Journal Management</h2>
        <p className="text-xs text-zinc-500">Publish essays, material guides, and brand dispatches.</p>
      </div>

      <form
        onSubmit={handleCreate}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Article Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select
              value={blogCategoryId}
              onChange={(e) => setBlogCategoryId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <input
          type="text"
          required
          placeholder="Short excerpt..."
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
        />
        <textarea
          rows={3}
          required
          placeholder="Full editorial body..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Publish Article</span>
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Title</th>
              <th className="p-4 text-start">Category</th>
              <th className="p-4 text-start">Published</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {posts.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-semibold">{p.title}</td>
                <td className="p-4 text-zinc-500">{p.categoryName}</td>
                <td className="p-4 text-zinc-500">{formatDate(p.publishedAt, locale)}</td>
                <td className="p-4 text-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.admin.deleteBlogPost(p.id);
                      load();
                    }}
                    className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
