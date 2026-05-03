import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../lib/firestore';
import { MoodEntry } from '../types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { LogOut, Settings, Award, History, TrendingUp, User, Sparkles, Edit2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { format, subDays, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';

const Profile: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const [moodHistory, setMoodHistory] = useState<MoodEntry[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAdMobId, setEditAdMobId] = useState('');

  useEffect(() => {
    if (profile) {
      firestoreService.getMoods(profile.id).then(m => m && setMoodHistory(m as MoodEntry[]));
      setEditName(profile.name || '');
      setEditBio(profile.bio || '');
      setEditAdMobId(profile.adMobAppId || '');
    }
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;
    try {
      await firestoreService.updateProfile(profile.id, {
        name: editName,
        bio: editBio,
        adMobAppId: editAdMobId
      });
      setIsEditing(false);
    } catch (e) {
      console.error(e);
    }
  };

  // Prepare chart data for last 7 days
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dayMoods = moodHistory.filter(m => isSameDay(new Date(m.date), date));
    
    // Simple mood scoring
    const scoreMap = { happy: 5, energetic: 4, tired: 3, stressed: 2, sad: 1 };
    const avgScore = dayMoods.length > 0 
      ? dayMoods.reduce((acc, current) => acc + scoreMap[current.mood], 0) / dayMoods.length 
      : 0;

    return {
      name: format(date, 'MMM d'),
      score: avgScore,
      disp: format(date, 'EEE')
    };
  });

  return (
    <div className="pb-24 pt-6 px-4 space-y-6">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Identity</h1>
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn("text-slate-500 rounded-xl", isEditing && "text-indigo-600 bg-indigo-50")}
          onClick={() => setIsEditing(!isEditing)}
        >
          <Settings className="w-5 h-5" />
        </Button>
      </div>

      {isEditing ? (
        <Card className="glass-card rounded-[2rem] border-white/60 overflow-hidden">
          <CardContent className="p-6 space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Display Name</label>
              <Input 
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="bg-white/50 border-white/60 rounded-xl font-bold h-11"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Personal Bio</label>
              <Textarea 
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="bg-white/50 border-white/60 rounded-xl min-h-[100px] resize-none text-sm font-medium"
                placeholder="Share a bit about your philosophy..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">AdMob App ID</label>
              <Input 
                value={editAdMobId}
                onChange={(e) => setEditAdMobId(e.target.value)}
                placeholder="ca-app-pub-..."
                className="bg-white/50 border-white/60 rounded-xl font-mono text-xs h-11"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="ghost" className="flex-1 rounded-xl h-11 font-bold text-slate-400" onClick={() => setIsEditing(false)}>Cancel</Button>
              <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl h-11 font-bold shadow-lg shadow-indigo-500/20" onClick={handleSave}>Preserve Changes</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="glass-card rounded-[2.5rem] border-white/60 overflow-hidden group">
            <CardContent className="p-6">
              <div className="flex items-center gap-5">
                <Avatar className="w-20 h-20 border-4 border-white shadow-2xl shadow-indigo-500/10 rounded-3xl">
                  <AvatarImage src={user?.photoURL || ''} />
                  <AvatarFallback className="bg-indigo-600 text-white text-2xl font-bold rounded-3xl">
                    {profile?.name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-slate-800 tracking-tight">{profile?.name}</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">{profile?.email}</p>
                </div>
              </div>
              {profile?.bio && (
                <div className="mt-6 p-4 bg-indigo-50/30 rounded-2xl border border-indigo-100/50">
                  <p className="text-sm text-slate-600 font-medium leading-relaxed italic">"{profile.bio}"</p>
                </div>
              )}
              
              <div className="mt-6 pt-6 border-t border-slate-100/50">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Developer Assets</h3>
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                </div>
                <div className="flex items-center justify-between p-4 bg-white/40 rounded-2xl border border-white/60 group-hover:bg-white/60 transition-colors">
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">AdMob App ID</p>
                    <p className="text-xs font-mono text-indigo-600 mt-1 truncate max-w-[200px]">
                      {profile?.adMobAppId || 'Not configured'}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => setIsEditing(true)}>
                    <Edit2 className="w-3 h-3 text-slate-400" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <section>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Mood Analytics</h2>
        </div>
        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-indigo-600 text-white pb-6 pt-6">
            <CardTitle className="text-sm font-medium opacity-80">Last 7 Days Mood Trend</CardTitle>
            <div className="text-2xl font-bold mt-1">Leveling Up</div>
          </CardHeader>
          <CardContent className="h-48 pt-4 -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="disp" hide />
                <YAxis hide domain={[0, 5]} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-2 rounded-lg shadow-lg border border-slate-100 text-xs font-bold">
                          {payload[0].payload.name}: {payload[0].value?.toString()}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="score" stroke="#4f46e5" fillOpacity={1} fill="url(#colorScore)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-2 gap-4">
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center">
            <Award className="w-6 h-6 text-amber-500 mb-2" />
            <p className="text-xs text-slate-400">Streak</p>
            <p className="font-bold text-lg">5 Days</p>
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex flex-col items-center text-center">
            <History className="w-6 h-6 text-indigo-500 mb-2" />
            <p className="text-xs text-slate-400">Productive</p>
            <p className="font-bold text-lg">82%</p>
          </CardContent>
        </Card>
      </section>

      <Button variant="destructive" className="w-full rounded-xl gap-2 h-12" onClick={logout}>
        <LogOut className="w-4 h-4" />
        Log Out
      </Button>
    </div>
  );
};

export default Profile;
