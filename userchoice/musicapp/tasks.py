# import subprocess
# import tempfile
# from pathlib import Path
# from urllib.parse import urlparse

# import yt_dlp


# import os

# BASE_FOLDER = Path(os.environ.get("MUSIC_PROCESSING_ROOT", Path(__file__).resolve().parent.parent / "processing"))

# VIDEO_FOLDER = BASE_FOLDER / "video"
# AUDIO_FOLDER = BASE_FOLDER / "audio"

# import subprocess
# import tempfile
# from pathlib import Path
# from urllib.parse import urlparse
# import yt_dlp
# import re

# def extract_artist_from_title(title):
#     if not title:
#         return None

#     # Find the text after the last | separator
#     artist_part = title.split("|")[-1].strip()

#     # Remove common collaboration separators
#     artist_part = re.sub(
#         r"\s+(?:ft\.?|feat\.?|featuring|with|x)\s+",
#         ", ",
#         artist_part,
#         flags=re.IGNORECASE
#     )

#     # Split multiple artists and clean whitespace
#     artists = [
#         artist.strip()
#         for artist in artist_part.split(",")
#         if artist.strip()
#     ]

#     return artists or None

# def extract_genre_from_tags(tags):
#     genre_keywords = {
#         "Romantic": ["romantic", "love songs", "love song"],
#         "Bollywood": ["bollywood", "hindi film songs", "hindi movies"],
#         "Pop": ["pop", "indian pop"],
#         "Rock": ["rock", "hard rock", "soft rock"],
#         "Classical": ["classical", "indian classical"],
#         "Devotional": ["devotional", "bhajan", "spiritual"],
#         "Dance": ["dance", "party songs", "dance music"],
#         "Hip-Hop": ["hip hop", "rap", "hip-hop"],
#         "Sad": ["sad songs", "sad music"],
#         "Punjabi": ["punjabi songs", "punjabi music"],
#         "Instrumental": ["instrumental", "music only"],
#         "Folk": ["folk", "folk music"],
#     }

#     if not tags:
#         return []

#     detected_genres = set()

#     for tag in tags:
#         tag = tag.lower().strip()

#         for genre, keywords in genre_keywords.items():
#             if any(keyword in tag for keyword in keywords):
#                 detected_genres.add(genre)

#     return sorted(detected_genres)

# def search_youtube(song_name):
    
#     options = {
#         "quiet": True,
#         "no_warnings": True,
#         "noplaylist": True,
#         "cookiefile": str(BASE_FOLDER / "cookies.txt"),
#     }

#     with yt_dlp.YoutubeDL(options) as downloader:
#         print(f"Searching YouTube for: {song_name}")
#         result = downloader.extract_info(
#             f"ytsearch5:{song_name}",
#             download=False
#         )

#     videos = result.get("entries", [])
#     print(f"Found {len(videos)} results for '{song_name}'.")

#     if not videos:
#         raise ValueError("No matching song found.")

#     selected = videos[0]
    
#     artist = selected.get("artist") or selected.get("artists")
#     if not artist:
#         artist = extract_artist_from_title(selected.get("title"))
        
#     tags = selected.get("tags") or []

#     genre = selected.get("genre") or selected.get("genres")

#     if not genre:
#         genre = extract_genre_from_tags(tags)

#     song_info = {
#         "title": selected.get("track") or selected.get("title"),
#         "artist": artist,
#         "genre": genre,
#         "release_date": selected.get("release_date"),
#         "duration": selected.get("duration"),
#         "upload_date": selected.get("upload_date"),
#         "song_cover_url": selected.get("thumbnail"),
#         "web_url": selected.get("webpage_url"),
#     }

#     return song_info


# def is_valid_url(url):
#     parsed = urlparse(url)
#     return parsed.scheme in ("http", "https") and bool(parsed.netloc)


# def download_video(url):
#     if not is_valid_url(url):
#         print("Please enter a valid video URL.")
#         return

#     VIDEO_FOLDER.mkdir(parents=True, exist_ok=True)

#     options = {
#         "format": "bestvideo+bestaudio/best",
#         "outtmpl": str(VIDEO_FOLDER / "%(title)s.%(ext)s"),
#         "noplaylist": True,
#         "cookiefile": str(BASE_FOLDER / "cookies.txt"),
#     }

#     try:
#         with yt_dlp.YoutubeDL(options) as downloader:
#             downloader.download([url])

#         print(f"Video downloaded successfully: {VIDEO_FOLDER}")

#     except yt_dlp.utils.DownloadError as error:
#         print(f"Video download failed: {error}")

#     except OSError as error:
#         print(f"File error: {error}")


# # ==================== AUDIO DOWNLOAD & CONVERSION ====================

# def download_and_convert(url, name):
#     if not is_valid_url(url):
#         print("Please enter a valid video URL.")
#         return

#     if not name.strip():
#         print("Audio filename cannot be empty.")
#         return

#     AUDIO_FOLDER.mkdir(parents=True, exist_ok=True)

#     # Final MP3 destination
#     output = AUDIO_FOLDER / f"{Path(name).stem}.mp3"

#     if output.exists():
#         print("Audio already exists.")
#         return output

#     try:
#         # Create temporary directory
#         with tempfile.TemporaryDirectory() as temp_dir:

#             temp_path = Path(temp_dir)

#             # Temporary video filename
#             video_template = str(temp_path / "video.%(ext)s")

#             options = {
#                 "format": "best",
#                 "outtmpl": video_template,
#                 "windowsfilenames": True,
#                 "noplaylist": True,
#             }

#             # Download video temporarily
#             print("Downloading video temporarily...")

#             with yt_dlp.YoutubeDL(options) as downloader:
#                 info = downloader.extract_info(url, download=True)
#                 video_path = Path(
#                     downloader.prepare_filename(info)
#                 )

#             # Convert temporary video to MP3
#             print("Converting video to MP3...")

#             subprocess.run(
#                 [
#                     "ffmpeg",
#                     "-nostdin",
#                     "-n",
#                     "-i", str(video_path),
#                     "-vn",
#                     "-codec:a", "libmp3lame",
#                     "-b:a", "192k",
#                     str(output),
#                 ],
#                 check=True,
#             )

#         # Temporary video automatically deleted
#         print(f"Audio saved successfully: {output}")
#         print("Temporary video deleted.")
#         return output

#     except yt_dlp.utils.DownloadError as error:
#         print(f"Download failed: {error}")

#     except FileNotFoundError:
#         print("FFmpeg was not found or the temporary video is missing.")

#     except subprocess.CalledProcessError:
#         print("Audio conversion failed.")

#     except OSError as error:
#         print(f"File error: {error}")

#     except Exception as error:
#         print(f"Unexpected error: {error}")


# # ==================== MAIN ====================

# def main():
#     print("=== Video Downloader & Audio Converter ===")
#     song_name = input("Enter song name to search on YouTube: ").strip()
#     if not song_name:
#         print("Song name cannot be empty.")
#         return
#     song_info = search_youtube(song_name)
#     download_and_convert(song_info['web_url'], song_name)

# if __name__ == "__main__":
#     main()


import logging
import tempfile
from pathlib import Path

from celery import shared_task
from django.contrib.auth import get_user_model
from django.core.files import File
from django.utils.text import slugify

from .models import Song, Artist
from .media import search_youtube, download_and_convert


@shared_task(name="musicapp.save_supplied_audio")
def save_supplied_audio(song_info, audio_path, user_id):
    """Store an audio file already supplied to the shared processing volume."""
    from .utils import save_song_from_file

    user = get_user_model().objects.get(pk=user_id)
    song, created = save_song_from_file(song_info, audio_path, user)
    import os
    staging = Path(os.environ.get("MUSIC_PROCESSING_ROOT", Path(__file__).resolve().parent.parent / "processing")) / "staging"
    path = Path(audio_path).resolve()
    if path.parent == staging.resolve():
        path.unlink(missing_ok=True)
    return {"song_id": song.pk, "created": created}

logger = logging.getLogger(__name__)


@shared_task(
    bind=True,
    name="songs.tasks.search_download_convert_song",
    track_started=True,
)
def search_download_convert_song(self, query, user_id=None):

    try:
        logger.info("Starting song processing: %s", query)

        # 1. Search external media provider
        song_info = search_youtube(query)

        title = (song_info.get("title") or "").strip()

        if not title:
            raise ValueError("Song title is missing.")

        # Your Song model has a ForeignKey to one Artist.
        artists = song_info.get("artist") or []

        if isinstance(artists, str):
            artists = [artists]

        artist_name = next(
            (name.strip() for name in artists if name and name.strip()),
            None,
        )

        if not artist_name:
            raise ValueError("Artist metadata is missing.")

        # 2. Get or create artist
        artist, _ = Artist.objects.get_or_create(
            name=artist_name
        )

        # 3. Check for an existing song
        song = Song.objects.filter(
            title__iexact=title,
            artist=artist,
        ).first()

        if song and song.audio:
            return {
                "status": "completed",
                "song_id": song.pk,
                "message": "Song already exists.",
            }

        # 4. Get user, if request was authenticated
        user = None

        if user_id:
            User = get_user_model()
            user = User.objects.filter(pk=user_id).first()

        # 5. Download and convert in temporary storage
        with tempfile.TemporaryDirectory() as temp_dir:

            mp3_path = Path(temp_dir) / "song.mp3"

            download_and_convert(
                song_info["web_url"],
                mp3_path,
            )

            # 6. Create or update Song
            if song is None:
                song = Song(
                    title=title[:200],
                    artist=artist,
                    user=user,
                )

            song.genre = ", ".join(
                song_info.get("genre") or []
            ) or None

            song.duration = song_info.get("duration")
            song.song_cover_url = song_info.get(
                "song_cover_url"
            )

            # FileField uploads to configured default storage.
            filename = f"{slugify(title) or 'song'}.mp3"

            with open(mp3_path, "rb") as mp3_file:
                song.audio.save(
                    filename,
                    File(mp3_file),
                    save=False,
                )

            song.save()

        logger.info(
            "Song processing completed. Song ID: %s",
            song.pk,
        )

        return {
            "status": "completed",
            "song_id": song.pk,
            "message": "Song processed and stored successfully.",
        }

    except Exception:
        logger.exception(
            "Song processing failed for query: %s",
            query,
        )
        raise
