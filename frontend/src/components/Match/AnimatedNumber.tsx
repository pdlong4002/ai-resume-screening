import React, { useEffect, useRef, useState } from 'react';

export interface AnimatedNumberProps {
  value: number;
  /** Thời gian chạy hiệu ứng (ms) */
  durationMs?: number;
}

/** Số chạy dần từ giá trị cũ sang giá trị mới (dùng cho điểm What-If / điểm có claim). */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({ value, durationMs = 600 }) => {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const start = performance.now();

    const step = (now: number) => {
      const progress = prefersReducedMotion ? 1 : Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        fromRef.current = value;
      }
    };
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  return <span className="tabular-nums">{display}</span>;
};

export default AnimatedNumber;
