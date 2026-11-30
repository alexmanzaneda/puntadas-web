// URL pública de una imagen de producto. Las antiguas viven en /public del repo ('/images/...');
// las subidas desde el panel, en el bucket product-images de Supabase ('productos/...').
// Se usa en servidor y en el navegador (el panel), por eso solo lee variables NEXT_PUBLIC_.
export const PRODUCT_IMAGES_BUCKET = 'product-images';

export function resolveImagePath(path: string): string {
  if (path.startsWith('/')) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${path}`;
}
