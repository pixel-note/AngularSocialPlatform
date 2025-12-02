import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener } from '@angular/core';
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';
import { ApiService } from './services/api.service';
import { ChatService } from './services/chat.service';
import { SocketService } from './services/socket.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  template: `
  <div [class.dark]="dark">
    <header class="topbar" *ngIf="loggedIn">
      <div class="brand">Social</div>
      <nav>
        <a routerLink="/">Feed</a>
        <a routerLink="/friends">People</a>
        <a routerLink="/chats">Chats <span *ngIf="getTotalUnreadMessages()>0" class="badge">{{getTotalUnreadMessages()}}</span></a>
        <a routerLink="/profile">Profile</a>
      </nav>
      <div class="actions">
        <div class="notif" style="position:relative;" #notifContainer>
          <button class="btn-icon" (click)="toggleNotifications()" title="Notifications">🔔 <span *ngIf="notifCount>0" class="badge">{{notifCount}}</span></button>
          <div *ngIf="showNotifications" class="notif-dropdown card" style="position:absolute;right:0;top:40px;width:320px;z-index:50;">
            <div style="padding:10px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);">
              <div style="font-weight:700">Notifications</div>
              <div style="display:flex;gap:8px;align-items:center;">
                <button class="btn-small" (click)="deleteAllNotifications()">Clear All</button>
              </div>
            </div>
            <div *ngIf="incomingRequests.length===0 && notifications.length===0" class="muted" style="padding:10px;">No notifications</div>
            <div *ngFor="let r of incomingRequests" style="display:flex;align-items:center;justify-content:space-between;padding:10px;border-bottom:1px solid var(--border);">
              <div style="display:flex;gap:10px;align-items:center;">
                <div *ngIf="r.from.avatar" class="avatar-sm" style="overflow:hidden;"><img [src]="r.from.avatar" style="width:100%;height:100%;object-fit:cover;" /></div>
                <div><div style="font-weight:600">{{r.from.username}}</div><div class="muted" style="font-size:12px">sent you a friend request</div></div>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn-small" (click)="acceptRequest(r.from._id || r.from.id)">Accept</button>
                <button class="btn-small" (click)="rejectRequest(r.from._id || r.from.id)">Decline</button>
              </div>
            </div>
            <div *ngFor="let n of notifications" style="padding:10px;border-bottom:1px solid var(--border);display:flex;gap:8px;align-items:flex-start;">
              <div style="flex:0 0 40px;">
                <div *ngIf="n.actor?.avatar" class="avatar-sm" style="overflow:hidden;"><img [src]="n.actor.avatar" style="width:100%;height:100%;object-fit:cover;" /></div>
                <div *ngIf="!n.actor?.avatar" class="avatar avatar-sm">{{n.actor?.username?.[0]?.toUpperCase() || 'U'}}</div>
              </div>
              <div style="flex:1">
                <div style="font-weight:600">{{n.actor?.username || 'Someone'}}</div>
                <div style="margin-top:6px;white-space:pre-wrap;">{{n.message || (n.data && n.data.content) || ''}}</div>
                <div *ngIf="n.data?.postId && n.data?.content" style="margin-top:6px;color:var(--muted);font-size:12px">Preview: {{n.data.content | slice:0:140}}</div>
                <div style="margin-top:8px;display:flex;gap:8px;align-items:center;">
                  <button *ngIf="n.type !== 'friend_request'" class="btn-small" (click)="viewPost(n.data?.postId)">View</button>
                  <button class="btn-small" (click)="viewProfile(n.actor?._id || n.actor?.id)">Profile</button>
                  <button class="btn-small" (click)="deleteNotification(n._id || n.id)">Delete</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <button class="btn-icon" (click)="toggleDark()" title="Toggle dark mode">
          {{ dark ? '☀️' : '🌙' }}
        </button>
        <button class="btn-icon" (click)="logout()" title="Logout">🚪</button>
      </div>
    </header>

    <div class="app" *ngIf="loggedIn">
      <aside class="sidebar" [class.open]="sidebarOpen">
        <h3>Friends</h3>
        <div *ngIf="friends.length > 0">
          <div *ngFor="let f of friends" style="display:flex;align-items:center;gap:8px;padding:8px 0;">
            <div class="avatar-sm" style="cursor:pointer;" (click)="viewProfile(f._id || f.id)">
              <img *ngIf="f.avatar" [src]="f.avatar" style="width:100%;height:100%;object-fit:cover;" />
              <div *ngIf="!f.avatar" class="avatar avatar-sm">{{f.username[0].toUpperCase()}}</div>
            </div>
            <a (click)="goToChat(f._id || f.id)" routerLink="/chat/{{f._id || f.id}}">{{ f.username }}</a>
          </div>
        </div>
        <div *ngIf="friends.length === 0" class="muted">No friends yet</div>
        
        <div class="chatbot-toggle-sidebar" (click)="toggleChatbot()">
          <div class="icon">🤖</div>
          <span>AI Assistant</span>
        </div>
      </aside>
      <app-chatbot [isOpen]="isChatbotOpen" (close)="isChatbotOpen = false"></app-chatbot>
      <div class="main-content">
        <router-outlet></router-outlet>
      </div>
    </div>
    <div *ngIf="!loggedIn" style="width: 100%;">
      <router-outlet></router-outlet>
    </div>
  </div>
  <style>
    .chatbot-toggle-sidebar {
      margin-top: auto;
      padding: 10px;
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      border-top: 1px solid var(--border);
      transition: background 0.2s;
    }
    .chatbot-toggle-sidebar:hover {
      background: rgba(0,0,0,0.05);
    }
    .chatbot-toggle-sidebar .icon {
      font-size: 20px;
    }
    /* Ensure sidebar is flex to push toggle to bottom */
    .sidebar {
      display: flex;
      flex-direction: column;
    }
  </style>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  dark = false;
  loggedIn = false;
  sidebarOpen = false;
  isChatbotOpen = false;
  friends: any[] = [];
  // notifications
  showNotifications = false;
  incomingRequests: any[] = [];
  notifications: any[] = [];
  notifCount = 0;
  // UI helpers
  commentBoxes: { [postId: string]: { open: boolean, text: string, file?: File } } = {};
  reactionsMap: { [postId: string]: number } = {};
  private subscriptions = new Subscription();
  @ViewChild('notifContainer') notifContainer!: ElementRef;

  constructor(
    private auth: AuthService,
    private router: Router,
    private api: ApiService,
    private chatService: ChatService,
    private socketService: SocketService
  ) {
    const loginSub = this.auth.isLoggedIn$.subscribe(v => {
      this.loggedIn = v;
      if (v) {
        this.socketService.connect();
      } else {
        this.socketService.disconnect();
      }
    });
    this.subscriptions.add(loginSub);

    this.initializeDarkMode();

    const authSub = this.auth.auth$.subscribe((auth: any) => {
      this.friends = auth?.friends || [];
    });
    this.subscriptions.add(authSub);
  }

  ngOnInit() {
    if (this.loggedIn) {
      this.api.me().subscribe((me: any) => {
        this.auth.setAuth(me);
      });
      this.loadIncomingRequests();
      this.loadNotifications();
    }

    this.subscriptions.add(this.socketService.connected$.subscribe(() => {
      console.log('Socket connected via service');
      this.loadIncomingRequests();
    }));

    this.subscriptions.add(this.socketService.friendRequestReceived$.subscribe((data: any) => {
      console.log('Friend request received', data);
      if (data && data.from && !this.incomingRequests.some(r => r.from._id === data.from._id)) {
        this.incomingRequests.push(data);
        this.updateNotifCount();
      }
    }));

    this.subscriptions.add(this.socketService.friendsUpdated$.subscribe((data: any) => {
      console.log('friendsUpdated', data);
      const user = data.user || data.updatedUser;
      if (user) {
        this.auth.setAuth(user);
      }
    }));

    this.subscriptions.add(this.socketService.notification$.subscribe((note: any) => {
      console.log('Notification received', note);
      if (note && note.type !== 'friend_request') {
        this.notifications.unshift(note);
        this.updateNotifCount();
      }
    }));

    this.subscriptions.add(this.socketService.friendRequestAccepted$.subscribe((data: any) => {
      console.log('Friend request accepted', data);
      if (data.updatedUser) {
        this.auth.setAuth(data.updatedUser);
        this.friends = data.updatedUser.friends || [];
      }
    }));

    this.subscriptions.add(this.socketService.newMessage$.subscribe((data: any) => {
      console.log('New message received', data);
      const currentChatId = this.chatService.getCurrentChatId();
      if (data.from !== currentChatId) {
        this.chatService.incrementUnread(data.from);
      }
    }));

    this.subscriptions.add(this.socketService.friendRequestRemoved$.subscribe((data: any) => {
      console.log('Friend request removed', data);
      this.incomingRequests = this.incomingRequests.filter(r => {
        const rFromId = r.from._id || r.from.id;
        return !(rFromId === data.requestFrom && data.requestTo === this.getMyId());
      });
      this.updateNotifCount();
    }));
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.showNotifications && this.notifContainer) {
      const element = this.notifContainer.nativeElement;
      if (!element.contains(event.target)) {
        this.showNotifications = false;
      }
    }
  }

  private loadIncomingRequests() {
    this.api.getIncomingRequests().subscribe((reqs: any[]) => {
      this.incomingRequests = reqs || [];
      this.updateNotifCount();
    }, () => { });
  }

  private loadNotifications() {
    this.api.getNotifications().subscribe((notes: any[]) => {
      this.notifications = notes || [];
      this.updateNotifCount();
    }, () => { });
  }

  updateNotifCount() { this.notifCount = (this.incomingRequests?.length || 0) + (this.notifications?.length || 0); }

  initializeDarkMode() {
    const savedDark = localStorage.getItem('dark');
    if (savedDark !== null) {
      this.dark = savedDark === 'true';
      this.applyDarkMode(this.dark);
    }
  }

  toggleDark() {
    this.dark = !this.dark;
    this.applyDarkMode(this.dark);
  }

  toggleNotifications() {
    this.showNotifications = !this.showNotifications;
    if (this.showNotifications) {
      this.loadNotifications();
    }
  }

  deleteNotification(id: string) {
    this.api.deleteNotification(id).subscribe(() => {
      this.notifications = this.notifications.filter(n => n._id !== id && n.id !== id);
      this.updateNotifCount();
    }, () => alert('Failed to delete'));
  }

  deleteAllNotifications() {
    if (!confirm('Delete all notifications?')) return;
    this.api.deleteAllNotifications().subscribe(() => {
      this.notifications = [];
      this.updateNotifCount();
    }, () => alert('Failed to delete all'));
  }

  acceptRequest(id: string) {
    this.api.acceptFriendRequest(id).subscribe((updatedMe: any) => {
      this.auth.setAuth(updatedMe);
      this.loadIncomingRequests();
    }, () => alert('Failed to accept'));
  }

  rejectRequest(id: string) {
    this.api.rejectFriendRequest(id).subscribe(() => this.loadIncomingRequests(), () => alert('Failed to reject'));
  }

  viewPost(id: string) { if (id) this.router.navigate(['/post', id]); this.showNotifications = false; }
  viewProfile(id: string) { if (id) this.router.navigate(['/profile', id]); this.showNotifications = false; }

  private applyDarkMode(isDark: boolean) {
    localStorage.setItem('dark', String(isDark));
    if (isDark) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  logout() { this.auth.logout(); }
  goToChat(id: string) { this.sidebarOpen = false; }
  toggleChatbot() { this.isChatbotOpen = !this.isChatbotOpen; }

  getTotalUnreadMessages(): number {
    const counts = this.chatService.getAllUnreadCounts();
    return Object.values(counts).reduce((sum, count) => sum + count, 0);
  }

  private getMyId(): string {
    const authRaw = localStorage.getItem('auth');
    if (authRaw) {
      try {
        const u = JSON.parse(authRaw);
        return u.id || u._id || '';
      } catch {
        return '';
      }
    }
    return '';
  }
}