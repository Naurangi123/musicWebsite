import { useEffect, useState } from "react";
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  SkipForward,
  SkipBack,
  X,
} from "lucide-react";
import { usePlayer, artistOf } from "../context/PlayerContext";
import useDock from "../layouts/useDock";
import Artwork from "./Artwork";
function clock(t) {
  return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
}
export default function PlayerBar() {
  const {
    audio,
    currentTrack: t,
    isPlaying,
    togglePlay,
    step,
    volume,
    setVolume,
    close,
    error,
  } = usePlayer();
  const dock = useDock(),
    [pos, set] = useState([0, 0]);
  useEffect(() => {
    const a = audio.current;
    const tick = () =>
      set([a.currentTime || 0, Number.isFinite(a.duration) ? a.duration : 0]);
    const events = ["timeupdate", "durationchange", "emptied"];
    events.forEach((e) => a.addEventListener(e, tick));
    return () => events.forEach((e) => a.removeEventListener(e, tick));
  }, [audio]);
  if (!t) return null;
  return (
    <section aria-label="Now playing" ref={dock} className="deck">
      <Artwork track={t} />
      <div className="meta">
        <b>{t.title}</b>
        <small role="status">{error || artistOf(t)}</small>
      </div>
      <button aria-label="Previous" onClick={() => step(-1)}>
        <SkipBack />
      </button>
      <button
        className="roundPlay"
        aria-label={isPlaying ? "Pause" : "Play"}
        onClick={togglePlay}
      >
        {isPlaying ? <Pause /> : <Play />}
      </button>
      <button aria-label="Next" onClick={() => step(1)}>
        <SkipForward />
      </button>
      <div className="timeline">
        {clock(pos[0])}
        <input
          aria-label="Seek"
          type="range"
          step=".1"
          min="0"
          max={pos[1]}
          value={pos[0]}
          onChange={(e) => (audio.current.currentTime = Number(e.target.value))}
        />
        {clock(pos[1])}
      </div>
      <button
        className="sound"
        aria-label={volume ? "Mute" : "Unmute"}
        onClick={() => setVolume(volume ? 0 : 0.75)}
      >
        {volume ? <Volume2 /> : <VolumeX />}
      </button>
      <input
        className="sound"
        aria-label="Volume"
        type="range"
        min="0"
        max="1"
        step=".01"
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
      <button aria-label="Close player" onClick={close}>
        <X />
      </button>
    </section>
  );
}
