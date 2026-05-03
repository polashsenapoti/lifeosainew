import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../lib/firestore';
import { geminiService } from '../services/geminiService';
import { Task, MoodEntry, ChatMessage, MoodType, Note } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Send, Bot, User as UserIcon, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

const Chat: React.FC = () => {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoggingMood, setIsLoggingMood] = useState(false);

  useEffect(() => {
    if (profile) {
      firestoreService.getTasks(profile.id).then(t => t && setTasks(t as Task[]));
      firestoreService.getMoods(profile.id).then(m => m && setMoods(m as MoodEntry[]));
      firestoreService.getNotes(profile.id).then(n => n && setNotes(n as Note[]));
      
      // Fetch persistent chat history
      firestoreService.getChatHistory(profile.id).then(history => {
        if (history && history.length > 0) {
          const formattedHistory = history.map((msg: any) => ({
            role: msg.role,
            content: msg.content
          })) as ChatMessage[];
          setMessages(formattedHistory);
        } else {
          setMessages([
            { role: 'model', content: "Hello! I'm your LifeOS AI coach. How can I help you today? You can ask me to help plan your tasks, tell me how you're feeling, or view your personal notes." }
          ]);
        }
      });
    }
  }, [profile]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || !profile) return;

    const userMsg = input.trim();
    setInput('');
    const userMessage: ChatMessage = { role: 'user', content: userMsg };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // Persist user message
    await firestoreService.saveChatMessage(profile.id, userMessage);

    const response = await geminiService.getChatResponse(userMsg, messages, tasks, moods, notes);
    
    const botMessage: ChatMessage = { role: 'model', content: response };
    setMessages(prev => [...prev, botMessage]);
    setIsLoading(false);

    // Persist bot message
    await firestoreService.saveChatMessage(profile.id, botMessage);
  };

  const logMood = async (mood: MoodType) => {
    if (!profile) return;
    await firestoreService.addMood(profile.id, {
      userId: profile.id,
      mood,
      date: new Date().toISOString()
    });
    setMoods(prev => [{ id: 'temp', userId: profile.id, mood, date: new Date().toISOString(), createdAt: new Date().toISOString() }, ...prev]);
    setIsLoggingMood(false);
    
    setMessages(prev => [...prev, { 
      role: 'model', 
      content: `I've logged your mood as **${mood}**. ${
        mood === 'stressed' ? "I'll keep that in mind. Would you like some suggestions for relaxing activities?" : 
        mood === 'happy' ? "That's great! Let's channel that energy into your tasks." : "Thanks for sharing."
      }` 
    }]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <header className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold">AI Productivity Coach</h1>
            <p className="text-[10px] text-emerald-500 flex items-center gap-1 font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Always here to help
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setIsLoggingMood(true)} className="text-pink-600 bg-pink-50 hover:bg-pink-100">
          <Plus className="w-4 h-4 mr-1" /> Log Mood
        </Button>
      </header>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4 max-w-lg mx-auto">
          <AnimatePresence>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex items-start gap-3",
                  m.role === 'user' ? "flex-row-reverse" : ""
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center mt-1 shrink-0",
                  m.role === 'user' ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-600"
                )}>
                  {m.role === 'user' ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={cn(
                  "max-w-[80%] rounded-2xl p-3 text-sm shadow-sm",
                  m.role === 'user' ? "bg-indigo-600 text-white rounded-tr-none" : "bg-white border border-slate-100 text-slate-800 rounded-tl-none"
                )}>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-1 items-center">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 bg-white border-t border-slate-100 pb-20">
        <AnimatePresence>
          {isLoggingMood && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-36 left-4 right-4 z-50"
            >
              <Card className="shadow-xl bg-white border-indigo-100">
                <CardContent className="p-4 space-y-4 text-center">
                  <h3 className="font-semibold text-indigo-900">How are you feeling right now?</h3>
                  <div className="grid grid-cols-5 gap-2">
                    {(['happy', 'sad', 'stressed', 'energetic', 'tired'] as MoodType[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => logMood(m)}
                        className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-slate-50 transition-colors"
                      >
                        <span className="text-2xl">
                          {m === 'happy' ? '😊' : m === 'sad' ? '😢' : m === 'stressed' ? '😫' : m === 'energetic' ? '⚡' : '😴'}
                        </span>
                        <span className="text-[10px] capitalize font-medium">{m}</span>
                      </button>
                    ))}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setIsLoggingMood(false)} className="w-full text-slate-400">Cancel</Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-2 max-w-lg mx-auto relative z-10">
          <Input 
            placeholder="Type your message..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            className="rounded-full bg-slate-50 border-slate-100 focus-visible:ring-indigo-200"
          />
          <Button size="icon" onClick={sendMessage} disabled={isLoading || !input.trim()} className="rounded-full bg-indigo-600">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
