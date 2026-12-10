'use client';
import {useEffect, useRef} from 'react';

export default function HeroPhoto({children}) {
  const photo = useRef(null);
  useEffect(() => {
    const element = photo.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let visible = false;

    function paint() {
      frame = 0;
      const progress = Math.min(1, Math.max(0, window.scrollY / (element.offsetHeight || 1)));
      element.style.setProperty('--hero-progress', progress.toFixed(4));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function watch() {
      window.removeEventListener('scroll', schedule);
      if (visible && !motion.matches) {
        window.addEventListener('scroll', schedule, {passive: true});
        schedule();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      watch();
    });
    observer.observe(element);
    const resize = new ResizeObserver(() => { if (visible && !motion.matches) schedule(); });
    resize.observe(element);
    motion.addEventListener('change', watch);
    return () => {
      observer.disconnect();
      resize.disconnect();
      motion.removeEventListener('change', watch);
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div className="port-photo" ref={photo}>{children}</div>;
}
