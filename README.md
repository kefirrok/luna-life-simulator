# LUNA — Life in the City

Browser-based 3D life simulator. The opening creator lets players choose an adult character (18+), gender, model catalog, height, build and clothing color. Options are saved locally and can be changed later in the appearance panel.

## Character catalogs

- **Quaternius Universal Base Characters**: rigged male and female models, with nine selected clips from Quaternius Universal Animation Library (idle, walk, jog, jump, crouch, sit, talk and celebration).
- **Mint CC0 Animated Characters**: gamer-girl and soldier models, each with 20 embedded clips, including idle, walk, jog, jump and gestures.

The included free packs are stylized game characters, not photorealistic scans. Their CC0 sources and model-specific license notes are in [`public/models/ASSET-CREDITS.txt`](public/models/ASSET-CREDITS.txt).

## City map

The expanded fictional city uses selected buildings from Quaternius Downtown City MegaKit (CC0) alongside the courtyard, with a bank, supermarket, pharmacy, cinema, library, park and station. Use the **Город** button to set a waypoint and **E** near a place to interact. The source building materials were simplified to keep downloads light.

## Run

```sh
npm install
npm run dev
```

Open the local URL printed by the server. `npm run build` creates the static browser version in `dist/`.
