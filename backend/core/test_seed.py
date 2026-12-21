from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from .models import Client, Comment, Deliverable, Project


class DemoSeedTests(TestCase):
    def test_seed_is_repeatable_and_covers_statuses(self):
        for _ in range(2):
            call_command("seed_demo", stdout=StringIO())

        self.assertEqual(Client.objects.count(), 5)
        self.assertEqual(Project.objects.count(), 5)
        self.assertEqual(Deliverable.objects.count(), 15)
        self.assertEqual(Comment.objects.count(), 5)
        self.assertEqual(set(Project.objects.values_list("priority", flat=True)), {"low", "medium", "high"})
        self.assertTrue(any(project.effective_status == "delayed" for project in Project.objects.all()))
