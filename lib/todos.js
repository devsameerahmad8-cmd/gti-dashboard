// Todo list — backed by the Firestore `todos` collection when Firebase is
// configured (rules: only signed-in users can read/write todos), with
// browser localStorage as a fallback when the env vars are not set.
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, firebaseConfigured, ensureAuth } from './firebase';

const KEY = 'gti-dashboard-todos-v1';

function loadLocalTodos() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

function saveLocalTodos(list) {
  if (typeof window !== 'undefined') window.localStorage.setItem(KEY, JSON.stringify(list));
}

function sortTodos(list) {
  return [...list].sort((a, b) => {
    if (!!a.done !== !!b.done) return a.done ? 1 : -1;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

export async function loadTodos() {
  if (!firebaseConfigured) return sortTodos(loadLocalTodos());
  await ensureAuth();
  const snap = await getDocs(collection(db, 'todos'));
  return sortTodos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
}

export async function addTodo({ title, dueDate }) {
  const clean = String(title || '').trim();
  if (!clean) return null;
  const todo = {
    title: clean,
    dueDate: dueDate || '',
    done: false,
    createdAt: new Date().toISOString(),
  };
  if (!firebaseConfigured) {
    const item = { ...todo, id: 'todo-' + Date.now().toString(36) };
    saveLocalTodos([item, ...loadLocalTodos()]);
    return item;
  }
  await ensureAuth();
  const id = 'todo-' + Date.now().toString(36);
  await setDoc(doc(db, 'todos', id), todo);
  return { ...todo, id };
}

export async function toggleTodo(id, done) {
  if (!firebaseConfigured) {
    const list = loadLocalTodos().map((t) => (t.id === id ? { ...t, done } : t));
    saveLocalTodos(list);
    return sortTodos(list);
  }
  await ensureAuth();
  await updateDoc(doc(db, 'todos', id), { done });
  return loadTodos();
}

export async function deleteTodo(id) {
  if (!firebaseConfigured) {
    saveLocalTodos(loadLocalTodos().filter((t) => t.id !== id));
    return;
  }
  await ensureAuth();
  await deleteDoc(doc(db, 'todos', id));
}
