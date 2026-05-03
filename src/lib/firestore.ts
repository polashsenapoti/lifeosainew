import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  onSnapshot 
} from 'firebase/firestore';
import { db, auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const firestoreService = {
  // --- Tasks ---
  async getTasks(userId: string) {
    const path = `users/${userId}/tasks`;
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  subscribeToTasks(userId: string, callback: (tasks: any[]) => void) {
    const path = `users/${userId}/tasks`;
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });
  },

  async createTask(userId: string, taskData: any) {
    const path = `users/${userId}/tasks`;
    try {
      const docRef = await addDoc(collection(db, path), {
        ...taskData,
        userId, // Redundant but good for validation
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateTask(userId: string, taskId: string, updates: any) {
    const path = `users/${userId}/tasks/${taskId}`;
    try {
      const docRef = doc(db, 'users', userId, 'tasks', taskId);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteTask(userId: string, taskId: string) {
    const path = `users/${userId}/tasks/${taskId}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- Moods ---
  async getMoods(userId: string) {
    const path = `users/${userId}/moods`;
    try {
      const q = query(collection(db, path), orderBy('date', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async addMood(userId: string, moodData: any) {
    const path = `users/${userId}/moods`;
    try {
      const docRef = await addDoc(collection(db, path), {
        ...moodData,
        userId,
        createdAt: new Date().toISOString(),
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // --- Chat History ---
  async getChatHistory(userId: string) {
    const path = `users/${userId}/chatHistory`;
    try {
      const q = query(collection(db, path), orderBy('timestamp', 'asc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveChatMessage(userId: string, message: { role: 'user' | 'model', content: string }) {
    const path = `users/${userId}/chatHistory`;
    try {
      await addDoc(collection(db, path), {
        ...message,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // --- Notes ---
  async getNotes(userId: string) {
    const path = `users/${userId}/notes`;
    try {
      const q = query(collection(db, path), orderBy('updatedAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async createNote(userId: string, noteData: any) {
    const path = `users/${userId}/notes`;
    try {
      const docRef = await addDoc(collection(db, path), {
        ...noteData,
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateNote(userId: string, noteId: string, updates: any) {
    const path = `users/${userId}/notes/${noteId}`;
    try {
      const docRef = doc(db, 'users', userId, 'notes', noteId);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteNote(userId: string, noteId: string) {
    const path = `users/${userId}/notes/${noteId}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'notes', noteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
  
  // --- Profile ---
  async getUserProfile(userId: string) {
    const path = `users/${userId}`;
    try {
      const snapshot = await getDoc(doc(db, 'users', userId));
      return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async createUserProfile(userId: string, profile: any) {
    const path = `users/${userId}`;
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'users', userId), {
        ...profile,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateProfile(userId: string, updates: any) {
    const path = `users/${userId}`;
    try {
      const docRef = doc(db, 'users', userId);
      await updateDoc(docRef, {
        ...updates,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
};
