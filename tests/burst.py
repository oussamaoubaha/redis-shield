"""
tests/burst.py - Simulation d'un pic de charge en rafale (Exigence clé P03)
--------------------------------------------------------------------------
Mission : Envoyer 100 requêtes consécutives rapides vers l'API protégée.
Résultat attendu :
  - Requêtes 1 à 30  : HTTP 200 OK
  - Requêtes 31 à 100: HTTP 429 Too Many Requests (avec header Retry-After)
"""
import requests
import time

API_URL = "http://localhost:3000/api/data"

def run_burst_test():
    print("=== DÉBUT DU TEST DE RAFALE BURST (100 REQUÊTES) ===")
    # TODO: Implémenter l'envoi de 100 requêtes et compter les 200 et les 429
    pass

if __name__ == "__main__":
    run_burst_test()
