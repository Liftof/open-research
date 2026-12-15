'use client';

import { Analytics, type BeforeSend } from '@vercel/analytics/react';
import { usePathname } from 'next/navigation';

function publicRoute(path: string) {
  if (/^\/authors\/[^/]+$/.test(path)) return '/authors/[handle]';
  if (/^\/publication\/[^/]+$/.test(path)) return '/publication/[id]';
  return ['/', '/about', '/agents'].includes(path) ? path : null;
}

function mayMeasure() {
  const params = new URLSearchParams(location.search);
  const browser = window as Window & {
    doNotTrack?: string;
    pbAudienceDisabled?: boolean;
  };
  if (
    window !== window.top ||
    params.has('embed') ||
    params.get('audience') === 'off' ||
    browser.pbAudienceDisabled ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl) ||
    [navigator.doNotTrack, browser.doNotTrack].some(
      (value) => value === '1' || value === 'yes',
    )
  )
    return false;
  try {
    // The SDK forwards external referrers verbatim. Skip detailed external URLs.
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.origin !== location.origin && ref.href !== ref.origin + '/')
        return false;
    }
    return (
      !localStorage.getItem('va-disable') &&
      localStorage.getItem('pb-audience-opt-out') !== '1' &&
      localStorage.getItem('pb-audience-optout') !== '1'
    );
  } catch {
    return false;
  }
}

// Recheck permission when the SDK drains its queue, including after navigation.
const filterView: BeforeSend = (event) => {
  const url = new URL(event.url);
  const route = publicRoute(url.pathname);
  if (
    event.type !== 'pageview' ||
    !route ||
    !mayMeasure() ||
    url.origin !== location.origin ||
    url.pathname !== location.pathname
  )
    return null;
  return { ...event, url: url.origin + route };
};

export function PublicAnalytics() {
  const path = usePathname();
  const route = publicRoute(path);
  if (!route || typeof window === 'undefined' || !mayMeasure()) return null;
  return (
    <Analytics
      framework="next"
      route={route}
      path={path}
      beforeSend={filterView}
    />
  );
}
