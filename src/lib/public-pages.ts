// Páginas que se ven sin sesión iniciada: el sitio público (/ y /sitio) y las de ingreso.
// El resto de la app (el portal Mi TTL) exige ingresar (ver proxy.ts y app/layout.tsx).
export const PUBLIC_PAGES = ['/', '/sitio', '/ingresar', '/recuperar', '/restablecer'];

export function isPublicPage(path: string): boolean {
  const pathname = path.split('?')[0];
  return PUBLIC_PAGES.some((page) => (page === '/' ? pathname === '/' : pathname === page || pathname.startsWith(`${page}/`)));
}

// Páginas que se muestran con su propio diseño a pantalla completa, sin la barra lateral del portal.
// "/" es el sitio público para visitantes y el inicio del portal para quien ingresó.
export function isStandalonePage(path: string, loggedIn: boolean): boolean {
  const pathname = path.split('?')[0];
  if (pathname === '/') return !loggedIn;
  return isPublicPage(pathname);
}
