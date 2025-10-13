

import React, { useState, useCallback, useEffect, useRef } from 'react';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import CreateAccountPage from './components/CreateAccountPage';
import ProfilePage from './components/ProfilePage';
import { ADMIN_PROFILES, MOCK_POSTS, MOCK_CHAT_HISTORY } from './constants';
import type { AdminProfile, Post, ChatMessage, EventLogEntry, Notification } from './types';

const LoadingScreen: React.FC = () => (
    <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="text-center">
            <h1 className="text-6xl font-bold text-cyan-400 tracking-wider font-orbitron animate-pulse">X-Tagram</h1>
            <p className="text-lg mt-2 text-gray-400">Sincronizando com o vazio...</p>
        </div>
    </div>
)

type AuthView = 'login' | 'createAccount';

const App: React.FC = () => {
  const [loggedInAdmin, setLoggedInAdmin] = useState<AdminProfile | null>(null);
  const loggedInAdminRef = useRef(loggedInAdmin);
  const [loading, setLoading] = useState(true);
  const [authView, setAuthView] = useState<AuthView>('login');
  
  const [profiles, setProfiles] = useState<AdminProfile[]>(ADMIN_PROFILES);
  const [posts, setPosts] = useState<Post[]>(MOCK_POSTS);
  const [chatHistory, setChatHistory] = useState<{ [key: string]: ChatMessage[] }>(MOCK_CHAT_HISTORY);
  const [eventLog, setEventLog] = useState<EventLogEntry[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  const [location, setLocation] = useState(window.location.pathname);

  // Efeito para simular o carregamento, já que não temos mais um backend
  useEffect(() => {
    const timer = setTimeout(() => {
        setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    loggedInAdminRef.current = loggedInAdmin;
  }, [loggedInAdmin]);
  
  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setLocation(path);
  }, []);

  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        const user = loggedInAdminRef.current?.userName || 'Sistema';

        let readableAction = `clicou em '${target.tagName.toLowerCase()}'`;
        const textContent = target.textContent?.trim().substring(0, 30);
        
        if (target.ariaLabel) {
            readableAction = `clicou em '${target.ariaLabel}'`;
        } else if (textContent) {
            readableAction = `clicou em '${target.tagName.toLowerCase()}: ${textContent}'`;
        } else if ('placeholder' in target && (target as HTMLInputElement).placeholder) {
             readableAction = `clicou no campo '${(target as HTMLInputElement).placeholder}'`;
        } else if (target.title) {
            readableAction = `clicou em '${target.title}'`;
        }
        
        const newLogEntry: EventLogEntry = {
            timestamp: new Date().toLocaleTimeString('pt-BR'),
            user: user,
            action: readableAction,
        };
        
        setEventLog(prevLog => [...prevLog, newLogEntry]);
    };
    
    const onPopState = () => setLocation(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', handleGlobalClick, true);

    return () => {
        document.removeEventListener('click', handleGlobalClick, true);
        window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const handleLogin = useCallback((username: string, password: string): boolean => {
    const admin = profiles.find(
      (p) => p.userName === username && p.password === password
    );
    if (admin) {
      setLoggedInAdmin(admin);
      navigate('/');
      return true;
    }
    return false;
  }, [profiles, navigate]);

  // FIX: The onCreateAccount function must be async to match the expected prop type in CreateAccountPage, which requires a Promise.
  const handleCreateAccount = useCallback(async (username: string, email: string, password: string, avatar: string): Promise<string | null> => {
    if (profiles.some(p => p.userName.toLowerCase() === username.toLowerCase())) {
      return 'Este nome de usuário já foi reivindicado por outra alma.';
    }
    const newAdmin: AdminProfile = {
      userName: username,
      contact: email,
      password: password,
      specialPower: 'Mero Mortal',
      avatar: avatar,
      isImmune: false,
    };
    setProfiles(prevProfiles => [...prevProfiles, newAdmin]);

    const newNotification: Notification = {
        id: `notif-${Date.now()}`,
        text: `Novo usuário '${username}' juntou-se ao sistema.`,
        timestamp: new Date().toLocaleString('pt-BR'),
        read: false,
    };
    setNotifications(prev => [newNotification, ...prev]);
    
    return null; // Indica sucesso
  }, [profiles]);
  
  // FIX: The onToggleImmunity function must be async to match the expected prop type in Dashboard, which requires a Promise.
  const handleToggleImmunity = useCallback(async (username: string) => {
    setProfiles(prevProfiles =>
      prevProfiles.map(p =>
        p.userName.toLowerCase() === username.toLowerCase() ? { ...p, isImmune: !p.isImmune } : p
      )
    );
  }, []);

  const handleLogout = useCallback(() => {
    setLoggedInAdmin(null);
    navigate('/');
  }, [navigate]);
  
  // FIX: The onResetDatabase function must be async to match the expected prop type in Dashboard, which requires a Promise.
  const handleResetDatabase = useCallback(async () => {
    setProfiles(ADMIN_PROFILES);
    setPosts(MOCK_POSTS);
    setChatHistory(MOCK_CHAT_HISTORY);
    setNotifications([]);
    setEventLog([]);
  }, []);

  const navigateToCreateAccount = () => setAuthView('createAccount');
  const navigateToLogin = () => setAuthView('login');

  const renderCurrentView = () => {
    if (loading) {
      return <LoadingScreen />;
    }

    if (!loggedInAdmin) {
      if (authView === 'createAccount') {
        return <CreateAccountPage onNavigateToLogin={navigateToLogin} onCreateAccount={handleCreateAccount} />;
      }
      return <LoginPage onLogin={handleLogin} onNavigateToCreateAccount={navigateToCreateAccount} />;
    }
    
    const profileMatch = location.match(/^\/profile\/([^/]+)$/);
    if (profileMatch) {
      const username = profileMatch[1];
      const profile = profiles.find(p => p.userName === username);
      if (profile) {
        return (
          <div className="flex-1 p-4 md:p-8 overflow-y-auto">
            <ProfilePage
              profile={profile}
              posts={posts}
              isOwnProfile={profile.userName === loggedInAdmin.userName}
              onNavigate={navigate}
            />
          </div>
        );
      } else {
        return (
          <div className="min-h-screen flex flex-col items-center justify-center text-center p-8">
            <h1 className="text-5xl font-bold text-red-500 font-orbitron">404 - Perfil não Encontrado</h1>
            <p className="text-gray-400 mt-2">Este usuário não existe ou foi apagado da realidade.</p>
            <button onClick={() => navigate('/')} className="mt-6 font-semibold text-cyan-400 hover:text-cyan-300 transition-colors">
                Retornar à sanidade
            </button>
          </div>
        );
      }
    }

    return (
      <Dashboard
        admin={loggedInAdmin}
        onLogout={handleLogout}
        profiles={profiles}
        onToggleImmunity={handleToggleImmunity}
        // FIX: State setters passed to child components are expected to be async functions returning a Promise to simulate API calls.
        setProfiles={async (updater) => setProfiles(updater)}
        posts={posts}
        setPosts={async (updater) => setPosts(updater)}
        chatHistory={chatHistory}
        setChatHistory={async (updater) => setChatHistory(updater)}
        eventLog={eventLog}
        notifications={notifications}
        setNotifications={async (updater) => setNotifications(updater)}
        onResetDatabase={handleResetDatabase}
        onNavigate={navigate}
      />
    );
  };

  return <div className="min-h-screen bg-gray-900">{renderCurrentView()}</div>;
};

export default App;
