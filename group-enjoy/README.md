# Group Enjoy local room-service prototype

A standalone Node.js HTTP service inspired by the user's Snuggle Musix room workflow. It synchronizes an opaque, locally authorized media ID and playback state, not video/audio data or access credentials. It defaults to 127.0.0.1 and is **not deployed**, not integrated into the Android client, and not a streaming backend.

Run the two-client automated test with Node 22+:
```
node --test test.js
```

Start locally:
```
node server.js
```

API: POST /rooms {name, mediaId}; POST /rooms/:code/join {name} creates pending session; host GET /rooms/:code/pending, POST /rooms/:code/approve {userId}, POST /rooms/:code/reject {userId}; authorized GET /rooms/:code/state; host POST /rooms/:code/playback {action: play|pause|seek|change_media, positionMs?, mediaId?}; POST /rooms/:code/leave. All except create/join require Authorization: Bearer <session token>; only approved guests see playback state, only host may mutate it. Closing host removes room; expiry 4h inactivity; memory-only state; no secrets in source.

State includes positionMs at serverTimeMs, playing, mediaId and monotonically increasing revision. Client estimates timestamp offset from the request/response midpoint and can extrapolate current position; seek when drift exceeds 1500ms. For real deployment add TLS, authenticated/configured service URL, abuse controls/rate limits, persistence & lifecycle, player adapter and two actual devices tested with authorized local or licensed media. Do not reuse third-party Listen Together infrastructure without permission.
