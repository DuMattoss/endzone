from django.urls import path

from . import views

urlpatterns = [
    path("", views.pagina),
    path("api/times/", views.times),
    path("api/times/<int:id>/", views.time_detalhe),
]
