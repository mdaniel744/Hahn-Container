function derivative(src, folder) {
  const match = /^\/media\/(\d+)\.[a-z0-9]+$/i.exec(src || '');
  return match ? '/media/'+folder+'/'+match[1]+'.webp' : src;
}
// Dashboard images carry their Storage preview; local design images use the /media derivatives.
export const thumbSrc = image => image?.preview || derivative(image?.src, 'thumb');
export const displaySrc = image => derivative(image?.src, 'display');
