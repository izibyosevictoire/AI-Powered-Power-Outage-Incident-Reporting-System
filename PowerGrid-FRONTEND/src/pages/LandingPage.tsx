import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Brain,
  FileText,
  MapPin,
  MessageSquare,
  Search,
  Shield,
  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router";
import { Button } from "../app/components/ui/button";
import { BrandLogo } from "../components/brand/BrandLogo";
import { ContactDialog } from "../components/landing/ContactDialog";
import { HeroBackgroundSlideshow } from "../components/landing/HeroBackgroundSlideshow";
import { LandingFooter } from "../components/landing/LandingFooter";
import {
  LandingCard,
  LandingIconBadge,
  LandingSectionHeading,
  landingButtonClass,
  landingLinkClass,
} from "../components/landing/LandingCard";

const quickActions = [
  {
    title: "Report Incident",
    description: "Tell us what happened, where it is, and any details that can help our team.",
    icon: AlertTriangle,
    to: "/report",
    tone: "orange" as const,
    cta: "Report incident",
  },
  {
    title: "Track Incident",
    description: "Follow restoration progress and updates on your report.",
    icon: Search,
    to: "/incidents",
    tone: "blue" as const,
    cta: "Track status",
  },
  {
    title: "Contact Support",
    description: "Send a message to our team  -  we are happy to help.",
    icon: MessageSquare,
    opensContact: true as const,
    tone: "teal" as const,
    cta: "Send message",
  },
];

const services = [
  { title: "Incident Reporting", description: "Simple forms with clear reference numbers for every report.", icon: FileText, tone: "blue" as const },
  { title: "Live Monitoring", description: "See status changes as crews work to restore your power.", icon: BellRing, tone: "orange" as const },
  { title: "AI Analysis", description: "Smart triage helps teams focus on the most urgent incidents first.", icon: Brain, tone: "teal" as const },
  { title: "Predictive Insights", description: "Spot patterns early and plan maintenance before failures spread.", icon: Shield, tone: "blue" as const },
];

const steps = [
  { title: "You report", icon: FileText, detail: "Share location and details in a few quick steps.", step: 1 },
  { title: "AI assists", icon: Brain, detail: "We classify severity so the right team is notified.", step: 2 },
  { title: "Crews respond", icon: Shield, detail: "Field teams are assigned and dispatched by priority.", step: 3 },
  { title: "Power returns", icon: Zap, detail: "Track restoration until service is fully back.", step: 4 },
];

const sectionAnimation = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

const aboutFeatures = [
  { title: "Secure & accountable", description: "Protected accounts and audit-ready records.", icon: Shield },
  { title: "AI-assisted response", description: "Faster triage for critical incidents.", icon: Brain },
  { title: "Nationwide coverage", description: "Visibility across districts and communities.", icon: MapPin },
];

/** Reserved at bottom of page so expanding the fixed footer never changes scroll height */
const FOOTER_RESERVE_PX = 384;
/** Expand when within this distance of the page bottom; collapse only when farther (stops shake) */
const FOOTER_EXPAND_AT_PX = 400;
const FOOTER_COLLAPSE_AT_PX = 520;

export function LandingPage() {
  const [contactOpen, setContactOpen] = useState(false);
  const [footerExpanded, setFooterExpanded] = useState(false);
  const openContact = useCallback(() => setContactOpen(true), []);

  useEffect(() => {
    let frame = 0;
    const updateFooter = () => {
      const distanceFromBottom =
        document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
      setFooterExpanded((prev) => {
        if (!prev && distanceFromBottom <= FOOTER_EXPAND_AT_PX) return true;
        if (prev && distanceFromBottom >= FOOTER_COLLAPSE_AT_PX) return false;
        return prev;
      });
    };

    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateFooter);
    };

    updateFooter();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === "#contact") {
        setContactOpen(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-gray-900">
      <ContactDialog open={contactOpen} onOpenChange={setContactOpen} />

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-3.5 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-7 md:flex">
            <a href="#home" className={landingLinkClass}>
              Home
            </a>
            <a href="#about" className={landingLinkClass}>
              About
            </a>
            <button type="button" onClick={openContact} className={landingLinkClass}>
              Contact
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden rounded-lg border-[#005BAA]/30 text-[#005BAA] hover:bg-[#EAF3FC] sm:inline-flex"
            >
              <Link to="/register">Sign Up</Link>
            </Button>
            <Button asChild size="sm" className="rounded-lg bg-[#005BAA] hover:bg-[#003F7D]">
              <Link to="/login">Login</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1" style={{ paddingBottom: FOOTER_RESERVE_PX }}>
        <section
          id="home"
          className="relative flex min-h-[26rem] items-center overflow-hidden bg-[#003F7D] sm:min-h-[30rem] lg:min-h-[34rem]"
        >
          <HeroBackgroundSlideshow />
          <div className="relative z-10 mx-auto w-full max-w-3xl px-6 py-16 text-center sm:py-20 lg:px-8 lg:py-24">
            <motion.div
              initial="hidden"
              animate="show"
              variants={sectionAnimation}
              className="rounded-3xl px-2 py-4 sm:px-6"
            >
              <span className="inline-flex rounded-full border border-white/25 bg-black/35 px-4 py-1.5 text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-md">
                Welcome to PowerGrid
              </span>
              <h1 className="mt-5 text-3xl font-bold leading-tight text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] sm:text-4xl lg:text-5xl">
                Report incidents. Track restoration. Stay informed.
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base font-medium leading-relaxed text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.85)] sm:text-lg">
                A friendly platform for citizens and utility teams to report incidents and follow restoration progress.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" className="rounded-xl bg-orange-500 px-6 shadow-lg shadow-orange-900/20 hover:bg-orange-600">
                  <Link to="/register">
                    Get Started <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="rounded-xl border-white/60 bg-black/30 px-6 text-white shadow-lg backdrop-blur-md hover:bg-black/40"
                  onClick={openContact}
                >
                  Contact Us
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        <motion.section
          id="about"
          className="mx-auto w-full max-w-7xl scroll-mt-20 px-5 py-16 lg:px-8 lg:py-20"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={sectionAnimation}
        >
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <LandingSectionHeading
              eyebrow="About us"
              title="Power you can trust, updates you can see"
              description="We connect communities and utility teams so everyone knows what is happening during an incident."
            />
            <div className="space-y-4">
              {aboutFeatures.map((feature) => {
                const Icon = feature.icon;
                return (
                  <LandingCard key={feature.title} hover={false} className="!p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E8F4FD] to-[#D6EBFA] text-[#005BAA]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{feature.title}</p>
                        <p className="mt-1 text-sm leading-relaxed text-gray-600">{feature.description}</p>
                      </div>
                    </div>
                  </LandingCard>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section
          id="quick-actions"
          className="mx-auto w-full max-w-7xl scroll-mt-20 px-5 py-16 lg:px-8"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={sectionAnimation}
        >
          <LandingSectionHeading
            eyebrow="Get started"
            title="What would you like to do?"
            description="Sign in or create a free account to access these services."
            centered
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div key={item.title} whileHover={{ y: -4 }}>
                  <LandingCard>
                    <LandingIconBadge icon={Icon} tone={item.tone} />
                    <h3 className="text-lg font-semibold text-gray-900">{item.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{item.description}</p>
                    <div className="mt-5">
                      {"opensContact" in item && item.opensContact ? (
                        <button type="button" className={landingButtonClass} onClick={openContact}>
                          {item.cta}
                        </button>
                      ) : (
                        <Link to="/login" state={{ from: item.to }} className={landingButtonClass}>
                          {item.cta}
                        </Link>
                      )}
                    </div>
                  </LandingCard>
                </motion.div>
              );
            })}
          </div>
        </motion.section>

        <motion.section
          id="services"
          className="scroll-mt-20 bg-white py-16 lg:py-20"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={sectionAnimation}
        >
          <div className="mx-auto w-full max-w-7xl px-5 lg:px-8">
            <LandingSectionHeading
              eyebrow="Services"
              title="Everything you need in one place"
              description="Tools built for clarity, speed, and peace of mind when incidents occur."
              centered
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service) => {
                const Icon = service.icon;
                return (
                  <LandingCard key={service.title}>
                    <LandingIconBadge icon={Icon} tone={service.tone} />
                    <h3 className="text-base font-semibold text-gray-900">{service.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{service.description}</p>
                  </LandingCard>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section
          className="mx-auto w-full max-w-7xl scroll-mt-20 px-5 py-16 lg:px-8"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={sectionAnimation}
        >
          <LandingSectionHeading
            eyebrow="How it works"
            title="From report to restoration"
            description="Four simple steps when you need help with your power supply."
            centered
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <LandingCard key={step.title}>
                  <span className="mb-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                    {step.step}
                  </span>
                  <LandingIconBadge icon={Icon} tone="blue" />
                  <h3 className="text-base font-semibold capitalize text-gray-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.detail}</p>
                </LandingCard>
              );
            })}
          </div>
        </motion.section>

        <motion.section
          className="mx-auto w-full max-w-7xl scroll-mt-20 px-5 pb-8 lg:px-8"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={sectionAnimation}
        >
          <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#005BAA] to-[#003F7D] p-8 shadow-[0_12px_40px_rgba(0,63,125,0.2)] md:flex md:items-center md:justify-between md:gap-8 md:p-10">
            <div className="text-center md:text-left">
              <h3 className="text-2xl font-bold text-white md:text-3xl">Ready to report an incident?</h3>
              <p className="mt-2 max-w-lg text-base text-blue-100">
                Create your account in minutes and help restoration teams respond faster.
              </p>
            </div>
            <Button asChild size="lg" className="mt-6 w-full shrink-0 rounded-xl bg-orange-500 hover:bg-orange-600 md:mt-0 md:w-auto">
              <Link to="/register">Create free account</Link>
            </Button>
          </div>
        </motion.section>

      </main>

      <LandingFooter expanded={footerExpanded} onContactClick={openContact} />
    </div>
  );
}
