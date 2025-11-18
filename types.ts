
export enum Role {
  Student = 'Student',
  Teacher = 'Teacher',
}

export enum ReactionType {
  Like = '👍',
  Love = '❤️',
  Insightful = '💡',
  Celebrate = '🎉',
}

export interface User {
  name: string;
  role: Role;
  location: string;
  avatarUrl?: string;
  isAI?: boolean;
}

export interface Comment {
  author: User;
  text: string;
  timestamp: string;
}

export interface Post {
  id: string;
  author: User;
  content: string;
  imageUrl?: string;
  timestamp: string;
  reactions: { [key in ReactionType]?: number };
  comments: Comment[];
}

export interface DiscussionTopic {
  question: string;
  description: string;
}