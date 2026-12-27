import { createContext, useContext, useState, useRef, useEffect } from "react";
import api, { mediaUrl } from "../services/api";
const Context = createContext(null);
export const usePlayer = () => useContext(Context);
export const artistOf = (t) =>
  typeof t.artist === "string" ? t.artist : t.artist?.name || "Unknown artist";
export function PlayerProvider({ children }) {
  const audio = useRef(null),
    queue = useRef([]),
    last = useRef(null);
  const [currentTrack, setTrack] = useState(null),
    [isPlaying, setPlaying] = useState(false);
  const [volume, setVolume] = useState(() =>
    Number(localStorage.getItem("musicVolume") ?? 0.75),
  );
  const [error, setError] = useState("");
  useEffect(() => {
    audio.current.volume = volume;
    localStorage.setItem("musicVolume", volume);
  }, [volume]);
  function close() {
    const a = audio.current;
    a.pause();
    a.removeAttribute("src");
    a.load();
    setTrack(null);
    setPlaying(false);
    setError("");
    last.current = null;
  }
  useEffect(() => {
    function exclusive(e) {
      if (e.target !== audio.current && e.target.tagName === "AUDIO") close();
    }
    document.addEventListener("play", exclusive, true);
    return () => document.removeEventListener("play", exclusive, true);
  }, []);
  async function playTrack(track, list) {
    if (!track) return;
    if (list) queue.current = list.filter((t) => t.audio || t.audioUrl);
    const a = audio.current;
    setTrack(track);
    setError("");
    try {
      const src = mediaUrl(track.audio || track.audioUrl);
      if (!src) throw Error();
      if (a.src !== src || a.error) a.src = src;
      await a.play();
      if (last.current !== track.id && sessionStorage.getItem("token")) {
        api
          .post("/recently-played/", {
            song_title: track.title,
            artist_name: artistOf(track),
            image_url: track.song_cover_url || "",
          })
          .catch(() => {});
      }
      last.current = track.id;
    } catch (e) {
      if (e.name !== "AbortError") {
        setPlaying(false);
        setError("Track unavailable. Try another song.");
      }
    }
  }
  function togglePlay() {
    if (audio.current.paused) playTrack(currentTrack);
    else audio.current.pause();
  }
  function step(delta) {
    const q = queue.current;
    if (!q.length) return;
    const i = q.findIndex((t) => t.id === currentTrack?.id);
    audio.current.currentTime = 0;
    playTrack(q[(i + delta + q.length) % q.length]);
  }
  return (
    <Context.Provider
      value={{
        currentTrack,
        isPlaying,
        playTrack,
        togglePlay,
        step,
        close,
        audio,
        volume,
        setVolume,
        error,
      }}
    >
      {children}
      <audio
        ref={audio}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => step(1)}
      />
    </Context.Provider>
  );
}
