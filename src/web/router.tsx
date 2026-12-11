import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import { useEffect } from 'react';
import type { NormalizedContentType } from '../shared/normalize';
import { NotFoundPage } from './components/NotFoundPage';
import { Workspace, type WorkspaceFilters } from './components/Workspace';

let setupChunkPromise: Promise<typeof import('./components/SetupPage')> | null = null;
let aboutChunkPromise: Promise<typeof import('./components/AboutPage')> | null = null;
let dmcaChunkPromise: Promise<typeof import('./components/DmcaPage')> | null = null;

export function preloadSetupPage() {
  setupChunkPromise ??= import('./components/SetupPage');
  return setupChunkPromise;
}

export function preloadAboutPage() {
  aboutChunkPromise ??= import('./components/AboutPage');
  return aboutChunkPromise;
}

export function preloadDmcaPage() {
  dmcaChunkPromise ??= import('./components/DmcaPage');
  return dmcaChunkPromise;
}

export function preloadSecondaryRoutes(): void {
  void preloadSetupPage();
  void preloadAboutPage();
  void preloadDmcaPage();
}

interface BuilderSearch {
  q?: string;
  lang?: string;
  type?: NormalizedContentType;
  fmt?: string;
}

function validateBuilderSearch(raw: Record<string, unknown>): BuilderSearch {
  const q = typeof raw.q === 'string' && raw.q.length > 0 ? raw.q : undefined;
  const lang = typeof raw.lang === 'string' && raw.lang.length > 0 ? raw.lang : undefined;
  const type = raw.type === 'movie' || raw.type === 'tv' ? raw.type : undefined;
  const fmt = typeof raw.fmt === 'string' && raw.fmt.length > 0 ? raw.fmt : undefined;
  return { q, lang, type, fmt };
}

function toWorkspaceFilters(search: BuilderSearch): WorkspaceFilters {
  return {
    q: search.q ?? '',
    lang: search.lang ?? '',
    type: search.type ?? '',
    fmt: search.fmt ?? '',
  };
}

function mergeSearch(current: BuilderSearch, patch: Partial<WorkspaceFilters>): BuilderSearch {
  const next = {
    ...toWorkspaceFilters(current),
    ...patch,
  };
  return {
    q: next.q || undefined,
    lang: next.lang || undefined,
    type: next.type || undefined,
    fmt: next.fmt || undefined,
  };
}

function RootLayout() {
  const location = useRouterState({ select: (s) => s.location });
  const sectionKey = location.pathname.startsWith('/edit/') ? '/' : location.pathname;

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [location.pathname, location.hash]);

  return (
    <div key={sectionKey} className="route-enter">
      <Outlet />
    </div>
  );
}

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: validateBuilderSearch,
  component: function HomeRoute() {
    const search = indexRoute.useSearch();
    const navigate = useNavigate({ from: indexRoute.fullPath });
    return (
      <Workspace
        key="new"
        configId={null}
        filters={toWorkspaceFilters(search)}
        onFiltersChange={(patch) => {
          void navigate({
            search: (prev) => mergeSearch(prev, patch),
            replace: true,
          });
        }}
      />
    );
  },
});

const editRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/edit/$id',
  validateSearch: validateBuilderSearch,
  component: function EditRoute() {
    const { id } = editRoute.useParams();
    const search = editRoute.useSearch();
    const navigate = useNavigate({ from: editRoute.fullPath });
    return (
      <Workspace
        key={id}
        configId={id}
        filters={toWorkspaceFilters(search)}
        onFiltersChange={(patch) => {
          void navigate({
            search: (prev) => mergeSearch(prev, patch),
            replace: true,
          });
        }}
      />
    );
  },
});

const setupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/setup',
  loader: async () => {
    await preloadSetupPage();
  },
  component: lazyRouteComponent(preloadSetupPage, 'SetupPage'),
});

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  loader: async () => {
    await preloadAboutPage();
  },
  component: lazyRouteComponent(preloadAboutPage, 'AboutPage'),
});

const dmcaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dmca',
  loader: async () => {
    await preloadDmcaPage();
  },
  component: lazyRouteComponent(preloadDmcaPage, 'DmcaPage'),
});

const routeTree = rootRoute.addChildren([indexRoute, editRoute, setupRoute, aboutRoute, dmcaRoute]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  defaultNotFoundComponent: NotFoundPage,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
