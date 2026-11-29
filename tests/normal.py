"""
tests/normal.py - Simulation de trafic normal (Exigence P03)
------------------------------------------------------------
Mission : Envoyer 20 requêtes espacées vers l'API protégée.
Résultat attendu : 20 réponses HTTP 200 OK (100% de succès).
"""
import requests
import time

API_URL = "http://localhost:3000/api/data"

def run_normal_test():
    print("=== DÉBUT DU TEST NORMAL (20 REQUÊTES) ===")
    # TODO: Implémenter la boucle de 20 requêtes avec time.sleep(0.2)
    pass

if __name__ == "__main__":
    run_normal_test()
