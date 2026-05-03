import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Home, CheckSquare, MessageSquare, StickyNote, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'tasks', icon: CheckSquare, label: 'Tasks' },
    { id: 'notes', icon: StickyNote, label: 'Notes' },
    { id: 'chat', icon: MessageSquare, label: 'AI Coach' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md pb-safe">
      <div className="glass-panel flex justify-around items-center h-16 rounded-[2rem] shadow-2xl shadow-indigo-500/10 px-2">
        {tabs.map((tab) => (
          <button
            id={`nav-${tab.id}`}
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "flex flex-col items-center justify-center w-full h-full transition-all duration-300 relative",
              activeTab === tab.id ? "text-indigo-600 scale-110" : "text-slate-400 hover:text-indigo-400"
            )}
          >
            {activeTab === tab.id && (
              <motion.div 
                layoutId="nav-glow"
                className="absolute -inset-1 bg-indigo-500/10 blur-xl rounded-full"
              />
            )}
            <tab.icon className={cn("w-5 h-5 transition-transform", activeTab === tab.id && "fill-indigo-600/10")} />
            <span className={cn(
              "text-[9px] mt-1 font-bold uppercase tracking-widest transition-opacity",
              activeTab === tab.id ? "opacity-100" : "opacity-0 h-0"
            )}>
              {tab.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
