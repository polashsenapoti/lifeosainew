import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../lib/firestore';
import { Task, Priority } from '../types';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Trash2, Calendar as CalendarIcon, Clock, Bell } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { admobService } from '../services/admobService';

const Tasks: React.FC = () => {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('pending');
  const [isAdding, setIsAdding] = useState(false);
  
  // New Task State
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('medium');
  const [newDate, setNewDate] = useState<Date>(new Date());
  const [newTime, setNewTime] = useState('12:00');
  const [alarmEnabled, setAlarmEnabled] = useState(false);
  const [alarmDateTime, setAlarmDateTime] = useState(format(new Date(), "yyyy-MM-dd'T'HH:mm"));

  useEffect(() => {
    if (profile) {
      admobService.prepareInterstitial();
      // Request notification permission on mount
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }

      const unsub = firestoreService.subscribeToTasks(profile.id, (fetched) => {
        setTasks(fetched);
      });
      return () => unsub();
    }
  }, [profile]);

  const addTask = async () => {
    if (!profile || !newTitle.trim()) return;
    
    const [hours, minutes] = newTime.split(':');
    const dueTime = new Date(newDate);
    dueTime.setHours(parseInt(hours), parseInt(minutes));

    try {
      await firestoreService.createTask(profile.id, {
        userId: profile.id,
        title: newTitle,
        priority: newPriority,
        completed: false,
        dueTime: dueTime.toISOString(),
        alarmEnabled,
        alarmTime: alarmEnabled ? new Date(alarmDateTime).toISOString() : null,
      });
      setNewTitle('');
      setIsAdding(false);
      setAlarmEnabled(false);
      // Chance to show ad after adding task
      if (Math.random() > 0.7) {
        admobService.showInterstitial();
        admobService.prepareInterstitial();
      }
    } catch (error) {
      console.error("Failed to add task:", error);
    }
  };

  const toggleTask = async (task: Task) => {
    if (!profile) return;
    // Optimistic UI update
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));
    
    try {
      await firestoreService.updateTask(profile.id, task.id, { completed: !task.completed });
      
      // Trigger Interstitial Ad when completing a task
      if (!task.completed) {
        admobService.showInterstitial();
        admobService.prepareInterstitial(); // Prepare next one
      }
    } catch (error) {
      // Revert if failed
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: task.completed } : t));
      console.error("Failed to toggle task:", error);
    }
  };

  const deleteTask = async (id: string) => {
    if (!profile) return;
    try {
      await firestoreService.deleteTask(profile.id, id);
    } catch (error) {
      console.error("Failed to delete task:", error);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const pendingCount = tasks.filter(t => !t.completed).length;
  const completedCount = tasks.filter(t => t.completed).length;

  return (
    <div className="pb-24 pt-6 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Daily Focus</h1>
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest leading-none">
            {pendingCount} goals remaining
          </p>
        </div>
        <Button 
          size="icon" 
          className="rounded-2xl bg-indigo-600 shadow-xl shadow-indigo-500/20 hover:scale-105 transition-transform" 
          onClick={() => setIsAdding(!isAdding)}
        >
          <Plus className={cn("transition-transform duration-300 w-5 h-5", isAdding && "rotate-45")} />
        </Button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            className="overflow-hidden"
          >
            <Card className="glass-card border-indigo-200/50 group transition-all duration-300 ring-4 ring-indigo-500/5">
              <CardContent className="p-5 space-y-5">
                <Input 
                  placeholder="What's your next goal?" 
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="border-none text-xl font-bold focus-visible:ring-0 p-0 shadow-none h-auto placeholder:text-slate-300 focus:placeholder:text-indigo-300/50"
                />
                
                <div className="flex flex-wrap gap-2 pt-1">
                  {(['low', 'medium', 'high'] as Priority[]).map((p) => (
                    <Badge
                      id={`priority-${p}`}
                      key={p}
                      variant="outline"
                      className={cn(
                        "cursor-pointer capitalize px-4 py-1 rounded-lg transition-all border-none font-bold text-[10px] tracking-wider",
                        newPriority === p 
                          ? (p === 'high' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 
                             p === 'medium' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 
                             'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20')
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      )}
                      onClick={() => setNewPriority(p)}
                    >
                      {p}
                    </Badge>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <Popover>
                    <PopoverTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 rounded-xl border-slate-200 bg-white/50")}>
                      <CalendarIcon className="w-3.5 h-3.5 mr-2 text-indigo-500" />
                      <span className="text-xs font-bold text-slate-600">{format(newDate, 'MMMM d')}</span>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 border-none shadow-2xl rounded-3xl overflow-hidden">
                      <Calendar mode="single" selected={newDate} onSelect={(d) => d && setNewDate(d)} className="bg-white" />
                    </PopoverContent>
                  </Popover>

                  <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 h-9 bg-white/50">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    <input 
                      type="time" 
                      value={newTime} 
                      onChange={(e) => setNewTime(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100/50 space-y-4">
                  <div className="flex items-center gap-3 group/alarm">
                    <Checkbox 
                      id="enable-alarm" 
                      checked={alarmEnabled}
                      onCheckedChange={(checked) => setAlarmEnabled(!!checked)}
                      className="w-5 h-5 rounded-lg border-slate-200 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
                    />
                    <label htmlFor="enable-alarm" className="text-xs font-bold text-slate-500 cursor-pointer group-hover/alarm:text-indigo-600 transition-colors tracking-tight">
                      Pulse Notifications (Reminder)
                    </label>
                  </div>

                  {alarmEnabled && (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-4 bg-indigo-50/50 p-3 rounded-2xl border border-indigo-100/50"
                    >
                      <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest whitespace-nowrap">Schedule Pulse</span>
                      <Input 
                        type="datetime-local" 
                        value={alarmDateTime}
                        onChange={(e) => setAlarmDateTime(e.target.value)}
                        className="h-8 text-[11px] font-bold bg-white border-none shadow-sm rounded-lg text-indigo-600"
                      />
                    </motion.div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)} className="rounded-xl font-bold text-slate-400">Cancel</Button>
                  <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 px-8 rounded-xl font-bold shadow-lg shadow-indigo-500/20" onClick={addTask}>Establish Goal</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Tabs value={filter} onValueChange={(v: any) => setFilter(v)} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-white/40 p-1 rounded-2xl border border-white/60 backdrop-blur-sm h-11">
          <TabsTrigger value="all" className="rounded-xl font-bold text-[11px] uppercase tracking-wider data-[state=active]:bg-white data-[state=active]:shadow-sm">All</TabsTrigger>
          <TabsTrigger value="pending" className="rounded-xl font-bold text-[11px] uppercase tracking-wider data-[state=active]:bg-white data-[state=active]:shadow-sm">In Motion</TabsTrigger>
          <TabsTrigger value="completed" className="rounded-xl font-bold text-[11px] uppercase tracking-wider data-[state=active]:bg-white data-[state=active]:shadow-sm">Achieved</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-4 min-h-[400px]">
        <AnimatePresence mode="popLayout" initial={false}>
          {filteredTasks.map((task, idx) => (
            <motion.div
              layout
              key={task.id}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ 
                opacity: 1, 
                scale: 1, 
                y: 0,
                backgroundColor: task.completed ? "rgba(255, 255, 255, 0.4)" : "rgba(255, 255, 255, 0.7)"
              }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ 
                type: "spring",
                stiffness: 400,
                damping: 30,
                mass: 0.8,
                delay: idx * 0.05
              }}
              className={cn(
                "flex items-center gap-4 p-5 rounded-3xl glass-card transition-all group relative overflow-hidden",
                task.completed && "grayscale-[0.8] opacity-70 border-dashed"
              )}
            >
              <div className="flex items-center h-5">
                <motion.div 
                  key={task.completed ? 'checked' : 'unchecked'}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  whileTap={{ scale: 0.6 }} 
                  whileHover={{ scale: 1.1 }}
                >
                  <Checkbox 
                    id={`task-${task.id}`}
                    checked={task.completed} 
                    onCheckedChange={() => toggleTask(task)}
                    className="w-6 h-6 rounded-xl border-2 border-slate-200 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600 transition-all duration-300"
                  />
                </motion.div>
              </div>
              <div className="flex-1 overflow-hidden" onClick={() => toggleTask(task)}>
                <motion.p 
                  animate={{ 
                    color: task.completed ? "#94a3b8" : "#1e293b",
                    x: task.completed ? 4 : 0
                  }}
                  className={cn(
                    "font-bold text-[15px] leading-tight transition-all cursor-pointer flex items-center gap-2",
                    task.completed && "line-through font-medium"
                  )}
                >
                  {task.title}
                  {task.alarmEnabled && !task.completed && (
                    <Bell className="w-3 h-3 text-indigo-500 animate-pulse" />
                  )}
                </motion.p>
                <div className="flex items-center gap-3 mt-1.5 opacity-60">
                  <Badge variant="ghost" className={cn(
                    "p-0 text-[10px] font-bold uppercase tracking-widest",
                    task.priority === 'high' ? 'text-rose-600' : task.priority === 'medium' ? 'text-amber-600' : 'text-emerald-600'
                  )}>
                    {task.priority}
                  </Badge>
                  <span className="w-1 h-1 bg-slate-300 rounded-full" />
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">
                    {format(new Date(task.dueTime), 'MMM d, h:mm a')}
                  </span>
                </div>
              </div>
              <Button size="icon" variant="ghost" className="text-slate-300 hover:text-rose-500 h-9 w-9 rounded-xl hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => deleteTask(task.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </motion.div>
          ))}
        </AnimatePresence>
        {filteredTasks.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 text-slate-400"
          >
            <p>No tasks found in {filter} tab</p>
            {filter !== 'all' && (
              <Button variant="link" size="sm" onClick={() => setFilter('all')} className="mt-2 text-indigo-600">
                View all tasks
              </Button>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Tasks;
