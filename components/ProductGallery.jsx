'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronLeft, ChevronRight, Expand, X} from 'lucide-react';
import {thumbSrc} from '../lib/pictures.mjs';

const wrap=(position,count)=>((position % count)+count) % count;

function SwipePhotos({images,name,position,step,onZoom}) {
  const pointer=useRef(null);
  const suppressClick=useRef(false);
  const multiple=images.length>1;
  const Surface=onZoom?'button':'div';

  const frame = useRef(null);
  useEffect(() => {
    if (!multiple) return;
    const element = frame.current;
    let distance = 0, direction = 0, committed = false, timer;
    function reset() {
      distance = 0;
      direction = 0;
      committed = false;
      if (!pointer.current) {
        delete element.dataset.dragging;
        element.style.removeProperty('--gallery-drag');
      }
    }
    function wheel(event) {
      if (event.ctrlKey || event.metaKey || pointer.current) return;
      const horizontal = event.deltaX || (event.shiftKey ? event.deltaY : 0);
      if (!horizontal || (!event.shiftKey && Math.abs(horizontal) <= Math.abs(event.deltaY))) return;
      if (event.cancelable) event.preventDefault();
      clearTimeout(timer);
      timer = setTimeout(reset, 170);
      const sign = Math.sign(horizontal);
      if (sign !== direction) { reset(); direction = sign; }
      if (committed) return; // Ignore the inertial tail of the same trackpad gesture.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
      distance += horizontal * unit;
      if (Math.abs(distance) < Math.min(64, Math.max(28, element.clientWidth * .10))) {
        element.dataset.dragging = 'true';
        element.style.setProperty('--gallery-drag', -distance + 'px');
      } else {
        delete element.dataset.dragging;
        element.style.removeProperty('--gallery-drag');
        committed = true;
        step(sign);
      }
    }
    element.addEventListener('wheel', wheel, {passive: false});
    return () => { clearTimeout(timer); element.removeEventListener('wheel', wheel); };
  }, [multiple, step]);

  function release(surface) {
    pointer.current=null;
    delete surface.dataset.dragging;
    surface.style.removeProperty('--gallery-drag');
  }
  function down(e) {
    if(!e.isPrimary){
      suppressClick.current=true;
      release(e.currentTarget);
      return;
    }
    if(e.button!==0)return;
    suppressClick.current=false;
    if(!multiple)return;
    pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,axis:null};
    (e.target.closest('button') || e.currentTarget).setPointerCapture(e.pointerId);
  }
  function move(e) {
    const p=pointer.current;
    if(!p || p.id!==e.pointerId)return;
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    if(!p.axis){
      if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
      p.axis=Math.abs(dx)>Math.abs(dy)*1.15?'x':'y';
      suppressClick.current=true;
    }
    if(p.axis==='y')return;
    e.currentTarget.dataset.dragging='true';
    const width=e.currentTarget.clientWidth;
    e.currentTarget.style.setProperty('--gallery-drag',Math.max(-width,Math.min(width,dx))+'px');
  }
  function finish(e) {
    const p=pointer.current;
    if(!p || p.id!==e.pointerId)return;
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    const horizontal=p.axis!=='y' && Math.abs(dx)>Math.abs(dy)*1.15;
    const threshold=Math.min(60,Math.max(28,e.currentTarget.clientWidth*.12));
    if(Math.max(Math.abs(dx),Math.abs(dy))>=7)suppressClick.current=true;
    release(e.currentTarget);
    if(horizontal && (Math.abs(dx)>=threshold || (Math.abs(dx)>20 && e.timeStamp-p.time<240)))step(dx>0?-1:1);
  }
  function cancel(e) {
    if(pointer.current?.id!==e.pointerId)return;
    suppressClick.current=true;
    release(e.currentTarget);
  }
  const offsets=multiple?[-1,0,1]:[0];
  function identifyPointer(e) {
    if (e.currentTarget.dataset.pointer !== e.pointerType) e.currentTarget.dataset.pointer = e.pointerType;
  }
  return <div className="photo-frame" ref={frame}
    onPointerOverCapture={identifyPointer} onPointerDownCapture={identifyPointer}
    onPointerDown={down} onPointerMove={move} onPointerUp={finish}
    onLostPointerCapture={cancel} onPointerCancel={cancel}
    onClickCapture={e => {
      if (e.detail && suppressClick.current) { e.preventDefault(); e.stopPropagation(); }
    }}>
    <Surface className={'swipe-photos '+(onZoom?'gallery-open':'gallery-full')}
      {...(onZoom?{type:'button','aria-label':'Produktbild vergrößern',onClick:onZoom}:{})}>
    {offsets.map(offset=>{
      const slot=position+offset;
      const image=images[wrap(slot,images.length)];
      return <img key={slot} className="swipe-photo" src={!onZoom && !offset ? image.src : (image.preview||image.src)}
        alt={offset?'':image.alt||name} title={offset?undefined:image.title} aria-hidden={offset?true:undefined}
        draggable={false} fetchPriority={offset?'low':'high'} decoding="async" style={{'--slide-offset':(offset*100)+'%'}}/>;
    })}
    {onZoom && <span className="gallery-zoom" aria-hidden="true"><Expand size={17}/></span>}
    </Surface>
    {multiple && <>
      <button type="button" className="photo-edge photo-prev" aria-label={onZoom?'Vorheriges Produktbild':'Vorheriges Bild in Großansicht'} onClick={()=>step(-1)}><ChevronLeft aria-hidden="true"/></button>
      <button type="button" className="photo-edge photo-next" aria-label={onZoom?'Nächstes Produktbild':'Nächstes Bild in Großansicht'} onClick={()=>step(1)}><ChevronRight aria-hidden="true"/></button>
    </>}
  </div>;
}

export default function ProductGallery({images,name,index:position,select,discount}) {
  const dialog=useRef(null);
  const rail=useRef(null);
  const [zoom,setZoom]=useState(false);
  const count=images.length;
  const index=count?wrap(position,count):0;
  const multiple=count>1;
  const step=useCallback(direction=>select(current=>current+direction),[select]);
  function jump(target) {
    select(current=>{
      const distance=wrap(target-wrap(current,count),count);
      return current+(distance>count/2?distance-count:distance);
    });
  }
  function navigate(e) {
    if(!multiple || e.altKey || e.ctrlKey || e.metaKey)return;
    switch(e.key){
      case 'ArrowLeft': step(-1);break;
      case 'ArrowRight': step(1);break;
      case 'Home': jump(0);break;
      case 'End': jump(count-1);break;
      default:return;
    }
    e.preventDefault();
  }
  useEffect(()=>{
    const strip=rail.current,thumb=strip?.children[index];
    if(!thumb)return;
    // Scroll the thumbnails without moving the page or taking focus from the photo.
    const frame=strip.getBoundingClientRect(),item=thumb.getBoundingClientRect();
    if(item.left<frame.left)strip.scrollLeft+=item.left-frame.left;
    else if(item.right>frame.right)strip.scrollLeft+=item.right-frame.right;
    if(item.top<frame.top)strip.scrollTop+=item.top-frame.top;
    else if(item.bottom>frame.bottom)strip.scrollTop+=item.bottom-frame.bottom;
  },[index]);
  if(!count)return null;
  return <section className="gallery-layout" aria-label="Produktbilder" onKeyDown={navigate}>
    <div className="gallery-main">
      {discount>0 && <em className="wp-discount">-{discount}%</em>}
      <SwipePhotos images={images} name={name} position={position} step={step}
        onZoom={()=>{setZoom(true);dialog.current?.showModal();}}/>
    </div>
    {multiple && <div className="thumbs" ref={rail} role="group" aria-label="Bildauswahl">
      {images.map((im,i)=><button type="button" key={im.src+'-'+i} onClick={()=>jump(i)} aria-label={'Bild '+(i+1)+' anzeigen: '+(im.alt||name)} aria-pressed={i===index}>
        <img src={thumbSrc(im)} alt="" title={im.title} decoding="async" loading="lazy"/>
      </button>)}
    </div>}
    <details className="product-originals"><summary>{multiple?'Originalbilder und Bilddetails':'Originalbild und Bilddetails'}</summary>
      <ol>{images.map((im,i)=><li key={im.src+'-'+i}><a href={im.src} title={im.title}>{im.alt||name}</a>
        {im.caption&&<p>{im.caption}</p>}{im.description&&<p>{im.description}</p>}</li>)}</ol>
    </details>
    <dialog className="gallery-dialog" ref={dialog} onClose={()=>setZoom(false)} aria-label="Produktgalerie"
      onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      <header><strong>{name}</strong><button type="button" aria-label="Galerie schließen" onClick={()=>dialog.current.close()}><X size={20}/></button></header>
      {zoom && <SwipePhotos images={images} name={name} position={position} step={step}/>}
    </dialog>
  </section>;
}
