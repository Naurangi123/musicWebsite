/* eslint-disable no-unused-vars */
import { useEffect, useState } from 'react'
import { getLikedSongs, getUserPlaylists } from '../services/apiServices'
import { useNavigate } from 'react-router-dom'
import { mediaUrl } from '../services/api'

export default function Library() {
    const [likedSongs, setLikedSongs] = useState([])
    const [playlists, setPlaylists] = useState([])
    const navigate = useNavigate()

    const fetchLikedSong=async()=>{
        try {
            const data=await getLikedSongs();
            setLikedSongs(data);
        } catch (error) {
            console.error("Error",error)
        }
    }

    const fetchPlaylistsSong=async()=>{
        try {
            const data=await getUserPlaylists();
            setPlaylists(data);
        } catch (error) {
            console.error("Error",error)
        }
    }

    useEffect(() => {
        fetchLikedSong()
        fetchPlaylistsSong()
    }, [])


    return (
        <div className="space-y-8">
            <section>
                <h2 className="text-2xl font-semibold mb-4">Liked Songs</h2>
                {!likedSongs?.length ? (
                    <p className="studio-muted">You haven't liked any songs yet.</p>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {likedSongs.map((song) => (
                            <div
                                key={song.id} onClick={() => navigate('/song/' + song.song.id + '/play')}
                                className="studio-panel p-4 rounded-lg hover:studio-raised cursor-pointer"
                            >
                                <img
                                    src={song.song.song_cover_url || '/record.svg'}
                                    alt={song.song.title}
                                    className="w-full h-32 object-cover rounded mb-2"
                                />
                                <h3 className="text-base font-semibold">{song.song.title}</h3>
                                <p className="text-sm studio-muted">{song.song.artist?.name ||"N/A"}</p>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 className="text-2xl font-semibold mb-4">Your Playlists</h2>
                {!playlists?.length ? (
                    <p className="studio-muted">No playlists found.</p>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {playlists.map((playlist) => (
                            <div
                                key={playlist.id} onClick={() => navigate('/playlists/' + playlist.id)}
                                className="studio-panel p-4 rounded-lg hover:studio-raised cursor-pointer"
                            >
                                <img
                                    src={mediaUrl(playlist.cover_image) || '/record.svg'}
                                    alt={playlist.name}
                                    className="w-full h-32 object-cover rounded mb-2"
                                />
                                <h3 className="text-base font-semibold">{playlist.name}</h3>
                                <p className="text-sm studio-muted">
                                    {playlist.songs.length} songs
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
