import os
import re
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlparse

import yt_dlp


def extract_artist_from_title(title):
    if not title:
        return None

    # Only use a conservative title fallback.
    # Never treat the uploader/channel as the artist.
    parts = title.split("|")

    if len(parts) < 2:
        return None

    artist_part = parts[1].strip()

    artist_part = re.sub(
        r"\s+(?:ft\.?|feat\.?|featuring|with|x)\s+",
        ", ",
        artist_part,
        flags=re.IGNORECASE,
    )

    artists = [
        artist.strip()
        for artist in artist_part.split(",")
        if artist.strip()
    ]

    return artists or None


def extract_genre_from_tags(tags):
    genre_keywords = {
        "Romantic": ["romantic", "love songs", "love song"],
        "Bollywood": ["bollywood", "hindi film songs", "hindi movies"],
        "Pop": ["pop", "indian pop"],
        "Rock": ["rock", "hard rock", "soft rock"],
        "Classical": ["classical", "indian classical"],
        "Devotional": ["devotional", "bhajan", "spiritual"],
        "Dance": ["dance", "party songs", "dance music"],
        "Hip-Hop": ["hip hop", "rap", "hip-hop"],
        "Sad": ["sad songs", "sad music"],
        "Punjabi": ["punjabi songs", "punjabi music"],
        "Instrumental": ["instrumental", "music only"],
        "Folk": ["folk", "folk music"],
    }

    detected = set()

    for tag in tags or []:
        tag = tag.lower().strip()

        for genre, keywords in genre_keywords.items():
            if any(keyword in tag for keyword in keywords):
                detected.add(genre)

    return sorted(detected)


def is_valid_url(url):
    if not url:
        return False

    parsed = urlparse(url)

    return (
        parsed.scheme in ("http", "https")
        and bool(parsed.netloc)
    )


def get_ytdlp_options():
    options = {
        "quiet": True,
        "no_warnings": False,
        "noplaylist": True,
    }

    # Optional runtime support for yt-dlp's JS challenge handling.
    options["remote_components"] = ["ejs:github"]
    options["js_runtimes"] = {"deno": {}}

    # Only set this if you have a legitimate, authorized cookie file.
    cookie_file = os.environ.get("YTDLP_COOKIEFILE")

    if cookie_file and Path(cookie_file).is_file():
        options["cookiefile"] = cookie_file

    return options


def search_youtube(song_name):
    options = get_ytdlp_options()

    with yt_dlp.YoutubeDL(options) as downloader:
        result = downloader.extract_info(
            f"ytsearch5:{song_name}",
            download=False,
        )

    videos = result.get("entries") or []

    if not videos:
        raise ValueError("No matching song found.")

    selected = videos[0]

    artist = selected.get("artist") or selected.get("artists")

    if isinstance(artist, str):
        artist = [artist]

    if not artist:
        artist = extract_artist_from_title(
            selected.get("title")
        )

    genre = selected.get("genre") or selected.get("genres")

    if isinstance(genre, str):
        genre = [genre]

    if not genre:
        genre = extract_genre_from_tags(
            selected.get("tags")
        )

    song_info = {
        "title": selected.get("track") or selected.get("title"),
        "artist": artist,
        "genre": genre,
        "duration": selected.get("duration"),
        "song_cover_url": selected.get("thumbnail"),
        "web_url": selected.get("webpage_url"),
    }

    if not song_info["web_url"]:
        raise ValueError("Source URL is missing.")

    return song_info


def download_and_convert(url, output_path):
    if not is_valid_url(url):
        raise ValueError("Invalid media URL.")

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as temp_dir:
        temp_path = Path(temp_dir)
        template = str(temp_path / "source.%(ext)s")

        options = get_ytdlp_options()
        options.update({
            "format": "bestaudio/best",
            "outtmpl": template,
        })

        with yt_dlp.YoutubeDL(options) as downloader:
            info = downloader.extract_info(
                url,
                download=True,
            )

            source_path = Path(
                downloader.prepare_filename(info)
            )

            # Some post-processors can change the extension.
            if not source_path.exists():
                candidates = list(temp_path.glob("source.*"))

                if not candidates:
                    raise FileNotFoundError(
                        "Downloaded source file was not found."
                    )

                source_path = candidates[0]

        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-y",
                "-i", str(source_path),
                "-vn",
                "-codec:a", "libmp3lame",
                "-b:a", "192k",
                str(output_path),
            ],
            check=True,
            capture_output=True,
            text=True,
        )

    if not output_path.exists() or output_path.stat().st_size == 0:
        raise OSError("MP3 conversion produced an empty file.")

    return output_path