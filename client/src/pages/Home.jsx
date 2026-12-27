import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Disc3, Headphones, ListMusic, Mic2 } from 'lucide-react';
import Artists from '../components/Artist/Artists';
import { recentPlayed, featuredPlaylist, getTopAlbum } from '../services/apiServices';
import { mediaUrl } from '../services/api';

function Shelf({ name, items, playlist }) {
  if (!items?.length) return null;
  return <section className="shelf">
    <h2>{name}</h2>
    <div className="covers">{items.map(item => {
      const image = item.image_url || item.cover_image || item.cover_image_url;
      const song = item.song_id || item.song?.id || item.id;
      return <Link key={item.id} to={playlist ? '/playlists/'+item.id : '/song/'+song+'/play'}>
        {image ? <img src={mediaUrl(image)} alt="" loading="lazy"/> : <span className="blank-cover"><Disc3/></span>}
        <strong>{item.song_title || item.title || item.name}</strong>
        <small>{item.artist_name || item.artist?.name}</small>
      </Link>;
    })}</div>
  </section>;
}

export default function Home() {
  const signedIn = Boolean(sessionStorage.getItem('token'));
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    Promise.allSettled([recentPlayed(), featuredPlaylist(), getTopAlbum()]).then(results => {
      if (active) setData(results.map(({ value }) => Array.isArray(value) ? value : value?.results || []));
    });
    return () => { active = false; };
  }, [signedIn]);
  return <div className="discover">
    <section className="sleeve">
      <div className="vinyl" aria-hidden="true"/>
      <div className="sleeve-copy">
        <span> MUSICIFY &nbsp; / &nbsp; DISCOVERY </span>
        <h1>On repeat.</h1>
        <Link to={signedIn ? '/allsongs' : '/login'}><Headphones size={19}/>{signedIn ? 'Play music' : 'Sign in to listen'}</Link>
      </div>
    </section>
    <div className="shortcuts">
      {[[Disc3,'Albums','albums'],[Mic2,'Artists','artists'],[ListMusic,'New playlist','createplaylist']].map(([Icon,label,path]) =>
        <Link key={path} to={'/'+path}><Icon/>{label}<ArrowUpRight size={17}/></Link>)}
    </div>
    {signedIn && !data && <p role="status">Loading your music…</p>}
    {data && <>
      <Shelf name="Recently played" items={data[0]}/>
      <Shelf name="Featured playlists" items={data[1]} playlist/>
      {data[2].map(album => <Shelf key={album.id} name={album.name} items={album.songs}/>)}
    </>}
    {signedIn && <Artists/>}
  </div>;
}

