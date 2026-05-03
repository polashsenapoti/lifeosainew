import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../lib/firestore';
import { Note } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Trash2, Search, X, StickyNote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

const COLORS = [
  'bg-white',
  'bg-amber-50',
  'bg-rose-50',
  'bg-emerald-50',
  'bg-indigo-50',
  'bg-sky-50'
];

const Notes: React.FC = () => {
  const { profile } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);

  useEffect(() => {
    if (profile) {
      loadNotes();
    }
  }, [profile]);

  const loadNotes = async () => {
    if (!profile) return;
    const data = await firestoreService.getNotes(profile.id);
    if (data) setNotes(data as Note[]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !title || !content) return;

    if (editingNote) {
      await firestoreService.updateNote(profile.id, editingNote.id, {
        title,
        content,
        color: selectedColor
      });
    } else {
      await firestoreService.createNote(profile.id, {
        title,
        content,
        color: selectedColor,
        userId: profile.id
      });
    }

    resetForm();
    loadNotes();
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setSelectedColor(COLORS[0]);
    setIsAdding(false);
    setEditingNote(null);
  };

  const handleDelete = async (id: string) => {
    if (!profile) return;
    await firestoreService.deleteNote(profile.id, id);
    loadNotes();
  };

  const handleEdit = (note: Note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setSelectedColor(note.color || COLORS[0]);
    setIsAdding(true);
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(search.toLowerCase()) || 
    n.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="pb-32 pt-6 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Archives</h1>
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest leading-none">
            {notes.length} thoughts captured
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

      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
        <Input 
          placeholder="Search archives..." 
          className="pl-11 bg-white/50 backdrop-blur-sm border-white/60 rounded-2xl h-11 focus-visible:ring-indigo-500/20 shadow-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            className="overflow-hidden"
          >
            <Card className="glass-card border-indigo-200/50 shadow-2xl">
              <CardContent className="p-6 space-y-5">
                <div className="flex justify-between items-center">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">
                    {editingNote ? 'Refine Note' : 'New Capture'}
                  </h3>
                  <Button variant="ghost" size="icon" onClick={resetForm} className="h-8 w-8 rounded-full">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                <Input 
                  placeholder="Subject" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-2xl font-bold border-none p-0 focus-visible:ring-0 shadow-none h-auto placeholder:text-slate-200"
                />

                <Textarea 
                  placeholder="Pour your thoughts here..." 
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-[200px] border-none p-0 focus-visible:ring-0 shadow-none resize-none text-[15px] leading-relaxed placeholder:text-slate-200"
                />

                <div className="flex items-center gap-3 pt-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={cn(
                        "w-8 h-8 rounded-xl border border-white transition-all shadow-sm",
                        c,
                        selectedColor === c && "ring-2 ring-indigo-500 ring-offset-2 scale-110"
                      )}
                    />
                  ))}
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-slate-100/50">
                  <Button variant="ghost" onClick={resetForm} className="rounded-xl font-bold text-slate-400">Discard</Button>
                  <Button className="bg-indigo-600 hover:bg-indigo-700 px-10 rounded-xl font-bold shadow-lg shadow-indigo-500/20" onClick={handleSubmit}>
                    {editingNote ? 'Preserve' : 'Commit'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 gap-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {filteredNotes.map((note, idx) => (
            <motion.div
              layout
              key={note.id}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => handleEdit(note)}
              className={cn(
                "p-5 rounded-[2.5rem] border border-white/60 shadow-xl shadow-black/5 flex flex-col gap-3 cursor-pointer transition-all hover:translate-y-[-4px] hover:shadow-2xl backdrop-blur-md relative overflow-hidden group",
                note.color || 'bg-white/80'
              )}
            >
              <div className="flex-1 overflow-hidden relative z-10">
                <h3 className="font-bold text-slate-800 text-[15px] line-clamp-1 leading-none mb-2">{note.title}</h3>
                <p className="text-[12px] text-slate-500 line-clamp-5 leading-relaxed font-medium">
                  {note.content}
                </p>
              </div>
              <div className="flex items-center justify-between mt-2 pt-3 border-t border-black/5 relative z-10">
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">
                  {format(new Date(note.updatedAt), 'MMM d')}
                </span>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="h-8 w-8 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(note.id);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <StickyNote className="w-12 h-12" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredNotes.length === 0 && !isAdding && (
        <div className="text-center py-24 flex flex-col items-center gap-4">
          <div className="p-4 bg-indigo-50 rounded-full">
            <StickyNote className="w-12 h-12 text-indigo-200" />
          </div>
          <div>
            <p className="text-slate-400 font-medium font-sans">No notes found</p>
            <p className="text-xs text-slate-300 mt-1 uppercase tracking-widest font-mono">Capture your thoughts</p>
          </div>
          <Button variant="outline" className="mt-4 rounded-full border-indigo-100 text-indigo-600" onClick={() => setIsAdding(true)}>
            Create your first note
          </Button>
        </div>
      )}
    </div>
  );
};

export default Notes;
