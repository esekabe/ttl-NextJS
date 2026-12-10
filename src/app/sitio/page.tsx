import { loadPublicEvents } from '@/components/site/load';
import { PublicSite } from '@/components/site/public-site';
import { getCurrentUser } from '@/server/session';

// Sitio público, también accesible con la sesión iniciada (desde "← Sitio público" en Mi TTL).
export default async function SitioPage() {
  const [events, user] = await Promise.all([loadPublicEvents(), getCurrentUser()]);
  return <PublicSite events={events} loggedIn={!!user} />;
}
