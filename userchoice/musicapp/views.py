from django.http import Http404
from django.shortcuts import get_object_or_404
import requests
from mutagen import File
import os
from rest_framework.exceptions import NotFound, PermissionDenied
import tempfile
from pathlib import Path
from django.utils import timezone
from datetime import timedelta
from rest_framework import generics
from rest_framework import serializers
from celery.result import AsyncResult
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly, AllowAny
from rest_framework.exceptions import NotFound
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.authentication import TokenAuthentication
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FileUploadParser,FormParser,JSONParser
from pydub.utils import mediainfo
from django.db.models import Q
from .models import *
from .serializers import *
from .media import search_youtube
from .tasks import save_supplied_audio, search_download_convert_song
from .utils import save_song_from_file
from yt_dlp.utils import DownloadError
from botocore.exceptions import BotoCoreError, ClientError
import logging

logger = logging.getLogger(__name__)

# class SearchAPIView(APIView):

#     def get(self, request, format=None):
#         query = request.query_params.get("q", "").strip()

#         if not query:
#             return Response(
#                 {"detail": "Query parameter `q` is required."},
#                 status=status.HTTP_400_BAD_REQUEST
#             )

#         # 1. Search existing songs in database
#         songs = Song.objects.filter(
#             Q(title__icontains=query) |
#             Q(artist__name__icontains=query)
#         ).distinct()

#         # 2. Search existing artists
#         artists = Artist.objects.filter(
#             name__icontains=query
#         ).distinct()

#         # 3. If song exists, return database results
#         if songs.exists():
#             return Response({
#                 "status": "success",
#                 "source": "database",
#                 "songs": SongSerializer(songs, many=True).data,
#                 "artists": ArtistSerializer(artists, many=True).data
#             }, status=status.HTTP_200_OK)

#         try:
#             song_info = search_youtube(query)
#             task = download_and_convert(song_info['web_url'], query)
#         except DownloadError:
#             logger.warning("External media provider could not complete the request.")
#             return Response({
#                 "status": "error",
#                 "detail": "The media provider is unavailable for this song.",
#                 "songs": [], "artists": []
#             }, status=status.HTTP_502_BAD_GATEWAY)
#         except ValueError:
#             return Response({
#                 "status": "not_found", "detail": "No matching song found.",
#                 "songs": [], "artists": ArtistSerializer(artists, many=True).data
#             }, status=status.HTTP_404_NOT_FOUND)
        
#         if task is None:
#             return Response({"status": "error", "detail": "Audio processing failed.",
#                              "songs": [], "artists": []}, status=status.HTTP_502_BAD_GATEWAY)
#         try:
#             song, created = save_song_from_file(song_info, task, request.user, session=request.session)
#         except (OSError, BotoCoreError, ClientError) as error:
#             logger.error("Song storage failed: %s", type(error).__name__)
#             return Response({"status": "error", "detail": "Audio could not be saved.",
#                              "songs": [], "artists": []}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
#         except ValueError:
#             return Response({"status": "error", "detail": "Song metadata is incomplete.",
#                              "songs": [], "artists": []}, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
#         return Response({"status": "success", "source": "import",
#                          "songs": SongSerializer([song], many=True).data,
#                          "artists": ArtistSerializer(artists, many=True).data})


class SearchAPIView(APIView):

    def get(self, request, format=None):

        query = request.query_params.get("q", "").strip()

        if not query:
            return Response(
                {"detail": "Query parameter `q` is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 1. Search existing songs
        songs = Song.objects.filter(
            Q(title__icontains=query) |
            Q(artist__name__icontains=query)
        ).distinct()

        # 2. Search existing artists
        artists = Artist.objects.filter(
            name__icontains=query
        ).distinct()

        # 3. Return database results if available
        if songs.exists():
            return Response(
                {
                    "status": "success",
                    "source": "database",
                    "songs": SongSerializer(songs, many=True).data,
                    "artists": ArtistSerializer(artists, many=True).data,
                },
                status=status.HTTP_200_OK,
            )

        # 4. Dispatch background processing
        try:
            user_id = request.user.pk if request.user.is_authenticated else None
            song_info = search_youtube(query)
            task = search_download_convert_song.delay(song_info['web_url'], user_id, session_key=request.session.session_key)

        except Exception:
            logger.exception("Unable to enqueue song processing task.")

            return Response(
                {
                    "status": "error",
                    "detail": "Song processing could not be started.",
                    "songs": [],
                    "artists": ArtistSerializer(artists, many=True).data,
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        # 5. Return immediately
        return Response(
            {
                "status": "processing",
                "task_id": task.id,
                "message": "Song processing has started.",
                "songs": [],
                "artists": ArtistSerializer(
                    artists, many=True
                ).data,
            },
            status=status.HTTP_202_ACCEPTED,
        )

class SongTaskStatusAPIView(APIView):

    def get(self, request, task_id, format=None):
        task = AsyncResult(task_id)
        if task.state == "PENDING":
            return Response({
                "status": "processing",
                "message": "Task is waiting in the queue.",
            })

        if task.state == "STARTED":
            return Response({
                "status": "processing",
                "message": "Song is being processed.",
            })

        if task.state == "SUCCESS":
            return Response({"status": "completed","result": task.result})

        if task.state == "FAILURE":
            return Response(
                {
                    "status": "failed",
                    "message": "Song processing failed.",
                },
                status=status.HTTP_200_OK,
            )

        return Response({"status": task.state.lower()})
    
class RecentlyPlayedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        songs = RecentlyPlayed.objects.filter(user=request.user).order_by('-played_at')[:20]
        serializer = RecentlyPlayedSerializer(songs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    
    def post(self, request):
        data = request.data.copy()
        data['user'] = request.user.id  # inject user manually
        serializer = RecentlyPlayedSerializer(data=data)
        if serializer.is_valid():
            song_title = serializer.validated_data['song_title']
            user = request.user

            # Calculate the time 24 hours ago
            time_threshold = timezone.now() - timedelta(hours=24)

            # Check if the same song is already added in the last 24 hours
            recent_entry = RecentlyPlayed.objects.filter(
                user=user,
                song_title=song_title,
                played_at__gte=time_threshold
            ).first()

            if recent_entry:
                return Response(
                    {"message": "This song is already in your recently played within the last 24 hours."},
                    status=status.HTTP_200_OK
                )

            # If not exists, create a new recently played record
            RecentlyPlayed.objects.create(
                user=user,
                song_title=song_title,
                artist_name=serializer.validated_data.get('artist_name', ''),
                image_url=serializer.validated_data.get('image_url', '')
            )
            return Response({"message": "Added to recently played"}, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # def post(self, request):
    #     data = request.data.copy()
    #     data['user'] = request.user.id  # inject user manually
    #     serializer = RecentlyPlayedSerializer(data=data)
    #     if serializer.is_valid():
    #         RecentlyPlayed.objects.create(
    #             user=request.user,
    #             song_title=serializer.validated_data['song_title'],
    #             artist_name=serializer.validated_data.get('artist_name', ''),
    #             image_url=serializer.validated_data.get('image_url', '')
    #         )
    #         return Response({"message": "Added to recently played"}, status=status.HTTP_201_CREATED)
    #     return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST) 
    
       
# # Song Views
class BulkCreateSongAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data
        
        if not isinstance(data, list):
            return Response({'error': 'Expected a list of song objects'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = SongSerializers(data=data, many=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response({'message': 'Songs created successfully', 'data': serializer.data}, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
class SuppliedAudioSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    artist = serializers.CharField(max_length=200)
    audio = serializers.FileField()
    genre = serializers.CharField(max_length=100, required=False, allow_blank=True)
    duration = serializers.FloatField(required=False, min_value=0)
    song_cover_url = serializers.URLField(required=False, allow_blank=True, max_length=500)

    def validate_audio(self, audio):
        if Path(audio.name).suffix.lower() not in {'.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac'}:
            raise serializers.ValidationError('Unsupported audio extension.')
        return audio


class SuppliedAudioImportAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = SuppliedAudioSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        metadata = dict(serializer.validated_data)
        audio = metadata.pop('audio')
        staging = Path(os.environ.get('MUSIC_PROCESSING_ROOT', Path(__file__).resolve().parent.parent / 'processing')) / 'staging'
        staged_path = None
        try:
            staging.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=staging, suffix=Path(audio.name).suffix.lower(), delete=False) as staged:
                staged_path = Path(staged.name)
                for chunk in audio.chunks():
                    staged.write(chunk)
            task = save_supplied_audio.delay(metadata, str(staged_path), request.user.pk)
        except Exception as error:
            if staged_path is not None:
                staged_path.unlink(missing_ok=True)
            logger.error('Audio import could not be queued: %s', type(error).__name__)
            return Response({'detail': 'Audio import could not be queued.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({'status': 'processing', 'task_id': task.id}, status=status.HTTP_202_ACCEPTED)


class SongCreateAPIView(generics.CreateAPIView):
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    serializer_class = SongSerializer
    permission_classes = [IsAuthenticated]
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class SongAPIView(APIView):
    parser_classes = [MultiPartParser, FileUploadParser]

    def get_permissions(self):
        if self.request.method in ['GET']:
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request, song_id=None):
        if song_id is None:
            songs = Song.objects.all().order_by('-id')
            serializer = SongSerializer(songs, many=True)
            return Response(serializer.data)

        song = Song.objects.filter(id=song_id).first()
        if not song:
            raise NotFound("Song not found.")
        serializer = SongSerializer(song)
        return Response(serializer.data)
    
    def post(self, request):
        serializer = SongSerializer(data=request.data)
        if serializer.is_valid():
            audio_file = request.FILES.get('audio')
            if audio_file:
                try:
                    audio = File(audio_file)
                    if audio is None or not hasattr(audio, 'info') or not hasattr(audio.info, 'length'):
                        return Response({"error": "Unsupported or unreadable audio format."}, status=400)
                    duration = round(audio.info.length, 2)  # in seconds
                    audio_file.seek(0)
                    song = serializer.save(user=request.user, duration=duration)
                    return Response(SongSerializer(song).data, status=status.HTTP_201_CREATED)

                except Exception:
                    return Response({"error": "Unable to read or store the audio file."}, status=400)

            return Response({"error": "No audio file provided."}, status=400)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, song_id=None):
        song = Song.objects.filter(id=song_id).first()
        if not song:
            raise NotFound("Song not found.")
        if song.user != request.user:
            raise PermissionDenied("You can only modify your own songs.")
        serializer = SongSerializer(song, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, song_id=None):
        song = Song.objects.filter(id=song_id).first()
        if not song:
            raise NotFound("Song not found.")
        if song.user != request.user:
            raise PermissionDenied("You can only delete your own songs.")
        song.delete()
        return Response({"detail": "Song deleted successfully."}, status=status.HTTP_204_NO_CONTENT)

# Playlist Views
class PlaylistListAPIView(generics.ListAPIView):
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Playlist.objects.filter(user=self.request.user)
    
    
    def list(self, request, *args, **kwargs):
        playlists = self.get_queryset()
        serialized_playlists = PlaylistSerializer(playlists, many=True)
        return Response(serialized_playlists.data)

        
class PlaylistCreateAPIView(generics.CreateAPIView):
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [TokenAuthentication]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class LikedSongs(APIView):
    authentication_classes = [TokenAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, format=None):
        liked_songs = Like.objects.filter(user=request.user).order_by('-created_at')
        serializer = LikeSerializer(liked_songs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
                

class PlaylistUpdateAPIView(generics.UpdateAPIView):
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes=[TokenAuthentication]
    queryset = Playlist.objects.all()

    
    def update(self, request, *args, **kwargs):
        # Get the playlist object that belongs to the authenticated user
        try:
            playlist = self.get_object()
            if playlist.user != request.user:
                return Response({"detail": "You do not have permission to modify this playlist."}, status=status.HTTP_403_FORBIDDEN)
        except Playlist.DoesNotExist:
            return Response({"detail": "Playlist not found."}, status=status.HTTP_404_NOT_FOUND)

        # Get the song_id from the request
        song_id = request.data.get('song_id')
        if not song_id:
            return Response({"detail": "Song ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            song = Song.objects.get(id=song_id)
        except Song.DoesNotExist:
            return Response({"detail": "Song not found."}, status=status.HTTP_404_NOT_FOUND)

        # Add the song to the playlist
        playlist.songs.add(song)

        # Return the updated playlist data
        serializer = PlaylistSerializer(playlist)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    
class PlaylistDeleteAPIView(generics.DestroyAPIView):
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes=[TokenAuthentication]
    queryset = Playlist.objects.all()

    def get_queryset(self):
        return Playlist.objects.filter(user=self.request.user)
    
    def perform_destroy(self, instance):
        instance.delete()
        return Response(instance,status=status.HTTP_204_NO_CONTENT)
    
    
class PlaylistDestroyAPIView(generics.RetrieveDestroyAPIView):
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes=[TokenAuthentication]
    queryset = Playlist.objects.all()
    
    def get_object(self):
        playlist = get_object_or_404(Playlist, id=self.kwargs['playlist_id'], user=self.request.user)

        song = get_object_or_404(Song, id=self.kwargs['song_id'])
        if song not in playlist.songs.all():
            raise ValidationError("Song not found in the playlist.")

        return song

    def perform_destroy(self, instance):
        playlist = Playlist.objects.get(id=self.kwargs['playlist_id'])
        song = instance 
        playlist.songs.remove(song)
        playlist.save()
        return Response(status=status.HTTP_204_NO_CONTENT)

# Album Views
class AlbumAPIView(APIView):
    parser_classes = [MultiPartParser, FileUploadParser]
    authentication_classes = [TokenAuthentication]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        from rest_framework.permissions import IsAdminUser
        return [IsAdminUser()]

    def get(self, request, album_id=None):
        if album_id is None:
            albums = Album.objects.all()
            serializer = AlbumSerializer(albums, many=True)
            return Response(serializer.data)
        
        album = Album.objects.filter(id=album_id).first()
        if not album:
            raise NotFound("Album not found.")
        serializer = AlbumSerializer(album)
        return Response(serializer.data)

    def post(self, request):
        serializer = AlbumSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()  # You can also add uploaded_by=request.user
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, album_id=None):
        album = Album.objects.filter(id=album_id).first()
        if not album:
            raise NotFound("Album not found.")
        serializer = AlbumSerializer(album, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, album_id=None):
        album = Album.objects.filter(id=album_id).first()
        if not album:
            raise NotFound("Album not found.")
        album.delete()
        return Response({"detail": "Album deleted successfully."}, status=status.HTTP_204_NO_CONTENT)

class TopAlbumsAPIView(APIView):
    def get(self, request):
        albums = Album.objects.filter(top_album=True).order_by('-release_date')[:10]  
        serializer = AlbumSerializer(albums, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
# Artist Views
class ArtistListAPIView(generics.ListAPIView):
    parser_classes = [MultiPartParser, FileUploadParser]
    serializer_class = ArtistSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes=[TokenAuthentication]

    def get_queryset(self):
        return Artist.objects.all()

        
class ArtistCreateAPIView(generics.CreateAPIView):
    parser_classes = [MultiPartParser, FileUploadParser]
    serializer_class = ArtistSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes=[TokenAuthentication]

    def perform_create(self, serializer):
        serializer.save()


class ArtistRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ArtistSerializer
    queryset = Artist.objects.all()
    permission_classes = [IsAuthenticated]
    authentication_classes=[TokenAuthentication]
    
    
    def patch(self, request, *args, **kwargs):
        return self.update(request, *args, **kwargs)


class LikeAPIView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [TokenAuthentication]

    def get(self, request, song_id):
        song = Song.objects.filter(id=song_id).first()
        if not song:
            raise NotFound("Song not found.")

        likes = Like.objects.filter(song=song)
        serializer = LikeSerializer(likes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, song_id):
        user=request.user
        print("1",user)
        try:
            song = Song.objects.get(id=song_id)
        except Song.DoesNotExist:
            raise NotFound("Song not found.")

        existing_like = Like.objects.filter(user=user, song=song).first()
        print("2",existing_like)
        if existing_like:
            return Response({"detail": "You have already liked this song."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = LikeSerializer(data=request.data)
        print("3",serializer)
        if serializer.is_valid():
            serializer.save(user=user, song=song)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, song_id):
        try:
            like = Like.objects.select_related('song', 'user').get(user=request.user, song_id=song_id)
        except Like.DoesNotExist:
            raise NotFound("Like does not exist.")

        like.delete()
        return Response({"detail": "Like removed successfully."}, status=status.HTTP_204_NO_CONTENT)

# Comment Views
class CommentAPIView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [TokenAuthentication]

    def get(self, request, song_id=None, comment_id=None):
        if song_id and not comment_id:
            comments = Comment.objects.filter(song_id=song_id)
            serializer = CommentSerializer(comments, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)

        if comment_id:
            comment = Comment.objects.filter(id=comment_id, song_id=song_id).first()
            if not comment:
                raise NotFound("Comment not found.")
            serializer = CommentSerializer(comment)
            return Response(serializer.data, status=status.HTTP_200_OK)

        return Response({"detail": "Invalid request."}, status=status.HTTP_400_BAD_REQUEST)

    def post(self, request, song_id=None):
        try:
            song = Song.objects.get(id=song_id)
        except Song.DoesNotExist:
            raise NotFound("Song not found.")

        serializer = CommentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user, song=song)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, song_id=None, comment_id=None):
        comment = Comment.objects.filter(id=comment_id, song_id=song_id).first()
        if not comment:
            raise NotFound("Comment not found.")
        if comment.user != request.user:
            raise PermissionDenied("You can only update your own comment.")

        serializer = CommentSerializer(comment, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, song_id=None, comment_id=None):
        comment = Comment.objects.filter(id=comment_id, song_id=song_id).first()
        if not comment:
            raise NotFound("Comment not found.")
        if comment.user != request.user:
            raise PermissionDenied("You can only delete your own comment.")

        comment.delete()
        return Response({"detail": "Comment deleted successfully."}, status=status.HTTP_204_NO_CONTENT)

# Subscription Views
class SubscriptionListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Subscription.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SubscriptionRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        return Subscription.objects.filter(user=self.request.user)


# Playlist Collaborator Views
class PlaylistCollaboratorListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = PlaylistCollaboratorSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PlaylistCollaborator.objects.filter(playlist__user=self.request.user)

    def perform_create(self, serializer):
        if serializer.validated_data['playlist'].user != self.request.user:
            raise PermissionDenied("Only the playlist owner can manage collaborators.")
        serializer.save(user=self.request.user)


class PlaylistCollaboratorRetrieveUpdateDestroyAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PlaylistCollaboratorSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PlaylistCollaborator.objects.filter(playlist__user=self.request.user)

    def perform_update(self, serializer):
        if serializer.validated_data.get('playlist', serializer.instance.playlist).user != self.request.user:
            raise PermissionDenied("Only the playlist owner can manage collaborators.")
        serializer.save()

# Audio Files View
class AudioFiles(APIView):
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get(self, request):
        songs = Song.objects.all()
        serializer = AudioSerializer(songs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

# External API Views
FREEE_API_URL = 'https://api.escuelajs.co/api/v1/users'

class UserApiView(APIView):

    def get(self, request):
        try:
            response = requests.get(FREEE_API_URL)
            if response.status_code == 200:
                users_data = response.json()
                return Response(users_data, status=status.HTTP_200_OK)
            else:
                return Response(
                    {"error": "Failed to fetch users data from Freee API"},
                    status=response.status_code,
                )
        except requests.exceptions.RequestException as e:
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

class UserDetailView(APIView):
    def get(self, request, id):
        try:
            response = requests.get(f"{FREEE_API_URL}/{id}")
            if response.status_code == 200:
                user_data = response.json()
                return Response(user_data, status=status.HTTP_200_OK)
            elif response.status_code == 404:
                raise NotFound(detail="User not found.")
            else:
                return Response(
                    {"error": "Failed to fetch user data from Freee API"},
                    status=response.status_code,
                )
        except requests.exceptions.RequestException as e:
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

class ProductApi(APIView):

    def get(self, request):
        try:
            url = 'https://api.escuelajs.co/api/v1/products'
            response = requests.get(url)
            if response.status_code == 200:
                products = response.json()
                return Response(products, status=status.HTTP_200_OK)
            else:
                return Response(
                    {"error": "Failed to fetch products data from Freee API"},
                    status=response.status_code,
                )
        except requests.exceptions.RequestException as e:
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

class ProductDetailView(APIView):
    def get(self, request, id):
        try:
            url = 'https://api.escuelajs.co/api/v1/products'
            response = requests.get(f"{url}/{id}")
            if response.status_code == 200:
                user_data = response.json()
                return Response(user_data, status=status.HTTP_200_OK)
            elif response.status_code == 404:
                raise NotFound(detail="User not found.")
            else:
                return Response(
                    {"error": "Failed to fetch user data from Freee API"},
                    status=response.status_code,
                )
        except requests.exceptions.RequestException as e:
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
            
class FeaturedPlaylistsAPIView(APIView):
    def get(self, request):
        try:
            playlists = Playlist.objects.filter(featured=True)
            serializer = PlaylistSerializer(playlists, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
