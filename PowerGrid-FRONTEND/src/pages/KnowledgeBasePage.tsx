import { useEffect, useState } from "react";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { getKnowledgeBaseApi } from "../lib/operationsApi";

export function KnowledgeBasePage() {
  const [search, setSearch] = useState("");
  const [articles, setArticles] = useState<{ title: string; category: string; views: number }[]>([]);
  const [faqs, setFaqs] = useState<{ q: string; a: string }[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getKnowledgeBaseApi();
        if (!mounted) return;
        setArticles(data.articles);
        setFaqs(data.faqs);
        setCategories(data.categories);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load knowledge base.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = articles.filter((item) => item.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold text-gray-900">Knowledge Base</h1>
        <p className="mt-2 text-sm text-gray-600">Find answers and practical guidance for outage-related issues.</p>
        {error ? <p className="mt-2 text-sm font-medium text-red-600">{error}</p> : null}
      </div>

      <SurfaceCard className="mx-auto max-w-2xl">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-12 w-full rounded-lg border border-gray-300 px-3 text-base text-gray-700"
          placeholder="Search for guides, articles, and FAQs..."
        />
      </SurfaceCard>

      <div className="grid gap-6 lg:grid-cols-[1fr_3fr]">
        <SurfaceCard title="Categories">
          <div className="space-y-2 text-sm">
            {categories.map((category) => (
              <button key={category} className="w-full rounded-lg px-3 py-2 text-left text-gray-700 transition-colors hover:bg-gray-100">
                {category}
              </button>
            ))}
          </div>
        </SurfaceCard>

        <div className="space-y-6">
          <SurfaceCard title="Popular Articles">
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((article) => (
                <article key={article.title} className="rounded-lg border border-gray-200 p-4 transition-all hover:border-blue-300 hover:shadow-sm">
                  <p className="text-sm font-semibold text-gray-900">{article.title}</p>
                  <p className="mt-1 text-xs text-gray-500">{article.category}</p>
                  <p className="mt-2 text-xs text-gray-500">{article.views} views</p>
                </article>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard title="Frequently Asked Questions">
            <div className="space-y-4">
              {faqs.map((faq) => (
                <article key={faq.q} className="border-b border-gray-200 pb-4 last:border-none">
                  <p className="font-semibold text-gray-900">{faq.q}</p>
                  <p className="mt-1 text-sm text-gray-600">{faq.a}</p>
                </article>
              ))}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
