import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';

const MatchCard = ({ match }) => {
  const navigate = useNavigate();

  const getStatusColor = (status) => {
    switch (status) {
      case 'Próximo':
        return 'bg-blue-500 text-white';
      case 'Finalizado':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  return (
    <Card
      className="cursor-pointer hover:shadow-lg hover:-translate-y-1 border-border/50 bg-card transition-all duration-300"
      onClick={() => navigate(`/match/${match.id}`)}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-5">
          {match.status === 'Ao Vivo' ? (
            <Badge className="bg-destructive hover:bg-destructive/90 text-destructive-foreground animate-live-pulse flex items-center gap-1.5 px-3 py-1 font-bold">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              AO VIVO
            </Badge>
          ) : (
            <Badge className={`${getStatusColor(match.status)} font-medium`}>
              {match.status}
            </Badge>
          )}
          <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>{match.matchTime || 'TBD'}</span>
          </div>
        </div>

        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center text-2xl shadow-sm">
                🏴
              </div>
              <span className="font-semibold text-lg leading-tight">{match.homeTeam}</span>
            </div>
            {match.homeScore !== null && match.homeScore !== undefined && (
              <span className={`text-3xl font-bold ${match.status === 'Ao Vivo' ? 'text-destructive' : 'text-primary'}`}>
                {match.homeScore}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center text-2xl shadow-sm">
                🏴
              </div>
              <span className="font-semibold text-lg leading-tight">{match.awayTeam}</span>
            </div>
            {match.awayScore !== null && match.awayScore !== undefined && (
              <span className={`text-3xl font-bold ${match.status === 'Ao Vivo' ? 'text-destructive' : 'text-primary'}`}>
                {match.awayScore}
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-border/60">
          <div className="flex items-center justify-between text-sm font-medium text-muted-foreground">
            <span className="truncate pr-4">{match.competition}</span>
            <span className="shrink-0">{match.country}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MatchCard;