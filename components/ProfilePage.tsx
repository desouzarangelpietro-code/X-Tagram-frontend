
import React, { useState } from 'react';
import type { AdminProfile, Post } from '../types';
import { ArrowLeftIcon } from './icons';

interface ProfilePageProps {
  profile: AdminProfile;
  posts: Post[];
  isOwnProfile: boolean;
  onNavigate: (path: string) => void;
}

const ProfilePage: React.FC<ProfilePageProps> = ({ profile, posts, isOwnProfile, onNavigate }) => {
  const [isFollowing, setIsFollowing] = useState(false);
  const userPosts = posts.filter(p => p.author === profile.userName);

  // Dados mockados, porque quem tem tempo para implementar um sistema de seguidores real?
  const followers = isFollowing ? 1338 : 1337;
  const following = 42;

  return (
    <div className="max-w-4xl mx-auto page-transition">
      <button onClick={() => onNavigate('/')} aria-label="Voltar para o Dashboard" className="flex items-center space-x-2 text-gray-400 hover:text-cyan-400 mb-6 transition-colors">
        <ArrowLeftIcon className="w-5 h-5" />
        <span>Voltar para o Dashboard</span>
      </button>

      <div className="bg-gray-800/50 border border-gray-700 rounded-2xl overflow-hidden">
        {/* Banner */}
        <div className="h-48 bg-cover bg-center" style={{ backgroundImage: `url(https://picsum.photos/seed/${profile.userName}-banner/1000/400)` }}></div>
        
        {/* Profile Info */}
        <div className="p-6">
          <div className="flex items-end -mt-24">
            <img src={profile.avatar} alt={profile.userName} className="w-32 h-32 rounded-full border-4 border-gray-800 neon-glow object-cover" />
            <div className="flex-grow flex justify-between items-center ml-6">
              <div>
                <h1 className="text-3xl font-bold text-white">{profile.userName}</h1>
                <p className="text-purple-400">{profile.specialPower}</p>
              </div>
              {!isOwnProfile && (
                <button 
                  onClick={() => setIsFollowing(!isFollowing)}
                  className={`font-bold py-2 px-6 rounded-lg transition-all transform hover:scale-105 ${
                    isFollowing 
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' 
                      : 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white'
                  }`}
                >
                  {isFollowing ? 'Seguindo' : 'Seguir'}
                </button>
              )}
            </div>
          </div>
          
          {/* Stats */}
          <div className="mt-6 flex space-x-8 text-center text-gray-300">
            <div>
              <p className="text-2xl font-bold text-white">{userPosts.length}</p>
              <p className="text-sm">Posts</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{followers}</p>
              <p className="text-sm">Seguidores</p>
            </div>
             <div>
              <p className="text-2xl font-bold text-white">{following}</p>
              <p className="text-sm">Seguindo</p>
            </div>
          </div>
        </div>
      </div>

      {/* Posts Grid */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">Hologramas Criados</h2>
        {userPosts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4">
            {userPosts.map(post => (
              <div key={post.id} className="aspect-square bg-gray-800 rounded-lg overflow-hidden group relative">
                {post.mediaType === 'image' && <img src={post.mediaUrl} alt={post.caption} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />}
                {post.mediaType === 'video' && <video src={post.mediaUrl} className="w-full h-full object-cover" />}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-4">
                  <p className="text-white text-center text-sm">{post.caption}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-gray-800/50 border border-gray-700 rounded-2xl">
            <p className="text-gray-400">{profile.userName} ainda não poluiu o feed com suas criações.</p>
            <p className="text-xs text-gray-600 mt-2">Um vazio existencial... ou apenas preguiça.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;

