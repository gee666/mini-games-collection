# Mini Games Collection

Small games that run in the browser. Nearly every picture in them is drawn by code while you play. Play them at https://gee666.github.io/mini-games-collection/

Filter by Puzzles or Arcade, or tap a heart to save a favorite. Tap a card to play. The home button takes you back to your list.

You can install the collection on a phone. On Android, Chrome shows an Install button on the front page. On an iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen. It opens full screen from its own icon. Once installation finishes, the menu works offline. Open a game while online to cache its files.

Tap the crescent moon or golden fish on the home page. Drag across the sky to play the glass harp. When you lift your finger the fish follows the constellation you drew, playing the phrase back an octave lower. Use the close button, Escape or Back to return to your games.

## The games

### Bubble Shooter

A bubble shooter in six painted worlds. In The whale road, a little harbour rides on the back of a whale. The rules come from the old Bubble Shooter. Three or more of a colour pop, and anything left hanging falls. A shot that pops nothing uses up a firefly. When the fireflies run out, new rows come down from the ceiling. Clear all six colours to win. Let the orbs reach the dashed line and you lose.

The score runs backwards. You start with 1,000,000 points. A popped orb costs 10 and a fallen one costs 5, so dropping a big cluster is the cheap way to clear the board. Only a cleared board counts.

On touchscreens, drag to aim and release to shoot. The camera moves between eight seats on a 3D stage. The knitted balls come apart stitch by stitch and leave their yarn on the ground.

### Color Lines

Cleared lines leave a record in the forest. Look for the stag and the moths between its antlers. When the board fills, the last pieces become lights around the stag. Watch the ending again or skip it to start a new board.

On phones Undo sits near your right thumb. Open the palette to move it to the left.

Lines, the old game of five in a row, played with wisps in a night forest. Tap a wisp, then an empty cell it can reach. Five or more of a kind in a row, column or diagonal leave the board. Each move that clears nothing grows three new wisps, and small buds show where they will come up and in which colour. The pale moon wisp fits any colour. The game ends when the board is full.

Five wisps score 10, six score 20, seven 36 and nine 86, so a longer line is worth far more. Two lines cleared by one move count two and a half times, three count four times, and lines of different colours together add half again. One move can be taken back. You do not have to wait for a wisp to arrive or a line to melt before the next move. The board is saved after every move, so you can close the page and carry on later.

The pieces are balls with painted surfaces that turn slowly. The ball button in the top corner picks a set: planets, stones, glass marbles, things from nature, tartan wool, or the old wisps with faces. The default set uses charms with a different symbol for each colour. The game remembers your choice. A moving ball melts, flows along its path as a stream and pulls itself together at the other end. A cleared ball goes up as light: it takes a small breath, rises, fills with light and shrinks to a bright point while a fine ring opens and a few sparks curl away, and that point is a firefly that rises and stays in the forest for the rest of the game. A bigger clear gets a bigger number, more light and a fuller chord. Foxes sleep beside the board and walk about now and then, and more of them come as the score grows.

It is one 2D canvas. The forest is painted once per screen size and the moving parts are drawn over it. Each fox is a small rig of joints whose poses blend into each other. Its front legs are straight posts that fold only at the wrist while the paw is in the air, and its hind legs are dog-legs with the hock pointing back. There are more notes at the top of `games/foxfire/src/main.js`.

### 2048

Each new highest stone opens another layer of a moonflower in the cove.

2048 in a cove at night. Swipe or use the arrow keys, and every stone slides that way. Two stones with the same number become one with twice that number, up to the moon stone at 2048. Each number has its own colour, and a stone carries nothing but its number.

Two things are not in the usual game. A firefly settles on one small stone. When that stone joins another, the merge scores double; the numbers stay as they should. Then the firefly leaves for four moves. The other is the wish. A wish sends any one stone to the sky, where it stays as a star. You start with one, and each new highest stone from 64 upward brings another, carried down by a falling star. The game ends when no stone can slide and no wish is left.

The cove follows your best stone. The moon starts as a sliver and fills as you go. More stars come out, the northern lights grow, the carvings on the three standing stones begin to glow and the bellflowers light up. When you make the moon stone, its light flies up to the moon in the sky.

The sky and sea are one fragment shader. The land is painted once per screen size on a canvas, and the stones, mist, smoke, grass and fireflies are drawn every frame on another. On a phone held sideways the slab takes the full height and the wish button moves to the corner. The rules are in `games/moonseed/src/rules.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

### Classic Tetris

The shapes and colours of your last eight cleared rows grow into a reef. Pause to see it and tap the water to call a cuttlefish.

The old falling-block game on the floor of a night sea. Carved stones sink into a well ten wide and twenty deep. A full row leaves as lights, which climb to the surface and stay in the sky as stars. The rules are the usual ones: seven shapes from a shuffled bag, wall kicks, a kept stone, three stones shown ahead, and the standard scores and speeds.

The whale is the part that is not in the old game. Cleared rows fill a shell of ten chambers, and four rows at once fill six of them. When the shell is full you can call the whale. It swims past behind the well, and its song shakes every stone straight down into the holes under it. Any rows that fill up that way are cleared too.

Tap to turn. Nudge sideways to move one column or keep dragging to move farther. Drag down to lower the stone, and slide sideways without lifting your finger to steer it at the last moment. Flick down to drop it or flick up to hold it. You can also tap the hold bubble or a full shell. On a keyboard the arrows move and turn, Space drops, C keeps, Z turns the other way, S calls the whale and P pauses. The well is saved after every stone.

The water and sky are a fragment shader, and the colour of the water changes with each level. The rocks, standing stones and the island with its lighthouse are painted once per screen size. The kelp, jellyfish, fish, bubbles and the whale are drawn every frame. The cells of one piece are drawn joined as a single stone, and stay joined until a cleared row or the song parts them. The rules are in `games/whalesong/src/rules.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

### Crocodile Run

A runner like the little dinosaur Chrome shows when the internet is down, except it is a crocodile on the Nile and it has three floors to use. Tap the right half of the screen to jump, and hold it to jump higher. Hold the left half to dive into a pool, drop off a stone ledge or lie flat under a low ibis. On a keyboard it is Space or Up, and Down.

On the bank there are jars, cobras in baskets, scarabs rolling dung at you, thorn hedges under the ledges and broken columns. In the pools there are logs, a felucca whose fisherman has his hook down, a hippo that yawns, catfish, and the Sphinx's nose, which has been lying on the bottom all along. Tourists have lost their false teeth up and down the river. A set is worth 10 points and a gold set 50, and distance counts as well. Now and then a pair of sunglasses turns up, and wearing them takes one bite for you. A plover rides on the croc's head and flies up when it dives.

The first games open with a quiet pool and two single jars, so there is time to learn. After that every run opens differently. Sometimes the pool is there and sometimes the bank is dry, the first thing stands at a different distance, the slow stretch of jars is left out, and the same pattern never comes twice in a row.

The Nile, the crocodile and its plover are drawn in black ink on white paper. The rules and course are in `games/chompers/src/world.js`. The drawing lives in `draw.js`.

### Basketball

A clean basket sends starlings across the sun.

One-button basketball on a rooftop. A tap throws the ball up and a little towards the open hoop. There is a hoop on each pole and they take turns. A ball that leaves the court on one side comes back in on the other, so a ball stuck under the hoop can go round for another try. A shot that touches neither rim nor board is worth 2, and each clean shot in a row is worth one more.

There is no timer bar. The sun goes down at the end of the street while you play, and every basket pushes it back up. The sky, the city and the roof go from afternoon through sunset to dusk with it. When the sun is gone the game ends the next time the ball lands, and a ball still in the air may drop in and save the day. Then the windows light up and paper lanterns rise over the city. During play a lantern drifts up through the court now and then. Hitting it is worth a point and some daylight.

At dusk the apartment windows light up behind the hoops. Each net moves as the ball passes through it. The rules live in `games/sundunk/src/game.js`.

### Jigsaw Puzzles

Finish a built-in picture to see its own short animation. The original print stays intact.

A jigsaw table in a moonlit garden. Pick one of six painted pictures or add a photo of your own and frame it: drag the photo, pinch or slide to scale it, and pull the corners or sides of the frame, or pick a wide, square or tall shape. The frame button on your own picture's sheet frames it again from the photo as it came. Choose a size from 2 to about 1000 pieces, and put it back together. Pieces never turn. They wait on a tape along the edge of the screen. Drag a piece or tap to select it and tap again to place it near its spot. There it slides in, lights up and stays.

Pinch or use the wheel to zoom, and drag the bare table to move around. Two quick taps show the whole frame again. The eye button brings out the finished picture as a card you can drag about and tap to enlarge. The small button on that card puts a faint copy of the picture inside the frame. Another button keeps only the edge pieces on the tape, and another sends every loose piece back to it. On a phone held sideways the tape runs down the right side.

Your own pictures never leave the device. The page scales a photo down to 2048 pixels on its long side and keeps it as a JPEG in IndexedDB, with a small copy for the gallery. That is about half a megabyte a picture, and a browser gives a site a share of the free disk, so a phone holds hundreds of them. Every move is saved there too, one unfinished puzzle per picture. Clearing the site's data removes them, and Safari clears a site that has not been opened for a week unless it is installed on the home screen.

The six gallery pictures were generated in the house style described in `AGENTS.md`. The puzzle pieces are cut by code in `games/keepsake/src/cut.js`.

### Hare Runner

A runner with three lanes, after Subway Surfers. A hare runs three paths over a round hill and never stops. The two round pictures under the Play button swap it for a red-haired girl in a blue-green dress, and the choice is kept. Swipe left or right to change path, up to jump, down to duck. A tap is a jump too. On a keyboard it is the arrow keys or WASD, P pauses.

Standing stones have to be gone round. Low walls and fallen trunks are jumped, dolmens are ducked under, and a brook crosses all three paths at once. A barrow is a long green mound that fills its path. One with a carved stone at the front has to be passed, and one that starts as a slope can be run up and along its back, where the stars are. Barrows also come in chains. The first has a slope, and from its back the next is a jump over a gap or a step across to the one alongside. Now and then every path is shut by a gate of dolmens, or of walls, and the only way on is under or over. Bumping into the side of a barrow costs nothing. Each fallen star is worth 10 points on your own and each pace run is worth one.

Leverets sit waiting on the paths. One that is found runs along behind the hare, and each of them raises what a star is worth, up to four times with three of them. A knock that the clover takes frightens one off. Leaving a stone's path at the last moment pays a few points as well.

Moons lie on the paths too. The third one calls up a ring of stone across the way ahead. Behind it the run goes over the sky for thirteen seconds on three ribbons of light, with stars hung in waves and leaps, a whale alongside, and nothing to hurt.

Some stretches cross a loch on three wooden piers with planks missing. On others, bales of hay come rolling down the paths, to be jumped or stepped away from. A cairn with a flag stands beside the path at the farthest point you have reached. The stars of all runs add up and earn four more colours for the scarf, at 100, 300, 700 and 1,500. Pick one above the Play button.

Four gifts lie on the paths. Look beneath dolmens, along the arc of a jump and at forks where you have to choose between two gifts. A four-leaf clover takes one knock for you. A wisp calls in the stars from all three paths for nine seconds. A dandelion seed carries the runner over everything for five seconds, along a ribbon of stars hung up there, and sets it down unharmed. A toadstool makes every jump higher for ten seconds, high enough to land on a barrow that has no slope.

The way leads through fourteen worlds. Meadow, wood, moor and village are the green country round home. Between them lie ten stranger ones:

- The shore has breaking waves that curl into spirals, seals, currachs and a lighthouse.
- The snow has round mountains, trees whose twigs have rolled up, snowmen and lanterns built of snowballs.
- The amber wood has red and gold crowns, pumpkins, a sleeping fox and a scarecrow.
- The deep lies under the sea, with shafts of light, a drowned town, shoals, jellyfish and a whale.
- The hollow is under the hill, with glowing mushrooms, crystals, glow-worms on threads and little doors with lit windows.
- The blossom is an orchard of old cherry trees under steep mountains, with red bridges, stone lanterns and paper carp swimming in the wind.
- The dunes have striped rock, palms, tents and camels, and balloons over a white town.
- The ember land has trees of flame, small volcanoes, a dragon asleep on its gold and a firebird that circles overhead.
- Aloft is the country on top of the clouds, with drifting islands, moored balloons and ships under striped sails.
- The painted page is an old illuminated book. Its trees are plaited knots, a vine writes itself across the sky and a great wheel turns round the sun.

After one or two stranger worlds the way comes home again, and two that look alike never follow each other. Each has its own sky, far country, ground, sounds and things in the air. The stones, walls, dolmens and bales are dressed for the world they stand in, as coral towers and clams in the deep or books and scrolls on the painted page. They keep their height and width, so what has to be jumped, ducked under or gone round can be told at a glance. Bales roll more often in the snow and the dunes, and lochs are more common at the shore and in the orchard.

An arch stands where one world ends and the next begins. The new ground and its paths can be seen coming over the crest, and the colours of the two run into each other. As the arch comes nearer, a round window opens out of it with the next sky and far country inside. Round the window grows a wreath made of that world's own things: ice crystals, maple leaves, curling waves, tongues of flame, clouds that part, plaited roundels. It fills the whole sky by the time the runner is through, and then the wreath bursts and flies off to the sides. The next world's plants spring up along the border as the runner comes near. The same window opens a new run over the title picture, and leads in and out of the road over the sky.

Every run gets a new seed, and from it come the course, the far hills and the order of the worlds. The first run puts one stone, one wall and one dolmen ahead. Watch for cranes in the brooks and fly with them when you catch a seed. Later runs start anywhere, with barrows and brooks from the first paces on. The day goes round while you run, from morning through dusk and night to dawn in 140 seconds. The hour is saved, so the next run starts where the last one ended. At night the cottage windows and the lanterns light up, the carvings on the stones glow and fireflies come out.

The hill is one formula. A point d paces ahead, x to the side and y above the grass lands at `sy = cyv + f * (camH + c*d*d + e*x*x - y) / d`, so the ground falls away ahead and to the sides and things come up over the crest top first. The paths turn, too. In a turn everything ahead is pushed sideways by the square of its distance, the horizon tips into the bend and the far hills swing across the sky. The ground swells and flattens as the run goes on, and the eye climbs with the hare onto a barrow, so the way ahead stays in view from up there. Every tree, stone, cottage and star is painted once into a small canvas with a watercolour routine: a flat shape, pigment pooled along its edge, blooms, paper grain and a pencil line. Each frame sorts the sprites from far to near and draws them, washes the hour's colour over all of it and then adds the lights. The lights are kept on a canvas of their own while the frame is drawn, and every sprite drawn after a light is also cut out of that canvas, so a stone in front of a glowing star hides it. A barrow is drawn one pace at a time. The edges of the paths, their flagstones and the blades of grass are worked out from their place in the country, so they run past without being stored. The road over the sky is in `dream.js` and uses the same formula. While two worlds are in sight, the second sky and its hills are painted on a sheet of their own, which is cut to the window and laid over the first. The wreaths are in `wreath.js`. The things of the ten stranger worlds are painted a little at a time, before their world is reached, and the ones used longest ago are thrown away again, so a phone never holds more than a few worlds at once. `worlds.js` lists what each world is made of. The runner is drawn fresh every frame. The girl is a small jointed figure in three dimensions. Her poses are lists of joint angles that blend into one another: a running stride, a leap, a slide flat on her front, and a fall onto her back with her legs in the air. The joints are then looked at from behind and above like everything else, so a foot kicked back comes down the screen and shows its sole without being drawn by hand. Her tied-up hair swings a beat late on a spring. Both slide flat on their fronts under a dolmen. The hare runs in bounds: the hind legs kick out with the soles up, it flies stretched, the forefeet land while the rump is still high, and the ears and the tail follow a beat late on springs. A careful runner in `rules.js` plays the title screen and, with `?debug`, the game, which is how the course is checked for places nobody could pass. The rules are in `games/harebell/src/rules.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

## How the repo is laid out

    index.html              the front page
    src/main.js             front page: filters, favorites, records, installation
    src/games.js            the list of games shown on the front page
    src/art.js              the moving picture on each card
    shared/storage.js       saved data, kept apart for each game
    shared/sound-panel.js   the sound settings panel every game uses
    shared/music.js         counterpoint and audio visibility helpers
    shared/recovery.js      repaint canvas and WebGL resources after app switching
    games/<id>/src/audio.js instruments, sequencing and game sounds
    games/<id>/index.html   one game, loads games/<id>/src/main.js
    manifest.webmanifest    makes the site installable
    sw.js                   service worker for offline play and versioned modules
    icons/                  app icons, drawn from icons/icon.svg
    tools/stamp.mjs         puts a content hash on every module URL

There is no build step. GitHub Pages serves the `master` branch as it is. Every path is relative, so the site works under any folder name.

## Run it locally

Serve the repo root with any static server and open http://localhost:8000/.

    npx http-server -p 8000 -c-1 .

Before committing, run `node tools/stamp.mjs`. It hashes the front page and each game and puts the hash on their module URLs, so browsers fetch new code after a deployment. It also writes the hash to `version.json` next to each page. An open game checks that file when you come back to it. If the hash is newer it reloads itself, or during a game it shows a note you can tap.

Add `?debug` to a game's URL for a few console helpers on `window.__dbg`.

## Adding a game

1. Make a folder `games/<id>/` with an `index.html` that loads `src/main.js` as a module. Copy the `<head>` lines for the manifest, theme colour and apple-touch-icon from `games/bubbles/index.html`, and the snippet at the bottom that registers `../../sw.js`.
2. Give the page a way home. Bubble Shooter uses a button that goes to `../../`.
3. Save scores through `shared/storage.js`. It keeps each game's data under `mini-games:<id>:<key>` in localStorage, so games never overwrite each other.

       import { gameStorage } from '../../../shared/storage.js';
       const store = gameStorage('my-game');
       store.set('best', 1200);
       store.get('best', 0);

4. Give the game a sound button and hand it to `shared/sound-panel.js`. The panel has a switch and a volume slider for background sound and another pair for game sounds, and saves them under the game's `audio` key. Send the two kinds of sound through separate gain nodes and set them from `onChange`. The top of the file shows how.
5. Add an entry to `src/games.js`. Use the same ID for the folder and the score store.
6. Give the game a canvas painter in `src/art.js` for the animated preview.
7. Optionally add a shortcut to `manifest.webmanifest`, so a long press on the app icon offers the game.
8. Run `node tools/stamp.mjs`, commit and push.

## Music

Music and effects start on the first play gesture unless the player has switched them off. Each game saves the two switches and volumes separately. The browser requests an ambient audio session when supported. No recorded songs or media players are used.

The instruments run on the Web Audio clock. Bubble Shooter retunes with the world and plays back the colours you pop. Color Lines answers each landing and 2048 builds its melody from merges. Puzzle placements shape the next harp phrase. Stars add a second harp in Hare Runner and diving lowers the tune in Crocodile Run. Baskets trigger rhythmic fills, and clearing rows in Classic Tetris brings in a higher voice.

## Licence

MIT. Bundled fonts use the SIL Open Font License. See `assets/*-LICENSE.txt`. The copy of three.js in `games/bubbles/vendor/` has its own MIT licence.
