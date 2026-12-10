# Rebook deep link: contract for the simulator app

Amy sends an RCS card with a **Review your options** button. The button always opens:

```
https://american-app-2f02c085a8ef.herokuapp.com/rebook?trip=KXPQ7M&option=NONSTOP
```

- If `SIMULATOR_URL` is set on the Heroku app, `/rebook` sends a 302 redirect to `SIMULATOR_URL?trip=KXPQ7M&option=NONSTOP`. The query string is passed through unchanged.
- If it isn't set, the site serves its own `/rebook` page. That page is the fallback, and it uses the same two endpoints below.

The trip data is made up for the demo. It lives in `services/iropDemo.js`; there is no database.

## Query parameters

| Param | Meaning |
|---|---|
| `trip` | Record locator. Always `KXPQ7M`. |
| `option` | Proposed flight to preselect: `NONSTOP`, `HELD`, or `LATER`. The default is `NONSTOP`. |

## GET `/api/rebook/trip?option=NONSTOP`

CORS is open. The response is the trip, with the requested option set as `proposedOptionId`. Each entry in `options` has the same shape as the NONSTOP one shown.

```json
{
  "recordLocator": "KXPQ7M",
  "passenger": { "firstName": "Maya", "lastName": "Torres", "tier": "Gold", "awardMiles": 42600, "loyaltyPoints": 71500 },
  "disruption": { "reason": "Winter weather in Chicago", "count": 2, "summary": "AA 2245 is delayed again, now 8:50 AM…" },
  "waiver": { "id": "W-1204", "event": "Winter weather, Chicago (ORD/MDW), Dec 17-19", "terms": "…" },
  "paidSeat": { "seat": "8C", "cabin": "Main Cabin Extra", "flight": "AA 2318", "amount": 39 },
  "upgrade": { "flight": "AA 2245", "seat": "3A", "cabin": "First", "amount": 265, "purchased": "Dec 16" },
  "hotel": { "name": "The Lady Bird Lake House", "area": "Downtown Austin", "checkIn": "Dec 18", "checkOut": "Dec 20", "confirmation": "HX7Q2L" },
  "original": [ { "flight": "AA 2245", "from": "ORD", "to": "DFW", "depart": "7:05 AM", "arrive": "9:50 AM" }, … ],
  "options": [
    { "id": "NONSTOP", "title": "Nonstop", "arrive": "1:05 PM", "fareDifference": 0,
      "legs": [ { "flight": "AA 1820", "from": "ORD", "to": "AUS", "depart": "10:15 AM", "arrive": "1:05 PM", "gate": "K4" } ],
      "seat": "2A", "cabin": "First", "seatOutcome": "Your First upgrade moves to the nonstop (2A). Your $39 Main Cabin Extra seat on AA 2318 is refunded.", "seatRefund": 39 },
    { "id": "HELD", … }, { "id": "LATER", … }
  ],
  "proposedOptionId": "NONSTOP"
}
```

## POST `/api/rebook/confirm`

Request body:

```json
{ "trip": "KXPQ7M", "optionId": "NONSTOP" }
```

The server sends the **"You're on AA 1820"** RCS card to the demo phone. That card is how the change shows up back in the Messages thread. The response:

```json
{ "status": "CONFIRMED", "recordLocator": "KXPQ7M", "optionId": "NONSTOP", "legs": [ … ], "seat": "2A",
  "cabin": "First", "seatRefund": 39, "fareDifference": 0, "waiverId": "W-1204", "messageSent": true }
```

Errors return 4xx or 5xx with `{ "error": "…" }`.

The confirm screen should show:
- the new flight,
- fare difference $0.00 under W-1204,
- the seat refund if `seatRefund > 0`,
- "We've sent the details to Messages."

Every call sends a real message, so confirm once per run.

## What the simulator should show (beat 2 of the demo)

1. The trip header (KXPQ7M, Maya Torres) and the disruption summary.
2. A badge: "Travel waiver W-1204 applies. No change fee or fare difference."
3. Three options with the proposed one preselected and marked "Suggested". Each shows its legs, seat, cabin and `seatOutcome`.
4. A **Confirm change** button that POSTs to `/api/rebook/confirm`, then the confirmation screen.

This beat is on screen for about 5 seconds. Then the presenter switches back to Messages, where the confirmation card has arrived.
