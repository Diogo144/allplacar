import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import MatchCard from '@/components/MatchCard.jsx';
import { Heart } from 'lucide-react';

const MyMatchesPage = () => {
  const { currentUser } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyMatches();
  }, []);

  const fetchMyMatches = async () => {
    setLoading(true);
    try {
      const userMatches = await pb.collection('user_matches').getFullList({
        filter: `userId = "${currentUser.id}"`,
        $autoCancel: false,
      });

      const matchIds = userMatches.map((um) => um.matchId);

      if (matchIds.length > 0) {
        const filter = matchIds.map((id) => `id = "${id}"`).join(' || ');
        const matchRecords = await pb.collection('matches').getFullList({
          filter,
          sort: '-matchDate',
          $autoCancel: false,
        });
        setMatches(matchRecords);
      } else {
        setMatches([]);
      }
    } catch (error) {
      console.error('Error fetching my matches:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando seus jogos...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Meus Jogos - Futebol Ao Vivo</title>
        <meta name="description" content="Acompanhe os jogos que você está seguindo" />
      </Helmet>

      <div className="min-h-screen flex flex-col">
        <Header />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="text-3xl font-bold mb-8">Meus Jogos</h1>

          {matches.length === 0 ? (
            <div className="text-center py-20">
              <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Nenhum jogo seguido</h2>
              <p className="text-muted-foreground mb-6">
                Comece a seguir jogos para vê-los aqui
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matches.map((match, index) => (
                <motion.div
                  key={match.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <MatchCard match={match} />
                </motion.div>
              ))}
            </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

export default MyMatchesPage;