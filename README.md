# LUNA — Life in the City

Browser-based 3D life simulator. The opening creator lets players choose an adult character (18+), gender, model catalog, height, build and clothing color. Options are saved locally and can be changed later in the appearance panel.

## Character catalogs

- **Quaternius Universal Base Characters**: rigged male and female models, with nine selected clips from Quaternius Universal Animation Library (idle, walk, jog, jump, crouch, sit, talk and celebration).
- **Mint CC0 Animated Characters**: gamer-girl and soldier models, each with 20 embedded clips, including idle, walk, jog, jump and gestures.

The included free packs are stylized game characters, not photorealistic scans. Their CC0 sources and model-specific license notes are in [`public/models/ASSET-CREDITS.txt`](public/models/ASSET-CREDITS.txt).
Clothing-color changes recolor the garment regions of each character atlas separately from skin; hair and eye colors remain independent where the model has separate materials.

## City map

The expanded fictional city uses selected buildings from Quaternius Downtown City MegaKit (CC0) alongside the courtyard, with a bank, supermarket, pharmacy, cinema, library, park and station. Use the **Город** button to set a waypoint and **E** near a place to interact. Buildings retain their supplied texture maps, while the courtyard uses procedural stone, asphalt, brick and stucco surfaces.

## Controls and world physics

- **WASD** moves relative to the camera; physical key codes make it work with either keyboard layout. Movement accelerates and eases to a stop instead of snapping.
- **Shift** runs, **Space** jumps with gravity, and **C/Ctrl** crouches. Mouse drag or **Q/R** rotates the camera; the wheel zooms.
- Buildings, the fountain, trees, lamps, benches, planters, residents and other players block movement. Residents avoid the same scenery and each other; low obstacles can be jumped over and landed on.

The city uses procedural paving, asphalt, brick and stucco maps with bumped materials, higher-resolution shadows, smoother camera follow and a refined daylight balance.

## Public multiplayer

The repository includes a Render Blueprint (`render.yaml`) for a free Node/WebSocket service. Deploy the Blueprint from the repository in Render to get a public multiplayer URL; its free instance may sleep while idle. On static previews the game runs offline and shows its connection status.

The city includes ten animated residents and enterable cafe, bank, supermarket, pharmacy, cinema and library interiors. Press **E** near a resident or a marked building; inside, use **E** at the entrance to leave.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by the server. `npm run build` creates the static browser version in `dist/`.
