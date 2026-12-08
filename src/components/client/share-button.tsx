'use client';

import { useState } from 'react';

import { Icon } from '@/components/icons';
import { Button } from '@/components/ui';

// Compartir con la hoja nativa del teléfono, o copiar el enlace en computadoras.
export function ShareButton({ title, text, url }: { title: string; text: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const full = new URL(url, window.location.origin).toString();
    if (navigator.share) {
      await navigator.share({ title, text, url: full }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(`${text}\n${full}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <Button variant="secondary" className="w-full" onClick={share}>
      <Icon name="share" width={18} height={18} />
      {copied ? 'Enlace copiado' : 'Compartir'}
    </Button>
  );
}
