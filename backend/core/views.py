from datetime import date, timedelta

from django.db.models import Count, Exists, OuterRef, Q
from django.db.models.deletion import ProtectedError
from django.http import JsonResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError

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

    def get_queryset(self):
        queryset = super().get_queryset()
        params = self.request.query_params
        query = params.get("q", "").strip()
        if query:
            matching_deliverables = Deliverable.objects.filter(project_id=OuterRef("pk"), name__icontains=query)
            queryset = queryset.filter(
                Q(name__icontains=query) | Q(description__icontains=query)
                | Q(client__name__icontains=query) | Exists(matching_deliverables)
            )
        if priority := params.get("priority"):
            if priority not in Project.Priority.values:
                raise ValidationError({"priority": "Prioridad inválida."})
            queryset = queryset.filter(priority=priority)
        if client := params.get("client"):
            if not client.isdecimal():
                raise ValidationError({"client": "Cliente inválido."})
            queryset = queryset.filter(client_id=client)

        today = timezone.localdate()
        delayed = Q(status=Project.Status.DELAYED) | (
            Q(due_date__lt=today) & ~Q(status=Project.Status.COMPLETED)
        )
        if current := params.get("status"):
            if current not in Project.Status.values:
                raise ValidationError({"status": "Estado inválido."})
            if current == Project.Status.DELAYED:
                queryset = queryset.filter(delayed)
            elif current == Project.Status.COMPLETED:
                queryset = queryset.filter(status=current)
            else:
                queryset = queryset.filter(status=current).exclude(delayed)
        for key, lookup in (("due_from", "due_date__gte"), ("due_to", "due_date__lte")):
            if value := params.get(key):
                try:
                    parsed = date.fromisoformat(value)
                except ValueError:
                    raise ValidationError({key: "Fecha inválida."})
                queryset = queryset.filter(**{lookup: parsed})
        if attention := params.get("attention"):
            if attention != "soon":
                raise ValidationError({"attention": "Filtro inválido."})
            queryset = queryset.filter(due_date__range=(today, today + timedelta(days=7))).exclude(
                status__in=(Project.Status.COMPLETED, Project.Status.DELAYED)
            )
        return queryset


class ProjectResourceMixin:
    def get_queryset(self):
        queryset = super().get_queryset()
        project = self.request.query_params.get("project")
        if project is not None:
            if not project.isdecimal():
                return queryset.none()
            queryset = queryset.filter(project_id=project)
        return queryset


class DeliverableViewSet(ProjectResourceMixin, viewsets.ModelViewSet):
    queryset = Deliverable.objects.select_related("project").order_by("id")
    serializer_class = DeliverableSerializer


class CommentViewSet(ProjectResourceMixin, viewsets.ModelViewSet):
    queryset = Comment.objects.select_related("project").order_by("-created_at", "-id")
    serializer_class = CommentSerializer
