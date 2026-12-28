export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
const TOKEN_KEY = 'dc_token';

export type Role = 'TEACHER' | 'STUDENT' | 'PARENT';
export interface User {
  id: string;
  role: Role;
  fullName: string;
  email: string | null;
  username: string | null;
  gradeLevel: number | null;
}

export type Subject = 'ARABIC' | 'FRENCH' | 'MATH' | 'SCIENCE' | 'ENGLISH' | 'OTHER';
export const SUBJECTS: Subject[] = ['ARABIC', 'FRENCH', 'MATH', 'SCIENCE', 'ENGLISH', 'OTHER'];
export type Visibility = 'FREE' | 'PREMIUM';

export interface CourseFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  gradeLevel: number;
  subject: Subject;
  visibility: Visibility;
  status: 'DRAFT' | 'PUBLISHED';
  fileCount: number;
  teacherName?: string;
  files?: CourseFile[];
}

export type LiveStatus = 'SCHEDULED' | 'LIVE' | 'ENDED';

export interface LiveSession {
  id: string;
  title: string;
  description: string;
  gradeLevel: number;
  visibility: Visibility;
  status: LiveStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  teacherName?: string;
}

export interface JoinConfig {
  mode: 'jaas' | 'link';
  displayName: string;
  domain?: string;
  scriptUrl?: string;
  roomName?: string;
  jwt?: string;
  url?: string;
}

export interface ClassroomSummary {
  id: string;
  name: string;
  gradeLevel: number;
  inviteCode?: string;
  memberCount?: number;
  teacherName?: string;
}

export interface Member extends User {
  joinedAt: string;
}

export interface ClassroomDetail extends ClassroomSummary {
  inviteCode: string;
  members: Member[];
}

export class ApiError extends Error {
  constructor(public code: string, public status: number) {
    super(code);
  }
}

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(t: string) {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { headers, ...rest } = options;
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        // Pour FormData, le navigateur ajoute lui-même le Content-Type (avec le boundary).
        ...(rest.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new ApiError('NETWORK', 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const code: string =
      res.status === 413 ? 'FILE_TOO_LARGE' : (body?.code ?? body?.message?.code ?? 'UNKNOWN');
    if (res.status === 401 && code === 'UNAUTHORIZED') onUnauthorized();
    throw new ApiError(code, res.status);
  }
  return res.json() as Promise<T>;
}
