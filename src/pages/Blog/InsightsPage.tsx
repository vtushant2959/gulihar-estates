import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import type { BlogArticle } from '../../types';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { SplitHeading } from '../../components/animations/Reveal';

const CATEGORIES: Array<BlogArticle['category'] | 'All'> = [
  'All',
  'Architecture & Design',
  'Market Perspective',
  'Commercial Insights',
  'Investment Advisory',
  'Delhi NCR Guide',
];

export function InsightsPage() {
  const { articles, articlesLoading } = useEstate();
  const [activeCategory, setActiveCategory] = useState<BlogArticle['category'] | 'All'>('All');

  usePageSeo({
    title: 'Insights & Editorial Journal | Gulihar Estates',
    description:
      'Perspectives on architecture, residential typologies, commercial corridors, agricultural land diligence, and real estate across Faridabad, Noida, Delhi, and Delhi NCR.',
  });

  const published = useMemo(
    () =>
      articles
        .filter((a) => a.published)
        .filter((a) => activeCategory === 'All' || a.category === activeCategory),
    [articles, activeCategory]
  );

  const leadArticle = published[0];
  const restArticles = published.slice(1);

  return (
    <div className="bg-[#F5F2EA] pb-24 pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Insights' }]} />

        <div className="border-b border-[#171917]/12 pb-10">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">EDITORIAL JOURNAL</p>
          <SplitHeading
            as="h1"
            immediate
            text="Insights & Perspectives"
            className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-6xl"
          />
          <p className="mt-4 max-w-2xl text-base text-[#5A5952]">
            Measured commentary on residential architecture, neighborhood planning, commercial
            leasing, and land evaluation across Faridabad, Noida, Delhi, and the wider region.
          </p>

          {/* Interactive Category Filter Bar */}
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Article categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-4 py-2 text-xs font-medium transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#171917] text-[#F5F2EA]'
                    : 'border border-[#171917]/18 bg-white text-[#171917] hover:bg-[#171917]/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {articlesLoading ? (
          <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse border border-[#171917]/10 bg-white p-6">
                <div className="aspect-[4/3] w-full bg-[#ECE7DC]" />
                <div className="mt-5 h-3 w-1/3 bg-[#ECE7DC]" />
                <div className="mt-3 h-6 w-3/4 bg-[#ECE7DC]" />
              </div>
            ))}
          </div>
        ) : published.length === 0 ? (
          <div className="mt-14 border border-[#171917]/12 bg-white p-12 text-center">
            <h2 className="font-serif text-3xl text-[#171917]">
              {activeCategory === 'All'
                ? 'Editorial Perspectives Publishing Soon'
                : 'No Articles in This Category'}
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-[#5A5952]">
              {activeCategory === 'All'
                ? 'Our advisory journal is managed directly by Sunil Gulihar and Satvik Gulihar. Connect with our team directly for tailored Delhi NCR market guidance.'
                : 'Try another editorial category or speak directly with our advisory team.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {activeCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="bg-[#171917] px-6 py-2.5 text-xs font-medium text-[#F5F2EA]"
                >
                  View All Insights
                </button>
              )}
              <Link
                to="/contact"
                className="border border-[#171917]/25 px-6 py-2.5 text-xs font-medium text-[#171917] hover:bg-[#171917]/5"
              >
                Speak With Our Advisors
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-14 space-y-16">
            {/* Lead Story: 3-Tier Editorial Salience */}
            {leadArticle && (
              <article className="group grid grid-cols-1 items-center gap-10 border-b border-[#171917]/12 pb-14 lg:grid-cols-12">
                <Link
                  to={`/insights/${leadArticle.slug}`}
                  className="block overflow-hidden lg:col-span-7"
                >
                  <ArchitecturalImage
                    src={leadArticle.coverImage}
                    alt={leadArticle.title}
                    priority
                    aspectClassName="aspect-[16/10]"
                    imgClassName="group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="lg:col-span-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5952]">
                    <span className="text-[#B79A69]">{leadArticle.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadArticle.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{leadArticle.readTimeMinutes} min read</span>
                  </div>
                  <Link to={`/insights/${leadArticle.slug}`} className="mt-3 block">
                    <h2 className="font-serif text-3xl font-normal leading-tight text-[#171917] group-hover:text-[#343A31] sm:text-4xl">
                      {leadArticle.title}
                    </h2>
                  </Link>
                  <p className="mt-4 text-base leading-relaxed text-[#5A5952]">
                    {leadArticle.excerpt}
                  </p>
                  <div className="mt-6">
                    <Link
                      to={`/insights/${leadArticle.slug}`}
                      className="editorial-link inline-flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#171917]"
                    >
                      <span>Read Full Perspective</span>
                      <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            )}

            {/* Secondary Articles Grid */}
            {restArticles.length > 0 && (
              <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3">
                {restArticles.map((article) => (
                  <article
                    key={article.id}
                    className="group flex flex-col justify-between border-b border-[#171917]/12 pb-8"
                  >
                    <div>
                      <Link to={`/insights/${article.slug}`} className="block overflow-hidden">
                        <ArchitecturalImage
                          src={article.coverImage}
                          alt={article.title}
                          aspectClassName="aspect-[4/3]"
                          imgClassName="group-hover:scale-[1.04]"
                        />
                      </Link>
                      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[#5A5952]">
                        <span>{article.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{article.readTimeMinutes} min read</span>
                      </div>
                      <Link to={`/insights/${article.slug}`} className="mt-2.5 block">
                        <h3 className="font-serif text-2xl font-medium leading-snug text-[#171917] group-hover:text-[#343A31]">
                          {article.title}
                        </h3>
                      </Link>
                      <p className="mt-3 text-sm leading-relaxed text-[#5A5952]">
                        {article.excerpt}
                      </p>
                    </div>
                    <div className="mt-6">
                      <Link
                        to={`/insights/${article.slug}`}
                        className="editorial-link inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#171917]"
                      >
                        <span>Read Article</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
