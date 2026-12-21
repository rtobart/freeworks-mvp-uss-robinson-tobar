from datetime import date
from unittest.mock import patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Client, Comment, Deliverable, Project


class ProjectApiTests(APITestCase):
    def setUp(self):
        self.client_record = Client.objects.create(name="Cliente", email="cliente@example.com")
        self.project_data = {
            "client": self.client_record.pk,
            "name": "Sitio web",
            "description": "Portal del cliente",
            "start_date": "2026-12-01",
            "due_date": "2026-12-20",
            "priority": "high",
            "status": "in_progress",
        }

    def test_project_crud(self):
        response = self.client.post(reverse("project-list"), self.project_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        project_id = response.data["id"]
        detail = reverse("project-detail", args=[project_id])
        self.assertEqual(self.client.get(detail).status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get(reverse("project-list")).data[0]["name"], "Sitio web")
        Deliverable.objects.create(project_id=project_id, name="Entrega", due_date="2026-12-15", status="delivered")
        self.assertEqual(self.client.patch(detail, {"status": "completed"}, format="json").status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.delete(detail).status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Project.objects.exists())

    def test_project_rejects_invalid_dates_on_create_and_update(self):
        invalid = {**self.project_data, "due_date": "2026-11-30"}
        response = self.client.post(reverse("project-list"), invalid, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("due_date", response.data)
        project = Project.objects.create(**self.project_data_without_client())
        response = self.client.patch(reverse("project-detail", args=[project.pk]), {
            "start_date": "2026-12-21"
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def project_data_without_client(self):
        return {**self.project_data, "client": self.client_record}

    def test_related_resources(self):
        project = Project.objects.create(**self.project_data_without_client())
        deliverable = self.client.post(reverse("deliverable-list"), {
            "project": project.pk, "name": "Diseño", "due_date": "2026-12-15",
            "simulated_file": "diseno.pdf",
        }, format="json")
        comment = self.client.post(reverse("comment-list"), {
            "project": project.pk, "content": "Se ve bien.",
        }, format="json")
        self.assertEqual(deliverable.status_code, status.HTTP_201_CREATED)
        self.assertEqual(comment.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Deliverable.objects.filter(project=project).exists())
        self.assertTrue(Comment.objects.filter(project=project).exists())

    def test_client_validation(self):
        response = self.client.post(reverse("client-list"), {
            "name": "Otro", "email": "cliente@example.com",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_client_with_projects_cannot_be_deleted(self):
        Project.objects.create(**self.project_data_without_client())
        response = self.client.delete(reverse("client-detail", args=[self.client_record.pk]))
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertTrue(Client.objects.filter(pk=self.client_record.pk).exists())

    def test_progress_and_effective_status(self):
        project = Project.objects.create(**self.project_data_without_client())
        detail = reverse("project-detail", args=[project.pk])
        self.assertEqual(self.client.get(detail).data["progress"], 0)
        Deliverable.objects.create(
            project=project, name="Uno", due_date="2026-12-10", status=Deliverable.Status.DELIVERED,
        )
        Deliverable.objects.create(project=project, name="Dos", due_date="2026-12-15")
        with patch("core.models.timezone.localdate", return_value=date(2026, 12, 21)):
            response = self.client.get(detail)
        self.assertEqual(response.data["progress"], 50)
        self.assertEqual(response.data["effective_status"], "delayed")
        project.deliverables.update(status=Deliverable.Status.DELIVERED)
        response = self.client.patch(detail, {"status": "completed"}, format="json")
        self.assertEqual(response.data["effective_status"], "completed")

    def test_progress_and_status_are_read_only(self):
        response = self.client.post(reverse("project-list"), {
            **self.project_data, "progress": 100, "effective_status": "completed",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["progress"], 0)
        self.assertNotEqual(response.data["effective_status"], "completed")

    def test_comment_rejects_short_content(self):
        project = Project.objects.create(**self.project_data_without_client())
        response = self.client.post(reverse("comment-list"), {
            "project": project.pk, "content": "  x  ",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("content", response.data)

    def test_search_filters_and_attention(self):
        project = Project.objects.create(**self.project_data_without_client())
        Deliverable.objects.create(
            project=project, name="Prototipo móvil", due_date="2026-12-10", status="delivered",
        )
        with patch("core.views.timezone.localdate", return_value=date(2026, 12, 15)):
            response = self.client.get(reverse("project-list"), {
                "q": "Prototipo", "status": "in_progress", "priority": "high",
                "client": self.client_record.pk, "attention": "soon",
                "due_from": "2026-12-19", "due_to": "2026-12-21",
            })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["progress"], 100)
        self.assertTrue(response.data[0]["is_due_soon"])

    def test_invalid_filters_are_rejected(self):
        for params in ({"status": "unknown"}, {"priority": "urgent"}, {"due_from": "invalid"}, {"client": "abc"}):
            response = self.client.get(reverse("project-list"), params)
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_status_transitions_require_delivered_work(self):
        response = self.client.post(reverse("project-list"), {
            **self.project_data, "status": "completed",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        project = Project.objects.create(**{**self.project_data_without_client(), "status": "pending"})
        detail = reverse("project-detail", args=[project.pk])
        self.assertEqual(self.client.patch(detail, {"status": "completed"}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(detail, {"status": "in_progress"}, format="json").status_code, 200)
        self.assertEqual(self.client.patch(detail, {"status": "completed"}, format="json").status_code, 400)
        delivery = Deliverable.objects.create(project=project, name="Entrega", due_date="2026-12-15")
        self.assertEqual(self.client.patch(detail, {"status": "completed"}, format="json").status_code, 400)
        delivery.status = Deliverable.Status.DELIVERED
        delivery.save()
        completed = self.client.patch(detail, {"status": "completed"}, format="json")
        self.assertEqual(completed.status_code, 200)
        self.assertIn("in_progress", completed.data["allowed_statuses"])
        self.assertEqual(self.client.patch(detail, {"status": "pending"}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(detail, {"status": "in_progress"}, format="json").status_code, 200)
