import React, { useState, useCallback, useEffect, useRef } from 'react';
import PostCard from './components/PostCard';
import PostForm from './components/PostForm';
import LoginScreen from './components/LoginScreen';
import LiveChatModal from './components/LiveChatModal';
import ProfileModal from './components/ProfileModal';
import type { Post, ReactionType, User, Comment } from './types';
import { PlusIcon, SparklesIcon, UserCircleIcon, LogoutIcon, SunIcon, MoonIcon } from './components/IconComponents';
import { generateImageForPost } from './services/geminiService';
import { fetchMockPosts, startAICommenting } from './mockData';
import LoadingSpinner from './components/LoadingSpinner';

type Theme = 'light' | 'dark';

const App: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [liveChatPost, setLiveChatPost] = useState<Post | null>(null);
  const [theme, setTheme] = useState<Theme>('light');
  const [showProfileModal, setShowProfileModal] = useState(false);

  // State for infinite scrolling
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  // Use a ref to hold posts for the interval to get the latest state without re-creating the interval
  const postsRef = useRef(posts);
  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);


  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('classroom-connect-user');
      if (storedUser) {
        setCurrentUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
      localStorage.removeItem('classroom-connect-user');
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const loadMorePosts = useCallback(async () => {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    const { posts: newPosts, hasMore: newHasMore } = await fetchMockPosts(page);
    setPosts(prevPosts => [...prevPosts, ...newPosts]);
    setHasMore(newHasMore);
    setPage(prevPage => prevPage + 1);
    setIsLoading(false);
  }, [page, isLoading, hasMore]);
  
  // Effect for initial data load
  useEffect(() => {
    if (currentUser && posts.length === 0) {
      loadMorePosts();
    }
  }, [currentUser, posts.length, loadMorePosts]);

  // Effect for scroll listener
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop < document.documentElement.offsetHeight - 300 || isLoading) {
        return;
      }
      loadMorePosts();
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoading, loadMorePosts]);

  const handleLogin = (user: User) => {
    localStorage.setItem('classroom-connect-user', JSON.stringify(user));
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('classroom-connect-user');
    setCurrentUser(null);
    setPosts([]);
    setPage(1);
    setHasMore(true);
  };

  const handleUpdateUser = (updatedUser: User) => {
    localStorage.setItem('classroom-connect-user', JSON.stringify(updatedUser));
    setCurrentUser(updatedUser);
    setShowProfileModal(false);
  };

  const handleReaction = useCallback((postId: string, reaction: ReactionType) => {
    setPosts(prevPosts =>
      prevPosts.map(post => {
        if (post.id === postId) {
          const newReactions = { ...post.reactions };
          newReactions[reaction] = (newReactions[reaction] || 0) + 1;
          return { ...post, reactions: newReactions };
        }
        return post;
      })
    );
  }, []);

  const handleNewComment = useCallback((postId: string, commentText: string) => {
    if (!currentUser) return;

    const newComment: Comment = {
      author: currentUser,
      text: commentText,
      timestamp: 'Just now',
    };

    setPosts(prevPosts =>
      prevPosts.map(post => {
        if (post.id === postId) {
          return { ...post, comments: [...post.comments, newComment] };
        }
        return post;
      })
    );
  }, [currentUser]);
  
  const handleNewAIComment = useCallback((postId: string, comment: Comment) => {
    setPosts(prevPosts =>
        prevPosts.map(post => {
            if (post.id === postId) {
                // Update timestamp of previous "Just now" comments for realism
                const updatedComments = post.comments.map(c => 
                    c.timestamp === 'Just now' ? { ...c, timestamp: '1m ago' } : c
                );
                return { ...post, comments: [...updatedComments, comment] };
            }
            return post;
        })
    );
  }, []);

  // Effect for AI commenting
  useEffect(() => {
    if (!currentUser) return;

    // The function needs access to the current list of posts
    const getPosts = () => postsRef.current;
    
    // Start the AI commenting and get the cleanup function
    const stopAICommenting = startAICommenting(getPosts, handleNewAIComment);

    // Return the cleanup function to be called on component unmount or user logout
    return () => {
        stopAICommenting();
    };
  }, [currentUser, handleNewAIComment]);

  const handleCreatePost = async (postData: Omit<Post, 'id' | 'timestamp' | 'reactions' | 'comments'> & { shouldGenerateImage?: boolean }) => {
    let finalImageUrl = (postData as any).imageUrl;
    
    if ((postData as any).shouldGenerateImage) {
        const generatedUrl = await generateImageForPost(postData.content);
        if (generatedUrl) {
            finalImageUrl = generatedUrl;
        }
    }
    
    const newPost: Post = {
      id: new Date().toISOString(),
      ...postData,
      imageUrl: finalImageUrl,
      timestamp: 'Just now',
      reactions: {},
      comments: [],
    };
    setPosts(prevPosts => [newPost, ...prevPosts]);
    setShowForm(false);
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }
  
  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-800 dark:text-gray-200">
      <header className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-10 border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <SparklesIcon className="h-8 w-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Classroom Connect</h1>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={toggleTheme} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
              {theme === 'light' ? <MoonIcon className="h-6 w-6" /> : <SunIcon className="h-6 w-6" />}
            </button>
            <button onClick={() => setShowProfileModal(true)} className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200" aria-label="Edit profile">
              {currentUser.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="Your avatar" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <UserCircleIcon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
              )}
              <div className="text-sm text-left">
                <div className="font-medium text-gray-800 dark:text-gray-200">{currentUser.name}</div>
                <div className="text-gray-500 dark:text-gray-400">{currentUser.role}</div>
              </div>
            </button>
            <button onClick={handleLogout} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Logout">
              <LogoutIcon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center">
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onReaction={handleReaction}
              onNewComment={handleNewComment}
              onStartLiveDiscussion={setLiveChatPost}
            />
          ))}
        </div>
        {isLoading && (
          <div className="text-center py-8">
            <LoadingSpinner size="lg" />
          </div>
        )}
        {!isLoading && !hasMore && posts.length > 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">You've reached the end!</p>
          </div>
        )}
      </main>

      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-8 right-8 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900 transition-transform hover:scale-110"
        aria-label="Create new post"
      >
        <PlusIcon className="h-8 w-8" />
      </button>

      {showForm && currentUser && (
        <PostForm
          onSubmit={handleCreatePost}
          onClose={() => setShowForm(false)}
          currentUser={currentUser}
        />
      )}

      {liveChatPost && currentUser && (
        <LiveChatModal post={liveChatPost} currentUser={currentUser} onClose={() => setLiveChatPost(null)} />
      )}

      {showProfileModal && currentUser && (
        <ProfileModal 
          currentUser={currentUser} 
          onSave={handleUpdateUser} 
          onClose={() => setShowProfileModal(false)} 
        />
      )}
    </div>
  );
};

export default App;