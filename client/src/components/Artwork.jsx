import { useState } from "react";
import { mediaUrl } from "../services/api";
export default function Artwork({ track, index }) {
  const [broken, setBroken] = useState("");
  const image =
    track.song_cover_url ||
    track.coverImage ||
    track.cover_image_url ||
    track.cover_image;
  const n = (index ?? Number(track.id)) % 9 || 0;
  return image && image !== broken ? (
    <img
      className="art"
      loading="lazy"
      src={mediaUrl(image)}
      alt=""
      onError={() => setBroken(image)}
    />
  ) : (
    <span
      aria-hidden="true"
      className="art mosaic"
      style={{
        backgroundPosition: (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%",
      }}
    />
  );
}
