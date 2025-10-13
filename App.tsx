
import React, { useState, useCallback, useEffect, useRef } from 'react';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import CreateAccountPage from './components/CreateAccountPage';
import ProfilePage from './components/ProfilePage';
import { ADMIN_PROFILES, MOCK_POSTS, MOCK_CHAT_HISTORY } from './constants';
import type { AdminProfile, Post, ChatMessage, EventLogEntry, Notification } from './types';
import * as api from './services/mockApi';

const LoadingScreen: React.FC = () => (
    <div className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="text-center">
            <h1 className="text-6xl font-bold text-cyan-400 tracking-wider font-orbitron animate-pulse">X-Tagram</h1>
            <p className="text-lg mt-2 text-gray-400">Sincronizando com o servidor...</p>
        </div>
    </div>
)

type AuthView = 'login' | 'createAccount';

const App: React.FC = () => {
  const [loggedInAdmin, setLoggedInAdmin] = useState<AdminProfile | null>(null);
  const loggedInAdminRef = useRef(loggedInAdmin);
  const [loading, setLoading] = useState(true);
  const [authView, setAuthView] = useState<AuthView>('login');
  
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [chatHistory, setChatHistory] = useState<{ [key: string]: ChatMessage[] }>({});
  const [eventLog, setEventLog] = useState<EventLogEntry[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  const [location, setLocation] = useState(window.location.pathname);

  // Efeito para buscar os dados iniciais do "servidor"
  useEffect(() => {
    const fetchData = async () => {
      try {
        const initialData = await api.getInitialData();
        setProfiles(initialData.profiles);
        setPosts(initialData.posts);
        setChatHistory(initialData.chatHistory);
        setEventLog(initialData.eventLog);
        setNotifications(initialData.notifications);
      } catch (error) {
        console.error("Falha ao buscar dados do servidor:", error);
        // Fallback para constantes em caso de erro na API
        setProfiles(ADMIN_PROFILES);
        setPosts(MOCK_POSTS);
        setChatHistory(MOCK_CHAT_HISTORY);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);
  
  // Setters que atualizam o estado local e o "servidor"
  const handleSetProfiles = useCallback(async (updater: React.SetStateAction<AdminProfile[]>) => {
    const newProfiles = typeof updater === 'function' ? updater(profiles) : updater;
    setProfiles(newProfiles);
    await api.updateProfiles(newProfiles);
  }, [profiles]);

  const handleSetPosts = useCallback(async (updater: React.SetStateAction<Post[]>) => {
    const newPosts = typeof updater === 'function' ? updater(posts) : updater;
    setPosts(newPosts);
    await api.updatePosts(newPosts);
  }, [posts]);

  const handleSetChatHistory = useCallback(async (updater: React.SetStateAction<{ [key: string]: ChatMessage[] }>) => {
    const newChatHistory = typeof updater === 'function' ? updater(chatHistory) : updater;
    setChatHistory(newChatHistory);
    await api.updateChatHistory(newChatHistory);
  }, [chatHistory]);

  const handleSetEventLog = useCallback(async (updater: React.SetStateAction<EventLogEntry[]>) => {
      const newLog = typeof updater === 'function' ? updater(eventLog) : updater;
      setEventLog(newLog);
      await api.updateEventLog(newLog);
  }, [eventLog]);

  const handleSetNotifications = useCallback(async (updater: React.SetStateAction<Notification[]>) => {
    const newNotifications = typeof updater === 'function' ? updater(notifications) : updater;
    setNotifications(newNotifications);
    await api.updateNotifications(newNotifications);
  }, [notifications]);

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
        
        handleSetEventLog(prevLog => [...prevLog, newLogEntry]);
    };
    
    const onPopState = () => setLocation(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', handleGlobalClick, true);

    return () => {
        document.removeEventListener('click', handleGlobalClick, true);
        window.removeEventListener('popstate', onPopState);
    };
  }, [handleSetEventLog]);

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
    await handleSetProfiles(prevProfiles => [...prevProfiles, newAdmin]);

    const newNotification: Notification = {
        id: `notif-${Date.now()}`,
        text: `Novo usuário '${username}' juntou-se ao sistema.`,
        timestamp: new Date().toLocaleString('pt-BR'),
        read: false,
    };
    await handleSetNotifications(prev => [newNotification, ...prev]);
    
    return null; // Indica sucesso
  }, [profiles, handleSetProfiles, handleSetNotifications]);
  
  const handleToggleImmunity = useCallback(async (username: string) => {
    await handleSetProfiles(prevProfiles =>
      prevProfiles.map(p =>
        p.userName.toLowerCase() === username.toLowerCase() ? { ...p, isImmune: !p.isImmune } : p
      )
    );
  }, [handleSetProfiles]);

  const handleLogout = useCallback(() => {
    setLoggedInAdmin(null);
    navigate('/');
  }, [navigate]);
  
  const handleResetDatabase = useCallback(async () => {
    const resetData = await api.resetDatabase();
    setProfiles(resetData.profiles);
    setPosts(resetData.posts);
    setChatHistory(resetData.chatHistory);
    setNotifications(resetData.notifications);
    setEventLog(resetData.eventLog);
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
        setProfiles={handleSetProfiles}
        posts={posts}
        setPosts={handleSetPosts}
        chatHistory={chatHistory}
        setChatHistory={handleSetChatHistory}
        eventLog={eventLog}
        notifications={notifications}
        setNotifications={handleSetNotifications}
        onResetDatabase={handleResetDatabase}
        onNavigate={navigate}
      />
    );
  };

  return <div className="min-h-screen bg-gray-900">{renderCurrentView()}</div>;
};

export default App;
