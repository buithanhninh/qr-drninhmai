import React from 'react';
import { articles } from '../../../../data/articles';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { pageMetadata } from '../../../_components/site';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const article = articles.find(a => a.slug === resolvedParams.slug);
  if (!article) return { title: 'Bài viết không tồn tại', robots: { index: false } };

  const base = pageMetadata({ title: article.title, description: article.excerpt });
  return {
    ...base,
    openGraph: { ...base.openGraph, type: 'article' },
  };
}

export async function generateStaticParams() {
  return articles.map((article) => ({
    slug: article.slug,
  }));
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const article = articles.find(a => a.slug === resolvedParams.slug);
  
  if (!article) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        
        <div className="mb-8">
            <Link href="/articles" className="inline-flex items-center text-sm font-bold text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 transition-colors">
                <span className="mr-2">←</span> Quay lại Kho Bài Viết
            </Link>
        </div>

        <div className="mb-12">
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium uppercase tracking-wider">
                <span className="text-blue-600 dark:text-blue-400 font-bold">{article.category}</span>
                <span className="mx-3">•</span>
                <span>{article.date}</span>
                <span className="mx-3">•</span>
                <span>{article.time}</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white leading-tight mb-8">
                {article.title}
            </h1>
            <div className="p-6 bg-purple-50 dark:bg-purple-900/10 border-l-4 border-purple-500 rounded-r-xl">
                <p className="text-lg text-gray-700 dark:text-gray-300 font-medium italic m-0">
                    &ldquo;{article.excerpt}&rdquo;
                </p>
            </div>
        </div>

        {/* Feature Abstract Hero */}
        <div className="w-full h-64 md:h-96 rounded-3xl mb-12 bg-gradient-to-tr from-blue-100 to-indigo-50 dark:from-blue-900/40 dark:to-indigo-900/20 flex items-center justify-center border border-gray-100 dark:border-zinc-800 relative overflow-hidden shadow-sm">
            <div className="absolute inset-0 flex items-center justify-center opacity-10">
                <svg className="w-64 h-64 text-blue-600" fill="currentColor" viewBox="0 0 24 24"><path d="M4 4h6v6H4V4zm2 2v2h2V6H6zm8-2h6v6h-6V4zm2 2v2h2V6h-2zM4 14h6v6H4v-6zm2 2v2h2v-2H6zm10 2h.01v.01H16v-.01zM18 14h2v2h-2v-2zm-4 4h2v2h-2v-2zm-2 2h2v2h-2v-2zM12 14h2v2h-2v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2zm-6-2h2v2H8v-2zm0-2h2v2H8v-2zm-2 2h2v2H6v-2zm4-6h2v2h-2V8zm0-4h2v2h-2V4z"/></svg>
            </div>
            <span className="relative z-10 text-xl font-bold text-blue-600/50 dark:text-blue-400/50 uppercase tracking-widest bg-white/40 dark:bg-black/50 px-6 py-2 rounded-full backdrop-blur-md">Bài Phân Tích Chuyên Sâu</span>
        </div>

        {/* Article HTML Render */}
        <article 
            className="prose prose-lg prose-blue dark:prose-invert max-w-none 
                       prose-h2:text-2xl prose-h2:font-extrabold prose-h2:mt-12 prose-h2:mb-6 prose-h2:text-transparent prose-h2:bg-clip-text prose-h2:bg-gradient-to-r prose-h2:from-blue-600 prose-h2:to-indigo-600 prose-h2:inline-block
                       prose-h3:text-xl prose-h3:font-bold prose-h3:mt-8 prose-h3:mb-4
                       prose-p:text-gray-700 prose-p:dark:text-gray-300 prose-p:leading-relaxed prose-p:mb-6
                       prose-li:text-gray-700 prose-li:dark:text-gray-300
                       prose-strong:text-gray-900 prose-strong:dark:text-white"
            dangerouslySetInnerHTML={{ __html: article.content }} 
        />

        <div className="mt-20 pt-10 border-t border-gray-100 dark:border-zinc-800">
            <div className="flex items-center space-x-4">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-purple-200 dark:border-purple-800 shadow-sm">
                    <Image src="/author-mai.svg" alt="ThS. BS. Ninh Thị Phương Mai" width={64} height={64} className="w-full h-full object-cover" />
                </div>
                <div>
                   <h4 className="font-bold text-gray-900 dark:text-white">ThS. BS. Ninh Thị Phương Mai</h4>
                   <p className="text-sm text-gray-500 dark:text-gray-400">Tác giả & Kiến trúc sư hệ thống</p>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}
