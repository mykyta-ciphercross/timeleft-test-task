## Context

Our company is building a social dining app that connects people over meals. The mobile app is built with **React Native + Expo** and is the primary product used by hundreds of thousands of users across multiple countries.

The product team wants to add an event discovery experience to the app. Below is an early-stage PRD with the core requirements. As with most real-world features, some details are intentionally left open — part of the exercise is identifying gaps, making reasonable decisions, and documenting your thinking and trade-offs.

We value **clarity, strong mobile UX, code quality and maintainability, solid React Native practices, and thoughtful technical decisions**.

## Product Brief

Users should be able to browse upcoming events in a scrollable screen. The screen should help them quickly find events they're interested in and view more details.

### What we know

- Events are fetched from an API (see Data Fetching below)
- Each event has a type, date, location (zone within a city), capacity, and status
- Users should be able to filter and sort the list
- Users should be able to tap an event to see more about it
- The screen should show some high-level stats (total events, counts by status)

### What we don't know (yet)

- The design team hasn't finalized the visual spec — use your best judgment for the UI
- The number of events varies by city and week — some cities have a handful, others can have over 1,000

## Tech Stack

### Required

- TypeScript
- React Native
- Expo

Use whatever additional libraries you'd normally use in a production project.

## Data Fetching

Use the following API endpoint:

```
GET https://cdn.timeleft.com/frontend-tech-test/mobile-events.json
```

Example response:

```json
[
  {
    "id": "evt_1",
    "type": "Coffee",
    "date": "2025-12-30T16:30:00Z",
    "zone": {
      "id": 1,
      "name": "11th",
      "city": {
        "id": 1,
        "name": "Paris",
        "country": {
          "id": 1,
          "name": "France"
        }
      }
    },
    "booked": 40,
    "capacity": 50,
    "status": "upcoming"
  }
]
```

## User Stories

As a user, I want to:

- **Browse events** happening in different cities.
- **Filter and sort** the list to quickly narrow down what I'm looking for
- **Search events** by typing — quickly find events by type, zone, or city, without worrying about exact spelling, capitalisation, or accents.
- **See at a glance** how popular an event is and whether there's still space
- **Tap into an event** to learn more before deciding to book
- **See when an event takes place** so I can plan to attend
- **Share a single event** with a friend
- **Open an event a friend shared with me** directly in the app
- **Refresh the list** to see the latest availability
- **Quickly understand event availability** through a lightweight summary of event statuses (e.g. upcoming, live, past) at the top of the screen.

## Setup

To reduce setup time and keep the exercise focused on product and engineering decisions, please start from the Expo tabs template (navigation and TypeScript are already configured):

```
npx create-expo-app@latest --template tabs
```

## Delivery

Send us:

1. A **GitHub repository** — we should be able to clone it and interact with the app on a simulator. Expo Go is accepted. We want to see a working UI, not just code that compiles. Keep your git history.
2. **Your full raw AI tool conversation history — export from Claude, Cursor, Copilot, ChatGPT, or whichever tools you used. Mandatory.** We evaluate both the final solution and how you worked with AI. Please include the complete raw conversation history with your submission.
3. Testing is **required**. You choose the type and what's most valuable to cover in the time you have — we're looking for sensible prioritisation, not full coverage. In the README, briefly explain what you tested, why, and what you'd add with more time.
4. A **README** that includes:
    - How to run the project
    - Decisions you made and trade-offs considered
    - What you would improve with more time
    - Questions or ambiguities you identified in the brief
    - Anything else that you feel is important to include