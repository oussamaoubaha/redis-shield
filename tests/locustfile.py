# tests/locustfile.py - Banc d'essai de charge Locust
# --------------------------------------------------------------------------
# TODO (Oussama) :
# 1. Définir la classe HttpUser avec wait_time entre 0.01s et 0.05s.
# 2. Simuler 100 requêtes concurrentes vers /api/products.
# 3. Valider que les 30 premières renvoient HTTP 200 et les 70 suivantes HTTP 429.
# --------------------------------------------------------------------------
from locust import HttpUser, task, between

class RateLimiterTest(HttpUser):
    wait_time = between(0.01, 0.05)

    @task
    def test_api(self):
        pass
