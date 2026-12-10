import Link from 'next/link';
import type { ReactNode } from 'react';

// Pantalla de ingreso de la maqueta v7: panel oscuro con la identidad de la casa y el formulario a la derecha.
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="ttl-private">
      <section className="pt-login">
        <div className="pt-login-art">
          <Link href="/" className="logo" aria-label="TTL Iglesia, sitio público">
            <span className="ttl-brandmark" role="img" aria-label="TTL Iglesia — Una familia de fe" />
          </Link>
          <div>
            <div className="pt-overline">Mi TTL · La vida de la casa</div>
            <h1>
              Una casa.
              <br />
              Una familia.
              <br />
              <em>Un mismo centro.</em>
            </h1>
            <p>Un espacio para conectar, crecer y servir, con Jesús en el centro.</p>
          </div>
          <p>Hechos 2:42 · Comunión · Oración · Partimiento del pan · Doctrina</p>
        </div>
        <div className="pt-login-form">
          <Link href="/" className="pt-back-link">
            ← Volver al sitio público
          </Link>
          <h2>{title}</h2>
          <p>{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
