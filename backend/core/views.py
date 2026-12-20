from django.http import JsonResponse


def home(request):
    return JsonResponse({"message": "Hola mundo desde FreeWorks"})
