// The order of the worlds. Both the course and the picture ask this list, so
// the rows of stones suit the world they stand in.
//
// Four of them are the green country round the hare's home. The other five lie
// further off. The two kinds take turns, and every one of a kind comes up
// before any comes again, so each border leads somewhere that looks different.

export const HOME = ['meadow', 'wood', 'moor', 'village'];
export const BEYOND = ['shore', 'snow', 'amber', 'deep', 'hollow'];

// what each world has more of, or less of, on its paths
export const LIKES = {
  shore: { loch: 2.4, brook: 1.8, rollers: 1.4 },
  snow: { rollers: 3.2, loch: 1.4 },
  amber: { rollers: 2, echo: 1.6 },
  deep: { slalom: 2, bells: 2, barrows: 1.3 },
  hollow: { fork: 2, chain: 1.6, barrows: 1.4, loch: .6 },
};

export class Lands {
  constructor(rnd) {
    this.rnd = rnd; this.bags = [[], []];
    this.kind = rnd() < .5 ? 0 : 1;
    this.list = [{ z0: -100, z1: 150 + rnd() * 90, name: this.draw() }];
  }
  draw() {
    const bag = this.bags[this.kind];
    if (!bag.length) bag.push(...(this.kind ? BEYOND : HOME));
    this.kind = 1 - this.kind;
    return bag.splice(Math.floor(this.rnd() * bag.length), 1)[0];
  }
  // the number in the list of the world at z
  at(z) {
    let last = this.list[this.list.length - 1];
    while (last.z1 < z + 200) {
      last = { z0: last.z1, z1: last.z1 + 210 + this.rnd() * 130, name: this.draw() };
      this.list.push(last);
    }
    for (let i = this.list.length - 1; i >= 0; i--) if (z >= this.list[i].z0) return i;
    return 0;
  }
  name(z) { return this.list[this.at(z)].name; }
}
