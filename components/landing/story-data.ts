import type { Team } from "@/lib/games";

// A finished NBA fourth quarter, replayed by scroll. p is the Yes price (home win).

export const STORY_HOME: Team = {
  id: "mia",
  name: "Miami Heat",
  abbr: "MIA",
  color: "#98002e",
  logo: "https://a.espncdn.com/i/teamlogos/nba/500/mia.png",
  score: 0,
};
export const STORY_AWAY: Team = {
  id: "ny",
  name: "New York Knicks",
  abbr: "NYK",
  color: "#006bb6",
  logo: "https://a.espncdn.com/i/teamlogos/nba/500/ny.png",
  score: 0,
};

export interface StoryFrame {
  clock: string;
  away: number;
  home: number;
  p: number;
  note?: string;
}

export const FRAMES: StoryFrame[] = [
  {
    clock: "Q4 8:00",
    away: 92,
    home: 88,
    p: 0.36,
    note: "Knicks up four to start the fourth",
  },
  {
    clock: "Q4 7:31",
    away: 92,
    home: 91,
    p: 0.44,
    note: "Corner three cuts it to one",
  },
  { clock: "Q4 7:02", away: 94, home: 91, p: 0.39 },
  { clock: "Q4 6:30", away: 94, home: 93, p: 0.45 },
  {
    clock: "Q4 5:48",
    away: 94,
    home: 96,
    p: 0.58,
    note: "And-one at the rim, Heat lead",
  },
  { clock: "Q4 5:10", away: 97, home: 96, p: 0.5 },
  { clock: "Q4 4:22", away: 97, home: 99, p: 0.61 },
  { clock: "Q4 3:40", away: 99, home: 99, p: 0.55 },
  {
    clock: "Q4 3:02",
    away: 99,
    home: 102,
    p: 0.68,
    note: "Steal and a three in transition",
  },
  { clock: "Q4 2:15", away: 101, home: 102, p: 0.63 },
  { clock: "Q4 1:40", away: 101, home: 104, p: 0.74 },
  {
    clock: "Q4 1:02",
    away: 103,
    home: 104,
    p: 0.66,
    note: "Pull-up jumper, one-point game",
  },
  { clock: "Q4 0:41", away: 103, home: 106, p: 0.8 },
  { clock: "Q4 0:18", away: 105, home: 106, p: 0.72 },
  {
    clock: "Q4 0:06",
    away: 105,
    home: 108,
    p: 0.92,
    note: "Two free throws ice it",
  },
  {
    clock: "Final",
    away: 105,
    home: 108,
    p: 1,
    note: "Final. The market settles Yes",
  },
];
