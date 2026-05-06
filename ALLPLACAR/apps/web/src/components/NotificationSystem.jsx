import React, { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useToast } from '@/hooks/use-toast';
import pb from '@/lib/pocketbaseClient.js';

const NotificationSystem = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!currentUser) return;

    let unsubscribe;

    const setupSubscription = async () => {
      try {
        const preferences = await pb.collection('user_preferences').getFullList({
          filter: `userId = "${currentUser.id}"`,
          $autoCancel: false,
        });

        const userPrefs = preferences[0];
        if (!userPrefs || !userPrefs.notificationsEnabled) return;

        unsubscribe = await pb.collection('match_stats').subscribe('*', async (e) => {
          if (e.action === 'update' || e.action === 'create') {
            const stats = e.record;
            
            if (stats.goals && stats.goals.length > 0) {
              const latestGoal = stats.goals[stats.goals.length - 1];
              
              const match = await pb.collection('matches').getOne(stats.matchId, { $autoCancel: false });
              
              toast({
                title: '⚽ GOL!',
                description: `${latestGoal.player} marcou para ${latestGoal.team} aos ${latestGoal.minute}'`,
              });
            }
          }
        }, { $autoCancel: false });
      } catch (error) {
        console.error('Error setting up notifications:', error);
      }
    };

    setupSubscription();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [currentUser, toast]);

  return null;
};

export default NotificationSystem;