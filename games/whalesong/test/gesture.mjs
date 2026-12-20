// node --test games/whalesong/test/gesture.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { gesture } from '../src/gesture.js';

function play(points, cell = 24, blocked = false) {
  const calls = [];
  const sample = gesture({clientX:0, clientY:0, timeStamp:0}, cell, {
    shift(dx) { calls.push(dx); return !blocked; },
    sink() { calls.push('sink'); return true; },
    turn() { calls.push('turn'); },
    keep() { calls.push('hold'); },
    drop() { calls.push('drop'); },
  });
  points.forEach(([clientX,clientY,timeStamp],i) => sample({clientX,clientY,timeStamp},i===points.length-1));
  return calls;
}

test('only a short, still touch turns a piece', () => {
  assert.deepEqual(play([[2,3,35],[0,1,140]]), ['turn']);
  assert.deepEqual(play([[0,0,450]]), []);
  assert.deepEqual(play([[6,2,25],[0,0,90]]), []);
});

test('a small swipe shifts exactly once, including down/up with no move event', () => {
  for (const cell of [12,22,29,43]) for (const dir of [-1,1]) {
    for (const distance of [7,9,14,21,31]) {
      assert.deepEqual(play([[dir*distance,3,95]],cell), [dir]);
    }
    assert.deepEqual(play([[dir*8,1,60],[dir*11,3,76],[0,1,95]],cell), [dir]);
    assert.deepEqual(play([[dir*10,1,40],[0,0,95]],cell,true), [dir]);
  }
});

test('continuous slides tolerate jitter and allow reversing, including at walls', () => {
  assert.deepEqual(play([[8,0,30],[35,1,85],[32,3,99],[37,2,120],[17,0,175]]), [1,1,-1]);
  assert.deepEqual(play([[-120,0,80],[-97,1,150]],24,true), [-1,1]);
  assert.deepEqual(play([[10,0,30],[45,30,400]]), [1,1]);
});

test('vertical flicks are distinct from slow sinking', () => {
  assert.deepEqual(play([[3,-60,90]]), ['hold']);
  assert.deepEqual(play([[1,23,37],[3,54,100]]), ['drop']);
  assert.deepEqual(play([[1,25,300],[1,54,700]]), ['sink','sink']);
  assert.deepEqual(play([[2,13,70],[0,1,110]]), []);
});

test('one touch can sink a stone and then steer it sideways', () => {
  // Drag down slowly, then slide right without lifting.
  assert.deepEqual(play([[1,25,300],[2,54,700],[20,56,800],[50,57,900]]), ['sink','sink',1,1]);
  // And left, then back right.
  assert.deepEqual(play([[0,30,300],[-18,31,400],[-48,31,500],[-20,32,600]]), ['sink',-1,-1,1]);
  // Small drift while sinking does not steer.
  assert.deepEqual(play([[1,25,300],[8,54,700],[-9,70,800]]), ['sink','sink','sink']);
  // A slow diagonal drag still steers and sinks.
  assert.deepEqual(play([[0,20,200],[30,60,700]]), ['sink',1,'sink','sink']);
});

test('a sharp move roughly down always lands, ignoring sideways drift', () => {
  // Quick flicks that lean up to ~30° land, and any step they made is undone.
  assert.deepEqual(play([[0,20,60],[30,60,120]]), ['sink','drop']);
  assert.deepEqual(play([[10,0,30],[15,90,90]]), [1,-1,'drop']);
  assert.deepEqual(play([[-8,20,30],[-22,60,70],[-35,110,110]]), ['drop']);
  // A drag that wanders sideways first, then ends in a sharp downward stroke,
  // keeps its steps and lands.
  assert.deepEqual(play([[0,30,300],[40,32,600],[44,40,700],[50,100,760]]), ['sink',1,1,'sink','drop']);
  // Too sideways to count as down: it moves instead.
  assert.deepEqual(play([[30,10,40],[70,60,110]]), [1,1,1]);
});
