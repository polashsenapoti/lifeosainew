import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../lib/firestore';
import { geminiService } from '../services/geminiService';
import { Task, MoodEntry, Note } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, Brain, Clock, PlusCircle, StickyNote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { admobService } from '../services/admobService';

const Home: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [unlockedDeepInsights, setUnlockedDeepInsights] = useState(false);

  useEffect(() => {
    admobService.prepareRewardVideoAd();
  }, []);

  useEffect(() => {
    if (profile) {
      const unsub = firestoreService.subscribeToTasks(profile.id, (fetchedTasks) => {
        setTasks(fetchedTasks);
      });
      
      firestoreService.getMoods(profile.id).then(fetchedMoods => {
        if (fetchedMoods) setMoods(fetchedMoods);
      });

      firestoreService.getNotes(profile.id).then(fetchedNotes => {
        if (fetchedNotes) setNotes(fetchedNotes as Note[]);
      });

      return () => unsub();
    }
  }, [profile]);

  useEffect(() => {
    if (tasks.length > 0 || moods.length > 0) {
      loadSuggestions();
    }
  }, [tasks.length, moods.length]);

  const loadSuggestions = async (deep = false) => {
    setLoadingSuggestions(true);
    const res = await geminiService.getSuggestions(tasks, moods);
    if (deep) {
      setSuggestions([...res, "✨ Bonus: Try focusing on deep work from 9-11am tomorrow for maximum clarity based on your patterns."]);
    } else {
      setSuggestions(res);
    }
    setLoadingSuggestions(false);
  };

  const handleUnlockDeepInsights = async () => {
    const reward = await admobService.showRewardVideoAd();
    if (reward) {
      setUnlockedDeepInsights(true);
      loadSuggestions(true);
      admobService.prepareRewardVideoAd(); // Prepare next one
    }
  };

  const toggleTask = async (task: Task) => {
    if (!profile) return;
    // Optimistic UI update
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));
    
    try {
      await firestoreService.updateTask(profile.id, task.id, { completed: !task.completed });
    } catch (error) {
      // Revert if failed
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: task.completed } : t));
      console.error("Failed to toggle task:", error);
    }
  };

  const todayTasks = tasks.filter(t => !t.completed);
  const completedTodayCount = tasks.filter(t => t.completed).length;

  return (
    <div className="space-y-6 pb-24">
      {/* Welcome Section */}
      <section className="px-4 pt-6">
        <h1 className="text-3xl font-bold text-slate-900 leading-tight">
          Good day, <br />
          <span className="text-indigo-600">{profile?.name}</span>
        </h1>
        <p className="text-slate-500 mt-1">{format(new Date(), 'EEEE, MMMM do')}</p>
      </section>

      {/* AI Suggestions */}
      <section className="px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="glass-card bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border-white/50 overflow-hidden relative group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Sparkles className="w-16 h-16 text-indigo-600" />
            </div>
            <CardHeader className="pb-2">
              <CardTitle className="text-indigo-900 flex items-center gap-2 text-base font-bold tracking-tight">
                <Brain className="w-4 h-4 text-indigo-600" />
                AI Observations
              </CardTitle>
              <CardDescription className="text-slate-600/70 text-xs">
                Your life assistant's daily insights
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {loadingSuggestions ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-4 bg-indigo-200/30 rounded w-full"></div>
                  <div className="h-4 bg-indigo-200/30 rounded w-5/6"></div>
                </div>
              ) : (
                <>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {suggestions.map((s, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ delay: 0.2 + i * 0.1 }}
                        className="flex items-start gap-3 bg-white/40 p-3 rounded-xl border border-white/60 shadow-sm"
                      >
                        <span className="text-indigo-600 font-bold mt-0.5">•</span>
                        <p className="text-sm text-slate-700 font-medium leading-relaxed">{s}</p>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {!unlockedDeepInsights && (
                    <Button 
                      variant="ghost" 
                      onClick={handleUnlockDeepInsights}
                      className="w-full bg-indigo-600/5 hover:bg-indigo-600/10 text-indigo-600 border border-indigo-200/50 rounded-xl text-xs font-bold py-2 flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-3 h-3" />
                      Unlock Personal Growth Tips (Watch Ad)
                    </Button>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </section>

      {/* Today's Tasks Summary */}
      <section className="px-4">
        <div className="flex items-end justify-between mb-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-800 tracking-tight">Focus of the Moment</h2>
            {completedTodayCount > 0 && (
              <p className="text-[11px] text-emerald-600 font-bold uppercase tracking-wider">{completedTodayCount} tasks achieved today ✨</p>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={() => onNavigate('tasks')} className="text-indigo-600 font-bold text-sm hover:bg-indigo-50/50">
            Expand
          </Button>
        </div>
        <div className="space-y-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {todayTasks.slice(0, 3).map((task, idx) => (
              <motion.div 
                layout
                key={task.id} 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
                className="flex items-center gap-4 glass-card p-4 rounded-2xl hover:translate-y-[-2px] transition-all cursor-pointer group"
                onClick={() => toggleTask(task)}
              >
                <div className="flex items-center">
                   <div className={cn(
                    "w-6 h-6 rounded-full border-2 border-slate-200 flex items-center justify-center transition-all duration-300 group-hover:border-indigo-400",
                    task.completed ? "bg-indigo-600 border-indigo-600" : "bg-white"
                   )}>
                    {task.completed && <div className="w-2 h-2 bg-white rounded-full" />}
                   </div>
                </div>
                <div className="flex-1">
                  <h3 className={cn("font-bold text-slate-800 text-sm line-clamp-1 group-hover:text-indigo-900 transition-colors", task.completed && "line-through text-slate-400")}>{task.title}</h3>
                  <div className="flex items-center gap-2 mt-1 opacity-60">
                    <Clock className="w-3 h-3" />
                    <span className="text-[10px] font-medium tracking-tight uppercase">Due {format(new Date(task.dueTime), 'h:mm a')}</span>
                  </div>
                </div>
                <Badge className={cn(
                  "capitalize shadow-none text-[10px] py-0 px-2",
                  task.priority === 'high' ? 'bg-rose-500/10 text-rose-600 hover:bg-rose-500/20' : 
                  task.priority === 'medium' ? 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20' : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20'
                )}>{task.priority}</Badge>
              </motion.div>
            ))}
          </AnimatePresence>
          {todayTasks.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200"
            >
              <p className="text-slate-400 text-sm">No pending tasks for today</p>
              <Button variant="link" onClick={() => onNavigate('tasks')} className="mt-2 text-indigo-600">
                <PlusCircle className="w-4 h-4 mr-2" />
                Add a task
              </Button>
            </motion.div>
          )}
        </div>
      </section>

      {/* Recent Notes */}
      <section className="px-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">Recent Notes</h2>
          <Button variant="ghost" size="sm" onClick={() => onNavigate('notes')} className="text-indigo-600 font-bold text-sm hover:bg-indigo-50/50">
            Expand
          </Button>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-6 no-scrollbar -mx-4 px-4">
          {notes.slice(0, 5).map((note, idx) => (
            <motion.div
              key={note.id}
              initial={{ opacity: 0, scale: 0.9, x: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ delay: 0.5 + idx * 0.1 }}
              whileHover={{ y: -6, scale: 1.02 }}
              onClick={() => onNavigate('notes')}
              className={cn(
                "min-w-[160px] max-w-[160px] p-5 rounded-3xl border border-white/40 shadow-lg shadow-black/5 transition-all cursor-pointer flex flex-col gap-3 backdrop-blur-sm",
                note.color || 'bg-white'
              )}
            >
              <h3 className="font-bold text-slate-800 text-sm line-clamp-1">{note.title}</h3>
              <p className="text-[11px] text-slate-500 line-clamp-3 leading-relaxed font-medium">
                {note.content}
              </p>
            </motion.div>
          ))}
          {notes.length === 0 && (
            <div className="w-full text-center py-8 glass-card rounded-2xl border-dashed border-slate-200/50">
              <p className="text-slate-400 text-xs font-medium tracking-wide uppercase">No notes captured yet</p>
            </div>
          )}
        </div>
      </section>

      {/* Mood Quick Action */}
      <section className="px-4 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="glass-card rounded-3xl border-white/60 overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardContent className="p-5 flex items-center justify-between relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-tr from-pink-100 to-indigo-50 rounded-2xl flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform duration-500">
                  {moods[0]?.mood === 'happy' ? '😊' : moods[0]?.mood === 'stressed' ? '😫' : moods[0]?.mood === 'tired' ? '😴' : '😐'}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 tracking-tight">Status of Mind</p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                    {moods[0] ? `Reflected on ${format(new Date(moods[0].date), 'MMMM d')}` : 'Not checked in yet'}
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold px-6 shadow-lg shadow-indigo-500/20"
                onClick={() => onNavigate('chat')}
              >
                Log Mood
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </section>
    </div>
  );
};

export default Home;
