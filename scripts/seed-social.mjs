/**
 * Dev-only seed for the Social tab.
 *
 *   npm run db:seed:social
 *
 * Creates fake users (emails @seed.movix.test, password "password123") with
 * recent ratings and episode watches, and makes every real account follow
 * them and each other. Safe to re-run: seed users are deleted and recreated,
 * real accounts only ever gain follows.
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const SEED_DOMAIN = "@seed.movix.test";
const SEED_PASSWORD = "password123";
/** Account whose library the "you're ahead / behind" cases are built around. */
const VIEWER_EMAIL = process.env.SEED_VIEWER_EMAIL || "ivnmty@gmail.com";

const dbUrl = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1", "::1"].includes(dbUrl.hostname)) {
  console.error(`Refusing to seed: DATABASE_URL points at ${dbUrl.hostname}, not localhost.`);
  process.exit(1);
}
const TMDB_KEY = process.env.TMDB_API_KEY;
if (!TMDB_KEY) {
  console.error("TMDB_API_KEY is required (run with --env-file=.env.local).");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NOW = Date.now();
const hoursAgo = (h) => new Date(NOW - h * HOUR);

// Small seeded PRNG so reruns produce the same people doing the same things.
let seed = 20261208;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const sample = (arr, n) => [...arr].sort(() => rand() - 0.5).slice(0, n);

const USERS = [
  { key: "maja", name: "Maja Kowalska" },
  { key: "oskar", name: "Oskar Nowak" },
  { key: "lena", name: "Lena Wiśniewska" },
  { key: "filip", name: "Filip Zieliński" },
  { key: "zuza", name: "Zuzanna Kamińska" },
  { key: "antek", name: "Antek Lewandowski" },
  { key: "hania", name: "Hania Wójcik" },
  // Private: follows exist, but nothing of his may appear in anyone's feed.
  { key: "tymon", name: "Tymon Dąbrowski (private)", isPrivate: true },
];

const MOVIES = [
  27205, 157336, 155, 603, 680, 550, 13, 278, 238, 496243, 438631, 693134, 872585, 346698,
  569094, 120, 129, 244786, 76341, 545611, 335984, 329865, 419430, 11,
];

const SHOWS = {
  severance: 95396,
  bear: 136315,
  fargo: 60622,
  lastOfUs: 100088,
  squidGame: 93405,
  breakingBad: 1396,
  saul: 60059,
  strangerThings: 66732,
  succession: 76331,
  chernobyl: 87108,
  houseOfDragon: 94997,
  rickAndMorty: 60625,
};

async function tmdb(path) {
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`https://api.themoviedb.org/3${path}${sep}api_key=${TMDB_KEY}`);
  if (!res.ok) throw new Error(`TMDB ${path} -> ${res.status}`);
  return res.json();
}

const showCache = new Map();
/** Show metadata plus a flat, ordered episode list for seasons 1..maxSeason. */
async function loadShow(tmdbId, maxSeason = 3) {
  const cacheKey = `${tmdbId}:${maxSeason}`;
  if (showCache.has(cacheKey)) return showCache.get(cacheKey);

  const info = await tmdb(`/tv/${tmdbId}?append_to_response=external_ids`);
  const seasons = info.seasons
    .filter((s) => s.season_number >= 1 && s.season_number <= maxSeason && s.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);

  const episodes = [];
  for (const s of seasons) {
    const season = await tmdb(`/tv/${tmdbId}/season/${s.season_number}`);
    for (const e of season.episodes) {
      episodes.push({ id: e.id, season: e.season_number, episode: e.episode_number, name: e.name || null });
    }
  }

  const show = {
    tmdbId,
    // tvdb_id is required and unique per user; fall back to a synthetic one.
    tvdbId: info.external_ids?.tvdb_id || 900000000 + tmdbId,
    imdbId: info.external_ids?.imdb_id || null,
    title: info.name,
    posterPath: info.poster_path,
    backdropPath: info.backdrop_path,
    episodes,
  };
  showCache.set(cacheKey, show);
  return show;
}

const indexOfEpisode = (show, season, episode) =>
  show.episodes.findIndex((e) => e.season === season && e.episode === episode);

/** userKey -> Map<tmdbId, { show, title, watched: Map<episodeIdx, {watchedAt, named}> }> */
const libraries = new Map(USERS.map((u) => [u.key, new Map()]));
/** userKey -> Map<movieId, { rating, at }> */
const ratings = new Map(USERS.map((u) => [u.key, new Map()]));

/**
 * Marks episodes [0, endIdx) as watched. The last `recent` of them get fresh
 * timestamps starting `startHoursAgo` and spaced `gapMin` apart; everything
 * before is backfilled months ago so the library looks lived-in.
 */
function watch(userKey, show, { endIdx, recent, startHoursAgo, gapMin = 50, skip = [], named = true, title }) {
  const lib = libraries.get(userKey);
  if (!lib.has(show.tmdbId)) lib.set(show.tmdbId, { show, title: title || show.title, watched: new Map() });
  const entry = lib.get(show.tmdbId);

  const end = Math.min(endIdx, show.episodes.length);
  const recentStart = Math.max(0, end - recent);
  for (let i = 0; i < end; i++) {
    if (skip.includes(i)) continue;
    if (i >= recentStart) {
      const watchedAt = new Date(NOW - startHoursAgo * HOUR + (i - recentStart) * gapMin * 60 * 1000);
      entry.watched.set(i, { watchedAt, named });
    } else if (!entry.watched.has(i)) {
      const watchedAt = new Date(NOW - (60 + (recentStart - i) * 2) * DAY);
      entry.watched.set(i, { watchedAt, named });
    }
  }
}

function rate(userKey, movieId, rating, hours) {
  ratings.get(userKey).set(movieId, { rating, at: hoursAgo(hours) });
}

async function main() {
  const viewer = await prisma.user.findUnique({ where: { email: VIEWER_EMAIL } });
  if (!viewer) throw new Error(`Viewer account ${VIEWER_EMAIL} not found.`);

  // Wipe previous seed users (cascades to their follows, ratings, shows).
  const removed = await prisma.user.deleteMany({ where: { email: { endsWith: SEED_DOMAIN } } });
  const realUsers = await prisma.user.findMany({ select: { id: true, email: true, name: true } });

  console.log("Loading show data from TMDB...");
  const shows = {};
  for (const [key, id] of Object.entries(SHOWS)) shows[key] = await loadShow(id);

  // ── Scripted cases, one per thing the feed has to get right ──────────────
  // Binge that collapses into one range, with ratings logged in the middle of
  // it (they used to split the show into several cards).
  const sevS2E1 = indexOfEpisode(shows.severance, 2, 1);
  watch("maja", shows.severance, { endIdx: sevS2E1 + 6, recent: 6, startHoursAgo: 7 });
  rate("maja", 27205, 9, 5.2);
  rate("maja", 438631, 8, 4.4);
  rate("maja", 545611, 10, 1);
  watch("maja", shows.breakingBad, { endIdx: 12, recent: 1, startHoursAgo: 30 });

  // Two people on the same episodes of the same show -> one merged card.
  watch("oskar", shows.bear, { endIdx: 5, recent: 3, startHoursAgo: 3.5 });
  watch("lena", shows.bear, { endIdx: 5, recent: 2, startHoursAgo: 2.5 });

  // Run that crosses a season boundary.
  const fargoS2E1 = indexOfEpisode(shows.fargo, 2, 1);
  watch("lena", shows.fargo, { endIdx: fargoS2E1 + 1, recent: 3, startHoursAgo: 27 });

  // Skipped episode -> two ranges on one card.
  watch("filip", shows.lastOfUs, { endIdx: 5, recent: 5, startHoursAgo: 50, skip: [3] });

  // Single episode stored without a name -> filled in from TMDB.
  watch("filip", shows.squidGame, { endIdx: 4, recent: 1, startHoursAgo: 20, named: false });

  // Long binge with many separate ranges -> "+N more".
  watch("oskar", shows.rickAndMorty, { endIdx: 14, recent: 14, startHoursAgo: 75, gapMin: 25, skip: [2, 5, 8, 11] });

  // Private account: plenty of activity that must stay invisible.
  watch("tymon", shows.chernobyl, { endIdx: 5, recent: 5, startHoursAgo: 6 });
  rate("tymon", 155, 10, 2);
  rate("tymon", 603, 9, 1.5);

  // ── Shows the viewer already watches: ahead / same / behind ──────────────
  const viewerRecent = await prisma.tvEpisode.groupBy({
    by: ["showId"],
    where: { isWatched: true, seasonNumber: { gt: 0 }, show: { userId: viewer.id, tmdbId: { not: null } } },
    _max: { watchedAt: true },
    orderBy: { _max: { watchedAt: "desc" } },
    take: 25,
  });

  const overlapPlans = [
    { user: "zuza", label: "friend is ahead of viewer", offset: 3, recent: 3, startHoursAgo: 9 },
    { user: "antek", label: "same episode as viewer", offset: 0, recent: 2, startHoursAgo: 4 },
    { user: "hania", label: "friend is behind viewer", offset: -3, recent: 2, startHoursAgo: 14 },
  ];
  const overlapReport = [];

  for (const row of viewerRecent) {
    const plan = overlapPlans[overlapReport.length];
    if (!plan) break;

    const viewerShow = await prisma.tvShow.findUnique({ where: { id: row.showId } });
    const furthest = await prisma.tvEpisode.findFirst({
      where: { showId: row.showId, isWatched: true, seasonNumber: { gt: 0 } },
      orderBy: [{ seasonNumber: "desc" }, { episodeNumber: "desc" }],
    });
    if (!furthest || furthest.seasonNumber > 8) continue;

    let show;
    try {
      show = await loadShow(viewerShow.tmdbId, furthest.seasonNumber + 1);
    } catch {
      continue;
    }
    const viewerIdx = indexOfEpisode(show, furthest.seasonNumber, furthest.episodeNumber);
    const friendIdx = viewerIdx + plan.offset;
    if (viewerIdx < 0 || friendIdx < plan.recent || friendIdx >= show.episodes.length) continue;

    // The feed matches shows by title, so reuse the viewer's exact title.
    watch(plan.user, show, {
      endIdx: friendIdx + 1,
      recent: plan.recent,
      startHoursAgo: plan.startHoursAgo,
      title: viewerShow.title,
    });
    const friendEp = show.episodes[friendIdx];
    overlapReport.push(
      `  ${plan.label}: "${viewerShow.title}" — viewer at S${furthest.seasonNumber}E${furthest.episodeNumber}, ` +
        `${plan.user} at S${friendEp.season}E${friendEp.episode}`
    );
  }

  // Movies the viewer has rated -> "You rated N/10" chip.
  const viewerRatings = await prisma.rating.findMany({ where: { userId: viewer.id }, take: 3 });
  viewerRatings.forEach((r, i) => rate(i % 2 ? "hania" : "oskar", r.movieId, randInt(6, 9), 6 + i * 3));

  // ── Random filler over the last two weeks ───────────────────────────────
  const publicUsers = USERS.filter((u) => !u.isPrivate);
  const fillerShows = [shows.saul, shows.strangerThings, shows.succession, shows.houseOfDragon, shows.chernobyl, shows.breakingBad];

  for (const u of publicUsers) {
    for (const movieId of sample(MOVIES, randInt(4, 8))) {
      if (ratings.get(u.key).has(movieId)) continue;
      rate(u.key, movieId, pick([5, 6, 7, 7, 8, 8, 8, 9, 9, 10]), randInt(36, 14 * 24));
    }
    for (const show of sample(fillerShows, randInt(1, 2))) {
      if (libraries.get(u.key).has(show.tmdbId)) continue;
      watch(u.key, show, {
        endIdx: randInt(3, Math.min(18, show.episodes.length)),
        recent: randInt(1, 4),
        startHoursAgo: randInt(40, 13 * 24),
      });
    }
  }

  // ── Write ───────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  const created = {};
  for (const u of USERS) {
    created[u.key] = await prisma.user.create({
      data: {
        name: u.name,
        email: `${u.key}${SEED_DOMAIN}`,
        emailVerified: new Date(),
        passwordHash,
        isPrivate: !!u.isPrivate,
      },
    });
  }

  let ratingCount = 0;
  let episodeCount = 0;
  for (const u of USERS) {
    const userId = created[u.key].id;

    const ratingRows = [...ratings.get(u.key)].map(([movieId, r]) => ({
      userId,
      movieId,
      rating: r.rating,
      createdAt: r.at,
      updatedAt: r.at,
    }));
    await prisma.rating.createMany({ data: ratingRows });
    ratingCount += ratingRows.length;

    for (const { show, title, watched } of libraries.get(u.key).values()) {
      const latest = Math.max(...[...watched.values()].map((w) => w.watchedAt.getTime()));
      const tvShow = await prisma.tvShow.create({
        data: {
          userId,
          tvdbId: show.tvdbId,
          tmdbId: show.tmdbId,
          imdbId: show.imdbId,
          title,
          status: "watching",
          posterPath: show.posterPath,
          backdropPath: show.backdropPath,
          updatedAt: new Date(latest),
        },
      });
      const episodeRows = [...watched].map(([idx, w]) => {
        const ep = show.episodes[idx];
        return {
          showId: tvShow.id,
          tvdbId: ep.id,
          seasonNumber: ep.season,
          episodeNumber: ep.episode,
          name: w.named ? ep.name : null,
          isWatched: true,
          watchedAt: w.watchedAt,
          createdAt: w.watchedAt,
          updatedAt: w.watchedAt,
        };
      });
      await prisma.tvEpisode.createMany({ data: episodeRows });
      episodeCount += episodeRows.length;
    }
  }

  // Follows: every real account follows every other real account and every
  // seed user; seed users follow the real accounts and a few of each other.
  const seedIds = Object.values(created).map((u) => u.id);
  const realIds = realUsers.map((u) => u.id);
  const follows = [];
  for (const a of realIds) {
    for (const b of [...realIds, ...seedIds]) if (a !== b) follows.push({ followerId: a, followingId: b });
  }
  for (const a of seedIds) {
    for (const b of realIds) follows.push({ followerId: a, followingId: b });
    for (const b of sample(seedIds.filter((id) => id !== a), 3)) follows.push({ followerId: a, followingId: b });
  }
  const followResult = await prisma.follow.createMany({ data: follows, skipDuplicates: true });

  console.log(`\nRemoved ${removed.count} old seed users.`);
  console.log(`Created ${USERS.length} users, ${ratingCount} ratings, ${episodeCount} watched episodes, ${followResult.count} new follows.`);
  console.log(`Real accounts linked: ${realUsers.map((u) => u.email).join(", ")}`);
  console.log(`\nProgress cases for ${VIEWER_EMAIL}:`);
  console.log(overlapReport.length ? overlapReport.join("\n") : "  (none found — viewer has no recent shows with a TMDB id)");
  console.log(`\nSeed logins: <${USERS.map((u) => u.key).join("|")}>${SEED_DOMAIN} / ${SEED_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
