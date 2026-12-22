import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../../globals.css';
import '../../mobile-panels.css';
import RootProviders from '../../root-providers';
import { metadata as siteMetadata } from '../../site-metadata';
import {
  languages,
  localePath,
  resolveLocalePath,
  type Locale,
} from '../../../lib/i18n';

export const metadata: Metadata = siteMetadata;
export { viewport } from '../../site-metadata';

export function generateStaticParams() {
  return (Object.keys(languages) as Locale[]).map((locale) => ({
    locale: localePath(locale),
  }));
}

export const dynamicParams = false;

export default async function LocalizedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  const locale = resolveLocalePath(localeParam);
  if (!locale || localePath(locale) !== localeParam) notFound();
  return (
    <html
      lang={languages[locale].intl}
      className="dark"
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(JSON.parse(localStorage.getItem('orbit-observatory-preferences-v1')||'{}').nightVision===true)document.documentElement.classList.add('night-vision')}catch{}",
          }}
        />
        <RootProviders>{children}</RootProviders>
      </body>
    </html>
  );
}
