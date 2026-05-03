import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Brain, LogIn } from 'lucide-react';
import { motion } from 'motion/react';

const Auth: React.FC = () => {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-indigo-600 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm"
      >
        <Card className="border-none shadow-2xl">
          <CardHeader className="text-center pb-8 pt-10">
            <div className="mx-auto w-16 h-16 bg-indigo-600 rounded-3xl flex items-center justify-center mb-6 shadow-lg rotate-3">
              <Brain className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold text-slate-900">LifeOS AI</CardTitle>
            <CardDescription className="text-slate-500 mt-2">
              Your intelligent daily productivity coach and mood companion.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-10">
            <Button 
              id="google-login-btn"
              onClick={login} 
              className="w-full h-12 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm transition-all text-base gap-3"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              Sign in with Google
            </Button>
            
            <div className="mt-8 pt-6 border-t border-slate-100">
              <div className="flex justify-between items-center px-4">
                <div className="text-center">
                  <p className="text-xs font-bold text-indigo-600">Smart</p>
                  <p className="text-[10px] text-slate-400">Planning</p>
                </div>
                <div className="w-px h-8 bg-slate-100" />
                <div className="text-center">
                  <p className="text-xs font-bold text-pink-500">Mood</p>
                  <p className="text-[10px] text-slate-400">Tracking</p>
                </div>
                <div className="w-px h-8 bg-slate-100" />
                <div className="text-center">
                  <p className="text-xs font-bold text-emerald-500">Real</p>
                  <p className="text-[10px] text-slate-400">Advice</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <p className="text-center text-indigo-100/60 text-[10px] mt-6 tracking-widest uppercase font-medium">
          Production Ready • Powered by Gemini AI
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
