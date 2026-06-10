import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { AlertTriangle, BookOpen, ChevronRight, LifeBuoy, Search } from "lucide-react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { usePagination } from "../hooks/usePagination";
import {
  getKnowledgeArticleApi,
  getKnowledgeBaseApi,
  type KnowledgeArticle,
  type KnowledgeFaq,
} from "../lib/operationsApi";

function matchesSearch(text: string, query: string) {
  return text.toLowerCase().includes(query.toLowerCase());
}

function articleSearchText(article: KnowledgeArticle) {
  const sectionText = article.sections.map((s) => `${s.heading} ${s.body}`).join(" ");
  return `${article.title} ${article.summary} ${article.category} ${sectionText}`;
}

export function KnowledgeBasePage() {
  const [intro, setIntro] = useState("");
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [faqs, setFaqs] = useState<KnowledgeFaq[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All guides");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getKnowledgeBaseApi();
        if (!mounted) return;
        setIntro(data.intro);
        setArticles(data.articles);
        setFaqs(data.faqs);
        setCategories(data.categories);
        if (data.articles[0]) {
          setSelectedId(data.articles[0].id);
          setSelectedArticle(data.articles[0]);
        }
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load knowledge base.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function openArticle(article: KnowledgeArticle) {
    setSelectedId(article.id);
    try {
      const full = await getKnowledgeArticleApi(article.id);
      setSelectedArticle(full);
      setArticles((current) => current.map((item) => (item.id === full.id ? { ...item, views: full.views } : item)));
    } catch {
      setSelectedArticle(article);
    }
  }

  const filteredArticles = useMemo(() => {
    const query = search.trim();
    return articles.filter((article) => {
      const categoryMatch = category === "All guides" || article.category === category;
      if (!categoryMatch) return false;
      if (!query) return true;
      return matchesSearch(articleSearchText(article), query);
    });
  }, [articles, category, search]);

  const filteredFaqs = useMemo(() => {
    const query = search.trim();
    return faqs.filter((faq) => {
      const categoryMatch = category === "All guides" || faq.category === category;
      if (!categoryMatch) return false;
      if (!query) return true;
      return matchesSearch(`${faq.q} ${faq.a} ${faq.category}`, query);
    });
  }, [faqs, category, search]);

  const articlesPagination = usePagination(filteredArticles, 6, [search, category]);
  const faqsPagination = usePagination(filteredFaqs, 5, [search, category]);

  return (
    <div className="w-full min-w-0 space-y-4">
      <PageHeader
        title="Knowledge Base"
        subtitle="Self-help guides before you report - like first aid for power problems."
      />

      {loading ? <p className="text-xs text-gray-600">Loading guides...</p> : null}
      {error ? <p className="rounded-lg border border-gray-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p> : null}

      <div className="rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-950">Try self-help first</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
              {intro ||
                "Follow the steps in these guides to stay safe and fix simple issues. Report an incident only when you still need help."}
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-10 w-full rounded-lg border border-gray-100 bg-white pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-[#005BAA] focus:outline-none focus:ring-2 focus:ring-[#005BAA]/20"
          placeholder="Search guides and FAQs (e.g. breaker, generator, report)..."
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="rounded-lg border border-gray-100 bg-white p-3 shadow-sm">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#005BAA]">Topics</p>
          <div className="space-y-1">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                  category === item ? "bg-[#005BAA] text-white" : "text-gray-700 hover:bg-[#EAF3FC]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="mt-4 border-t border-gray-100 pt-3">
            <Link
              to="/report"
              className="flex items-center justify-center gap-1 rounded-lg bg-[#005BAA] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003F7D]"
            >
              Still need help? Report incident
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          <section className="min-w-0 rounded-lg border border-gray-100 bg-white shadow-sm">
            <header className="border-b border-gray-100 px-3 py-2.5">
              <p className="text-sm font-semibold text-gray-900">Guides</p>
              <p className="text-[11px] text-gray-500">{filteredArticles.length} matching</p>
            </header>
            <div className="max-h-[420px] overflow-y-auto p-2">
              {articlesPagination.paginatedItems.length === 0 ? (
                <p className="p-3 text-xs text-gray-500">No guides match your search. Try another topic or keyword.</p>
              ) : (
                <ul className="space-y-1">
                  {articlesPagination.paginatedItems.map((article) => (
                    <li key={article.id}>
                      <button
                        type="button"
                        onClick={() => void openArticle(article)}
                        className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                          selectedId === article.id
                            ? "border-[#005BAA] bg-[#EAF3FC]"
                            : "border-transparent hover:border-gray-100 hover:bg-gray-50"
                        }`}
                      >
                        <p className="text-xs font-semibold text-gray-900">{article.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-gray-600">{article.summary}</p>
                        <p className="mt-1 text-[10px] text-gray-500">
                          {article.category} | {article.readMinutes} min read
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <footer className="border-t border-gray-100 px-2 py-2">
              <ListPagination
                compact
                page={articlesPagination.page}
                totalPages={articlesPagination.totalPages}
                totalItems={articlesPagination.totalItems}
                pageSize={articlesPagination.pageSize}
                onPageChange={articlesPagination.setPage}
              />
            </footer>
          </section>

          <section className="min-w-0 rounded-lg border border-gray-100 bg-white shadow-sm">
            {selectedArticle ? (
              <>
                <header className="border-b border-gray-100 px-4 py-3">
                  <div className="flex items-start gap-2">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#005BAA]" />
                    <div>
                      <h2 className="text-sm font-semibold text-gray-900">{selectedArticle.title}</h2>
                      <p className="mt-1 text-xs text-gray-600">{selectedArticle.summary}</p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        {selectedArticle.category} | {selectedArticle.readMinutes} min | {selectedArticle.views} views
                      </p>
                    </div>
                  </div>
                </header>
                <div className="max-h-[420px] space-y-4 overflow-y-auto p-4">
                  {selectedArticle.sections.map((section) => (
                    <div key={section.heading}>
                      <h3 className="text-xs font-semibold text-gray-900">{section.heading}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-700">{section.body}</p>
                    </div>
                  ))}
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <p className="flex items-center gap-1 text-xs font-semibold text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Emergency?
                    </p>
                    <p className="mt-1 text-[11px] text-amber-900/90">
                      Downed lines, fire, or injury - stay clear and{" "}
                      <Link to="/report" className="font-semibold underline">
                        report immediately
                      </Link>
                      .
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <p className="p-6 text-xs text-gray-500">Select a guide to read the full steps.</p>
            )}
          </section>
        </div>
      </div>

      <section className="rounded-lg border border-gray-100 bg-white shadow-sm">
        <header className="border-b border-gray-100 px-4 py-3">
          <p className="text-sm font-semibold text-gray-900">Frequently asked questions</p>
          <p className="text-[11px] text-gray-500">Quick answers - open each question for detail.</p>
        </header>
        <div className="divide-y divide-[#EAF3FC] p-2">
          {faqsPagination.paginatedItems.length === 0 ? (
            <p className="p-3 text-xs text-gray-500">No FAQs match your search.</p>
          ) : (
            faqsPagination.paginatedItems.map((faq) => {
              const open = expandedFaq === faq.id;
              return (
                <div key={faq.id} className="rounded-lg">
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(open ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
                  >
                    <span className="text-xs font-semibold text-gray-900">{faq.q}</span>
                    <ChevronRight className={`h-4 w-4 shrink-0 text-gray-400 transition ${open ? "rotate-90" : ""}`} />
                  </button>
                  {open ? (
                    <p className="border-t border-[#EAF3FC] px-3 pb-3 text-xs leading-relaxed text-gray-700">{faq.a}</p>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
        <footer className="border-t border-gray-100 px-2 py-2">
          <ListPagination
            compact
            page={faqsPagination.page}
            totalPages={faqsPagination.totalPages}
            totalItems={faqsPagination.totalItems}
            pageSize={faqsPagination.pageSize}
            onPageChange={faqsPagination.setPage}
          />
        </footer>
      </section>
    </div>
  );
}
