# The Last Lamplighter

The fog has swallowed the valley. Grandma Hazel walked into it to relight the great
lanterns and never came back. Now her granddaughter Wren, carrying Hazel's lantern,
is the last Lamplighter.

A 3D adventure for ages 9 to 14, played in a web browser on a PC or a tablet.
See [docs/design.md](docs/design.md) for the story, the rules and the plans.

## Playing

```sh
npm install
npm run dev
```

Then open the address it prints. `--host` is on, so a tablet on the same Wi-Fi can open
it too, using the computer's network address.

| | PC | Tablet |
| --- | --- | --- |
| Move | WASD or arrow keys | Thumbstick, left side |
| Jump | Space (hold to jump higher) | Jump button (hold to jump higher) |
| Look around (Meadow) | Mouse: click the game first | Drag on the right side |
| Pause | Escape or P | Pause button |

## Changing the game

- **The Whispering Wood's layout** is in `src/levels/whisperingWood.js`: a list of pieces
  (paths, gaps, stepping stones, logs, swinging lanterns...) explained at the top of the file.
- **How Wren jumps and runs**: the numbers at the top of `src/physics.js`.
- **Hearts and embers**: `src/rules.js`.

After a change, run `npm test`. One test has a bot run the whole Whispering Wood with the
real physics, so it says if a change makes the level impossible.

## Deploying

The same as Ninja Training: `./deploy.sh` tests, builds and pushes a Docker image (nginx on
port 8080). Copy `.env.example` to `.env` and set `REGISTRY` first.
