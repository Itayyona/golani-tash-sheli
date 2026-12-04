# Stress test (random "users")

`stress-sim.js` opens the app in many random browser sessions (phones, tablets, desktop),
picks חובה/קבע, taps randomly, goes back/forward, reloads, drops the network, corrupts saved data,
and simulates Firebase being down. It logs crashes, blank screens and layout overflow.

Run (needs Node + Playwright):

    python3 -m http.server 8765 --bind 127.0.0.1   # in the repo folder
    STEPS=40 CONC=8 node tools/stress-sim.js 100 1 http://localhost:8765/ results.json

Note: "offline-no-cache" lines are expected when the network is cut before the browser saved the
site for offline use (first seconds of a first visit). Not an app bug.
