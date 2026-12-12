import { onAuthStateChanged, type User } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, signInWithGoogle, signOutFirebase } from '../firebase';

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  loginWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  user: null,
  authReady: false,
  loginWithGoogle: signInWithGoogle,
  logout: signOutFirebase,
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        user,
        authReady,
        loginWithGoogle: signInWithGoogle,
        logout: signOutFirebase,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  return useContext(FirebaseAuthContext);
}
