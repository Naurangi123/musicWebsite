import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlparse
import yt_dlp

# ==================== CONFIGURATION ====================

BASE_FOLDER = Path(
    r"C:\Users\naura\Desktop\PlaylistLoading\playList"
)

VIDEO_FOLDER = BASE_FOLDER / "video"
AUDIO_FOLDER = BASE_FOLDER / "audio"


# ==================== URL VALIDATION ====================


def search_youtube(song_name):
    options = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
    }

    with yt_dlp.YoutubeDL(options) as downloader:
        result = downloader.extract_info(
            f"ytsearch5:{song_name}",
            download=False
        )

    videos = result.get("entries", [])

    if not videos:
        raise ValueError("No matching song found.")

    selected = videos[0]

    web_url = selected.get("webpage_url")

    print(f"Song: {selected.get('title')}")
    print(f"YouTube URL: {web_url}")

    return web_url

def is_valid_url(url):
    parsed = urlparse(url)

    return (
        parsed.scheme in ("http", "https")
        and bool(parsed.netloc)
    )


def download_video(url):
    if not is_valid_url(url):
        print("Please enter a valid video URL.")
        return

    VIDEO_FOLDER.mkdir(parents=True, exist_ok=True)

    options = {
        "format": "best",
        "outtmpl": str(VIDEO_FOLDER / "%(title)s.%(ext)s"),
        "windowsfilenames": True,
        "noplaylist": True,
    }

    try:
        with yt_dlp.YoutubeDL(options) as downloader:
            downloader.download([url])

        print(f"Video downloaded successfully: {VIDEO_FOLDER}")

    except yt_dlp.utils.DownloadError as error:
        print(f"Video download failed: {error}")

    except OSError as error:
        print(f"File error: {error}")


# ==================== AUDIO DOWNLOAD & CONVERSION ====================

def download_and_convert(url, name):
    if not is_valid_url(url):
        print("Please enter a valid video URL.")
        return

    if not name.strip():
        print("Audio filename cannot be empty.")
        return

    AUDIO_FOLDER.mkdir(parents=True, exist_ok=True)

    # Final MP3 destination
    output = AUDIO_FOLDER / f"{Path(name).stem}.mp3"

    if output.exists():
        print("Audio already exists.")
        return

    try:
        # Create temporary directory
        with tempfile.TemporaryDirectory() as temp_dir:

            temp_path = Path(temp_dir)

            # Temporary video filename
            video_template = str(temp_path / "video.%(ext)s")

            options = {
                "format": "best",
                "outtmpl": video_template,
                "windowsfilenames": True,
                "noplaylist": True,
            }

            # Download video temporarily
            print("Downloading video temporarily...")

            with yt_dlp.YoutubeDL(options) as downloader:
                info = downloader.extract_info(url, download=True)
                video_path = Path(
                    downloader.prepare_filename(info)
                )

            # Convert temporary video to MP3
            print("Converting video to MP3...")

            subprocess.run(
                [
                    "ffmpeg",
                    "-nostdin",
                    "-n",
                    "-i", str(video_path),
                    "-vn",
                    "-codec:a", "libmp3lame",
                    "-b:a", "192k",
                    str(output),
                ],
                check=True,
            )

        # Temporary video automatically deleted
        print(f"Audio saved successfully: {output}")
        print("Temporary video deleted.")

    except yt_dlp.utils.DownloadError as error:
        print(f"Download failed: {error}")

    except FileNotFoundError:
        print("FFmpeg was not found or the temporary video is missing.")

    except subprocess.CalledProcessError:
        print("Audio conversion failed.")

    except OSError as error:
        print(f"File error: {error}")

    except Exception as error:
        print(f"Unexpected error: {error}")


# ==================== MAIN ====================

def main():
    print("=== Video Downloader & Audio Converter ===")

    url = search_youtube(input("Enter song name to search on YouTube: ").strip())
    name = input("Enter audio filename: ").strip()
    download_and_convert(url, name)

if __name__ == "__main__":
    main()
