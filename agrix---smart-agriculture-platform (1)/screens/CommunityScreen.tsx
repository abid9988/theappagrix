

import React from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { useI18n } from '../hooks/useI18n';
import { ArrowLeftIcon } from '../components/icons';

const mockPosts = [
    {
        id: 1,
        user: 'Jane Doe',
        avatar: 'https://picsum.photos/id/237/200/200',
        time: '2h ago',
        text: 'My monstera is thriving! So happy with the progress. Any tips for encouraging more fenestrations?',
        image: 'https://picsum.photos/id/102/800/600',
        likes: 24,
        comments: 5,
    },
    {
        id: 2,
        user: 'John Farmer',
        avatar: 'https://i.pravatar.cc/150?u=johnfarmer',
        time: '5h ago',
        text: 'Harvested my first tomatoes today! They are delicious. AGRIX sensors helped a lot with watering schedules.',
        image: 'https://picsum.photos/id/188/800/600',
        likes: 52,
        comments: 12,
    },
     {
        id: 3,
        user: 'Alex Green',
        avatar: 'https://i.pravatar.cc/150?u=alexgreen',
        time: '1d ago',
        text: 'Help! What are these yellow spots on my basil leaves? I used the diagnose feature and it suggested a nutrient deficiency.',
        image: 'https://picsum.photos/id/106/800/600',
        likes: 10,
        comments: 8,
    },
];

const CommunityScreen: React.FC = () => {
    const { navigate } = useAppContext();
    const { t } = useI18n();

    return (
        <div className="bg-agrix-gray-100 dark:bg-agrix-gray-900 min-h-screen">
            <header className="bg-white/80 dark:bg-agrix-gray-800/80 backdrop-blur-sm p-4 flex items-center gap-4 sticky top-0 z-10">
                <button onClick={() => navigate('dashboard')} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-agrix-gray-700">
                    <ArrowLeftIcon className="w-6 h-6 text-agrix-gray-800 dark:text-white" />
                </button>
                <h1 className="text-xl font-bold text-agrix-gray-900 dark:text-white">{t('community.title')}</h1>
            </header>

            <div className="p-6 max-w-2xl mx-auto space-y-6">
                {mockPosts.map(post => (
                    <div key={post.id} className="bg-white dark:bg-agrix-gray-800 rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-4 flex items-center gap-3">
                            <img src={post.avatar} alt={post.user} className="w-12 h-12 rounded-full object-cover" />
                            <div>
                                <p className="font-semibold text-agrix-gray-800 dark:text-agrix-gray-200">{post.user}</p>
                                <p className="text-xs text-agrix-gray-500 dark:text-agrix-gray-400">{post.time}</p>
                            </div>
                        </div>
                        <p className="px-4 pb-3 text-agrix-gray-700 dark:text-agrix-gray-300">{post.text}</p>
                        {post.image && <img src={post.image} alt="Post" className="w-full h-auto" />}
                        <div className="p-4 flex items-center justify-end gap-6 text-agrix-gray-500 dark:text-agrix-gray-400">
                            <button className="flex items-center gap-2 hover:text-red-500 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                                <span className="text-sm font-semibold">{post.likes}</span>
                            </button>
                            <button className="flex items-center gap-2 hover:text-agrix-blue transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.083-3.083A7.002 7.002 0 012 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM4.75 12.375a.75.75 0 001.5 0v-2.75a.75.75 0 00-1.5 0v2.75zM8.25 10.875a.75.75 0 01.75-.75h2a.75.75 0 010 1.5h-2a.75.75 0 01-.75-.75z" clipRule="evenodd" /></svg>
                                <span className="text-sm font-semibold">{post.comments}</span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CommunityScreen;