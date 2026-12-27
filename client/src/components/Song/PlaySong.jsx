import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  TbPlayerTrackPrevFilled,
  TbPlayerTrackNextFilled,
} from "react-icons/tb";
import {
  FaPlay,
  FaPause,
  FaHeart,
  FaRegHeart,
  FaComment,
  FaPlusSquare,
  FaEnvelopeOpenText,
} from "react-icons/fa";
import { PiPlaylistFill } from "react-icons/pi";
import Loading from "../../layouts/Loading";
import { apiUrl, mediaUrl } from "../../services/api";
import FlyingIcons from "../FlyingIcons";
import "../../styles/custom.css";
import axios from "axios";


const FloatingNotes = () => (
  <svg
    className="floating-notes"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#8b5cf6"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{
      position: "absolute",
      top: "-10px",
      right: "-10px",
      animation: "floatNotes 3s ease-in-out infinite",
      pointerEvents: "none",
      opacity: 0.7,
    }}
  >
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
    <style>{`
      @keyframes floatNotes {
        0%, 100% { transform: translateY(0) translateX(0); opacity: 0.7;}
        50% { transform: translateY(-8px) translateX(6px); opacity: 1;}
      }
    `}</style>
  </svg>
);

export default function SongDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [song, setSong] = useState(null);
  const [comments, setComments] = useState([]);
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);

  const [isHovered, setIsHovered] = useState(false);

  // Audio playback states
  const audioRef = useRef(null);
  const progressBarRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);

  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch song, comments, likes
  useEffect(() => {
    const fetchData = async () => {
      const token = sessionStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      try {
        // Song details
        const songResponse = await axios.get(`${apiUrl}/songs/${id}/`, {
          headers: { Authorization: `Token ${token}` },
        });
        setSong(songResponse.data);

        // Comments
        const commentsResponse = await axios.get(
          `${apiUrl}/songs/${id}/comments/`,
          {
            headers: { Authorization: `Token ${token}` },
          }
        );
        setComments(commentsResponse.data);

        // Likes
        const likeResponse = await axios.get(
          `${apiUrl}/songs/${id}/like/`,
          {
            headers: { Authorization: `Token ${token}` },
          }
        );
        setLikeCount(likeResponse.data.length);

        // Check if current user liked
        const { data: currentUser } = await axios.get(`${apiUrl}/account/user/`, {
          headers: { Authorization: `Token ${token}` },
        });
        const userLiked = likeResponse.data.some(
          (like) => like.user?.id === currentUser.id
        );
        setLiked(userLiked);

        setLoading(false);
      } catch (err) {
        setError(err.message || "Error loading song");
        setLoading(false);
      }
    };
    fetchData();
  }, [id, navigate]);

  // Audio metadata and time updates
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoadedMetadata = () => {
      setDuration(audio.duration);
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / audio.duration) * 100);
    };
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, [song]);

  // Play/pause toggle
  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            const token = sessionStorage.getItem('token');
            if (!token) return;
            fetch(`${apiUrl}/recently-played/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Token ${token}`,
              },
              body: JSON.stringify({
                song_title: song.title,
                artist_name: song.artist?.name || '',
                image_url: song.song_cover_url || '',
              }),
            });

          })
          .catch((err) => console.error("Playback error", err));
      } else {
        setIsPlaying(true);
      }
    }
  };


  const changeTrack = async (offset) => {
    try {
      const { data } = await axios.get(apiUrl + '/songs/');
      const tracks = data.filter(track => track.audio);
      if (!tracks.length) return;
      const index = tracks.findIndex(track => track.id === song.id);
      const next = tracks[(index + offset + tracks.length) % tracks.length];
      if (next.id === song.id) audioRef.current.currentTime = 0;
      else navigate('/song/' + next.id + '/play');
    } catch {
      setError('Unable to load tracks.');
    }
  };

  // Seek audio on progress bar click
  const seek = (e) => {
    const audio = audioRef.current;
    const progressBar = progressBarRef.current;
    if (!audio || !progressBar) return;

    const rect = progressBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newTime = (clickX / rect.width) * duration;

    audio.currentTime = newTime;
  };

  // Format seconds to mm:ss
  const formatTime = (time) => {
    if (!time || isNaN(time)) return "0:00";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60)
      .toString()
      .padStart(2, "0");
    return `${mins}:${secs}`;
  };

  // Handle comment submit
  const handleComment = async (e) => {
    e.preventDefault();
    const token = sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    if (!commentText.trim()) return;

    try {
      const response = await axios.post(
        `${apiUrl}/songs/${id}/comments/`,
        { song: song.id, content: commentText },
        { headers: { Authorization: `Token ${token}` } }
      );
      setComments((prev) => [...prev, response.data]);
      setCommentText("");
    } catch (err) {
      setError(err.message);
    }
  };

  // Like/unlike
  const handleLike = async (e) => {
    e.preventDefault();
    const token = sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      if (liked) {
        await axios.delete(`${apiUrl}/songs/${id}/like/`, {
          headers: { Authorization: `Token ${token}` },
        });
        setLikeCount((count) => count - 1);
        setLiked(false);
      } else {
        await axios.post(
          `${apiUrl}/songs/${id}/like/`,
          { song: id },
          { headers: { Authorization: `Token ${token}` } }
        );
        setLikeCount((count) => count + 1);
        setLiked(true);
      }
    } catch (err) {
      console.error("Error handling like:", err);
    }
  };


  // Add song to playlist
  const addSongToPlaylist = async (e) => {
    e.preventDefault();
    const token = sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const playlistsResponse = await axios.get(`${apiUrl}/playlists/`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!playlistsResponse.data.length) return navigate('/createplaylist');
      const playlistId = playlistsResponse.data[0].id;
      await axios.put(
        `${apiUrl}/playlists/${playlistId}/add-song/`,
        { song_id: song.id },
        { headers: { Authorization: `Token ${token}` } }
      );
      alert("Song added to playlist");
    } catch (err) {
      setError(err.message);
    }
  };
  function interpolateColor(color1, color2, factor) {
    const result = color1.slice();
    for (let i = 0; i < 3; i++) {
      result[i] = Math.round(result[i] + factor * (color2[i] - color1[i]));
    }
    return result;
  }

  function rgbToRgba(rgb, alpha = 1) {
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
  }

  const startColor1 = [102, 51, 153];
  const endColor1 = [0, 128, 128];
  const startColor2 = [51, 0, 102];
  const endColor2 = [0, 64, 64];

  const factor = progress / 100;

  const bgColor1 = rgbToRgba(interpolateColor(startColor1, endColor1, factor), 0.8);
  const bgColor2 = rgbToRgba(interpolateColor(startColor2, endColor2, factor), 0.9);


  if (loading) return <Loading />;
  if (error) return <p className="studio-error text-center mt-4">Error: {error}</p>;
  if (!song) return null;

  return (
    <div className="w-full px-4 md:px-8 py-6 studio-panel   min-h-screen studio-text">
      <div className="flex justify-start mb-6">
        <button
          onClick={() => navigate(-1)}
          className="studio-panel   px-6 py-2 rounded-full shadow-lg hover:shadow-xl transition duration-300"
          title="Go Back"
          aria-label="Go Back"
        >
          Back
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-10 max-w-6xl mx-auto">
        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            background: `linear-gradient(135deg, ${bgColor1} 0%, ${bgColor2} 100%)`,
            transition: 'background 1s linear',
            overflow: 'hidden',
            position: 'relative',
          }}
          className="flex-1 studio-panel   rounded-xl p-6 flex flex-col items-center shadow-2xl relative">
            <FlyingIcons active={isPlaying || isHovered} />
          <img
            className="w-full max-w-xs rounded-lg shadow-lg"
            src={mediaUrl(song.song_cover_url) || '/record.svg'}
            alt={`Cover for ${song.title}`}
          />
          <h2 className="mt-6 text-3xl font-bold text-center">{song.title}</h2>

          <audio ref={audioRef} src={mediaUrl(song.audio) || undefined} preload="metadata" />
          {!song.audio && <p role="status">Audio unavailable</p>}

          <div className="w-full mt-6">
            <div className="flex justify-between text-sm font-mono mb-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            <div
              ref={progressBarRef}
              onClick={seek}
              className="w-full h-3 rounded-full studio-panel cursor-pointer relative"
              role="slider"
              tabIndex={0}
              aria-label="Song progress bar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.toFixed(0)}
              onKeyDown={(e) => {
                if (!audioRef.current) return;
                if (e.key === "ArrowLeft") {
                  audioRef.current.currentTime = Math.max(
                    0,
                    audioRef.current.currentTime - 5
                  );
                }
                if (e.key === "ArrowRight") {
                  audioRef.current.currentTime = Math.min(
                    audioRef.current.duration,
                    audioRef.current.currentTime + 5
                  );
                }
              }}
            >
              <div
                className="h-3 rounded-full studio-action transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex justify-center items-center space-x-6 mt-6 relative">
              <button
                className="p-3 studio-action rounded-full shadow-lg hover:studio-action transition duration-300"
                onClick={() => changeTrack(-1)} title="Previous"
                aria-label="Previous song"
              >
                <TbPlayerTrackPrevFilled size={28} />
              </button>

              <button
                onClick={togglePlayPause}
                disabled={!song.audio}
                className="p-4 studio-action rounded-full shadow-xl hover:studio-action transition duration-300 relative flex justify-center items-center"
                title={isPlaying ? "Pause" : "Play"}
                aria-label={isPlaying ? "Pause" : "Play"}
                onMouseEnter={(e) => {
                }}
              >
                {isPlaying ? <FaPause size={24} /> : <FaPlay size={28} />}
                <FloatingNotes />
              </button>

              <button
                className="p-3 studio-action rounded-full shadow-lg hover:studio-action transition duration-300"
                onClick={() => changeTrack(1)} title="Next"
                aria-label="Next song"
              >
                <TbPlayerTrackNextFilled size={28} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 studio-panel   rounded-xl p-6 shadow-2xl flex flex-col space-y-6">
          <h2 className="text-3xl font-semibold text-center">{song.title}</h2>
          <div>
            <div className="flex items-center space-x-2 mb-3 text-lg">
              <FaComment size={22} />
              <span>{comments.length} Comments</span>
            </div>
            {comments.length > 0 ? (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="border-b studio-line py-2 last:border-none"
                >
                  <p className="studio-muted text-sm">
                    <span className="font-semibold studio-text">
                      {comment.user?.username || 'Listener'}
                    </span>
                    : {comment.content}
                  </p>
                </div>
              ))
            ) : (
              <p className="studio-muted">No comments yet.</p>
            )}
          </div>
          <div className="flex items-center space-x-2">
            {liked ? (
              <FaHeart
                onClick={handleLike}
                className="studio-error cursor-pointer hover:scale-110 transition-transform duration-200"
                size={24}
                title="Unlike"
                aria-label="Unlike"
                tabIndex={0}
                onKeyPress={(e) => {
                  if (e.key === "Enter") handleLike(e);
                }}
              />
            ) : (
              <FaRegHeart
                onClick={handleLike}
                className="studio-muted cursor-pointer hover:studio-error hover:scale-110 transition-all duration-200"
                size={24}
                title="Like"
                aria-label="Like"
                tabIndex={0}
                onKeyPress={(e) => {
                  if (e.key === "Enter") handleLike(e);
                }}
              />
            )}
            <span>{likeCount} {likeCount === 1 ? "Like" : "Likes"}</span>
          </div>
          <form onSubmit={handleComment} className="w-full">
            <div className="flex space-x-2">
              <input
                type="text"
                className="flex-grow px-4 py-2 rounded-md studio-panel studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                aria-label="Write a comment"
              />
              <button
                type="submit"
                className="px-4 py-2 studio-action rounded-md hover:studio-action transition duration-300"
                title="Add Comment"
                aria-label="Add Comment"
              >
                <FaEnvelopeOpenText size={20} />
              </button>
            </div>
          </form>
          <div className="flex space-x-6 justify-center mt-6">
            <button
              onClick={addSongToPlaylist}
              className="flex items-center space-x-2 studio-action hover:studio-action transition duration-300 px-4 py-2 rounded-md shadow-md"
              title="Add to Playlist"
              aria-label="Add song to playlist"
            >
              <FaPlusSquare size={24} />
              <span>Add to Playlist</span>
            </button>

            <button
              onClick={() => navigate("/playlists")}
              className="flex items-center space-x-2 studio-action hover:studio-action transition duration-300 px-4 py-2 rounded-md shadow-md"
              title="Browse Playlists"
              aria-label="Browse playlists"
            >
              <PiPlaylistFill size={24} />
              <span>Playlists</span>
            </button>

            <button
              onClick={() => navigate("/allsongs")}
              className="flex items-center space-x-2 studio-action hover:studio-action transition duration-300 px-4 py-2 rounded-md shadow-md"
              title="Browse Songs"
              aria-label="Browse all songs"
            >
              <TbPlayerTrackNextFilled size={24} />
              <span>Songs</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


