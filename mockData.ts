import { Post, Role, User, Comment } from './types';
import { generateAIComment } from './services/geminiService';

// Define AI users
export const aiUsers: User[] = [
  {
    name: 'Insightful AI',
    role: Role.Student,
    location: 'The Cloud',
    avatarUrl: 'https://i.pravatar.cc/150?u=ai1',
    isAI: true,
  },
  {
    name: 'Supportive AI',
    role: Role.Teacher,
    location: 'The Cloud',
    avatarUrl: 'https://i.pravatar.cc/150?u=ai2',
    isAI: true,
  },
  {
    name: 'Creative Spark AI',
    role: Role.Student,
    location: 'The Cloud',
    avatarUrl: 'https://i.pravatar.cc/150?u=ai3',
    isAI: true,
  },
];


const sampleUsers: Omit<User, 'role'>[] = [
  { name: 'Chloe Kim', location: 'Seoul, South Korea', avatarUrl: 'https://i.pravatar.cc/150?u=chloe' },
  { name: 'Leo Fernandez', location: 'Buenos Aires, Argentina' },
  { name: 'Aisha Jallow', location: 'Dakar, Senegal', avatarUrl: 'https://i.pravatar.cc/150?u=aisha' },
  { name: 'Finn O\'Connell', location: 'Dublin, Ireland' },
  { name: 'Fatima Al-Sayed', location: 'Cairo, Egypt', avatarUrl: 'https://i.pravatar.cc/150?u=fatima' },
  { name: 'Viktor Orlov', location: 'Moscow, Russia' },
  { name: 'Isabella Rossi', location: 'Rome, Italy', avatarUrl: 'https://i.pravatar.cc/150?u=isabella' },
  { name: 'Liam Smith', location: 'Sydney, Australia' },
  { name: 'Zoe Patel', location: 'Mumbai, India', avatarUrl: 'https://i.pravatar.cc/150?u=zoe' },
  { name: 'Noah Williams', location: 'Toronto, Canada' },
  { name: 'Maria Garcia', location: 'Madrid, Spain', avatarUrl: 'https://i.pravatar.cc/150?u=maria' },
  { name: 'Kenji Tanaka', location: 'Kyoto, Japan' },
];

const sampleContents = [
  "Our class just started a pen pal project with a school in another country! Everyone is so excited to learn about different cultures.",
  "We built a small greenhouse in our schoolyard to learn about botany. We're growing tomatoes and herbs.",
  "Today's history lesson was about ancient civilizations. We made our own clay tablets with cuneiform writing.",
  "For our coding class, we programmed small robots to navigate a maze. It was challenging but so rewarding when it finally worked!",
  "We had a poetry slam in English class! It was incredible to hear everyone's creative work and express themselves.",
  "Our science fair was a huge success. My project was on renewable energy, and I built a mini wind turbine.",
  "We're learning about financial literacy by creating our own small business plans. It's fun to think like entrepreneurs.",
  "In music class, we're composing our own songs using digital audio workstations. The creativity is amazing.",
  "We organized a school-wide recycling drive and collected over 200 pounds of plastic and paper. It feels great to help the environment.",
  "Our art class visited a local museum to study impressionist paintings. It was so inspiring to see the masterpieces up close.",
  "Our drama club put on a play we wrote ourselves about local history. The whole town came to see it!",
  "In geography, we used VR headsets to explore the Amazon rainforest. It felt like we were actually there!",
  "We had a cultural exchange day where students shared food, music, and stories from their heritage.",
  "For physics class, we designed and launched model rockets. Some of them went surprisingly high!",
  "Our school started a 'kindness campaign' this week, and we're leaving positive notes for each other.",
  "The debate team just won the regional championship! The final topic was about the ethics of artificial intelligence.",
  "We're learning about marine biology by maintaining a saltwater aquarium in our classroom.",
  "In our government class, we held a mock election to understand the democratic process.",
  "The photography club created a gallery showcasing the beauty of our local community.",
  "We volunteered at a local animal shelter for our community service project. It was a very heartwarming experience."
];

const generateRandomComments = (postContent: string): Comment[] => {
    const comments: Comment[] = [];
    const numComments = Math.floor(Math.random() * 4); // 0 to 3 comments
    if (numComments === 0) return [];

    for (let i = 0; i < numComments; i++) {
        const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
        const author: User = { ...user, role: Math.random() > 0.5 ? Role.Student : Role.Teacher };
        const texts = [
            `That sounds amazing! I wish we could do that at our school.`,
            `What a great idea! How did you come up with it?`,
            `This is so inspiring. Thanks for sharing!`,
            `We did something similar last year, it was a lot of fun.`,
            `I have a question about this, could you explain more?`
        ];
        comments.push({
            author,
            text: texts[Math.floor(Math.random() * texts.length)],
            timestamp: `${Math.floor(Math.random() * 5) + 1} days ago`
        });
    }
    return comments;
}


const generateRandomPost = (id: number): Post => {
  const user = sampleUsers[id % sampleUsers.length];
  const role = Math.random() > 0.8 ? Role.Teacher : Role.Student;
  const content = sampleContents[id % sampleContents.length];
  const daysAgo = Math.floor(Math.random() * 28) + 1;

  return {
    id: `mock-${id}`,
    author: { ...user, role },
    content: `${content}`,
    imageUrl: `https://picsum.photos/seed/classroom${id}/800/450`,
    timestamp: `${daysAgo} days ago`,
    reactions: {
      '👍': Math.floor(Math.random() * 50),
      '❤️': Math.floor(Math.random() * 30),
      '💡': Math.floor(Math.random() * 20),
      '🎉': Math.floor(Math.random() * 15),
    },
    comments: generateRandomComments(content),
  };
};

const allMockPosts = Array.from({ length: 100 }, (_, i) => generateRandomPost(i + 1));

export const fetchMockPosts = async (page: number, limit: number = 5): Promise<{ posts: Post[], hasMore: boolean }> => {
  return new Promise(resolve => {
    setTimeout(() => {
      const start = (page - 1) * limit;
      const end = start + limit;
      const paginatedPosts = allMockPosts.slice(start, end);
      resolve({
        posts: paginatedPosts,
        hasMore: end < allMockPosts.length,
      });
    }, 800); // Simulate network delay
  });
};

// New function for AI commenting
export const startAICommenting = (
    getPosts: () => Post[],
    addCommentCallback: (postId: string, comment: Comment) => void
): (() => void) => {
    
    const intervalId = setInterval(async () => {
        const currentPosts = getPosts();
        if (currentPosts.length === 0) return;

        // Pick a random post that has less than, say, 10 comments to avoid spamming one post
        const eligiblePosts = currentPosts.filter(p => p.comments.length < 10);
        if (eligiblePosts.length === 0) return;

        const postToCommentOn = eligiblePosts[Math.floor(Math.random() * eligiblePosts.length)];
        const aiCommenter = aiUsers[Math.floor(Math.random() * aiUsers.length)];

        // Check if this AI has already commented recently to avoid back-to-back comments
        const lastCommenter = postToCommentOn.comments[postToCommentOn.comments.length - 1]?.author;
        if (lastCommenter?.isAI && lastCommenter.name === aiCommenter.name) {
            return; // Skip if the same AI was the last commenter
        }

        try {
            const commentText = await generateAIComment(postToCommentOn.content, aiCommenter);
            if (commentText) {
                const newComment: Comment = {
                    author: aiCommenter,
                    text: commentText,
                    timestamp: 'Just now',
                };
                addCommentCallback(postToCommentOn.id, newComment);
            }
        } catch (error) {
            console.error("AI commenting failed for post:", postToCommentOn.id, error);
        }

    }, 8000); // Comment every 8 seconds

    // Return a function to clear the interval
    return () => clearInterval(intervalId);
};