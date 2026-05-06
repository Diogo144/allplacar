import express from 'express';
import matchesData from '../data/matchesData.js';

const router = express.Router();

// GET /matches - Returns array of all matches with optional filters
router.get('/', (req, res) => {
  const { team, competition, country } = req.query;

  let filtered = matchesData;

  if (team) {
    filtered = filtered.filter(
      (match) =>
        match.homeTeam.toLowerCase().includes(team.toLowerCase()) ||
        match.awayTeam.toLowerCase().includes(team.toLowerCase())
    );
  }

  if (competition) {
    filtered = filtered.filter(
      (match) =>
        match.competition.toLowerCase() === competition.toLowerCase()
    );
  }

  if (country) {
    filtered = filtered.filter(
      (match) => match.country.toLowerCase() === country.toLowerCase()
    );
  }

  res.json(filtered);
});

// GET /matches/live/today - Returns array of live matches for today (2026-05-06)
router.get('/live/today', (req, res) => {
  const liveMatches = matchesData.filter(
    (match) => match.status === 'Ao Vivo' && match.matchDate === '2026-05-06'
  );

  res.json(liveMatches);
});

// GET /matches/:id - Returns complete match details for a specific match
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const match = matchesData.find((m) => m.id === id);

  if (!match) {
    throw new Error('Match not found');
  }

  res.json(match);
});

// GET /matches/:id/stats - Returns detailed match statistics
router.get('/:id/stats', (req, res) => {
  const { id } = req.params;
  const match = matchesData.find((m) => m.id === id);

  if (!match) {
    throw new Error('Match not found');
  }

  // Generate realistic statistics based on match data
  const stats = {
    matchId: id,
    homeTeamFouls: Math.floor(Math.random() * 8) + 8, // 8-15 fouls
    awayTeamFouls: Math.floor(Math.random() * 8) + 8,
    homeTeamCorners: Math.floor(Math.random() * 6) + 3, // 3-8 corners
    awayTeamCorners: Math.floor(Math.random() * 6) + 3,
    goals: [],
    yellowCards: [],
    redCards: [],
  };

  // Generate goals based on match scores
  const goalMinutes = [];
  for (let i = 0; i < match.homeScore; i++) {
    goalMinutes.push(Math.floor(Math.random() * 85) + 5); // 5-90 minutes
  }
  for (let i = 0; i < match.awayScore; i++) {
    goalMinutes.push(Math.floor(Math.random() * 85) + 5);
  }
  goalMinutes.sort((a, b) => a - b);

  let homeGoalsCount = 0;
  let awayGoalsCount = 0;

  goalMinutes.forEach((minute) => {
    if (homeGoalsCount < match.homeScore) {
      const player = match.homeLineup[Math.floor(Math.random() * match.homeLineup.length)];
      stats.goals.push({
        minute,
        player: player.name,
        team: match.homeTeam,
        playerNumber: player.number,
      });
      homeGoalsCount++;
    } else if (awayGoalsCount < match.awayScore) {
      const player = match.awayLineup[Math.floor(Math.random() * match.awayLineup.length)];
      stats.goals.push({
        minute,
        player: player.name,
        team: match.awayTeam,
        playerNumber: player.number,
      });
      awayGoalsCount++;
    }
  });

  // Generate yellow cards (0-2 per team)
  const homeYellowCount = Math.floor(Math.random() * 3);
  for (let i = 0; i < homeYellowCount; i++) {
    const player = match.homeLineup[Math.floor(Math.random() * match.homeLineup.length)];
    stats.yellowCards.push({
      minute: Math.floor(Math.random() * 85) + 5,
      player: player.name,
      team: match.homeTeam,
      playerNumber: player.number,
    });
  }

  const awayYellowCount = Math.floor(Math.random() * 3);
  for (let i = 0; i < awayYellowCount; i++) {
    const player = match.awayLineup[Math.floor(Math.random() * match.awayLineup.length)];
    stats.yellowCards.push({
      minute: Math.floor(Math.random() * 85) + 5,
      player: player.name,
      team: match.awayTeam,
      playerNumber: player.number,
    });
  }

  // Generate red cards (0-1 per team)
  if (Math.random() > 0.7) {
    const player = match.homeLineup[Math.floor(Math.random() * match.homeLineup.length)];
    stats.redCards.push({
      minute: Math.floor(Math.random() * 85) + 5,
      player: player.name,
      team: match.homeTeam,
      playerNumber: player.number,
    });
  }

  if (Math.random() > 0.7) {
    const player = match.awayLineup[Math.floor(Math.random() * match.awayLineup.length)];
    stats.redCards.push({
      minute: Math.floor(Math.random() * 85) + 5,
      player: player.name,
      team: match.awayTeam,
      playerNumber: player.number,
    });
  }

  res.json(stats);
});

export default router;