from django.db.models import Count, Q
from django.db.models.deletion import ProtectedError
from django.http import JsonResponse
from rest_framework import status, viewsets
from rest_framework.response import Response

from .models import Client, Comment, Deliverable, Project
from .serializers import (
    ClientSerializer,
    CommentSerializer,
    DeliverableSerializer,
    ProjectSerializer,
)


def home(request):
    return JsonResponse({"message": "Hola mundo desde FreeWorks"})


class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.order_by("id")
    serializer_class = ClientSerializer

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "El cliente tiene proyectos asociados."},
                status=status.HTTP_409_CONFLICT,
            )


class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.select_related("client").annotate(
        total_deliverables=Count("deliverables"),
        delivered_deliverables=Count("deliverables", filter=Q(deliverables__status=Deliverable.Status.DELIVERED)),
    ).order_by("id")
    serializer_class = ProjectSerializer


class DeliverableViewSet(viewsets.ModelViewSet):
    queryset = Deliverable.objects.select_related("project").order_by("id")
    serializer_class = DeliverableSerializer


class CommentViewSet(viewsets.ModelViewSet):
    queryset = Comment.objects.select_related("project").order_by("-created_at", "-id")
    serializer_class = CommentSerializer
