# koi_pond

A full-bleed, **top-down generative koi pond** for
[Tesserae](https://github.com/dmellok/tesserae) e-ink panels. Lily pads,
lotus flowers that open by day and close into buds at night, and slender koi
in classic varieties (kohaku, sanke, showa, tancho, ogon…) drifting through
still water.

![Koi pond](screenshots/lg.png)

## Persistent, but alive

The pond is fully deterministic — no stored state:

- The **seed** option fixes the pond's identity: how many koi, their variety
  and spot patterns, and where the lily pads grow.
- Fish positions are smooth two-sinusoid **wander loops of wall-clock time**
  (served by `server.py`, so the pond follows the render host's clock). Every
  refresh, the *same* fish have drifted a little further. Ambient rain-rings
  relocate every few minutes.

Same seed → same pond, forever. Different seed → a different pond.

## Live movement

On a display driven by a browser (Tesserae's live mode, `?live=1`), the same
pond swims: koi follow their wander loops nose first with tails and fins
swaying, bow ripples travel with them, lily pads ride the water and rain-rings
open and fade. It is the still pond set in motion, with the clock running
continuously and faster (0.6 pond-minutes per second), so the `motion` option
sets the pace here too. A data refresh does not make the koi jump.

Everywhere else (a frame sent to an e-ink panel, a preview) the widget is a
still, pixel for pixel what v0.1.0 drew. Viewers who ask for reduced motion
get the still as well.

## Palettes

Fifteen schemes over one pond — every palette fills the same five koi colour
slots, so switching re-skins the identical fish:

`night` (default — black water, flat green pads, line-drawn koi) · `natural` ·
`dusk` · `sakura` · `sunset` · `lagoon` · `ukiyo` · `matcha` · `vaporwave` ·
`midnight` · `ember` · `porcelain` · `ink` (sumi-e, 1-bit friendly) · `gray` ·
`bwry` (black/white/red/yellow tag panels)

## Koi tied to data (optional)

Pick Home Assistant entities (requires the `ha_core` plugin) and each koi
becomes one entity:

- numeric states set relative fish **size** (normalised across the school)
- binary `off`/`closed`/`away` states **sink** the fish — smaller, faded, deep
- the `labels` option annotates each koi with its name and value

Without HA (or with no entities picked) the pond is purely decorative.

## Options (per cell)

| Option       | Default  | Meaning                                                            |
| ------------ | -------- | ------------------------------------------------------------------ |
| `palette`    | `night`  | One of the fifteen schemes above.                                  |
| `fish`       | `auto`   | Koi count; `auto` = 6–10, chosen by the seed.                      |
| `lilies`     | `medium` | Lily-pad density: `none` / `sparse` / `medium` / `lush`.           |
| `motion`     | `gentle` | Drift speed: `calm` / `gentle` / `lively`. Match your refresh rate; in live mode it sets the swimming pace. |
| `seed`       | `""`     | Pond identity. Same seed = same pond.                              |
| `entities`   | `[]`     | Optional HA entities — one koi per entity.                         |
| `gradients`  | `true`   | Off = solid water, no glow, no soft shadows (for panels that dither gradients badly). |
| `borderless` | `false`  | No outline strokes anywhere; line-drawn palettes switch to full-colour koi. |
| `labels`     | `false`  | Label entity koi with name + value.                                |

A `tile` fragment (240×240) is declared for small canvas placements.

## License

AGPL-3.0 — see [LICENSE](LICENSE).
