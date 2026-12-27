import { useContext, useState } from 'react';
import { ThemeContext } from '../ThemeContext';
import { usePlayer } from '../context/PlayerContext';

export default function Settings() {
  const {theme, toggleTheme} = useContext(ThemeContext);
  const {volume, setVolume} = usePlayer();
  const [notifications, setNotifications] = useState(() => localStorage.getItem('notifications') !== 'off');
  return <section className="studio-panel max-w-xl mx-auto space-y-8">
    <h1 className="text-3xl font-bold">Settings</h1>
    <label className="flex justify-between">Dark mode
      <input type="checkbox" checked={theme === 'dark'} onChange={toggleTheme}/>
    </label>
    <label className="block">Player volume · {Math.round(volume*100)}%
      <input className="w-full mt-4" type="range" value={volume} min="0" max="1" step=".01" onChange={e=>setVolume(Number(e.target.value))}/>
    </label>
    <label className="flex justify-between">Notifications
      <input type="checkbox" checked={notifications} onChange={e=>{
        setNotifications(e.target.checked);
        localStorage.setItem('notifications', e.target.checked ? 'on' : 'off');
      }}/>
    </label>
  </section>;
}
