"""
URL configuration for online_auction project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path
from auction import views as user_views
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('register/', user_views.register_view, name='register'),
    path('login/', user_views.login_view, name='login'),
    path('logout/', user_views.logout_view, name='logout'),
    path('', user_views.home_view, name='home'),
    path('profile/', user_views.profile_view, name='profile'),
    path('api/lot/<int:lot_id>/delete/', user_views.delete_lot_api, name='delete_lot'),
    path('lots/', user_views.lots_view, name='lots'),
    path('create/', user_views.create_lot_view, name='create_lot'),
    path("analytics/", user_views.analytics_view, name="analytics"),

    path('lot/<int:lot_id>/', user_views.lot_detail_view, name='lot_detail'),
    path('api/lot/<int:lot_id>/place_bid/', user_views.place_bid_api, name='place_bid_api')

]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)