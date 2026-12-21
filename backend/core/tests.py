from datetime import date

from django.core.exceptions import ValidationError
from django.db.models.deletion import ProtectedError
from django.test import TestCase
from django.urls import reverse

from .models import Client, Comment, Deliverable, Project


class HomeTests(TestCase):
    def test_home_returns_welcome_message(self):
        response = self.client.get(reverse("home"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"message": "Hola mundo desde FreeWorks"})


class ProjectModelTests(TestCase):
    def setUp(self):
        self.client_record = Client.objects.create(name="Cliente", email="cliente@example.com")
        self.project = Project.objects.create(
            client=self.client_record,
            name="Sitio web",
            start_date=date(2026, 12, 1),
            due_date=date(2026, 12, 20),
        )

    def test_project_defaults_and_relations(self):
        deliverable = Deliverable.objects.create(
            project=self.project, name="Diseño", due_date=date(2026, 12, 15),
            simulated_file="diseno.pdf",
        )
        comment = Comment.objects.create(project=self.project, content="Se ve bien.")

        self.assertEqual(self.project.status, Project.Status.PENDING)
        self.assertEqual(self.project.priority, Project.Priority.MEDIUM)
        self.assertEqual(self.client_record.projects.get(), self.project)
        self.assertEqual(self.project.deliverables.get(), deliverable)
        self.assertEqual(self.project.comments.get(), comment)
        self.assertEqual(deliverable.status, Deliverable.Status.PENDING)

    def test_due_date_cannot_precede_start(self):
        self.project.due_date = date(2026, 11, 30)
        with self.assertRaises(ValidationError):
            self.project.full_clean()

    def test_client_with_projects_cannot_be_deleted(self):
        with self.assertRaises(ProtectedError):
            self.client_record.delete()

    def test_deleting_project_removes_deliverables_and_comments(self):
        Deliverable.objects.create(project=self.project, name="Diseño", due_date=date(2026, 12, 15))
        Comment.objects.create(project=self.project, content="Comentario")
        self.project.delete()
        self.assertFalse(Deliverable.objects.exists())
        self.assertFalse(Comment.objects.exists())

    def test_project_due_today_is_not_delayed(self):
        from django.utils import timezone

        self.project.due_date = timezone.localdate()
        self.assertEqual(self.project.effective_status, Project.Status.PENDING)
