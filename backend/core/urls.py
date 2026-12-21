from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("clients", views.ClientViewSet)
router.register("projects", views.ProjectViewSet)
router.register("deliverables", views.DeliverableViewSet)
router.register("comments", views.CommentViewSet)

urlpatterns = [
    path("", views.home, name="home"),
    path("", include(router.urls)),
]
