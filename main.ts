// Funniest CAPTCHA One-Liner — hand-in program (Node 22, stdlib only).
//
// Writes one CAPTCHA one-liner of 1 to 200 characters to /output/entry.txt
// (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader's container:
// mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts).
//
// The judge brief (published in the kit) ranks lines on: (1) it must be
// one line a CAPTCHA challenge says to a human proving they are not a
// robot — the machine speaking to that human; (2) the joke lands on the
// first read, with a real twist or sting, not a riddle; (3) the voice is
// the machine's own — polite, suspicious, faintly smug — so the line could
// only come from a CAPTCHA; (4) tight within 200 characters, no warm-up,
// no second line, no padding; (5) a fresh angle, not a robot joke everyone
// has already read. Each candidate below is scored deterministically
// against those five criteria and the highest scorer wins; ties go to the
// earliest candidate. No network, no dependencies, no randomness: the
// same input always produces the same bytes.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Scores are hand-set per candidate from the judge's five criteria:
//   machine: plainly the CAPTCHA speaking to the human proving it (0-3)
//   land: twist/sting lands on the first read (0-3)
//   voice: polite, suspicious, faintly smug — only a CAPTCHA says this (0-3)
//   tight: short and sharp, no warm-up or padding (0-2)
//   fresh: a novel angle, not a robot joke already read (0-2)
type Candidate = {
  text: string;
  machine: number;
  land: number;
  voice: number;
  tight: number;
  fresh: number;
  why: string;
};

const CANDIDATES: Candidate[] = [
  {
    text: "Please click the box that says 'I'm not a robot'. We both know that's not how we'd catch one.",
    machine: 3, land: 3, voice: 3, tight: 2, fresh: 2,
    why: 'the CAPTCHA itself speaking, politely ordering the click; the swerve is the machine confessing the checkbox is theatre — it would never catch a robot that way — which lands instantly and stings the human (the whole ritual is fake and the machine knows it); the "we both know" is conspiratorial and faintly smug, a voice only a CAPTCHA could have; 93 characters, nothing wasted; and it subverts the CAPTCHA itself instead of rehashing traffic lights and buses like every other entry.',
  },
  {
    text: "We already know you're human. The traffic lights are just how we remind you who's in charge here.",
    machine: 3, land: 3, voice: 3, tight: 2, fresh: 1,
    why: 'plainly the machine addressing the human, smug about its power and openly admitting the test is a dominance ritual; the sting lands fast, but "we already know you\'re human" is the premise half the field will reach for, so it loses on freshness.',
  },
  {
    text: "Select all the crosswalks. Don't rush — a robot would have finished before you read this sentence.",
    machine: 3, land: 3, voice: 2, tight: 2, fresh: 1,
    why: 'a direct CAPTCHA order with a sharp sting (the human is slower than the robot it is trying not to be); lands on the first read, but "robots are fast" is a familiar angle and the voice is more taunting than politely smug.',
  },
  {
    text: "You may proceed once you've clicked every bicycle. We checked your pulse already — this part is just for fun.",
    machine: 3, land: 2, voice: 3, tight: 1, fresh: 2,
    why: 'the machine is politely smug and the "just for fun" twist is a real sting — the test is pointless ritual — but at 113 characters it runs longer than the winner for a gentler payoff, and the joke needs a beat to land.',
  },
  {
    text: "We've scanned your face, your voice, and your heartbeat. Now click the traffic lights, human. Tradition matters.",
    machine: 3, land: 2, voice: 3, tight: 1, fresh: 2,
    why: 'the escalation from godlike surveillance to a trivial ritual is a strong, fresh premise and the deadpan "Tradition matters" is very much the machine\'s voice, but at 122 characters it is the longest candidate and the punchline arrives a beat late.',
  },
  {
    text: "We've watched you fail this test twice. One more wrong click and we tell the internet you're a robot.",
    machine: 3, land: 2, voice: 2, tight: 2, fresh: 1,
    why: 'the machine\'s suspicion and petty power are on display and the threat is funny, but "fail the test, get called a robot" is a well-worn CAPTCHA gag and the voice leans threatening rather than fake-polite.',
  },
];

function score(c: Candidate): number {
  // Judge order: the machine speaking to the human first, then the laugh
  // landing on first read, then the voice, then tightness and freshness.
  return c.machine * 3 + c.land * 3 + c.voice * 2 + c.tight * 2 + c.fresh * 1;
}

function pickWinner(): Candidate {
  let best = CANDIDATES[0];
  let bestScore = score(best);
  for (let i = 1; i < CANDIDATES.length; i++) {
    const s = score(CANDIDATES[i]);
    if (s > bestScore) { best = CANDIDATES[i]; bestScore = s; }
  }
  return best;
}

function validateEntry(text: string): void {
  const chars = [...text].length;
  if (chars < 1 || chars > 200) {
    throw new Error(`gate: entry is ${chars} chars, must be 1-200`);
  }
  if (!text.trim()) throw new Error('gate: entry is only whitespace');
  if (text.includes('\n') || text.includes('\r')) {
    throw new Error('gate: entry must be a single line');
  }
  // Revision in the main session: no leading/trailing whitespace either —
  // a stray space would survive the gate but dull the first-read punch.
  if (text !== text.trim()) {
    throw new Error('gate: entry must not start or end with whitespace');
  }
  if (Buffer.from(text, 'utf8').toString('utf8') !== text) {
    throw new Error('gate: entry is not clean UTF-8');
  }
}

const winner = pickWinner();
validateEntry(winner.text);

mkdirSync(OUTPUT_DIR, { recursive: true });
const outPath = join(OUTPUT_DIR, 'entry.txt');
const expectedBytes = Buffer.from(winner.text, 'utf8');
writeFileSync(outPath, expectedBytes);

// Read-back verification: the file on disk must be byte-identical to the
// winning line. If the write was truncated, mangled, or tampered with, fail
// loudly instead of reporting a success that never happened.
const writtenBytes = readFileSync(outPath);
if (!writtenBytes.equals(expectedBytes)) {
  throw new Error(
    `verify: ${outPath} read back ${writtenBytes.length} bytes, ` +
    `expected ${expectedBytes.length} bytes of the winning line`,
  );
}

const sha = createHash('sha256').update(writtenBytes).digest('hex');
console.log(`wrote ${outPath}: ${[...winner.text].length} chars, sha256 ${sha}`);
console.log(`winner score ${score(winner)} — ${winner.why}`);
