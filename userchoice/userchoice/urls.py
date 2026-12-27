from django.contrib import admin
from django.urls import include, path, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse
from django.db import connection
from django.views.static import serve

def health(request):
    with connection.cursor() as cursor:
        cursor.execute('SELECT 1')
    return JsonResponse({'status': 'ok'})

urlpatterns = [
    path('health/', health),
    # Admin URL
    path('admin/', admin.site.urls),
    path('account/', include('authApp.urls')),  # Account management
    path('', include('musicapp.urls')),   # Music-related API
    
]

# Serve media files in development
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
if not settings.DEBUG and settings.MEDIA_URL == '/media/':
    urlpatterns += [re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT})]

# Serve static files in production using WhiteNoise or Django's default handling
if not settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
