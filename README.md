# MdlTrace

HTML5 Sketchfab model search and kaiju part viewer. Enter your Sketchfab API token, search, click a model, and it detects head, lower jaw, neck, torso, pelvis, arms, legs, feet, tail segments and dorsals. Each part gets a joint with move, rotate and joint-pivot tools, and parts highlight when hovered or clicked.

Open `index.html` in a browser. Use "Load demo kaiju" to try it without an API token.

Part borders are cleaned up after detection: stray islands (such as a heel patch labeled tail or a torso patch inside an arm) are reassigned to the part they belong to, and borders snap to concave creases (tunable with the "Snap part borders to creases" slider). Where parts are separated, the cut openings are filled with caps so no part can be seen through.

The neck is found from the model's silhouette (the narrowest point between shoulders and head), the lower jaw is split at the mouth line when one is visible, and each arm and leg is split at its elbow or knee into two segments (set "Arm and leg segments" to 1 to keep them whole, or 3 for three). Feet stay separate and attach to the last leg segment.

The waist is the root part: rotating or moving it carries the whole model, while the upper torso bends at the waist and carries the neck, head and arms. Legs and tail hang off the waist.

## Seams between loose pieces

Blocky or kitbashed models (Roblox avatars, for example) are made of separate pieces whose seams mark where each part ends. Pieces are found from the model's own vertex groups (or, failing that, manifold edges), and each piece keeps a single label so a part cannot spill across a seam. Limbs are cut at those seams. Rig-owned triangles are never overridden. Models over 250k triangles skip piece detection and crease snapping to stay responsive, and every optional stage is guarded so a failure falls back instead of crashing.

## Interface

Models, Parts and Tune tabs live in the left panel; tools sit on the viewport and display options are in the Options menu.

## Ball-joint fills

Parts stay rigid and are never deformed. Each cut opening gets a ball joint: a rounded dome that starts exactly on the opening's outline, so the end is smooth with no sharp rim, and bulges out of the cut into the neighbouring body part. The direction is away from the part's own mass, confirmed by another part touching the cut on that side, and the reach is capped so the tip ends inside the neighbour; a pulled-away part still looks connected. The jagged triangle zigzag along each cut rim is flattened onto a clean plane first. Wiggly, non-flat seams get no ball. Texture coordinates and vertex colours come from the outline vertex in the same direction, so the part's texture is stretched over the ball. Tune -> Joint ball reach sets how far it extends (0 = off). Balls are skipped in light mode.
