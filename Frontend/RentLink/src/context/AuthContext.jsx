import  { createContext, useContext, useEffect, useState } from 'react';
import baseApi from '../utils/baseApi';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

const saved = JSON.parse(localStorage.getItem('auth')) || {user:null,accessToken: null};


  const [auth, setAuth] = useState({
     user:  saved.user,
    accessToken:saved.accessToken ,
  });


  useEffect(() => {
   if(auth.user && auth.accessToken) 
                localStorage.setItem('auth', JSON.stringify(auth));
  }, [auth]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== 'auth') return;

      setAuth(event.newValue
        ? JSON.parse(event.newValue)
        : { user: null, accessToken: null });
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);


  //imported to login.jsx and register.jsx
  const loginOrRegister = ({ user, accessToken }) => {
    if(user && accessToken)
              setAuth({ user, accessToken });
  };


  

  const logout = async () => {
    localStorage.removeItem('auth');
    setAuth({ user: null, accessToken: null });

    try {
      await fetch(`${baseApi}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout request failed:', error);
    }
  };

  const refreshAccessToken = async () => {
    try {
      const res = await fetch(`${baseApi}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Refresh failed');

      const data = await res.json();
      setAuth((prev) => ({ ...prev, accessToken: data.accessToken }));
      return data.accessToken;
    } catch (err) {
        console.log(err);
        
      logout();
      return null;
    }
  };

  return (
    <AuthContext.Provider value={{ auth, loginOrRegister, logout, refreshAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
