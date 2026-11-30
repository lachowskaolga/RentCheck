import anthropic
import json
from datetime import datetime

from dotenv import load_dotenv
load_dotenv()

client = anthropic.Anthropic()
MODEL  = "claude-haiku-4-5"

{
  "owners": [
    { "id": "O1", "name": "Olga ...", "email": "olga@example.com" }
  ],
  "apartments": [
    {
      "id": "A1",
      "owner_id": "O1",
      "address": "ul. Lipowa 5/12, Warszawa",
      "tenant_name": "Jan Nowak",
      "tenant_email": "jan.nowak@example.com",
      "rent_price": 3500,
      "due_day": 10,
      "payments": {
        "2026-10": { "status": "paid",    "amount_paid": 3500, "paid_at": "2026-10-08" },
        "2026-11": { "status": "pending", "amount_paid": null,   "paid_at": null }
      }
    },
    {
      "id": "A2",
      "owner_id": "O1",
      "address": "ul. Klonowa 3/4, Warszawa",
      "tenant_name": "Ewa Zielińska",
      "tenant_email": "ewa.z@example.com",
      "rent_price": 4200,
      "due_day": 10,
      "payments": {
        "2026-11": { "status": "pending", "amount_paid_grosze": null, "paid_at": null }
      }
    },
    {
          "id": "A1",
          "owner_id": "O1",
          "address": "ul. Lipowa 5/12, Warszawa",
          "tenant_name": "Jan Nowak",
          "tenant_email": "jan.nowak@example.com",
          "rent_price": 3500,
          "due_day": 10,
          "payments": {
            "2026-10": { "status": "paid",    "amount_paid": 3500, "paid_at": "2026-10-08" },
            "2026-11": { "status": "pending", "amount_paid": null,   "paid_at": null }
          }
        },
        {
          "id": "A2",
          "owner_id": "O1",
          "address": "ul. Klonowa 3/4, Warszawa",
          "tenant_name": "Ewa Zielińska",
          "tenant_email": "ewa.z@example.com",
          "rent_price": 4200,
          "due_day": 10,
          "payments": {
            "2026-11": { "status": "pending", "amount_paid_grosze": null, "paid_at": null }
          }
        }
  ]
}