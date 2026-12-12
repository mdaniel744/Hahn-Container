'use client';

import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ChevronLeft, ChevronRight, Pause, Play} from 'lucide-react';

function CategoryCard({category, copy = false}) {
  const {slug, picture, name, count} = category;
  return <Link href={'/product-category/' + slug + '/'} inert={copy || undefined}
    aria-hidden={copy || undefined} tabIndex={copy ? -1 : undefined} prefetch={copy ? false : undefined}>
    <div className="category-photo">{picture && <Image src={picture.src} alt={copy ? '' : picture.alt || name}
      fill sizes="(max-width: 720px) 95vw, (max-width: 950px) 29vw, 225px"/>}</div>
    <div className="category-label"><span>{count} {count === 1 ? 'Produkt' : 'Produkte'}</span><h3>{name}</h3></div>
  </Link>;
}

// The two end copies make crossing either boundary a single native scroll step.
function cardOffset(track, index) {
  return track.children[index].offsetLeft - track.firstElementChild.offsetLeft;
}

function nearestCard(track) {
  return Math.round(track.scrollLeft / cardOffset(track, 1));
}

function advance(track, direction, reducedMotion) {
  const last = track.childElementCount - 1;
  const current = nearestCard(track);
  const real = current === 0 ? last - 1 : current === last ? 1 : current;
  if (current !== real) track.scrollLeft = cardOffset(track, real);
  track.scrollTo({left: cardOffset(track, real + direction), behavior: reducedMotion ? 'instant' : 'smooth'});
}

export default function CategoryCarousel({categories}) {
  const rail = useRef(null);
  const [mobile, setMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const count = categories.length;
  const loop = mobile && count > 1;

  useEffect(() => {
    const size = matchMedia('(max-width: 720px)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { setMobile(size.matches); setReducedMotion(motion.matches); };
    sync();
    size.addEventListener('change', sync);
    motion.addEventListener('change', sync);
    return () => { size.removeEventListener('change', sync); motion.removeEventListener('change', sync); };
  }, []);

  useLayoutEffect(() => {
    if (!loop) return;
    const track = rail.current;
    track.scrollLeft = cardOffset(track, 1);
    setIndex(0);
    let timer;
    function settle() {
      const position = nearestCard(track);
      const real = position === 0 ? count : position > count ? 1 : position;
      if (position !== real) track.scrollLeft = cardOffset(track, real);
      setIndex(real - 1);
    }
    function onScroll() {
      clearTimeout(timer);
      timer = setTimeout(settle, 100);
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: 0.25});
    observer.observe(track);
    track.addEventListener('scroll', onScroll, {passive: true});
    return () => { clearTimeout(timer); track.removeEventListener('scroll', onScroll); observer.disconnect(); };
  }, [loop, count]);

  useEffect(() => {
    if (!loop || !visible || paused || reducedMotion) return;
    const timer = setInterval(() => {
      if (!document.hidden) advance(rail.current, 1, false);
    }, 2400);
    return () => clearInterval(timer);
  }, [loop, visible, paused, reducedMotion]);

  function step(direction) {
    setPaused(true);
    advance(rail.current, direction, reducedMotion);
  }

  return <div className="category-carousel">
    <div className="wp-mosaic" ref={rail} onPointerDown={() => loop && setPaused(true)}
      onFocusCapture={() => loop && setPaused(true)}>
      {loop && <CategoryCard category={categories[count - 1]} copy/>}
      {categories.map(category => <CategoryCard key={category.slug} category={category}/>)}
      {loop && <CategoryCard category={categories[0]} copy/>}
    </div>
    {loop && <div className="category-controls" role="group" aria-label="Kategorien durchblättern">
      <span>{index + 1} / {count}</span>
      <button type="button" aria-label="Vorherige Kategorie" onClick={() => step(-1)}><ChevronLeft/></button>
      {!reducedMotion && <button type="button" aria-label={paused ? 'Kategorien automatisch abspielen' : 'Kategorien pausieren'}
        onClick={() => setPaused(value => !value)}>{paused ? <Play/> : <Pause/>}</button>}
      <button type="button" aria-label="Nächste Kategorie" onClick={() => step(1)}><ChevronRight/></button>
    </div>}
  </div>;
}
