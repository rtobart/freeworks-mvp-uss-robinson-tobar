from django.test import TestCase
from django.urls import reverse


class HomeTests(TestCase):
    def test_home_returns_welcome_message(self):
        response = self.client.get(reverse("home"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"message": "Hola mundo desde FreeWorks"})
