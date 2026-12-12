# MdlTrace

HTML5 Sketchfab model search and kaiju part viewer. Enter your Sketchfab API token, search, click a model, and it detects head, lower jaw, neck, torso, pelvis, arms, legs, feet, tail segments and dorsals. Each part gets a joint with move, rotate and joint-pivot tools, and parts highlight when hovered or clicked.

Open `index.html` in a browser. Use "Load demo kaiju" to try it without an API token.

Part borders are cleaned up after detection: stray islands (such as a heel patch labeled tail or a torso patch inside an arm) are reassigned to the part they belong to, and borders snap to concave creases (tunable with the "Snap part borders to creases" slider). Where parts are separated, the cut openings are filled with caps so no part can be seen through.

The neck is found from the model's silhouette (the narrowest point between shoulders and head), the lower jaw is split at the mouth line when one is visible, and each arm and leg is split at its elbow or knee into two segments (set "Arm and leg segments" to 1 to keep them whole, or 3 for three). Feet stay separate and attach to the last leg segment.

The waist is the root part: rotating or moving it carries the whole model, while the upper torso bends at the waist and carries the neck, head and arms. Legs and tail hang off the waist.
