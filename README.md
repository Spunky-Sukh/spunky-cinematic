# 🎬 Cinematic – Movie Guesser

Guess the movie letter by letter. Every wrong letter slashes one letter of **C·I·N·E·M·A·T·I·C** (9 chances). You also get **3 golden tickets** to guess the whole title at any time, and you can surrender.

## Modes
- **Couch Duo**: 2 players on one screen. One types a movie (hidden), the other guesses, then you swap.
- **Online Duel**: create a room and share the link or 6-character code. Both players give each other a movie and guess at the same time. +10 for solving, +5 for whoever solves first.
- **Party Room (up to 8)**: one player gives the movie and everyone else guesses. The admin picks how a round ends: when everyone has finished, or when a timer runs out. The giver or admin can pass the movie to someone else, and players can ✋ raise a hand to ask to give the next one. The giver earns +2 for each player who solves it.

Extras: an optional hint (genre/year), emoji reactions, sound effects with a mute button, and 7 themes. The themes are Noir, Neon and Studio Light, plus the movie-inspired Doomsday, Arrakis, Gotham and Odyssey (colour moods only, with no official artwork).

## Tech
React 19 + TypeScript, Vite, Tailwind CSS v4, Motion (Framer Motion), React Router (hash routes). Online play uses **PeerJS (WebRTC)**, so there is no backend: the room creator's browser hosts the room, and PeerJS's free public server only introduces the players to each other. The host must keep their tab open.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/ – deploy to any static host
```

Scoring constants live in `src/game/scoring.ts`, and the game rules are in `src/game/engine.ts`.

## Credits
Designed & developed by **[spunkysukh](https://spunky-sukh.in)** · https://spunky-sukh.in
