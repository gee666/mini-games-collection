// The order of the worlds. Both the course and the picture ask this list, so
// the rows of stones suit the world they stand in.
//
// Four of them are the green country round the hare's home. The other ten lie
// further off. A green one comes first or after one or two of the others, and
// every one of a kind comes up before any comes again. Two that look alike never
// follow each other, so each border leads somewhere different.

export const HOME = ['meadow', 'wood', 'moor', 'village'];
export const BEYOND = ['shore', 'snow', 'amber', 'deep', 'hollow', 'blossom', 'dunes', 'ember', 'aloft', 'vellum'];
// worlds too close in colour or in light to stand side by side
const ALIKE = [['snow', 'aloft'], ['amber', 'dunes', 'vellum'], ['deep', 'hollow', 'ember'], ['shore', 'dunes', 'vellum']];
export const alike = (a, b) => ALIKE.some((g) => g.includes(a) && g.includes(b));

// what each world has more of, or less of, on its paths
export const LIKES = {
  shore: { loch: 2.4, brook: 1.8, rollers: 1.4 },
  snow: { rollers: 3.2, loch: 1.4 },
  amber: { rollers: 2, echo: 1.6 },
  deep: { slalom: 2, stars: 2, barrows: 1.3 },
  hollow: { fork: 2, chain: 1.6, barrows: 1.4, loch: .6 },
  blossom: { loch: 2.2, brook: 1.6, stars: 1.6 },
  dunes: { rollers: 2.8, barrows: 1.5, loch: .4 },
  ember: { slalom: 1.8, echo: 1.6, chain: 1.3 },
  aloft: { chain: 2.2, barrows: 1.5, stars: 1.6 },
  vellum: { fork: 2, echo: 1.8, rows: 1.2 },
};

export class Lands {
  constructor(rnd) {
    this.rnd = rnd; this.bags = { home: [], beyond: [] }; this.last = ''; this.away = 0;
    this.list = [{ z0: -100, z1: 120 + rnd() * 60, name: this.draw(rnd() < .4) }];
  }
  draw(home = this.away > 1 || (this.away === 1 && this.rnd() < .25)) {
    const from = (key, all) => {
      const bag = this.bags[key]; if (!bag.length) bag.push(...all);
      const fit = bag.filter((n) => n !== this.last && !alike(n, this.last));
      return fit.length ? bag.splice(bag.indexOf(fit[Math.floor(this.rnd() * fit.length)]), 1)[0] : null;
    };
    const name = (!home && from('beyond', BEYOND)) || from('home', HOME);
    this.away = HOME.includes(name) ? 0 : this.away + 1;
    return (this.last = name);
  }
  // the number in the list of the world at z
  at(z) {
    let last = this.list[this.list.length - 1];
    while (last.z1 < z + 200) {
      last = { z0: last.z1, z1: last.z1 + 200 + this.rnd() * 110, name: this.draw() };
      this.list.push(last);
    }
    for (let i = this.list.length - 1; i >= 0; i--) if (z >= this.list[i].z0) return i;
    return 0;
  }
  name(z) { return this.list[this.at(z)].name; }
}
