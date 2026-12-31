from rest_framework.authtoken.views import obtain_auth_token
from django.urls import path
from authApp.views import RegisterView,UserProfileView,UserProfileUpdateView,SessionImportLoginView




urlpatterns = [
    path('login/', SessionImportLoginView.as_view(), name='login'),
    path('register/', RegisterView.as_view(), name='register'),
    path('user/', UserProfileView.as_view(), name='user'),
    path('user/update/', UserProfileUpdateView.as_view(), name='update_user_profile'),
]
