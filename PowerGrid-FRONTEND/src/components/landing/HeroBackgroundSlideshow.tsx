import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const HERO_IMAGES = [
  "/images/landings/image1.jpg",
  "/images/landings/image2.jpg",
  "/images/landings/image3.jpg",
  "/images/landings/image4.jpg",
] as const;

const SLIDE_INTERVAL_MS = 6000;
const FADE_DURATION_S = 1.4;

export function HeroBackgroundSlideshow() {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion || HERO_IMAGES.length <= 1) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % HERO_IMAGES.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <div className="absolute inset-0 size-full" aria-hidden>
      <AnimatePresence mode="sync">
        <motion.div
          key={HERO_IMAGES[activeIndex]}
          className="absolute inset-0 size-full overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: FADE_DURATION_S, ease: "easeInOut" }}
        >
          <img
            src={HERO_IMAGES[activeIndex]}
            alt=""
            className="size-full min-h-full min-w-full object-cover object-center"
            decoding="async"
            fetchPriority={activeIndex === 0 ? "high" : "low"}
          />
        </motion.div>
      </AnimatePresence>

      {/* Light EUCL tint — photos stay visible; center scrim helps headline contrast */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#003F7D]/42 via-[#005BAA]/32 to-[#0066C5]/38" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_70%_at_50%_45%,rgba(0,31,61,0.45)_0%,transparent_72%)]" />
    </div>
  );
}
