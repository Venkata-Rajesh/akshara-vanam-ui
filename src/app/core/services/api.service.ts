import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiResponse } from '../auth/auth.models';
import {
  PoetryLanguage,
  Quote,
  QuoteComment,
  QuoteReaction,
  QuoteStatus,
  TransliterationMode,
} from '../models/quote.model';

export interface QuoteQuery {
  q?: string;
  tag?: string;
  author?: string;
  language?: PoetryLanguage;
  page?: number;
  limit?: number;
  sortBy?: 'latest' | 'popular' | 'author';
  sortOrder?: 'asc' | 'desc';
}

export interface QuoteInput {
  title?: string;
  content: string;
  author: string;
  tags: string[];
  language?: PoetryLanguage;
  transliterationMode?: TransliterationMode;
}

export interface QuotePage {
  quotes: Quote[];
  meta?: Record<string, unknown>;
}

export interface ReactionSummary {
  likesCount: number;
  dislikesCount: number;
  userReaction: QuoteReaction | null;
}

export interface CommentPage {
  comments: QuoteComment[];
  meta: Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

@Service()
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${inject(API_BASE_URL)}/quotes`;

  getQuotes(query: QuoteQuery = {}): Observable<Quote[]> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    });

    return this.http
      .get<ApiResponse<Quote[]>>(this.apiUrl, { params })
      .pipe(
        map((res) =>
          Array.isArray(res.data) ? res.data.map((quote) => this.normalizeQuote(quote)) : [],
        ),
      );
  }

  getLikedQuotes(query: QuoteQuery = {}): Observable<Quote[]> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    });

    return this.http
      .get<ApiResponse<Quote[]>>(`${this.apiUrl}/liked`, { params })
      .pipe(
        map((res) =>
          Array.isArray(res.data) ? res.data.map((quote) => this.normalizeQuote(quote)) : [],
        ),
      );
  }

  getQuote(id: string): Observable<Quote> {
    return this.http
      .get<ApiResponse<Quote>>(`${this.apiUrl}/${encodeURIComponent(id)}`)
      .pipe(map((res) => this.normalizeQuote(res.data)));
  }

  getTags(): Observable<string[]> {
    return this.http
      .get<ApiResponse<Array<string | { tag: string }>>>(`${this.apiUrl}/tags`)
      .pipe(map((res) => res.data.map((item) => (typeof item === 'string' ? item : item.tag))));
  }

  createQuote(input: QuoteInput): Observable<Quote> {
    return this.http
      .post<ApiResponse<Quote>>(this.apiUrl, input)
      .pipe(map((res) => this.normalizeQuote(res.data)));
  }

  getPendingQuotes(): Observable<Quote[]> {
    return this.http
      .get<ApiResponse<Quote[]>>(`${this.apiUrl}/review/pending`, {
        params: { page: 1, limit: 100 },
      })
      .pipe(map((res) => res.data.map((quote) => this.normalizeQuote(quote))));
  }

  reviewQuote(
    id: string,
    status: Extract<QuoteStatus, 'published' | 'rejected'>,
  ): Observable<Quote> {
    return this.http
      .patch<ApiResponse<Quote>>(`${this.apiUrl}/${encodeURIComponent(id)}/review`, { status })
      .pipe(map((res) => this.normalizeQuote(res.data)));
  }

  updateQuote(id: string, input: Partial<QuoteInput>): Observable<Quote> {
    return this.http
      .put<ApiResponse<Quote>>(`${this.apiUrl}/${encodeURIComponent(id)}`, input)
      .pipe(map((res) => this.normalizeQuote(res.data)));
  }

  deleteQuote(id: string): Observable<void> {
    return this.http
      .delete<ApiResponse<null>>(`${this.apiUrl}/${encodeURIComponent(id)}`)
      .pipe(map(() => undefined));
  }

  setReaction(id: string, type: QuoteReaction | null): Observable<ReactionSummary> {
    return this.http
      .put<
        ApiResponse<ReactionSummary>
      >(`${this.apiUrl}/${encodeURIComponent(id)}/reaction`, { type })
      .pipe(map((res) => res.data));
  }

  getComments(
    id: string,
    page = 1,
    status: 'visible' | 'hidden' = 'visible',
  ): Observable<CommentPage> {
    const commentsUrl = `${this.apiUrl}/${encodeURIComponent(id)}/comments${status === 'hidden' ? '/hidden' : ''}`;
    return this.http
      .get<ApiResponse<QuoteComment[]>>(commentsUrl, {
        params: { page, limit: 20 },
      })
      .pipe(map((res) => ({ comments: res.data, meta: res.meta || {} })));
  }

  addComment(
    id: string,
    body: string,
    language: PoetryLanguage = 'english',
  ): Observable<QuoteComment> {
    return this.http
      .post<
        ApiResponse<QuoteComment>
      >(`${this.apiUrl}/${encodeURIComponent(id)}/comments`, { body, language })
      .pipe(map((res) => res.data));
  }

  updateComment(quoteId: string, commentId: string, body: string): Observable<QuoteComment> {
    return this.http
      .patch<
        ApiResponse<QuoteComment>
      >(`${this.apiUrl}/${encodeURIComponent(quoteId)}/comments/${encodeURIComponent(commentId)}`, { body })
      .pipe(map((res) => res.data));
  }

  deleteComment(quoteId: string, commentId: string): Observable<void> {
    return this.http
      .delete<
        ApiResponse<null>
      >(`${this.apiUrl}/${encodeURIComponent(quoteId)}/comments/${encodeURIComponent(commentId)}`)
      .pipe(map(() => undefined));
  }

  moderateComment(
    quoteId: string,
    commentId: string,
    status: 'visible' | 'hidden',
  ): Observable<QuoteComment> {
    return this.http
      .patch<
        ApiResponse<QuoteComment>
      >(`${this.apiUrl}/${encodeURIComponent(quoteId)}/comments/${encodeURIComponent(commentId)}/moderation`, { status })
      .pipe(map((res) => res.data));
  }

  private normalizeQuote(item: unknown): Quote {
    const quote = asRecord(item) ?? {};
    const content =
      (typeof quote['content'] === 'string' && quote['content']) ||
      (typeof quote['quote'] === 'string' && quote['quote']) ||
      (typeof quote['q'] === 'string' && quote['q']) ||
      (typeof quote['text'] === 'string' && quote['text']) ||
      '';
    const tags = Array.isArray(quote['tags'])
      ? quote['tags'].filter((tag): tag is string => typeof tag === 'string')
      : typeof quote['tags'] === 'string'
        ? quote['tags'].split(',').map((tag) => tag.trim())
        : ['General'];
    const creator = asRecord(quote['createdBy']);
    const creatorId = creator ? (creator['_id'] ?? creator['id']) : quote['createdBy'];
    const createdBy =
      typeof creatorId === 'string' || typeof creatorId === 'number'
        ? String(creatorId)
        : undefined;
    const dateAdded =
      (typeof quote['dateAdded'] === 'string' && quote['dateAdded']) ||
      (typeof quote['dateModified'] === 'string' && quote['dateModified']) ||
      new Date().toISOString().slice(0, 10);

    return {
      _id:
        (typeof quote['_id'] === 'string' && quote['_id']) ||
        (typeof quote['id'] === 'string' && quote['id']) ||
        Math.random().toString(36).substring(2, 9),
      title:
        (typeof quote['title'] === 'string' && quote['title']) ||
        (typeof quote['poemTitle'] === 'string' && quote['poemTitle']) ||
        '',
      author:
        (typeof quote['author'] === 'string' && quote['author']) ||
        (typeof quote['a'] === 'string' && quote['a']) ||
        'Unknown',
      content,
      tags,
      language: quote['language'] === 'telugu' ? 'telugu' : 'english',
      transliterationMode: quote['transliterationMode'] === 'roman' ? 'roman' : 'native',
      dateAdded,
      length:
        (typeof quote['length'] === 'number' && quote['length']) ||
        content.length,
      createdBy,
      likesCount: typeof quote['likesCount'] === 'number' ? quote['likesCount'] : 0,
      dislikesCount: typeof quote['dislikesCount'] === 'number' ? quote['dislikesCount'] : 0,
      userReaction:
        quote['userReaction'] === 'like' || quote['userReaction'] === 'dislike'
          ? quote['userReaction']
          : null,
      status:
        quote['status'] === 'pending' ||
        quote['status'] === 'rejected' ||
        quote['status'] === 'published'
          ? quote['status']
          : 'published',
    };
  }
}
