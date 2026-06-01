import { Zap } from "lucide-react";
import { Link } from "react-router";
import { cn } from "../../app/components/ui/utils";
import { landingLinkClass } from "./LandingCard";

type LandingFooterProps = {
  expanded: boolean;
  onContactClick: () => void;
};

export function LandingFooter({ expanded, onContactClick }: LandingFooterProps) {
  return (
    <footer
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white/95 backdrop-blur-sm transition-[box-shadow] duration-300 ease-out",
        expanded && "shadow-[0_-8px_32px_rgba(0,0,0,0.08)]",
      )}
    >
      <div
        className={cn(
          "mx-auto w-full max-w-7xl overflow-hidden transition-[max-height,padding] duration-300 ease-out",
          expanded ? "max-h-96 px-6 py-6 lg:px-8" : "max-h-11 px-4 py-2.5",
        )}
      >
        {expanded ? (
          <>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#005BAA] text-white">
                    <Zap className="h-4 w-4" />
                  </div>
                  <p className="text-lg font-bold text-[#003F7D]">PowerGrid</p>
                </div>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                  Trusted platform for incident reporting and customer communication.
                </p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Company</p>
                <ul className="mt-3 space-y-2">
                  <li>
                    <a href="#about" className={landingLinkClass}>
                      About Us
                    </a>
                  </li>
                  <li>
                    <a href="#home" className={landingLinkClass}>
                      Home
                    </a>
                  </li>
                  <li>
                    <a href="#services" className={landingLinkClass}>
                      Services
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Services</p>
                <ul className="mt-3 space-y-2">
                  <li>
                    <a href="#quick-actions" className={landingLinkClass}>
                      Report Incident
                    </a>
                  </li>
                  <li>
                    <Link to="/login" state={{ from: "/incidents" }} className={landingLinkClass}>
                      Track Incident
                    </Link>
                  </li>
                  <li>
                    <button type="button" onClick={onContactClick} className={landingLinkClass}>
                      Contact Support
                    </button>
                  </li>
                </ul>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Support</p>
                <ul className="mt-3 space-y-2">
                  <li>
                    <button type="button" onClick={onContactClick} className={landingLinkClass}>
                      Contact
                    </button>
                  </li>
                  <li>
                    <Link to="/login" className={landingLinkClass}>
                      Login
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className={landingLinkClass}>
                      Sign Up
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <p className="mt-6 border-t border-gray-200 pt-4 text-center text-sm text-gray-500">
              © {new Date().getFullYear()} PowerGrid. All rights reserved.
            </p>
          </>
        ) : (
          <p className="text-center text-sm text-gray-500">
            © {new Date().getFullYear()} PowerGrid. All rights reserved.
          </p>
        )}
      </div>
    </footer>
  );
}
