import { PortalHome } from '@/components/portal/portal-home';
import { loadPublicEvents } from '@/components/site/load';
import { PublicSite } from '@/components/site/public-site';
import { getCurrentUser } from '@/server/session';

// "/" es el sitio público para visitantes y el inicio de Mi TTL para quien ingresó.
export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return <PublicSite events={await loadPublicEvents()} loggedIn={false} />;
  return <PortalHome user={user} />;
}

