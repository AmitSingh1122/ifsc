import React, { useEffect, useRef } from "react";

interface AdSenseAdUnitProps {
  slot?: string;
  className?: string;
}

export function AdSenseAdUnit({ slot = "2267068669", className = "" }: AdSenseAdUnitProps) {
  const insRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    const el = insRef.current;
    if (!el || el.getAttribute("data-adsbygoogle-status")) return;

    try {
      const win = window as Window & { adsbygoogle?: unknown[] };
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
    } catch (err) {
      console.warn("AdSense placement initialization deferred or already processed:", err);
    }
  }, [slot]);

  return (
    <div className={`adsense-wrapper overflow-hidden w-full max-w-full text-center ${className}`}>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-1230343070159755"
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
