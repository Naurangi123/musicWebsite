import Navbar from './Navbar';
import { Outlet, NavLink } from 'react-router-dom';
import { Home, Search, Music2, Library, UserRound, ListMusic, LogOut, Settings } from 'lucide-react';

const items = [
  { label: 'Home', icon: Home, path: '/' },
  { label: 'Search', icon: Search, path: '/search' },
  { label: 'Playlists', icon: ListMusic, path: '/playlists' },
  { label: 'Library', icon: Library, path: '/library' },
  { label: 'Profile', icon: UserRound, path: '/profile' },
  { label: 'Settings', icon: Settings, path: '/setting' },
];

export default function Sidebar({ isAuthenticated, handleLogout }) {
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <NavLink to="/" className="app-brand" aria-label="Musicify home">
          <span className="app-brand-mark"><Music2 size={21} /></span>
          <span>musicify<span className="app-brand-dot">.</span></span>
        </NavLink>
        <p className="app-nav-label">YOUR MUSIC</p>
        <nav className="app-nav" aria-label="Main navigation">
          {items.map(({ label, icon: Icon, path }) => (
            <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `app-nav-link${isActive ? ' is-active' : ''}`}>
              <Icon size={20} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        {isAuthenticated && <button className="app-logout" onClick={handleLogout}><LogOut size={18} /> <span>Sign out</span></button>}
        <div className="app-sidebar-note"><span>YOUR SOUND, YOUR SPACE</span><p>Find something worth replaying.</p></div>
      </aside>
      <main className="app-content" id="main-content"><Navbar isAuthenticated={isAuthenticated}/><Outlet /><footer className="links"><NavLink to="/about">About</NavLink><NavLink to="/services">Services</NavLink>{!isAuthenticated && <NavLink to="/register">Create account</NavLink>}</footer></main>
    </div>
  );
}
