import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import MatchCard from '@/components/MatchCard.jsx';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Search, AlertCircle, RefreshCw, Radio } from 'lucide-react';
import apiServerClient from '@/lib/apiServerClient.js';
import { Skeleton } from '@/components/ui/skeleton';

// Helper to map API-Sports format to our frontend format
const mapApiMatch = (apiMatch) => {
  if (!apiMatch) return null;
  // If it's already in our format, return it
  if (apiMatch.homeTeam) return apiMatch;
  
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
  };
};

const HomePage = () => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [liveToday, setLiveToday] = useState([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [liveError, setLiveError] = useState(null);

  const [teamFilter, setTeamFilter] = useState('');
  const [competitionFilter, setCompetitionFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');

  const fetchLiveToday = useCallback(async () => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const response = await apiServerClient.fetch('/matches/live/today');
      if (!response.ok) {
        throw new Error('Falha ao carregar os jogos ao vivo de hoje');
      }
      const data = await response.json();
      const mappedData = Array.isArray(data) ? data.map(mapApiMatch).filter(Boolean) : [];
      setLiveToday(mappedData);
    } catch (err) {
      console.error('Error fetching live matches:', err);
      setLiveError(err.message || 'Ocorreu um erro ao carregar os jogos ao vivo.');
    } finally {
      setLiveLoading(false);
    }
  }, []);

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (teamFilter) params.append('team', teamFilter);
      if (competitionFilter) params.append('competition', competitionFilter);
      if (countryFilter) params.append('country', countryFilter);

      const queryString = params.toString() ? `?${params.toString()}` : '';
      const response = await apiServerClient.fetch(`/matches${queryString}`);
      
      if (!response.ok) {
        throw new Error('Falha ao carregar os jogos');
      }
      
      const data = await response.json();
      const mappedData = Array.isArray(data) ? data.map(mapApiMatch).filter(Boolean) : [];
      setMatches(mappedData);
    } catch (err) {
      console.error('Error fetching matches:', err);
      setError(err.message || 'Ocorreu um erro ao carregar os jogos.');
    } finally {
      setLoading(false);
    }
  }, [teamFilter, competitionFilter, countryFilter]);

  useEffect(() => {
    fetchLiveToday();
  }, [fetchLiveToday]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchMatches();
    }, 500);
    return () => clearTimeout(debounceTimer);
  }, [fetchMatches]);

  const upcomingMatches = matches.filter(m => m.status === 'Próximo');
  const finishedMatches = matches.filter(m => m.status === 'Finalizado');

  return (
    <>
      <Helmet>
        <title>Futebol Ao Vivo - Acompanhe os Melhores Jogos</title>
        <meta name="description" content="Acompanhe os melhores jogos de futebol ao vivo com estatísticas em tempo real" />
      </Helmet>

      <div className="min-h-screen flex flex-col">
        <Header />

        <section className="relative bg-slate-950 text-white py-24 overflow-hidden">
          <div className="absolute inset-0 opacity-30 mix-blend-overlay">
            <img
              src="https://images.unsplash.com/photo-1692188538415-eabb8da92156?q=80&w=2070&auto=format&fit=crop"
              alt="Estádio de futebol"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-4xl md:text-5xl lg:text-7xl font-extrabold leading-tight mb-6"
              style={{ letterSpacing: '-0.02em' }}
            >
              Futebol Real em <br className="hidden md:block" />
              <span className="text-primary">Tempo Real</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-xl md:text-2xl text-slate-300 max-w-2xl mx-auto"
            >
              Acompanhe as partidas mais quentes de hoje, escalações e estatísticas minuto a minuto.
            </motion.p>
          </div>
        </section>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
          
          {/* LIVE TODAY SECTION */}
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <div className="bg-destructive/10 p-2 rounded-full">
                <Radio className="w-6 h-6 text-destructive animate-pulse" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Jogos Ao Vivo Agora</h2>
            </div>

            {liveError ? (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl p-8 text-center">
                <AlertCircle className="w-10 h-10 mx-auto mb-3 opacity-80" />
                <h3 className="text-lg font-semibold mb-2">Erro ao carregar jogos ao vivo</h3>
                <p className="mb-4 opacity-90">{liveError}</p>
                <Button onClick={fetchLiveToday} variant="outline" className="bg-background hover:bg-background/90 text-foreground">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Tentar Novamente
                </Button>
              </div>
            ) : liveLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-[220px] w-full rounded-2xl" />
                ))}
              </div>
            ) : liveToday.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {liveToday.map((match, index) => (
                  <motion.div
                    key={`live-${match.id}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                  >
                    <MatchCard match={match} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="bg-muted/50 rounded-2xl p-12 text-center border border-border">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <Radio className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Nenhum jogo ao vivo no momento</h3>
                <p className="text-muted-foreground">Fique de olho, mais partidas começarão em breve.</p>
              </div>
            )}
          </section>

          {/* SEARCH FILTERS */}
          <div className="bg-card rounded-2xl shadow-sm border border-border p-6 mb-12">
            <div className="flex items-center gap-2 mb-6">
              <Search className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">Explorar Partidas</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2.5">
                <Label htmlFor="team" className="font-semibold">Time</Label>
                <Input
                  id="team"
                  placeholder="Ex: Real Madrid"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="bg-background text-foreground"
                />
              </div>
              <div className="space-y-2.5">
                <Label htmlFor="competition" className="font-semibold">Competição</Label>
                <Input
                  id="competition"
                  placeholder="Ex: Champions League"
                  value={competitionFilter}
                  onChange={(e) => setCompetitionFilter(e.target.value)}
                  className="bg-background text-foreground"
                />
              </div>
              <div className="space-y-2.5">
                <Label htmlFor="country" className="font-semibold">País</Label>
                <Input
                  id="country"
                  placeholder="Ex: Espanha"
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="bg-background text-foreground"
                />
              </div>
            </div>
          </div>

          {/* SEARCH RESULTS */}
          {error ? (
            <div className="bg-destructive/10 text-destructive rounded-xl p-8 text-center border border-destructive/20">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-80" />
              <h3 className="text-lg font-semibold mb-2">Erro ao carregar jogos</h3>
              <p className="mb-6 opacity-90">{error}</p>
              <Button onClick={fetchMatches} variant="outline" className="bg-background text-foreground">
                <RefreshCw className="w-4 h-4 mr-2" />
                Tentar Novamente
              </Button>
            </div>
          ) : loading ? (
            <div className="space-y-12">
              <section>
                <Skeleton className="h-8 w-48 mb-6" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-[220px] w-full rounded-2xl" />
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <>
              {upcomingMatches.length > 0 && (
                <section className="mb-12">
                  <h2 className="text-2xl font-bold mb-6 tracking-tight">Próximos Jogos</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {upcomingMatches.map((match, index) => (
                      <motion.div
                        key={`upcoming-${match.id}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: index * 0.1 }}
                      >
                        <MatchCard match={match} />
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {finishedMatches.length > 0 && (
                <section className="mb-12">
                  <h2 className="text-2xl font-bold mb-6 tracking-tight">Jogos Finalizados</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {finishedMatches.map((match, index) => (
                      <motion.div
                        key={`finished-${match.id}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: index * 0.1 }}
                      >
                        <MatchCard match={match} />
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {matches.length === 0 && (
                <div className="text-center py-16 bg-card border border-border rounded-2xl">
                  <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-foreground font-semibold text-lg">Nenhum jogo encontrado</p>
                  <p className="text-muted-foreground mt-1">Tente ajustar seus filtros de busca</p>
                </div>
              )}
            </>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

export default HomePage;