function derivative(src, folder) {
  const match = /^\/media\/(\d+)\.[a-z0-9]+$/i.exec(src || '');
  return match ? '/media/'+folder+'/'+match[1]+'.webp' : src;
}
export const thumbSrc = image => derivative(image?.src, 'thumb');
export const displaySrc = image => derivative(image?.src, 'display');
