export interface UserProfile {
  id: string;
  name: string;
  email: string;
  bio?: string;
  adMobAppId?: string;
  createdAt: string;
}

export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  completed: boolean;
  dueTime: string;
  alarmTime?: string;
  alarmEnabled?: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export type MoodType = "happy" | "sad" | "stressed" | "energetic" | "tired";

export interface MoodEntry {
  id: string;
  mood: MoodType;
  note?: string;
  date: string;
  userId: string;
  createdAt: string;
}

export interface ChatMessage {
  role: "user" | "model";
  content: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  color?: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}
