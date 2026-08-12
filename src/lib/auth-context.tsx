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
  setPersistence,
  browserLocalPersistence,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { getFirebase, setRuntimeConfig } from "./firebase";
import { getFirebaseConfig } from "./firebase-config.functions";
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
  const [minLoadingComplete, setMinLoadingComplete] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinLoadingComplete(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let unsubAuth: (() => void) | undefined;
    let unsubProfile: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      let ok = false;
      try {
        const result = await getFirebaseConfig();
        if (result.configured && result.config) {
          setRuntimeConfig(result.config);
          ok = true;
        }
      } catch {
        ok = false;
      }
      if (cancelled) return;
      setConfigured(ok);
      if (!ok) {
        setReady(true);
        return;
      }

      const { auth, db } = getFirebase();
      // Omit setPersistence as it often triggers IndexDB errors in restricted environments
      // await setPersistence(auth, browserLocalPersistence).catch(() => undefined);
      unsubAuth = onAuthStateChanged(auth, (u) => {
        setUser(u);
        unsubProfile?.();
        unsubProfile = undefined;
        if (u) {
          // Perfil ao vivo: mudanças de role refletem sem recarregar.
          unsubProfile = onSnapshot(
            doc(db, "users", u.uid),
            (snap) => {
              setProfile(snap.exists() ? ({ id: snap.id, ...snap.data() } as UserDoc) : null);
              setReady(true);
            },
            () => {
              setProfile(null);
              setReady(true);
            },
          );
        } else {
          setProfile(null);
          setReady(true);
        }
      });
    })();

    return () => {
      cancelled = true;
      unsubAuth?.();
      unsubProfile?.();
    };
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

  if (!ready || !minLoadingComplete) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-background z-50 animate-in fade-in duration-500">
        <div className="relative flex flex-col items-center gap-6">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
            <img 
              src="/logo.png" 
              alt="AchouJá Logo" 
              className="h-24 w-auto relative z-10 animate-in zoom-in-50 duration-700"
            />
          </div>
          <div className="flex flex-col items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground tracking-tight">AchouJá</h1>
            <div className="flex gap-1.5">
              <div className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
              <div className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
              <div className="h-2 w-2 rounded-full bg-primary animate-bounce" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
