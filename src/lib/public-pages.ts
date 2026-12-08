// Páginas que se ven sin sesión iniciada. El resto de la app exige ingresar (ver proxy.ts y app/layout.tsx).
export const PUBLIC_PAGES = ['/ingresar', '/recuperar', '/restablecer'];

export function isPublicPage(path: string): boolean {
  const pathname = path.split('?')[0];
  return PUBLIC_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`));
}
