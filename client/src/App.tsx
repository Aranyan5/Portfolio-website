import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { SiteData } from './lib/types';
import { loadSite } from './lib/api';
import { themeVars } from './components/ui';
import Home from './pages/Home';
import ProjectDetail from './pages/ProjectDetail';
import Admin from './pages/Admin';

function Loading() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading portfolio">
      <div className="text-center">
        <div className="mx-auto h-14 w-14 animate-spin rounded-full border-2 border-transparent" style={{ borderTopColor: 'var(--accent)', borderRightColor: 'var(--accent-2)' }} />
        <p className="font-heading mt-6 text-xl font-semibold">Aranyan <span className="italic" style={{ color: 'var(--sand)' }}>T.</span></p>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>Loading portfolio…</p>
      </div>
    </div>
  );
}

export default function App() {
  const [site, setSite] = useState<SiteData | null>(null);
  const location = useLocation();

  useEffect(() => { loadSite().then(setSite); }, [location.pathname === '/']);
  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60);
    } else if (!location.pathname.startsWith('/control-center')) {
      window.scrollTo({ top: 0 });
    }
  }, [location]);

  if (!site) return <Loading />;
  return (
    <div style={themeVars(site.theme)} className="min-h-screen">
      <Routes>
        <Route path="/" element={<Home site={site} />} />
        <Route path="/projects/:slug" element={<ProjectDetail site={site} />} />
        <Route path="/control-center" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
