"""
tests/reset.py - Test d'expiration du TTL et réinitialisation (Exigence P03)
---------------------------------------------------------------------------
Mission :
  1. Envoyer 35 requêtes pour saturer le quota (blocage en 429).
  2. Patienter 60 secondes pour laisser expirer la clé Redis (TTL = 0).
  3. Réenvoyer 5 requêtes pour prouver la remise à zéro automatique.
"""
import requests
import time

API_URL = "http://localhost:3000/api/data"

def run_reset_test():
    print("=== DÉBUT DU TEST D'EXPIRATION DU TTL ===")
    # TODO: Implémenter le scénario avec time.sleep(60)
    pass

if __name__ == "__main__":
    run_reset_test()
