import { createBrowserRouter } from 'react-router-dom';
import { RouteError } from '@/components/common/RouteError';
import { RootLayout } from '@/components/layout/RootLayout';

/** Code-split pages: each route downloads only when visited. */
const page = (loader) => async () => {
  const module = await loader();
  return { Component: module.default };
};

export const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <RootLayout />,
      errorElement: <RouteError />,
      // The logo loading screen in index.html covers the first load, so nothing is drawn underneath it.
      HydrateFallback: () => null,
      children: [
        { index: true, lazy: page(() => import('@/pages/HomePage')) },
        { path: 'residences', lazy: page(() => import('@/pages/ResidencesPage')) },
        { path: 'residences/:slug', lazy: page(() => import('@/pages/ResidenceDetailPage')) },
        { path: 'residences/:slug/brochure', lazy: page(() => import('@/pages/BrochurePage')) },
        { path: 'virtual-tour', lazy: page(() => import('@/pages/VirtualTourPage')) },
        { path: 'gallery', lazy: page(() => import('@/pages/GalleryPage')) },
        { path: 'about', lazy: page(() => import('@/pages/AboutPage')) },
        { path: 'directors', lazy: page(() => import('@/pages/DirectorsPage')) },
        { path: 'blogs', lazy: page(() => import('@/pages/BlogsPage')) },
        { path: 'blogs/:slug', lazy: page(() => import('@/pages/BlogArticlePage')) },
        { path: 'contact', lazy: page(() => import('@/pages/ContactPage')) },
        { path: 'privacy', lazy: page(() => import('@/pages/PrivacyPage')) },
        { path: '*', lazy: page(() => import('@/pages/NotFoundPage')) },
      ],
    },
  ],
  // The sub-folder the site is served from, e.g. /alphafour on GitHub Pages ('/' at a domain root).
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
