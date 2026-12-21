from datetime import timedelta

from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Count, Q
from django.utils import timezone


class Client(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)

    def __str__(self):
        return self.name


class Project(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        IN_PROGRESS = "in_progress", "En progreso"
        COMPLETED = "completed", "Finalizado"
        DELAYED = "delayed", "Atrasado"

    class Priority(models.TextChoices):
        LOW = "low", "Baja"
        MEDIUM = "medium", "Media"
        HIGH = "high", "Alta"

    client = models.ForeignKey(Client, on_delete=models.PROTECT, related_name="projects")
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    start_date = models.DateField()
    due_date = models.DateField()
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)

    @property
    def allowed_statuses(self):
        transitions = {
            self.Status.PENDING: (self.Status.IN_PROGRESS, self.Status.DELAYED),
            self.Status.IN_PROGRESS: (self.Status.PENDING, self.Status.DELAYED, self.Status.COMPLETED),
            self.Status.DELAYED: (self.Status.IN_PROGRESS, self.Status.COMPLETED),
            self.Status.COMPLETED: (self.Status.IN_PROGRESS,),
        }
        return [self.status, *transitions.get(self.status, ())]

    def validate_status_change(self, new_status):
        if new_status == self.status:
            return
        if new_status not in self.allowed_statuses:
            raise ValidationError("Este cambio de estado no está permitido.")
        if new_status == self.Status.COMPLETED:
            if not self.deliverables.exists() or self.deliverables.exclude(status=Deliverable.Status.DELIVERED).exists():
                raise ValidationError("Entrega todos los entregables antes de finalizar el proyecto.")

    @property
    def progress(self):
        if hasattr(self, "total_deliverables") and hasattr(self, "delivered_deliverables"):
            total = self.total_deliverables
            delivered = self.delivered_deliverables
        else:
            counts = self.deliverables.aggregate(
                total=Count("id"),
                delivered=Count("id", filter=Q(status=Deliverable.Status.DELIVERED)),
            )
            total, delivered = counts["total"], counts["delivered"]
        return round(delivered * 100 / total, 2) if total else 0

    @property
    def is_due_soon(self):
        today = timezone.localdate()
        return self.effective_status not in (self.Status.COMPLETED, self.Status.DELAYED) and (
            today <= self.due_date <= today + timedelta(days=7)
        )

    @property
    def effective_status(self):
        if self.status == self.Status.COMPLETED:
            return self.Status.COMPLETED
        if self.due_date and self.due_date < timezone.localdate():
            return self.Status.DELAYED
        return self.status

    def clean(self):
        super().clean()
        if self.start_date and self.due_date and self.due_date < self.start_date:
            raise ValidationError({"due_date": "La fecha límite debe ser igual o posterior al inicio."})

    def __str__(self):
        return self.name


class Deliverable(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pendiente"
        DELIVERED = "delivered", "Entregado"

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="deliverables")
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    due_date = models.DateField()
    simulated_file = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)

    def __str__(self):
        return self.name


class Comment(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="comments")
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Comentario de {self.project}"
