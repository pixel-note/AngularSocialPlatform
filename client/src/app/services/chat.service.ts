import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private currentChatIdSubject = new BehaviorSubject<string | null>(null);
  currentChatId$ = this.currentChatIdSubject.asObservable();
  
  // Track unread message counts per user
  private unreadCountsSubject = new BehaviorSubject<{ [userId: string]: number }>({});
  unreadCounts$ = this.unreadCountsSubject.asObservable();

  constructor() { }

  setCurrentChatId(id: string | null) {
    this.currentChatIdSubject.next(id);
  }

  getCurrentChatId(): string | null {
    return this.currentChatIdSubject.value;
  }

  incrementUnread(userId: string) {
    const counts = this.unreadCountsSubject.value;
    counts[userId] = (counts[userId] || 0) + 1;
    this.unreadCountsSubject.next({ ...counts });
  }

  clearUnread(userId: string) {
    const counts = this.unreadCountsSubject.value;
    delete counts[userId];
    this.unreadCountsSubject.next({ ...counts });
  }

  getUnreadCount(userId: string): number {
    return this.unreadCountsSubject.value[userId] || 0;
  }

  getAllUnreadCounts(): { [userId: string]: number } {
    return this.unreadCountsSubject.value;
  }
}
