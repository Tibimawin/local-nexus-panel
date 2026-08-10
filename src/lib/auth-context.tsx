import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { getFirebase, isConfigured } from "./firebase";
import type { UserDoc } from "./types";

type AuthState = {
  ready: boolean;
  configured: boolean;
  user: User | null;
  profile: UserDoc | null;
  isAdmin: boolean;
  accessDenied: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [configured, setConfigured] = useState(false);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserDoc | null>(null);

  useEffect(() => {
    const ok = isConfigured();
    setConfigured(ok);
    if (!ok) {
      setReady(true);
      return;
    }
    const { auth, db } = getFirebase();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const snap = await getDoc(doc(db, "users", u.uid));
          setProfile(snap.exists() ? ({ id: snap.id, ...snap.data() } as UserDoc) : null);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setReady(true);
    });
    return unsub;
  }, []);

  const value = useMemo<AuthState>(() => {
    const isAdmin = profile?.role === "admin";
    return {
      ready,
      configured,
      user,
      profile,
      isAdmin,
      accessDenied: !!user && ready && !isAdmin,
      signIn: async (email, password) => {
        const { auth } = getFirebase();
        await signInWithEmailAndPassword(auth, email, password);
      },
      signOut: async () => {
        const { auth } = getFirebase();
        await fbSignOut(auth);
      },
    };
  }, [ready, configured, user, profile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
