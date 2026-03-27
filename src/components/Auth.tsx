import { useState, useEffect } from 'react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, onAuthStateChanged, signOut, type User } from 'firebase/auth';

interface AuthProps {
  onUserChange: (user: User | null) => void;
}

export function Auth({ onUserChange }: AuthProps) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      onUserChange(currentUser);
      console.log('Користувач:', currentUser ? currentUser.displayName : 'вийшов');
    });

    return () => unsubscribe();
  }, [onUserChange]); // залежність від пропса

 const handleLogin = async () => {
  console.log('Login button clicked');
  try {
    console.log('Open popup...');
    const result = await signInWithPopup(auth, googleProvider);
    console.log('Login successful:', result.user.displayName, result.user.uid);
  } catch (error: unknown) {
  console.error('Error logging in:', error);
  // Для показу повідомлення можна зробити так:
  let message = 'Unknown error';
  if (error instanceof Error) {
    message = error.message;
  }
  alert('Error: ' + message);
}
};

  const handleLogout = async () => {
    try {
      await signOut(auth);
      console.log('Logout successful');
    } catch (error: unknown) {
  console.error('Error logging out:', error);
}
  };

  return (
    <div className="flex justify-end items-center gap-4 mb-6">
      {user ? (
        <>
          <span className="text-gray-700 font-medium">
            {user.displayName || user.email}
          </span>
          <button
            onClick={handleLogout}
            className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm"
          >
            Exit
          </button>
        </>
      ) : (
        <button
          onClick={handleLogin}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md font-medium"
        >
          Login with Google
        </button>
      )}
    </div>
  );
}