from django.core.exceptions import ValidationError
from rest_framework import serializers

from .models import Client, Comment, Deliverable, Project


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ["id", "name", "email"]


class ProjectSerializer(serializers.ModelSerializer):
    name = serializers.CharField(min_length=3, max_length=150)
    description = serializers.CharField(max_length=5000, required=False, allow_blank=True)
    client_name = serializers.CharField(source="client.name", read_only=True)
    progress = serializers.ReadOnlyField()
    effective_status = serializers.ReadOnlyField()
    is_due_soon = serializers.ReadOnlyField()
    allowed_statuses = serializers.ReadOnlyField()

    class Meta:
        model = Project
        fields = ["id", "client", "client_name", "name", "description", "start_date", "due_date", "priority", "status", "progress", "effective_status", "is_due_soon", "allowed_statuses"]

    def validate(self, attrs):
        new_status = attrs.get("status")
        if self.instance and new_status:
            try:
                self.instance.validate_status_change(new_status)
            except ValidationError as error:
                raise serializers.ValidationError({"status": error.messages}) from error
        elif not self.instance and new_status not in (None, Project.Status.PENDING, Project.Status.IN_PROGRESS):
            raise serializers.ValidationError({"status": "Un proyecto nuevo debe estar pendiente o en progreso."})
        start_date = attrs.get("start_date", self.instance.start_date if self.instance else None)
        due_date = attrs.get("due_date", self.instance.due_date if self.instance else None)
        if start_date and due_date and due_date < start_date:
            raise serializers.ValidationError({
                "due_date": "La fecha límite debe ser igual o posterior al inicio."
            })
        return attrs


class DeliverableSerializer(serializers.ModelSerializer):
    name = serializers.CharField(min_length=3, max_length=150)
    description = serializers.CharField(max_length=5000, required=False, allow_blank=True)

    class Meta:
        model = Deliverable
        fields = ["id", "project", "name", "description", "due_date", "simulated_file", "status"]


class CommentSerializer(serializers.ModelSerializer):
    content = serializers.CharField(min_length=3, max_length=2000)

    class Meta:
        model = Comment
        fields = ["id", "project", "content", "created_at"]
        read_only_fields = ["created_at"]
