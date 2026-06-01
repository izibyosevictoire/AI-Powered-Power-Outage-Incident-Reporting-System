import { useEffect } from "react";
import { useMap } from "react-leaflet";

/** Keeps Leaflet tiles filling the container when the layout width changes (e.g. sidebar pin). */
export function MapResizeHandler() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };

    const container = map.getContainer();
    const observed = container.parentElement ?? container;

    const resizeObserver = new ResizeObserver(() => {
      invalidate();
    });
    resizeObserver.observe(observed);

    const onWindowResize = () => invalidate();
    window.addEventListener("resize", onWindowResize);

    map.whenReady(invalidate);
    const t1 = window.setTimeout(invalidate, 200);
    const t2 = window.setTimeout(invalidate, 400);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", onWindowResize);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [map]);

  return null;
}
