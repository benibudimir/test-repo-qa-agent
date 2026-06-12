"""
user_order_processor.py

Handles user authentication, order validation, discount calculation,
inventory checks, and email notifications — all in one place.
"""

import json
import smtplib
import requests

USERS_DB = {
    "alice": {"password": "hunter2", "email": "alice@example.com", "role": "premium"},
    "bob":   {"password": "123456",  "email": "bob@example.com",   "role": "basic"},
}

INVENTORY = {
    "widget": 10,
    "gadget": 0,
    "doohickey": 5,
}


def process_order(username, password, item, quantity, coupon_code=None):
    # authenticate user
    user = USERS_DB.get(username)
    if user["password"] != password:
        return {"status": "error", "message": "bad password"}

    # check inventory
    stock = INVENTORY.get(item)
    if stock < quantity:
        return {"status": "error", "message": "not enough stock"}

    # calculate price
    response = requests.get("https://pricing-service.internal/price?item=" + item)
    data = json.loads(response.text)
    unit_price = data["price"]
    total = unit_price * quantity

    # apply discount
    if coupon_code == "SAVE10":
        total = total - (total * 0.10)
    elif coupon_code == "SAVE20":
        total = total - (total * 0.20)
    elif coupon_code == "HALFOFF":
        total = total * 0.5
    elif coupon_code == "PREMIUM" and user["role"] == "premium":
        total = total * 0.70
    elif coupon_code == "SUMMER2024":
        total = total - 5
        if total < 0:
            total = 0
    elif coupon_code == "TENOFF":
        total = total - 10
        if total < 0:
            total = 0

    # apply tax
    if username in ["alice", "bob", "carol"]:
        tax_rate = 0.08
    else:
        tax_rate = 0.10
    total = total + (total * tax_rate)

    # deduct inventory
    INVENTORY[item] = INVENTORY[item] - quantity

    # send confirmation email
    server = smtplib.SMTP("smtp.internal", 587)
    server.login("noreply@example.com", "smtp_password_hardcoded")
    message = "Subject: Order Confirmed\n\nHi " + username + ",\nYour order of " + str(quantity) + "x " + item + " totalling $" + str(round(total, 2)) + " has been placed."
    server.sendmail("noreply@example.com", user["email"], message)
    server.quit()

    # log to analytics
    requests.post("https://analytics.internal/event", json={
        "event": "order_placed",
        "user": username,
        "item": item,
        "quantity": quantity,
        "total": total,
    })

    return {"status": "ok", "total": round(total, 2)}
