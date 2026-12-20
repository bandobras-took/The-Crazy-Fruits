<div align="center">

# 🍓🍉🍊🍐🫐 The Crazy Fruits 🍓🍉🍊🍐🫐

**A jumpy, star-collecting platform adventure based on Elena's story and drawings.**

### [▶ Play it now](https://bandobras-took.github.io/The-Crazy-Fruits/)

Works in any modern browser on a PC, phone or tablet. There's nothing to install.

<img src="docs/img/gameplay.png" alt="Running through a level collecting stars" width="720">

</div>

---

## 📖 The story

> *"We are the crazy Friuts. Ha Ha hehe"*

The game opens with **Elena's own story**, told in her words and her spelling. The Crazy Fruits say hi, drive off in their pod cars ("gogogo!"), and fire the brand new gum shooter in their lab... and **owno!** It lands right on Lime's head.

<p align="center">
  <img src="docs/img/story-hello.png" alt="We are the crazy Friuts" width="420">
  <img src="docs/img/story-sticky.png" alt="Sorry said strabery" width="420">
</p>

You can skip the story with the **Skip** button, or watch it again from the menu.

---

## 🦸 Pick your hero

<table align="center">
<tr><th>Team Fruits</th><th>Team Kids</th></tr>
<tr>
<td align="center"><img src="docs/img/team-fruits.png" alt="Strawberry, Watermelon, Orange, Pear and Blueberry" width="440"><br>Strawberry · Watermelon · Orange · Pear · Blueberry</td>
<td align="center"><img src="docs/img/team-kids.png" alt="Albers, Lena-Loo, Amie and Z-Man" width="350"><br>Albers · Lena-Loo · Amie · Z-Man</td>
</tr>
</table>

<p align="center"><img src="docs/img/menu.png" alt="The start menu" width="620"></p>

---

## 😈 The baddies

<p align="center"><img src="docs/img/baddies.png" alt="Broccoli Brute, Bad Banana, Sticky Lime and Spikey" width="440"></p>

| Baddie | What to do |
|---|---|
| 🥦 **Broccoli Brute** | Jump on it to squash it! |
| 🍌 **Bad Banana** | Squash it, but watch out when it stops to laugh "HA" at you |
| 🟢 **Sticky Lime** | Spiky! **Can't be squashed.** Jump over it |
| ✴️ **Spikey** | Spiky! **Can't be squashed.** Jump over it |

You can switch any baddie type **off** on the start menu. There are never more than 2 spiky baddies in a level.

---

## 🏰 Boss battle

Every level ends at a castle, where one of two bosses is waiting (picked at random):

<p align="center"><img src="docs/img/bosses.png" alt="Captain Cackle and The Mauve Wizard" width="300"></p>

- **Captain Cackle** throws "HA!" shouts along the ground. Jump over them!
- **The Mauve Wizard** fires magic sparks at you.

Beat them by **jumping on their head**, or by **jumping on the lever of the gum shooter** from Elena's story. That launches a big blob of gum that splats right on the boss! 🍬

<p align="center"><img src="docs/img/boss-gum.png" alt="Firing the gum shooter at The Mauve Wizard" width="620"></p>

When the boss is beaten, grab the big star. Then the pod cars roll in, you hop into the empty one, and everyone drives off to the next level. **gogogo!**

<p align="center"><img src="docs/img/drive-off.png" alt="Driving off in the pod cars" width="620"></p>

---

## ⭐ How to play

| | PC | Phone / tablet |
|---|---|---|
| Move | ← → arrow keys, or A / D | ◀ ▶ buttons, bottom left |
| Jump | Space, W, ↑ or Z | **JUMP** button, bottom right |
| Pause | P or Esc | ❚❚ button, top right |

- **Collect stars ⭐** from the air and from star blocks (bump them from underneath). Every **50 stars** gives you an extra life.
- You have **3 hearts** and **3 lives**. Falling down a hole loses a life.
- **4 checkpoints** in every level (at ¼, ½, ¾ and just before the boss) mean you never go back far.
- **Every level is randomly made.** It has pits, stairs, tree stumps, floating clouds, platforms that slide and lifts that go up. Each level is a little harder than the last.
- **Five worlds.** Each level takes place in a world picked at random: 🌼 Sunny Meadow, 🌵 Sandy Desert, ❄️ Snowy Peaks, 🍭 Candy Land or 🌴 Jungle Jumble. You never get the same world twice in a row.
- The game keeps count of **levels completed** and **total stars**, and remembers your best.
- Turn your phone sideways for the best view.

---

## 🛠 For grown-ups

- It's plain **HTML, CSS and JavaScript** with no build step and no libraries, hosted on **GitHub Pages** straight from the `main` branch.
- `index.html` is the page. `css/style.css` holds the menus and touch buttons. `js/game.js` is the whole game: levels, physics, baddies, bosses, story and sound.
- `assets/` has Elena's sprite sheets (24×32 frames for heroes and baddies, 32×48 for bosses).
- `docs/img/` has the pictures in this README.
- To play it on your own computer, run `python -m http.server` in this folder and open <http://localhost:8000>.
- **Play-tests:** `npm install` then `npm test` opens the game in a hidden browser and checks the menus, the five worlds, the boss fight, the pod-car ending and game over. They also run on GitHub after every change (see the Actions tab).

<div align="center">

---

*Story and characters by **Elena** 💖*

</div>
