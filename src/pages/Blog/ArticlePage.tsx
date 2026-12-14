import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { trackEvent } from '../../lib/analytics';
import { fetchBlogBySlug } from '../../services/blogService';
import type { BlogArticle } from '../../types';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ShareBar } from '../../components/common/ShareBar';

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { articles, articlesLoading } = useEstate();

  const cachedArticle = useMemo(
    () => articles.find((a) => a.slug === slug && a.published) ?? null,
    [articles, slug]
  );

  const [fetchedArticle, setFetchedArticle] = useState<BlogArticle | null>(null);
  const [lookupDone, setLookupDone] = useState(false);

  const article = cachedArticle ?? fetchedArticle;

  useEffect(() => {
    let active = true;
    if (!slug) {
      setFetchedArticle(null);
      setLookupDone(true);
      return;
    }
    if (cachedArticle) {
      setLookupDone(true);
      return;
    }
    setLookupDone(false);
    void fetchBlogBySlug(slug, false).then((doc) => {
      if (!active) return;
      setFetchedArticle(doc);
      setLookupDone(true);
    });
    return () => {
      active = false;
    };
  }, [slug, cachedArticle]);

  useEffect(() => {
    if (!article) return;
    trackEvent('blog_viewed', {
      blog_id: article.id,
      blog_slug: article.slug,
      category: article.category,
    });
  }, [article]);

  const related = useMemo(
    () => articles.filter((a) => a.published && a.slug !== slug).slice(0, 3),
    [articles, slug]
  );

  const structuredData = useMemo(() => {
    if (!article) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.excerpt,
      datePublished: article.publishedAt,
      author: {
        '@type': 'Person',
        name: article.author,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Gulihar Estates',
      },
    };
  }, [article]);

  const isLoadingArticle = !article && (articlesLoading || !lookupDone);
  const isMissingArticle = !article && !isLoadingArticle;

  usePageSeo({
    title: article
      ? article.seoTitle || `${article.title} | Gulihar Estates`
      : isLoadingArticle
        ? 'Loading Article | Gulihar Estates'
        : 'Article Not Found | Gulihar Estates',
    description: article
      ? article.seoDescription || article.excerpt
      : isLoadingArticle
        ? 'Loading editorial perspective from Gulihar Estates.'
        : 'The requested editorial article could not be found.',
    ogImage: article?.coverImage,
    ogType: article ? 'article' : 'website',
    noIndex: isMissingArticle,
    structuredData,
  });

  if (isLoadingArticle) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col items-center px-6 pb-28 pt-36 text-center lg:px-12">
        <BrandLogo size="md" surface="light" priority />
        <p className="mt-5 font-serif text-3xl text-[#171917]">Loading article...</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 pb-28 pt-36 text-center lg:px-12">
        <h1 className="font-serif text-4xl text-[#171917]">Article Not Found</h1>
        <Link
          to="/insights"
          className="mt-8 inline-flex min-h-11 items-center gap-2 bg-[#171917] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Insights</span>
        </Link>
      </div>
    );
  }

  return (
    <article className="bg-[#F5F2EA] pb-24 pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Insights', href: '/insights' },
            { label: article.title },
          ]}
        />

        <header className="mx-auto max-w-4xl border-b border-[#171917]/12 pb-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5952]">
            <span className="text-[#B79A69]">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>By {article.author}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.readTimeMinutes} min read</span>
          </div>
          <h1 className="mt-4 font-serif text-4xl font-normal leading-[1.1] text-[#171917] sm:text-5xl lg:text-6xl">
            {article.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[#5A5952]">{article.excerpt}</p>
          <div className="mt-6">
            <ShareBar
              path={`/insights/${article.slug}`}
              title={article.title}
              label="Share Insight"
            />
          </div>
        </header>

        <div className="mx-auto mt-10 max-w-5xl">
          <ArchitecturalImage
            src={article.coverImage}
            alt={article.title}
            priority
            aspectClassName="aspect-[16/9]"
          />
        </div>

        {/* Constrained Editorial Reading Column (65-75ch) */}
        <div className="mx-auto mt-14 max-w-[68ch] space-y-12 text-base leading-[1.85] text-[#2F312E]">
          {article.sections.map((sec, sIdx) => (
            <section key={sIdx}>
              <h2 className="font-serif text-3xl font-normal text-[#171917]">{sec.heading}</h2>
              <div className="mt-5 space-y-5">
                {sec.paragraphs.map((para, pIdx) => (
                  <p
                    key={pIdx}
                    className={
                      sIdx === 0 && pIdx === 0
                        ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-medium first-letter:leading-none first-letter:text-[#171917]'
                        : ''
                    }
                  >
                    {para}
                  </p>
                ))}
              </div>
            </section>
          ))}

          <div className="border-t border-[#171917]/15 pt-8">
            <p className="font-serif text-2xl text-[#171917]">
              Have a question about real estate across Delhi NCR?
            </p>
            <p className="mt-2 text-sm text-[#5A5952]">
              Speak directly with Sunil Gulihar or Satvik Gulihar for personalized guidance on your
              buying, selling, or leasing decision.
            </p>
            <Link
              to="/contact"
              className="mt-5 inline-flex min-h-11 items-center gap-2 bg-[#171917] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
            >
              <span>Speak With Our Advisors</span>
            </Link>
          </div>
        </div>

        {/* Related Reading */}
        {related.length > 0 && (
          <section className="mt-24 border-t border-[#171917]/12 pt-14">
            <h2 className="font-serif text-3xl text-[#171917]">Further Reading</h2>
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/insights/${item.slug}`}
                  className="group border-b border-[#171917]/12 pb-6"
                >
                  <p className="text-xs text-[#5A5952]">{item.category}</p>
                  <h3 className="mt-2 font-serif text-2xl leading-snug text-[#171917] group-hover:text-[#343A31]">
                    {item.title}
                  </h3>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#B79A69]">
                    Read <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
