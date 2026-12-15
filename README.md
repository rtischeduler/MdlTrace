# MdlTrace

HTML5 Sketchfab model search and kaiju part viewer. Enter your Sketchfab API token, search, click a model, and it detects head, lower jaw, neck, torso, pelvis, arms, legs, feet, tail segments and dorsals. Each part gets a joint with move, rotate and joint-pivot tools, and parts highlight when hovered or clicked.

Open `index.html` in a browser and pick **Model Editor** (`editor.html`) or **Map Generator** (`map.html`). In the editor, use "Load demo kaiju" to try it without an API token.

Part borders are cleaned up after detection: stray islands (such as a heel patch labeled tail or a torso patch inside an arm) are reassigned to the part they belong to, and borders snap to concave creases (tunable with the "Snap part borders to creases" slider). Where parts are separated, the cut openings are filled with caps so no part can be seen through.

The neck is found from the model's silhouette (the narrowest point between shoulders and head), the lower jaw is split at the mouth line when one is visible, and each arm and leg is split at its elbow or knee into two segments (set "Arm and leg segments" to 1 to keep them whole, or 3 for three). Feet stay separate and attach to the last leg segment.

The waist is the root part: rotating or moving it carries the whole model, while the upper torso bends at the waist and carries the neck, head and arms. Legs and tail hang off the waist.

## Seams between loose pieces

Blocky or kitbashed models (Roblox avatars, for example) are made of separate pieces whose seams mark where each part ends. Pieces are found from the model's own vertex groups (or, failing that, manifold edges), and each piece keeps a single label so a part cannot spill across a seam. Limbs are cut at those seams. Rig-owned triangles are never overridden. Models over 250k triangles skip piece detection and crease snapping to stay responsive, and every optional stage is guarded so a failure falls back instead of crashing.

## Interface

Models, Parts and Tune tabs live in the left panel; tools sit on the viewport and display options are in the Options menu.

## Ball-joint fills

Parts stay rigid and are never deformed. Each cut opening gets a shallow rounded ball joint that starts on the opening's outline and reaches a short way into the neighbouring part; any point that would cross the model's surface is pulled back inside. The texture is a real patch taken from next to the cut, mirror-repeated at the model's own density rather than stretched. Tune -> Joint ball reach sets how far it extends (0 = off). Balls are skipped in light mode.

Leg or foot pieces that are separated from their leg by a gap and sit closer to the tail are given back to the tail.

## Triangles

Tune -> Triangles kept lowers the displayed triangle count (100% restores the original). Part borders are locked so cuts don't open, which limits how far some models can go. Joint balls are not reduced.

## T-pose

Rigged models have their arms (out), legs (down) and tail (back) straightened on load; head, neck and body keep their pose. Turn it off with Options -> T-pose rigs.

A side branch off the tail that mirrors the other thigh (opposite side, similar size and height, reaching down) is treated as a thigh and hung off the waist like the other one, and the tail never follows a branch that plunges to the floor, so T-posing keeps the tail running back.

Tail and leg parts are also checked for thin necks: stretched or sliver triangles and strips one or two triangles wide that tie a tail part to a leg or foot part are cut, a piece that was held on only by them is re-hung on the kind of part it actually sits against, and any triangle left bridging the two is dropped. After T-posing, the tail as a whole is turned about its root if its far end is not level and straight back.

## Thin links between parts

After the parts are cut, every part is checked for thin links that tie it to a far-off region. The part is walked ring by ring from both of its far ends; a ring much narrower than the fat region before it and the fat region after it is a neck (an hourglass shape), such as a thin tube or strip joining a leg to the waist or a tail piece to a thigh. If the smaller side of the neck sits clearly nearer another part than its own part, that side is handed to the other part and the neck itself is dropped. Tips, claws and natural narrow joints are left alone because nothing else is nearer. Tune -> "Cut thin links between parts" sets how thin a link must be (0 = off). What was cut is listed in the browser console under "Thin links cut".

Slivers and stretched triangles tying one kind of part to another (tail, leg, waist, torso, neck, head, arm) are cut in the same step, and a piece held on only by them is re-hung on the part it sits against.

## Legs and tail

As a last step, each thigh and shin is measured against its own leg line (hip, knee, ankle) and the thickness of the cleaner leg. Surface behind the leg that is far too thick to be leg is handed to the nearest tail segment, even when the rig weights it to a leg bone.

## Fix tool

Press B or click Fix to correct detection by hand. Choose the part under Move to, then drag over the wrong surface. The brush only changes the part it started on. Whole piece moves a connected chunk in one click. Remove (hide) takes surface such as stretched triangles off the model. Fixes can be undone and are remembered in this browser for that model.

## Head and materials

The head is turned and levelled using its own left-right symmetry, so it faces straight ahead. Tune -> Orientation -> Head turn then turns it anywhere from full left to full right, with Half left and Half right buttons.

Materials that would draw a part completely invisible (empty alpha or zero opacity) are made solid on load, missing texture paths are matched by file name, and older specular-glossiness textures are read.

## Saved models

Every model you open is kept in this browser (IndexedDB) with its file, settings, camera view, head turn, pivots and poses, and the last one reopens when you return. Changing tuning keeps your poses; only Reset pose and Reset this pose clear them. Remove a saved model with its ✕ button on the Models tab.

## Animate

The Animate tab holds any number of animations per model, saved with it. Keyframes sit on a timeline at 30 fps: drag them, retime them, copy and paste them, and pick Smooth, Linear or Hold easing. Pose parts by hand with Move and Rotate, or generate a walk, idle or swim and tune it. Jiggle physics is a spring simulation baked into keyframes, so everything stays editable. Each keyframe stores every part's offset from its rest pose, ready for a later Roblox export.

## Cut pieces and solid colours

Dorsals, teeth, toe nails and tongues are split into their own meshes that stay on the part they came from. Mostly black areas lose their texture and become one flat colour (Options -> **Solid black areas**). None of these meshes export a texture, so they are easy to recolour in game.

Options -> **Highlight cuts** shows dorsals in magenta, teeth in cyan, tongues in green and claws in orange. It is display only.

## Colour tones

On by default (Export tab). The model's texture is read once to find its colour tones, and every mesh is split into one flat, untextured mesh per tone; triangles that straddle two tones are subdivided so the border follows the paint. Dorsals, teeth, tongue, claws and black areas get their own entries. Each entry has only a colour and a Roblox material, with a preview ball, and the viewer draws remade versions of those materials scaled to the export height. Choose **Original texture** to see the source model.

## Draw tool

**+ Shape part** places a capsule you can **Move**, **Turn** and size; tap the model to reposition it. **Apply** colours exactly the surface inside it and **Cut** removes that surface. In **Erase** mode, drag to rub out smoothly. Shapes ignore the triangle layout, so they survive a change to **Triangles kept**.

**Select by colour:** turn on **Dropper**, tap up to two colours, tick the body parts to search, tune **Colour sensitivity** and **Remove specks**, then press **Apply colour matches** (matches preview in cyan; **Erase** mode removes them instead).

While drawing, **original texture** (on by default) shows the model's own texture, with the current part tinted over it.

Press D or click **Draw** to make your own part to recolour, such as a wing bone that blends in. With **auto-detect** on, point at a bump to preview it and click to add it; drag to add several. Turn it off to draw by hand with the brush. Each drawn part has a name, colour and Roblox material, and exports as its own meshes in a folder with that name. Drawn parts are saved with the model.

## Export to Roblox

The Export tab sends the open model to `rtischeduler/KO-Rescript` under `Kaijus/<Name>/`: one `.glb` per mesh, the textures as shown in the viewer, and every animation baked at 30 fps. It needs a GitHub token belonging to the repository owner with contents write access to KO-Rescript. The token is never part of the code; it is only kept in this browser if you tick "Remember on this device". Then run the "Convert Kaiju" workflow in KO-Rescript.

**Include animations** turns animation export on or off, and the list beside it picks one clip or all of them. Clips already in KO-Rescript are kept when the parts and height match. With Colour tones set to **Recolour**, meshes are split by colour tone, exported without textures, and each entry in `kaiju.json` has a `color` and a `material` field.

Tick "Has a beam" on the Export tab if the kaiju fires a beam. Pick the part the beam starts on (the head is chosen for you) and set the start position in studs from the middle of that part: Right, Up and Forward. An orange dot in the viewer shows the spot and follows the part during animations. Drag the move arrows on the dot to place it anywhere (the numbers update as you drag), or type the numbers; the arrows show while the model is at rest. The beam color and width are sent too. The position goes into `kaiju.json` as `beam`, and the converter builds the `BeamStart`/`BeamEnd` attachments and beams from it, so the game's beam attack uses the real beam.

## Map Generator

Builds a large ocean map for Roblox, bordered on all sides by an Antarctic ice shelf: islands of varied size, shape (crescent, bent, S-shaped and some round) and biome, some with cities (streets, lane lines, sidewalks, paving, parks and foundations made of Parts), trenches, seabed cave systems, swim-through reefs and tunnels under islands. Terrain materials are chosen per role in the panel. Press Generate to preview, then Copy script (or Download) and run it in the Roblox Studio Command Bar. The preview is coarser than the built terrain.

Each island gets spawn points, and each city foundation gets a building spawn (with `Width` and `Depth` attributes), both grouped in one folder per island.

**Export to KO-Rescript** takes your GitHub token and uploads `Map/map.json` and `Map/terrain.luau` to `rtischeduler/KO-Rescript`. The "Convert Map" workflow there builds `Map/Converted/Map.rbxm`.

**Currents** link every island that can be reached by water, following coastlines, with one lane each way plus optional shortcuts. They are invisible parts in a `Currents` folder, one subfolder per lane, tagged `SwimCurrent` with `SpeedMultiplier` and `Drift` attributes, flowing along their `LookVector`. The parts do not collide or block raycasts. The game's swim controller has to read them.

**Trees** go on islands by biome (desert: Desert Tree, tropical: Palm Tree, forest, rocky and snowy: Normal Tree; volcanic has none), in a `Trees` folder. The generated script loads the meshes when it runs, including when the game requires the exported `BuildTerrain`.

City blocks vary in size and are cut into uneven lots, so foundations differ in width and depth. Each city has one base slab with thin road, paving and sidewalk layers on top, and the terrain under it stops 2 studs lower so it cannot cover the streets.

## Building Generator

Makes towers and flatter buildings (warehouses, malls, L-shaped low-rises, office slabs), each with walls and windows kept apart so they become a few meshes (`BuildingBase`, `Detail`, `Windows`) instead of laggy unions and the windows can be lights later. Save designs to the library to use them on the map; with an empty library the Map Generator makes its own set. The map preview draws them as simple blocks, fitted to each building lot. Exporting writes `Buildings/buildings.json` to KO-Rescript (from the map, placements go in `Map/map.json` as `buildingSet` and `buildingPlacements`: design, x, y, z, yaw, horizontal scale, height scale).

## Showa Mechagodzilla preset, Robot mode and Manual tail

- **Preset: Showa Mechagodzilla** (Animate tab, Generators): applies Robot mode, a Space Beam tuning for the Atomic Breath button, Finger Missiles settings, a bent-up tail and leg jiggle.
- **Finger Missiles** generator: lifts both arms straight forward, opens the finger missiles (each finger hinges away from the middle of the hand) and slides them out in volleys with a small recoil. The head faces forward the whole time.
- **Robot** checkbox: neck and head only turn left/right (generators, jiggle and the rotate gizmo), and fingers never curl.
- **Manual tail** checkbox: generators, sliders and jiggle never change the tail. Turning it on keeps the tail as it is; keys you make on tail parts are stored per clip and put back after every regeneration. "Clear manual tail keys" forgets them.

## Roblox remodel

Options -> **Roblox remodel** (on by default) rebuilds every detected part from Roblox-style primitives while keeping the same rig: same parts, joints, parents and poses. Round areas become unions of spheres that are then fused and smoothed into one soft surface (like a Studio union that was smoothed out), only clearly square sections become boxes, and anything that stuck out of the old surface (teeth, claws, horns, rough edges) becomes a crisp sharp cone on top of the smooth body. Dorsal plates become single spikes, and tails, fingers and toes end in a point. Each part also gets spheres reaching its own joint and its parent's joint, so the pieces stay one solid when the rig bends. Colours are taken from the original texture, one flat colour per primitive. Turn it off to get the traced original surface back.


Building damage states: every building also gets seven damaged versions (light, moderate, heavy, ruined, wrecked, gutted, collapsed) with the top sheared off, steel beams and rebar poking out, hanging slabs and rubble around the base. The Building Generator previews them with four buttons, exports them as `Buildings.Damaged1` to `Damaged4`, and `Buildings/buildings.json` carries them as `damaged` (rows have extra `pitch` and `roll`, see `damagedFields`).

## Scale tool

Press Scale (or S), tap a part, then drag the gizmo or use the sliders. The middle handle and Size resize the part and everything attached to it. The long axis and Length change only how long it is. The side axes and Thickness change only how thick it is. Whole body selects the root, so Size resizes the whole kaiju. Sizes are saved with the model and included in exports.

## Repositioning limbs

Select a part, press Offset and drag. Attached parts move with it, and the new position is saved, exported and used by every animation, including on the Animate tab. Move does the same outside the Animate tab, and sets keyframes on it. For a tail or neck that sits off to one side, select its first segment and press Center in the Parts tab. Reset part undoes it.

## Lean

The Lean slider in the Tune tab tips the body forward or back at the hips to balance it. The legs and feet stay as they were, in the editor, in animations and in exports.
