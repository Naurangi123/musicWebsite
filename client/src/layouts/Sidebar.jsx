import Navbar from "./Navbar";
import { Outlet, NavLink, Link } from "react-router-dom";
import {
  Compass,
  Search,
  Music2,
  Library,
  Disc3,
  Mic2,
  ListMusic,
  LogOut,
  Settings,
  AudioLines,
  Plus,
} from "lucide-react";
import { usePlayer } from "../context/PlayerContext";
const items = [
  ["Discover", Compass, "/"],
  ["Search", Search, "/search"],
  ["Songs", Music2, "/songs"],
  ["Albums", Disc3, "/albums"],
  ["Artists", Mic2, "/artists"],
  ["Library", Library, "/library"],
  ["Playlists", ListMusic, "/playlists"],
  ["Settings", Settings, "/setting"],
];
export default function Sidebar({ isAuthenticated, handleLogout }) {
  const { close } = usePlayer();
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link to="/" className="app-brand">
          <AudioLines size={32} strokeWidth={3} />
          Musicify
        </Link>
        <nav className="app-nav" aria-label="Main navigation">
          {items.map(([label, Icon, path], i) => (
            <div key={path} className={"navItem nav" + i}>
              {i === 0 && <p className="app-nav-label">Browse</p>}
              {i === 5 && <p className="app-nav-label">Your music</p>}
              <NavLink className="app-nav-link" to={path}>
                <Icon size={19} />
                {label}
              </NavLink>
            </div>
          ))}
        </nav>
        <Link to="/createplaylist" className="createMix">
          <Plus size={18} />
          New playlist
        </Link>
        {isAuthenticated && (
          <button
            className="app-logout"
            onClick={() => {
              close();
              handleLogout();
            }}
          >
            <LogOut size={18} />
            Sign out
          </button>
        )}
      </aside>
      <main className="app-content" id="main-content">
        <Navbar isAuthenticated={isAuthenticated} />
        <Outlet />
        <footer className="links">
          <Link to="/albums">Albums</Link>
          <Link to="/artists">Artists</Link>
          {isAuthenticated && (
            <button
              onClick={() => {
                close();
                handleLogout();
              }}
            >
              Sign out
            </button>
          )}
          <Link to="/about">About</Link>
          <Link to="/services">Services</Link>
          <Link to="/setting">Settings</Link>
          {!isAuthenticated && <Link to="/register">Create account</Link>}
        </footer>
      </main>
    </div>
  );
}
