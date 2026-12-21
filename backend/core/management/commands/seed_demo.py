from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import Client, Comment, Deliverable, Project


class Command(BaseCommand):
    help = "Carga ejemplos ficticios para visualizar FreeWorks en desarrollo."

    def handle(self, *args, **options):
        today = timezone.localdate()
        examples = [
            ("Camila Rojas", "camila.rojas@example.com", "Sitio de turismo en Valdivia", "in_progress", "high", -12, 15),
            ("Matías Fuentes", "matias.fuentes@example.com", "Catálogo de cafetería", "pending", "medium", 0, 25),
            ("Francisca Soto", "francisca.soto@example.com", "Identidad visual de Ñuñoa", "completed", "low", -30, -5),
            ("Diego Contreras", "diego.contreras@example.com", "Portal de reservas en Pucón", "in_progress", "high", -20, -2),
            ("Valentina Muñoz", "valentina.munoz@example.com", "Diseño editorial de Valparaíso", "in_progress", "medium", -6, 9),
        ]

        for name, email, title, status, priority, start, due in examples:
            client, _ = Client.objects.get_or_create(email=email, defaults={"name": name})
            project, _ = Project.objects.get_or_create(
                client=client, name=title,
                defaults={
                    "description": f"Proyecto de demostración para {name}.",
                    "status": status, "priority": priority,
                    "start_date": today + timedelta(days=start),
                    "due_date": today + timedelta(days=due),
                },
            )
            for index, label in enumerate(["Propuesta", "Diseño", "Entrega final"]):
                delivered = status == "completed" or (status == "in_progress" and index == 0)
                Deliverable.objects.get_or_create(
                    project=project, name=label,
                    defaults={
                        "description": f"{label} del proyecto {title}.",
                        "due_date": today + timedelta(days=due - (2 - index)),
                        "simulated_file": f"{label.lower().replace(' ', '-')}.pdf",
                        "status": Deliverable.Status.DELIVERED if delivered else Deliverable.Status.PENDING,
                    },
                )
            Comment.objects.get_or_create(
                project=project, content=f"{name}: gracias por el avance, seguimos atentos.",
            )

        self.stdout.write(self.style.SUCCESS("Datos de demostración disponibles."))
