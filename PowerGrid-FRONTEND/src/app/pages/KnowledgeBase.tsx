import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Search, ThumbsUp, ThumbsDown, BookOpen, AlertCircle, Lightbulb, Phone } from "lucide-react";

const articles = [
  {
    id: 1,
    title: "What to do during a power outage",
    category: "Customer Guide",
    views: 1245,
    helpful: 156,
    icon: AlertCircle,
    color: "text-red-600",
    content: "Step-by-step guide on staying safe during power outages...",
  },
  {
    id: 2,
    title: "How to report an outage",
    category: "Getting Started",
    views: 987,
    helpful: 142,
    icon: BookOpen,
    color: "text-[#005BAA]",
    content: "Learn how to quickly report power outages through various channels...",
  },
  {
    id: 3,
    title: "Understanding voltage fluctuations",
    category: "Technical",
    views: 654,
    helpful: 89,
    icon: Lightbulb,
    color: "text-yellow-600",
    content: "What causes voltage fluctuations and how to protect your appliances...",
  },
  {
    id: 4,
    title: "Safety tips during electrical work",
    category: "Safety",
    views: 532,
    helpful: 76,
    icon: AlertCircle,
    color: "text-orange-600",
    content: "Important safety information when our crews are working in your area...",
  },
  {
    id: 5,
    title: "Planned maintenance schedules",
    category: "Maintenance",
    views: 445,
    helpful: 62,
    icon: BookOpen,
    color: "text-purple-600",
    content: "How to check and prepare for planned maintenance in your area...",
  },
  {
    id: 6,
    title: "Emergency contact information",
    category: "Contact",
    views: 892,
    helpful: 134,
    icon: Phone,
    color: "text-green-600",
    content: "All emergency contact numbers and reporting channels...",
  },
];

const categories = [
  { name: "All Articles", count: 24 },
  { name: "Customer Guide", count: 8 },
  { name: "Getting Started", count: 5 },
  { name: "Technical", count: 6 },
  { name: "Safety", count: 3 },
  { name: "Maintenance", count: 2 },
];

const faqs = [
  {
    question: "How long do power outages typically last?",
    answer: "Most outages are resolved within 2-4 hours. Complex issues may take longer. You'll receive updates via SMS.",
  },
  {
    question: "Will I be notified when power is restored?",
    answer: "Yes, you'll receive an SMS notification when your incident is resolved and power is restored.",
  },
  {
    question: "Can I track my incident status?",
    answer: "Yes, use your incident reference number to track status in real-time through our app or website.",
  },
  {
    question: "What causes most power outages?",
    answer: "Common causes include equipment failure, weather events, and third-party interference with power lines.",
  },
];

export default function KnowledgeBase() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Articles");

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      article.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All Articles" || article.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Knowledge Base</h1>
        <p className="text-gray-600">Find answers to common questions and learn about our services</p>
      </div>

      {/* Search */}
      <Card className="max-w-2xl mx-auto">
        <CardContent className="p-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search for articles, guides, and FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-base"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Categories Sidebar */}
        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => setSelectedCategory(category.name)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    selectedCategory === category.name
                      ? "bg-[#EAF3FC] text-[#005BAA] font-medium"
                      : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{category.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {category.count}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Popular Articles */}
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedCategory === "All Articles" ? "Popular Articles" : selectedCategory}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredArticles.map((article) => {
                  const Icon = article.icon;
                  return (
                    <div
                      key={article.id}
                      className="p-4 border border-gray-200 rounded-lg hover:border-[#EAF3FC]0 hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`p-2 bg-gray-50 rounded-lg ${article.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-1">{article.title}</h3>
                          <Badge variant="outline" className="text-xs">
                            {article.category}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{article.content}</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>{article.views} views</span>
                        <div className="flex items-center gap-3">
                          <button className="flex items-center gap-1 hover:text-green-600">
                            <ThumbsUp className="w-3 h-3" />
                            {article.helpful}
                          </button>
                          <button className="flex items-center gap-1 hover:text-red-600">
                            <ThumbsDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* FAQs */}
          <Card>
            <CardHeader>
              <CardTitle>Frequently Asked Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {faqs.map((faq, idx) => (
                  <div key={idx} className="pb-4 border-b border-gray-200 last:border-0">
                    <h4 className="font-semibold text-gray-900 mb-2">{faq.question}</h4>
                    <p className="text-sm text-gray-600">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Contact Support */}
          <Card className="bg-[#EAF3FC] border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-[#005BAA] rounded-lg">
                  <Phone className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-2">Can't find what you're looking for?</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Our support team is available 24/7 to help you with any questions or concerns.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <div className="text-sm">
                      <span className="text-gray-600">Call: </span>
                      <span className="font-semibold text-gray-900">+250 788 123 456</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600">Email: </span>
                      <span className="font-semibold text-gray-900">support@powergrid.rw</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
