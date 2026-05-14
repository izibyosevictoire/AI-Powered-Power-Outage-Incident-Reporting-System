import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Brain,
  Facebook,
  FileText,
  Instagram,
  MapPinned,
  MessageCircle,
  Phone,
  Search,
  Shield,
  Twitter,
  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router";
import { Button } from "../app/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../app/components/ui/card";

const quickActions = [
  { title: "Report Outage", description: "Submit outage incidents with location and issue details.", icon: AlertTriangle, to: "/report" },
  { title: "Track Incident", description: "Check restoration updates and current incident status instantly.", icon: Search, to: "/incidents" },
  { title: "View Outage Map", description: "Review affected areas and active outage concentrations.", icon: MapPinned, to: "/map" },
  { title: "Contact Support", description: "Reach utility support for urgent assistance and guidance.", icon: Phone, to: "/communications" },
];

const services = [
  { title: "Incident Reporting", description: "Structured outage reports with clear references for follow-up.", icon: FileText },
  { title: "Real-Time Monitoring", description: "Live incident tracking across the outage response lifecycle.", icon: BellRing },
  { title: "AI Analysis", description: "Automated triage and categorization to prioritize urgent incidents.", icon: Brain },
  { title: "Predictive Analytics", description: "Forecast likely outage risks for proactive planning.", icon: Shield },
];

const steps = [
  { title: "Report incident", icon: FileText, detail: "Citizens submit outage details through a simple digital form." },
  { title: "AI analyzes", icon: Brain, detail: "AI evaluates severity and probable issue category for triage." },
  { title: "Teams respond", icon: Shield, detail: "Operations teams are assigned and dispatched based on priority." },
  { title: "Power restored", icon: Zap, detail: "Restoration progress is tracked until service is fully recovered." },
];

const stats = [
  { label: "Total Outages", value: "1,245", note: "This month" },
  { label: "Resolved Today", value: "286", note: "Across all regions" },
  { label: "Avg Response Time", value: "17 min", note: "National average" },
];

const mapLocations = [
  { name: "Kigali - Kimironko", x: "36%", y: "58%" },
  { name: "Kigali - Remera", x: "42%", y: "53%" },
  { name: "Musanze", x: "33%", y: "35%" },
  { name: "Huye", x: "49%", y: "77%" },
];

const incidents = [
  { id: "INC-2024-0032", location: "Kigali - Kimironko", status: "In Progress" },
  { id: "INC-2024-0031", location: "Kigali - Remera", status: "Assigned" },
  { id: "INC-2024-0030", location: "Musanze", status: "Critical" },
];

const sectionAnimation = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#005BAA] text-white shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold text-[#003F7D]">PowerGrid</p>
              <p className="text-xs text-gray-500">Reliable Power Service Platform</p>
            </div>
          </div>

          <nav className="hidden items-center gap-7 text-sm font-medium text-gray-700 lg:flex">
            <a href="#home" className="transition-colors hover:text-[#005BAA]">Home</a>
            <a href="#quick-actions" className="transition-colors hover:text-[#005BAA]">Report Outage</a>
            <a href="#map" className="transition-colors hover:text-[#005BAA]">Track Incident</a>
            <a href="#services" className="transition-colors hover:text-[#005BAA]">Services</a>
            <a href="#footer" className="transition-colors hover:text-[#005BAA]">Contact</a>
          </nav>

          <Button asChild className="bg-[#005BAA] text-white hover:bg-[#003F7D]">
            <Link to="/login">Login</Link>
          </Button>
        </div>
      </header>

      <main>
        <section id="home" className="relative overflow-hidden bg-gradient-to-br from-[#003F7D] via-[#005BAA] to-[#005BAA]">
          <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,_#fff_0,_transparent_40%),radial-gradient(circle_at_80%_0%,_#f97316_0,_transparent_36%)]" />
          <div className="relative mx-auto grid w-full max-w-7xl gap-14 px-6 py-24 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-32">
            <motion.div initial="hidden" animate="show" variants={sectionAnimation}>
              <p className="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
                National Utility Service Portal
              </p>
              <h1 className="mt-6 text-4xl font-bold leading-tight text-white md:text-5xl lg:text-6xl">
                Smart Power Outage Management System
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-blue-50">
                Report outages, track incident progress, and receive clear restoration updates through a trusted public platform.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-orange-500 text-white hover:bg-orange-600">
                  <Link to="/report">
                    Report Incident <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20">
                  <Link to="/incidents">Track Status</Link>
                </Button>
              </div>
            </motion.div>

            <motion.div initial="hidden" animate="show" variants={sectionAnimation}>
              <Card className="border-white/20 bg-white/95 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl text-[#003F7D]">Live Operations Snapshot</CardTitle>
                  <CardDescription className="text-sm text-gray-600">Current outage incidents and service updates</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {incidents.map((incident) => (
                    <div key={incident.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{incident.id}</p>
                        <p className="text-xs text-gray-600">{incident.location}</p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-1 text-xs font-medium ${
                          incident.status === "Critical"
                            ? "bg-red-100 text-red-700"
                            : incident.status === "In Progress"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {incident.status}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>

        <motion.section
          id="quick-actions"
          className="mx-auto w-full max-w-7xl px-6 py-24 lg:px-8"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionAnimation}
        >
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-[#003F7D] md:text-4xl">Quick Actions</h2>
            <p className="mt-3 max-w-2xl text-lg text-gray-600">
              Immediate access to the most important outage and support services.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div key={item.title} whileHover={{ y: -5 }}>
                  <Card className="h-full border-gray-200 shadow-sm transition-shadow hover:shadow-md">
                    <CardHeader>
                      <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF3FC] text-[#005BAA]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-xl text-gray-900">{item.title}</CardTitle>
                      <CardDescription className="text-sm leading-6 text-gray-600">{item.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button asChild variant="outline" className="w-full border-blue-200 text-[#005BAA] hover:bg-[#EAF3FC]">
                        <Link to={item.to}>Open</Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </motion.section>

        <motion.section
          id="services"
          className="bg-[#F8FAFC] py-24"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionAnimation}
        >
          <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
            <div className="mb-12">
              <h2 className="text-3xl font-bold text-[#003F7D] md:text-4xl">Services</h2>
              <p className="mt-3 max-w-3xl text-lg text-gray-600">
                Professional utility modules built for clarity, speed, and accountability.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {services.map((service) => {
                const Icon = service.icon;
                return (
                  <Card key={service.title} className="border-gray-200 bg-white shadow-sm">
                    <CardHeader>
                      <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-xl text-gray-900">{service.title}</CardTitle>
                      <CardDescription className="text-sm leading-6 text-gray-600">{service.description}</CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section
          id="map"
          className="mx-auto w-full max-w-7xl px-6 py-24 lg:px-8"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionAnimation}
        >
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold text-[#003F7D] md:text-4xl">Outage Map Preview</h2>
              <p className="mt-3 max-w-3xl text-lg text-gray-600">
                Geographic view of outage locations and affected communities.
              </p>
            </div>
            <Button asChild className="bg-[#005BAA] text-white hover:bg-[#003F7D]">
              <Link to="/map">View Full Map</Link>
            </Button>
          </div>
          <Card className="overflow-hidden border-gray-200 shadow-sm">
            <CardContent className="p-0">
              <div className="relative h-[360px] bg-gradient-to-br from-[#EAF3FC] via-white to-orange-50">
                <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(#cbd5e1_1px,transparent_1px),linear-gradient(90deg,#cbd5e1_1px,transparent_1px)] [background-size:48px_48px]" />
                {mapLocations.map((location) => (
                  <div key={location.name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: location.x, top: location.y }}>
                    <div className="h-4 w-4 rounded-full border-2 border-white bg-orange-500 shadow-lg" />
                    <p className="mt-2 whitespace-nowrap rounded-md bg-white px-2 py-1 text-xs font-medium text-gray-700 shadow-sm">
                      {location.name}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.section>

        <motion.section
          className="py-24"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionAnimation}
        >
          <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-[#003F7D] md:text-4xl">How It Works</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="border-gray-200 shadow-sm">
                    <CardHeader>
                      <p className="text-sm font-semibold text-orange-600">Step {index + 1}</p>
                      <div className="mt-2 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF3FC] text-[#005BAA]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle className="mt-2 text-xl text-gray-900">{step.title}</CardTitle>
                      <CardDescription className="text-sm leading-6 text-gray-600">{step.detail}</CardDescription>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section
          className="bg-[#003F7D] py-24"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionAnimation}
        >
          <div className="mx-auto w-full max-w-7xl px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-white md:text-4xl">Operational Statistics</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {stats.map((stat) => (
                <Card key={stat.label} className="border-white/20 bg-white/10 text-white shadow-none">
                  <CardHeader>
                    <CardDescription className="text-sm text-blue-100">{stat.label}</CardDescription>
                    <CardTitle className="text-4xl font-bold text-white">{stat.value}</CardTitle>
                    <p className="text-sm text-blue-100">{stat.note}</p>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section
          className="mx-auto w-full max-w-7xl px-6 py-24 lg:px-8"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionAnimation}
        >
          <Card className="border-0 bg-gradient-to-r from-[#005BAA] to-[#003F7D] shadow-xl">
            <CardContent className="flex flex-col items-start justify-between gap-8 px-8 py-12 md:flex-row md:items-center md:px-12">
              <div>
                <h3 className="text-3xl font-bold text-white md:text-4xl">Report an outage now</h3>
                <p className="mt-3 max-w-2xl text-lg text-blue-100">
                  Submit outage details instantly to help restoration teams respond faster.
                </p>
              </div>
              <Button asChild size="lg" className="bg-orange-500 text-white hover:bg-orange-600">
                <Link to="/report">Report Incident</Link>
              </Button>
            </CardContent>
          </Card>
        </motion.section>
      </main>

      <footer id="footer" className="border-t border-gray-200 bg-[#F8FAFC]">
        <div className="mx-auto w-full max-w-7xl px-6 py-16 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-lg font-bold text-[#003F7D]">PowerGrid</p>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                Trusted electricity service platform for outage reporting and customer communication.
              </p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">Company</p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li>About Us</li>
                <li>Leadership</li>
                <li>News & Updates</li>
                <li>Careers</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-gray-900">Services</p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li>Outage Reporting</li>
                <li>Incident Tracking</li>
                <li>Outage Map</li>
                <li>Customer Notifications</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-gray-900">Support</p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li>Help Center</li>
                <li>Contact Support</li>
                <li>Emergency Hotline</li>
                <li>Service Status</li>
              </ul>
              <div className="mt-5 flex items-center gap-3 text-gray-500">
                <Facebook className="h-4 w-4" />
                <Twitter className="h-4 w-4" />
                <Instagram className="h-4 w-4" />
                <MessageCircle className="h-4 w-4" />
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-gray-200 pt-6 text-sm text-gray-500">
            © {new Date().getFullYear()} PowerGrid. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
