import unittest
from fastapi.testclient import TestClient
from main import app

class Scenarios(unittest.TestCase):
    def setUp(self):
        self.api=TestClient(app)
        self.data={"ticker":"aapl","prices":[99,100,101,100,103,106,104,105,101,100,102],"horizon":20,"simulations":100}

    def test_bands(self):
        run=lambda:self.api.post("/predict",json=self.data).json()
        first=run()
        self.assertEqual(first,run())
        self.assertEqual(first["ticker"],"AAPL")
        series=first["forecast"]
        self.assertEqual(len(series["p50"]),21)
        self.assertTrue(all(p[0]==102 for p in series.values()))
        for numbers in zip(*(series[k] for k in ["p5","p25","p50","p75","p95"])):
            self.assertEqual(list(numbers),sorted(numbers))

    def test_validation(self):
        for invalid in ({"ticker":"!"},{"prices":[0]*10},{"simulations":1},{"horizon":0}):
            self.assertEqual(self.api.post("/predict",json={**self.data,**invalid}).status_code,422)

    def test_risk_and_health(self):
        self.assertEqual(self.api.get("/ready").json()["status"],"ready")
        self.assertEqual(self.api.get("/health").status_code,200)
        result=self.api.post("/risk",json=self.data).json()
        self.assertTrue(5<=result["score"]<=95)
        self.assertTrue(result["metrics"]["max_drawdown"]>0)
