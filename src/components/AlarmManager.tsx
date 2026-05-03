import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../lib/firestore';
import { Task } from '../types';
import { toast } from 'sonner';

/**
 * Background manager for task alarms and notifications.
 * It checks for due alarms every minute and triggers a notification.
 */
const AlarmManager: React.FC = () => {
  const { profile } = useAuth();
  const tasksRef = useRef<Task[]>([]);
  const triggeredAlarmsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!profile) return;

    const unsub = firestoreService.subscribeToTasks(profile.id, (fetched) => {
      tasksRef.current = fetched as Task[];
    });

    const interval = setInterval(() => {
      checkAlarms();
    }, 30000); // Check every 30 seconds for better accuracy

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [profile]);

  const checkAlarms = () => {
    const now = new Date();
    const currentTasks = tasksRef.current;

    currentTasks.forEach(task => {
      if (
        task.alarmEnabled && 
        task.alarmTime && 
        !task.completed && 
        !triggeredAlarmsRef.current.has(task.id)
      ) {
        const alarmTime = new Date(task.alarmTime);
        
        // If the alarm time has passed within the last hour (to avoid old alarms)
        const timeDiff = now.getTime() - alarmTime.getTime();
        
        if (timeDiff >= 0 && timeDiff < 3600000) {
          triggerAlarm(task);
        }
      }
    });
  };

  const triggerAlarm = (task: Task) => {
    triggeredAlarmsRef.current.add(task.id);

    // 0. Soft Chime Sound
    const playSoftChime = () => {
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime); // A5
        oscillator.frequency.exponentialRampToValueAtTime(440, audioContext.currentTime + 1); // A4

        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.1);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 1.2);
      } catch (e) {
        console.error("Audio playback failed", e);
      }
    };

    playSoftChime();

    // 1. Browser Notification
    if (Notification.permission === 'granted') {
      new Notification('⏰ Task Reminder', {
        body: `Time to complete: ${task.title}`,
        icon: '/favicon.ico'
      });
    }

    // 2. In-app Toast as fallback/extra visibility
    toast(`⏰ Task reminder: ${task.title}`, {
      description: 'You set an alarm for this task.',
      action: {
        label: 'Done',
        onClick: () => {
          if (profile) {
            firestoreService.updateTask(profile.id, task.id, { completed: true });
          }
        },
      },
    });

    // Speak the reminder if supported (optional polish)
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(`Reminder: ${task.title}`);
      window.speechSynthesis.speak(utterance);
    }
  };

  return null; // This is a logic-only component
};

export default AlarmManager;
