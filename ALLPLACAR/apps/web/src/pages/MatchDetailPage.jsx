import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';
import apiServerClient from '@/lib/apiServerClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Heart, Calendar, MapPin, ChevronLeft, AlertCircle, RefreshCw } from 'lucide-react';

// Helper to map API-Sports format to our frontend format
const mapApiMatch = (apiMatch) => {
  if (!apiMatch) return null;
  if (apiMatch.homeTeam) return apiMatch; // Already mapped
  
  const fixture = apiMatch.fixture || {};
  const teams = apiMatch.teams || {};
  const goals = apiMatch.goals || {};
  const league = apiMatch.league || {};
  
  let status = 'Próximo';
  const shortStatus = fixture.status?.short;
  if (['1H', '2H', 'HT', 'ET', 'P', 'LIVE'].includes(shortStatus)) status = 'Ao Vivo';
  else if (['FT', 'AET', 'PEN'].includes(shortStatus)) status = 'Finalizado';

  const dateObj = fixture.date ? new Date(fixture.date) : new Date();
  
  return {
    id: fixture.id || apiMatch.id,
    homeTeam: teams.home?.name || 'Time Local',
    awayTeam: teams.away?.name || 'Time Visitante',
    homeScore: goals.home,
    awayScore: goals.away,
    competition: league.name || 'Competição',
    country: league.country || 'País',
    status: status,
    matchDate: fixture.date,
    matchTime: dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    homeFormation: apiMatch.lineups?.[0]?.formation,
    awayFormation: apiMatch.lineups?.[1]?.formation,
    homeLineup: apiMatch.lineups?.[0]?.startXI?.map(p => ({ name: p.player?.name, number: p.player?.number, position: p.player?.pos })),
    awayLineup: apiMatch.lineups?.[1]?.startXI?.map(p => ({ name: p.player?.name, number: p.player?.number, position: p.player?.pos })),
    events: apiMatch.events || []
  };
};

// Helper to map API-Sports stats array to our frontend format
const mapApiStats = (apiStatsArray, matchData) => {
  const stats = {
    homeTeamFouls: 0,
    awayTeamFouls: 0,
    homeTeamCorners: 0,
    awayTeamCorners: 0,
    goals: [],
    yellowCards: [],
    redCards: []
  };

  if (Array.isArray(apiStatsArray) && apiStatsArray.length >= 2 && apiStatsArray[0].statistics) {
    const homeStats = apiStatsArray[0].statistics;
    const awayStats = apiStatsArray[1].statistics;
    
    const getStat = (arr, type) => {
      const item = arr.find(s => s.type === type);
      return item && item.value !== null ? parseInt(item.value, 10) : 0;
    };

    stats.homeTeamFouls = getStat(homeStats, 'Fouls');
    stats.awayTeamFouls = getStat(awayStats, 'Fouls');
    stats.homeTeamCorners = getStat(homeStats, 'Corner Kicks');
    stats.awayTeamCorners = getStat(awayStats, 'Corner Kicks');
  } else if (apiStatsArray && !Array.isArray(apiStatsArray) && apiStatsArray.homeTeamFouls !== undefined) {
    // Fallback if it's already mapped
    return apiStatsArray;
  }

  // Extract events (goals, cards) from matchData if available
  if (matchData && Array.isArray(matchData.events)) {
    matchData.events.forEach(event => {
      if (event.type === 'Goal') {
        stats.goals.push({
          player: event.player?.name || 'Desconhecido',
          team: event.team?.name || 'Desconhecido',
          minute: event.time?.elapsed || 0
        });
      } else if (event.type === 'Card') {
        if (event.detail === 'Yellow Card') {
          stats.yellowCards.push({
            player: event.player?.name || 'Desconhecido',
            team: event.team?.name || 'Desconhecido',
            minute: event.time?.elapsed || 0
          });
        } else if (event.detail === 'Red Card' || event.detail === 'Second Yellow card') {
          stats.redCards.push({
            player: event.player?.name || 'Desconhecido',
            team: event.team?.name || 'Desconhecido',
            minute: event.time?.elapsed || 0
          });
        }
      }
    });
  }

  return stats;
};

const MatchDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [match, setMatch] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followRecordId, setFollowRecordId] = useState(null);

  const fetchMatchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [matchRes, statsRes] = await Promise.all([
        apiServerClient.fetch(`/matches/${id}`),
        apiServerClient.fetch(`/matches/${id}/stats`)
      ]);

      if (!matchRes.ok) throw new Error('Falha ao carregar detalhes do jogo');
      
      const rawMatchData = await matchRes.json();
      const mappedMatch = mapApiMatch(rawMatchData);
      setMatch(mappedMatch);

      if (statsRes.ok) {
        const rawStatsData = await statsRes.json();
        const mappedStats = mapApiStats(rawStatsData, mappedMatch);
        setStats(mappedStats);
      }
    } catch (err) {
      console.error('Error fetching match data:', err);
      setError(err.message || 'Ocorreu um erro ao carregar os detalhes do jogo.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const checkFollowStatus = useCallback(async () => {
    if (!currentUser) return;
    try {
      const records = await pb.collection('user_matches').getFullList({
        filter: `userId = "${currentUser.id}" && matchId = "${id}"`,
        $autoCancel: false,
      });
      if (records.length > 0) {
        setIsFollowing(true);
        setFollowRecordId(records[0].id);
      }
    } catch (error) {
      console.error('Error checking follow status:', error);
    }
  }, [currentUser, id]);

  useEffect(() => {
    fetchMatchData();
    checkFollowStatus();
  }, [fetchMatchData, checkFollowStatus]);

  const handleFollowToggle = async () => {
    if (!currentUser) {
      toast({
        title: 'Login necessário',
        description: 'Faça login para seguir jogos',
        variant: 'destructive',
      });
      return;
    }

    try {
      if (isFollowing) {
        await pb.collection('user_matches').delete(followRecordId, { $autoCancel: false });
        setIsFollowing(false);
        setFollowRecordId(null);
        toast({
          title: 'Jogo removido',
          description: 'Você não está mais seguindo este jogo',
        });
      } else {
        const record = await pb.collection('user_matches').create({
          userId: currentUser.id,
          matchId: id,
        }, { $autoCancel: false });
        setIsFollowing(true);
        setFollowRecordId(record.id);
        toast({
          title: 'Jogo adicionado',
          description: 'Você está seguindo este jogo',
        });
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar',
        variant: 'destructive',
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Ao Vivo':
        return 'bg-destructive text-destructive-foreground animate-pulse';
      case 'Próximo':
        return 'bg-blue-500 text-white';
      case 'Finalizado':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <Skeleton className="h-10 w-24 mb-6" />
          <Skeleton className="h-64 w-full rounded-xl mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full flex items-center justify-center">
          <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl p-8 text-center max-w-md w-full">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-80" />
            <h3 className="text-lg font-semibold mb-2">Erro ao carregar detalhes</h3>
            <p className="mb-6 opacity-90">{error}</p>
            <Button onClick={fetchMatchData} variant="outline" className="bg-background text-foreground">
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-foreground font-semibold text-lg">Jogo não encontrado</p>
            <Button onClick={() => navigate(-1)} variant="outline" className="mt-4">
              Voltar
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${match.homeTeam} vs ${match.awayTeam} - Futebol Ao Vivo`}</title>
        <meta name="description" content={`Acompanhe ${match.homeTeam} vs ${match.awayTeam} ao vivo`} />
      </Helmet>

      <div className="min-h-screen flex flex-col">
        <Header />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-6"
          >
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(-1)}
              className="bg-background text-foreground hover:bg-muted border-border transition-all duration-200"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="mb-8 shadow-lg border-border/50">
              <CardContent className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <Badge className={`${getStatusColor(match.status)} px-3 py-1 text-sm font-bold`}>
                    {match.status === 'Ao Vivo' && <span className="w-2 h-2 rounded-full bg-white mr-2 inline-block" />}
                    {match.status}
                  </Badge>
                  <Button
                    variant={isFollowing ? 'default' : 'outline'}
                    onClick={handleFollowToggle}
                    className={isFollowing ? 'bg-primary text-primary-foreground' : ''}
                  >
                    <Heart className={`w-4 h-4 mr-2 ${isFollowing ? 'fill-current' : ''}`} />
                    {isFollowing ? 'Seguindo' : 'Seguir'}
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
                  <div className="text-center">
                    <div className="w-24 h-24 bg-accent rounded-2xl flex items-center justify-center text-4xl mx-auto mb-4 shadow-sm">
                      🏴
                    </div>
                    <h2 className="text-2xl font-bold leading-tight">{match.homeTeam}</h2>
                  </div>

                  <div className="text-center">
                    {match.homeScore !== null && match.homeScore !== undefined ? (
                      <div className={`text-6xl font-extrabold ${match.status === 'Ao Vivo' ? 'text-destructive' : 'text-primary'}`}>
                        {match.homeScore} - {match.awayScore}
                      </div>
                    ) : (
                      <div className="text-3xl font-bold text-muted-foreground">vs</div>
                    )}
                  </div>

                  <div className="text-center">
                    <div className="w-24 h-24 bg-accent rounded-2xl flex items-center justify-center text-4xl mx-auto mb-4 shadow-sm">
                      🏴
                    </div>
                    <h2 className="text-2xl font-bold leading-tight">{match.awayTeam}</h2>
                  </div>
                </div>

                <div className="mt-8 pt-8 border-t border-border grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-muted-foreground font-medium">
                    <Calendar className="w-5 h-5" />
                    <span>{new Date(match.matchDate).toLocaleDateString('pt-BR')}</span>
                    {match.matchTime && <span className="ml-2">{match.matchTime}</span>}
                  </div>
                  <div className="flex items-center justify-center gap-2 text-muted-foreground font-medium">
                    <MapPin className="w-5 h-5" />
                    <span>{match.competition}</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-muted-foreground font-medium">
                    <span className="text-xl">🌍</span>
                    <span>{match.country}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {match.homeLineup && match.awayLineup && (match.homeLineup.length > 0 || match.awayLineup.length > 0) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mb-8"
            >
              <h2 className="text-2xl font-bold mb-6 tracking-tight">Escalações</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-border/50">
                  <CardHeader className="bg-muted/30 border-b border-border/50">
                    <CardTitle>{match.homeTeam}</CardTitle>
                    {match.homeFormation && (
                      <p className="text-sm text-muted-foreground font-medium">Formação: {match.homeFormation}</p>
                    )}
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      {match.homeLineup.map((player, index) => (
                        <div key={index} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors duration-200">
                          <span className="w-8 h-8 bg-primary/10 text-primary rounded-full flex items-center justify-center text-sm font-bold">
                            {player.number || '-'}
                          </span>
                          <div className="flex-1">
                            <p className="font-semibold">{player.name}</p>
                            <p className="text-xs text-muted-foreground font-medium">{player.position}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardHeader className="bg-muted/30 border-b border-border/50">
                    <CardTitle>{match.awayTeam}</CardTitle>
                    {match.awayFormation && (
                      <p className="text-sm text-muted-foreground font-medium">Formação: {match.awayFormation}</p>
                    )}
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      {match.awayLineup.map((player, index) => (
                        <div key={index} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors duration-200">
                          <span className="w-8 h-8 bg-primary/10 text-primary rounded-full flex items-center justify-center text-sm font-bold">
                            {player.number || '-'}
                          </span>
                          <div className="flex-1">
                            <p className="font-semibold">{player.name}</p>
                            <p className="text-xs text-muted-foreground font-medium">{player.position}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}

          {stats && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h2 className="text-2xl font-bold mb-6 tracking-tight">Estatísticas</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-border/50">
                  <CardHeader className="bg-muted/30 border-b border-border/50">
                    <CardTitle>Faltas</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{match.homeTeam}</span>
                        <span className="text-2xl font-bold text-primary">{stats.homeTeamFouls || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{match.awayTeam}</span>
                        <span className="text-2xl font-bold text-primary">{stats.awayTeamFouls || 0}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardHeader className="bg-muted/30 border-b border-border/50">
                    <CardTitle>Escanteios</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{match.homeTeam}</span>
                        <span className="text-2xl font-bold text-primary">{stats.homeTeamCorners || 0}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{match.awayTeam}</span>
                        <span className="text-2xl font-bold text-primary">{stats.awayTeamCorners || 0}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {stats.goals && stats.goals.length > 0 && (
                  <Card className="md:col-span-2 border-border/50">
                    <CardHeader className="bg-muted/30 border-b border-border/50">
                      <CardTitle>Gols</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-3">
                        {stats.goals.map((goal, index) => (
                          <div key={index} className="flex items-center gap-4 p-3 bg-muted/50 rounded-xl border border-border/50">
                            <span className="text-2xl">⚽</span>
                            <div className="flex-1">
                              <p className="font-bold">{goal.player}</p>
                              <p className="text-sm text-muted-foreground font-medium">{goal.team}</p>
                            </div>
                            <Badge variant="secondary" className="text-sm font-bold">{goal.minute}'</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {stats.yellowCards && stats.yellowCards.length > 0 && (
                  <Card className="border-border/50">
                    <CardHeader className="bg-muted/30 border-b border-border/50">
                      <CardTitle>Cartões Amarelos</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-3">
                        {stats.yellowCards.map((card, index) => (
                          <div key={index} className="flex items-center gap-4 p-3 bg-muted/50 rounded-xl border border-border/50">
                            <span className="text-2xl">🟨</span>
                            <div className="flex-1">
                              <p className="font-bold">{card.player}</p>
                              <p className="text-sm text-muted-foreground font-medium">{card.team}</p>
                            </div>
                            <Badge variant="secondary" className="text-sm font-bold">{card.minute}'</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {stats.redCards && stats.redCards.length > 0 && (
                  <Card className="border-border/50">
                    <CardHeader className="bg-muted/30 border-b border-border/50">
                      <CardTitle>Cartões Vermelhos</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="space-y-3">
                        {stats.redCards.map((card, index) => (
                          <div key={index} className="flex items-center gap-4 p-3 bg-muted/50 rounded-xl border border-border/50">
                            <span className="text-2xl">🟥</span>
                            <div className="flex-1">
                              <p className="font-bold">{card.player}</p>
                              <p className="text-sm text-muted-foreground font-medium">{card.team}</p>
                            </div>
                            <Badge variant="secondary" className="text-sm font-bold">{card.minute}'</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </motion.div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

export default MatchDetailPage;