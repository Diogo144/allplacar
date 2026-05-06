import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';

const PreferencesPage = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [selectedCompetitions, setSelectedCompetitions] = useState([]);
  const [preferenceId, setPreferenceId] = useState(null);

  const availableCompetitions = [
    'Copa América',
    'UEFA Nations League',
    'Friendly',
    'Copa do Mundo',
    'Champions League',
    'Premier League',
    'La Liga',
    'Bundesliga',
  ];

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    setLoading(true);
    try {
      const records = await pb.collection('user_preferences').getFullList({
        filter: `userId = "${currentUser.id}"`,
        $autoCancel: false,
      });

      if (records.length > 0) {
        const prefs = records[0];
        setPreferenceId(prefs.id);
        setNotificationsEnabled(prefs.notificationsEnabled || false);
        setSelectedCompetitions(prefs.selectedCompetitions || []);
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompetitionToggle = (competition) => {
    setSelectedCompetitions((prev) =>
      prev.includes(competition)
        ? prev.filter((c) => c !== competition)
        : [...prev, competition]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = {
        userId: currentUser.id,
        notificationsEnabled,
        selectedCompetitions,
      };

      if (preferenceId) {
        await pb.collection('user_preferences').update(preferenceId, data, { $autoCancel: false });
      } else {
        const record = await pb.collection('user_preferences').create(data, { $autoCancel: false });
        setPreferenceId(record.id);
      }

      toast({
        title: 'Preferências salvas',
        description: 'Suas configurações foram atualizadas',
      });
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível salvar as preferências',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando preferências...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Preferências - Futebol Ao Vivo</title>
        <meta name="description" content="Configure suas preferências de notificações" />
      </Helmet>

      <div className="min-h-screen flex flex-col">
        <Header />

        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="text-3xl font-bold mb-8">Preferências</h1>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Notificações</CardTitle>
              <CardDescription>
                Receba alertas quando houver gols nos jogos que você segue
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <Label htmlFor="notifications" className="text-base">
                  Ativar notificações
                </Label>
                <Switch
                  id="notifications"
                  checked={notificationsEnabled}
                  onCheckedChange={setNotificationsEnabled}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Competições</CardTitle>
              <CardDescription>
                Selecione as competições que você deseja acompanhar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {availableCompetitions.map((competition) => (
                  <div key={competition} className="flex items-center space-x-3">
                    <Checkbox
                      id={competition}
                      checked={selectedCompetitions.includes(competition)}
                      onCheckedChange={() => handleCompetitionToggle(competition)}
                    />
                    <Label
                      htmlFor={competition}
                      className="text-base font-normal cursor-pointer"
                    >
                      {competition}
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full md:w-auto"
          >
            {saving ? 'Salvando...' : 'Salvar Preferências'}
          </Button>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default PreferencesPage;