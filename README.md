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

## Smooth joints

Vertices near each seam follow the neighbouring part by up to half, fading out smoothly, so moving or rotating a part bends the area around its joint instead of leaving a ripped edge. Part geometry is indexed and cap building has a global time budget, and Tune → Performance (Auto / Always light / Full detail) controls how much work huge models get.

## Ball-joint fills

Each cut opening is filled with an ellipsoid fitted to the opening's outline. It sinks into the part like a ball joint, and takes its texture coordinates (and vertex colours) from the nearest rim vertex, so the part's own texture is stretched over the ball. Balls are skipped in light mode.
