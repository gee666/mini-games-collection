# Mini Games Collection

Small games that run in the browser. Nearly every picture in them is drawn by code while you play. Play them at https://gee666.github.io/mini-games-collection/

The front page has one card per game. Tap a card to play. The round button with four dots, in the top corner of a game, brings you back.

You can install the collection on a phone. On Android, Chrome shows an Install button on the front page. On an iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen. It opens full screen from its own icon. Games you have opened once also start without a connection.

## The games

### Bubbles

A bubble shooter in five painted worlds. The rules come from the old Bubble Shooter. Three or more of a colour pop, and anything left hanging falls. A shot that pops nothing uses up a firefly. When the fireflies run out, new rows come down from the ceiling. Clear all six colours to win. Let the orbs reach the dashed line and you lose.

The score runs backwards. You start with 1,000,000 points. A popped orb costs 10 and a fallen one costs 5, so dropping a big cluster is the cheap way to clear the board. Only a cleared board counts.

The board hangs in a 3D scene and the camera moves between eight seats around it. The skies and orbs are fragment shaders. The trees, roofs and animals are painted onto canvases with a small watercolour routine. The orbs are knitted, and a popped one unravels into a thread that falls to the grass. On an upright phone the board is 11 orbs wide instead of 17. There are more notes at the top of `games/bubbles/src/main.js`.

### Foxfire

Lines, the old game of five in a row, played with wisps in a night forest. Tap a wisp, then an empty cell it can reach. Five or more of a kind in a row, column or diagonal leave the board. Each move that clears nothing grows three new wisps, and small buds show where they will come up and in which colour. The pale moon wisp fits any colour. The game ends when the board is full.

Five wisps score 10, six score 20, seven 36 and nine 86, so a longer line is worth far more. Two lines cleared by one move count two and a half times, three count four times, and lines of different colours together add half again. One move can be taken back. You do not have to wait for a wisp to arrive or a line to melt before the next move. The board is saved after every move, so you can close the page and carry on later.

The pieces are balls with painted surfaces that turn slowly. The ball button in the top corner picks a set: planets, stones, glass marbles, things from nature, tartan wool, or the old wisps with faces. Planets are the default, and the choice is kept. A moving ball melts, flows along its path as a stream and pulls itself together at the other end. A cleared ball goes up as light: it takes a small breath, rises, fills with light and shrinks to a bright point while a fine ring opens and a few sparks curl away, and that point is a firefly that rises and stays in the forest for the rest of the game. A bigger clear gets a bigger number, more light and a fuller chord. Foxes sleep beside the board and walk about now and then, and more of them come as the score grows.

It is one 2D canvas. The forest is painted once per screen size and the moving parts are drawn over it. Each fox is a small rig of joints whose poses blend into each other. Its front legs are straight posts that fold only at the wrist while the paw is in the air, and its hind legs are dog-legs with the hock pointing back. There are more notes at the top of `games/foxfire/src/main.js`.

### Moonseed

2048 in a cove at night. Swipe or use the arrow keys, and every stone slides that way. Two stones with the same number become one with twice that number, up to the moon stone at 2048. Each number has its own colour, and a stone carries nothing but its number.

Two things are not in the usual game. A firefly settles on one small stone. When that stone joins another, the merge scores double; the numbers stay as they should. Then the firefly leaves for four moves. The other is the wish. A wish sends any one stone to the sky, where it stays as a star. You start with one, and each new highest stone from 64 upward brings another, carried down by a falling star. The game ends when no stone can slide and no wish is left.

The cove follows your best stone. The moon starts as a sliver and fills as you go. More stars come out, the northern lights grow, the carvings on the three standing stones begin to glow and the bellflowers light up. When you make the moon stone, its light flies up to the moon in the sky.

The sky and sea are one fragment shader. The land is painted once per screen size on a canvas, and the stones, mist, smoke, grass and fireflies are drawn every frame on another. On a phone held sideways the slab takes the full height and the wish button moves to the corner. The rules are in `games/moonseed/src/rules.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

### Whalesong

The old falling-block game on the floor of a night sea. Carved stones sink into a well ten wide and twenty deep. A full row leaves as lights, which climb to the surface and stay in the sky as stars. The rules are the usual ones: seven shapes from a shuffled bag, wall kicks, a kept stone, three stones shown ahead, and the standard scores and speeds.

The whale is the part that is not in the old game. Cleared rows fill a shell of ten chambers, and four rows at once fill six of them. When the shell is full you can call the whale. It swims past behind the well, and its song shakes every stone straight down into the holes under it. Any rows that fill up that way are cleared too.

On a phone, drag sideways to slide a stone and tap to turn it. Drag down to sink it, flick down to drop it, flick up to keep it. The shell and the kept stone are also buttons. On a keyboard the arrows move and turn, Space drops, C keeps, Z turns the other way, S calls the whale and P pauses. The well is saved after every stone.

The water and sky are a fragment shader, and the colour of the water changes with each level. The rocks, standing stones and the island with its lighthouse are painted once per screen size. The kelp, jellyfish, fish, bubbles and the whale are drawn every frame. The cells of one piece are drawn joined as a single stone, and stay joined until a cleared row or the song parts them. The rules are in `games/whalesong/src/rules.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

### Chompers

A runner like the little dinosaur Chrome shows when the internet is down, except it is a crocodile on the Nile and it has three floors to use. Tap the right half of the screen to jump, and hold it to jump higher. Hold the left half to dive into a pool, drop off a stone ledge or lie flat under a low ibis. On a keyboard it is Space or Up, and Down.

On the bank there are jars, cobras in baskets, scarabs rolling dung at you, thorn hedges under the ledges and broken columns. In the pools there are logs, a felucca whose fisherman has his hook down, a hippo that yawns, catfish, and the Sphinx's nose, which has been lying on the bottom all along. Tourists have lost their false teeth up and down the river. A set is worth 10 points and a gold set 50, and distance counts as well. Now and then a pair of sunglasses turns up, and wearing them takes one bite for you. A plover rides on the croc's head and flies up when it dives.

The first games open with a quiet pool and two single jars, so there is time to learn. After that every run opens differently. Sometimes the pool is there and sometimes the bank is dry, the first thing stands at a different distance, the slow stretch of jars is left out, and the same pattern never comes twice in a row.

The picture is black ink on white paper and nothing else: no colour, no grey, no fills. Every thing is an outline drawn as one line. The bank is a single line that dips to make each pool, the sun is a coil, and the croc's outline goes in at the mouth and comes out again. Weight tells things apart: the croc has the heaviest line, what is in its way a full one, the land behind a thin one. The sun crosses the sky in two and a half minutes and the moon and stars follow. The rules and the layout of the run are in `games/chompers/src/world.js` and the picture in `draw.js`, in the world's own units, so the lines stay sharp at any size. Add `?debug` to the URL for helpers on `window.__dbg`.

### Sundunk

One-button basketball on a roof, after Tap-Tap Shots. A tap throws the ball up and a little towards the open hoop. There is a hoop on each pole and they take turns. A ball that leaves the court on one side comes back in on the other, so a ball stuck under the hoop can go round for another try. A shot that touches neither rim nor board is worth 2, and each clean shot in a row is worth one more.

There is no timer bar. The sun goes down at the end of the street while you play, and every basket pushes it back up. The sky, the city and the roof go from afternoon through sunset to dusk with it. When the sun is gone the game ends the next time the ball lands, and a ball still in the air may drop in and save the day. Then the windows light up and paper lanterns rise over the city. During play a lantern drifts up through the court now and then. Hitting it is worth a point and some daylight.

The sky, sun, clouds and the three rows of buildings are one fragment shader driven by a single number, the height of the sun. The roof, hoops, bulbs, pigeons and ball are drawn on a 2D canvas in colours mixed from the same number. Each net is a small cloth of 36 points and the ball pushes its threads aside. The hoop that is not in use folds up against its pole and slides to a new height. The rules are in `games/sundunk/src/game.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

### Keepsake

A jigsaw table. Pick one of six painted pictures or add a photo of your own, choose a size from 2 to about 1000 pieces, and put it back together. Pieces never turn. They wait on a tape along the edge of the screen. Drag one up onto the table, leave it anywhere, or drop it near its place in the frame. There it slides in, lights up and stays.

Pinch or use the wheel to zoom, and drag the bare table to move around. Two quick taps show the whole frame again. The eye button brings out the finished picture as a card you can drag about and tap to enlarge. The small button on that card puts a faint copy of the picture inside the frame. Another button keeps only the edge pieces on the tape, and another sends every loose piece back to it. On a phone held sideways the tape runs down the right side.

Your own pictures never leave the device. The page scales a photo down to 2048 pixels on its long side and keeps it as a JPEG in IndexedDB, with a small copy for the gallery. That is about half a megabyte a picture, and a browser gives a site a share of the free disk, so a phone holds hundreds of them. Every move is saved there too, one unfinished puzzle per picture. Clearing the site's data removes them, and Safari clears a site that has not been opened for a week unless it is installed on the home screen.

These six pictures are the only ones in the collection that code did not draw. They were generated in the house style described in `AGENTS.md`. Everything around them is live: the cloth and the leaf-broken sunlight on it are a fragment shader, and dust drifts over the table. Each piece is cut out of the picture once, with its bevel, into sheets of sprites, so a thousand pieces cost a thousand `drawImage` calls. A placed piece is stamped onto one canvas the size of the picture and costs nothing after that. The shapes of the pieces are in `games/keepsake/src/cut.js`, apart from all drawing, and the table is in `table.js`. Add `?debug` to the URL for helpers on `window.__dbg`.

### Harebell

A runner with three lanes, after Subway Surfers. A hare runs three paths over a round hill and never stops. The two round pictures under the Play button swap it for a red-haired girl in a blue-green dress, and the choice is kept. Swipe left or right to change path, up to jump, down to duck. A tap is a jump too. On a keyboard it is the arrow keys or WASD, P pauses.

Standing stones have to be gone round. Low walls and fallen trunks are jumped, dolmens are ducked under, and a brook crosses all three paths at once. A barrow is a long green mound that fills its path. One with a carved stone at the front has to be passed, and one that starts as a slope can be run up and along its back, where the bells are. Barrows also come in chains. The first has a slope, and from its back the next is a jump over a gap or a step across to the one alongside. Now and then every path is shut by a gate of dolmens, or of walls, and the only way on is under or over. Bumping into the side of a barrow costs nothing. Each golden bell is worth 10 points and each pace run is worth one.

Four gifts lie on the paths. A four-leaf clover takes one knock for you. A wisp calls in the bells from all three paths for nine seconds. A dandelion seed carries the runner over everything for five seconds, along a ribbon of bells hung up there, and sets it down unharmed. A toadstool makes every jump higher for ten seconds, high enough to land on a barrow that has no slope.

Nothing in the country is fixed. Every run gets a new seed, and from it come the course, the far hills and the land beside the paths, which is meadow, wood, moor or village in no set order. The very first run puts one stone, one wall and one dolmen ahead and names each as it comes. Later runs start anywhere, with barrows and brooks from the first paces on. The day goes round while you run, from morning through dusk and night to dawn in 140 seconds. The hour is saved, so the next run starts where the last one ended. At night the cottage windows and the lanterns light up, the carvings on the stones glow and fireflies come out.

The hill is one formula. A point d paces ahead, x to the side and y above the grass lands at `sy = cyv + f * (camH + c*d*d + e*x*x - y) / d`, so the ground falls away ahead and to the sides and things come up over the crest top first. The paths turn, too. In a turn everything ahead is pushed sideways by the square of its distance, the horizon tips into the bend and the far hills swing across the sky. The ground swells and flattens as the run goes on, and the eye climbs with the hare onto a barrow, so the way ahead stays in view from up there. Every tree, stone, cottage and bell is painted once into a small canvas with a watercolour routine: a flat shape, pigment pooled along its edge, blooms, paper grain and a pencil line. Each frame sorts the sprites from far to near and draws them, washes the hour's colour over all of it and then adds the lights. The lights are kept on a canvas of their own while the frame is drawn, and every sprite drawn after a light is also cut out of that canvas, so a stone in front of a glowing bell hides it. A barrow is a row of arches, one per pace. The runner is drawn fresh every frame. The girl is a small jointed figure in three dimensions. Her poses are lists of joint angles that blend into one another: a running stride, a leap, a slide flat on her front, and a fall onto her back with her legs in the air. The joints are then looked at from behind and above like everything else, so a foot kicked back comes down the screen and shows its sole without being drawn by hand. Her tied-up hair swings a beat late on a spring. Both slide flat on their fronts under a dolmen. The hare runs in bounds: the hind legs kick out with the soles up, it flies stretched, the forefeet land while the rump is still high, and the ears and the tail follow a beat late on springs. A careful runner in `rules.js` plays the title screen and, with `?debug`, the game, which is how the course is checked for places nobody could pass. The rules are in `games/harebell/src/rules.js`, apart from all drawing. Add `?debug` to the URL for helpers on `window.__dbg`.

## How the repo is laid out

    index.html              the front page
    src/main.js             front page: the sky, the cards, the install button
    src/games.js            the list of games shown on the front page
    src/art.js              the moving picture on each card
    shared/storage.js       saved data, kept apart for each game
    shared/sound-panel.js   the sound settings panel every game uses
    shared/music.js         plays a game's recorded background tracks in a loop
    games/<id>/music/       two background tracks for that game, a.mp3 and b.mp3
    games/<id>/index.html   one game, loads games/<id>/src/main.js
    manifest.webmanifest    makes the site installable
    sw.js                   service worker: network first, cached copy when offline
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
2. Give the page a way home. Bubbles uses a button that goes to `../../`.
3. Save scores through `shared/storage.js`. It keeps each game's data under `mini-games:<id>:<key>` in localStorage, so games never overwrite each other.

       import { gameStorage } from '../../../shared/storage.js';
       const store = gameStorage('my-game');
       store.set('best', 1200);
       store.get('best', 0);

4. Give the game a sound button and hand it to `shared/sound-panel.js`. The panel has a switch and a volume slider for background sound and another pair for game sounds, and saves them under the game's `audio` key. Send the two kinds of sound through separate gain nodes and set them from `onChange`. The top of the file shows how.
5. Add an entry to `src/games.js`. Its `best` function gets the same store and returns the line shown on the card.
6. Optionally add a picture for the card to `src/art.js`, under the game's id. Without one the card shows the game's colours and the first letter of its name.
7. Optionally add a shortcut to `manifest.webmanifest`, so a long press on the app icon offers the game.
8. Run `node tools/stamp.mjs`, commit and push.

## Music

The background music of every game is two calm instrumental tracks made with Suno, in `games/<id>/music/`. They play one after the other, starting with a random one, and fade into each other. `shared/music.js` streams them through the game's background gain, so the sound panel controls them like any other background sound.

Each game's `audio.js` still has its own music made in code. Set `RECORDED` in `shared/music.js` to `false` and every game plays that instead.

Harebell has no recorded tracks yet and plays its own harp. Put `a.mp3` and `b.mp3` into `games/harebell/music/` and set `TRACKS` to `true` in its `audio.js` to change that.

## Licence

MIT. three.js r160 is in `games/bubbles/vendor/` under its own MIT licence.
