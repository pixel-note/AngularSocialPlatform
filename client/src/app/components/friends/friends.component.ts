import { Component, OnInit, OnDestroy } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SocketService } from '../../services/socket.service';
import { Subscription } from 'rxjs';

@Component({
  template: `
  <h2>People & Requests</h2>
  <div *ngIf="requests.length > 0" class="card" style="border-left: 4px solid var(--success);">
    <h3 style="margin-top:0;">Friend Requests ({{requests.length}})</h3>
    <div *ngFor="let r of requests" class="user-card">
      <div class="user-info">
        <div class="avatar-sm" style="cursor:pointer;overflow:hidden;" (click)="viewProfile(r.from._id || r.from.id)">
          <img *ngIf="r.from?.avatar" [src]="r.from.avatar" style="width:100%;height:100%;object-fit:cover;" alt="Avatar" />
          <div *ngIf="!r.from?.avatar" class="avatar avatar-sm">{{r.from.username[0].toUpperCase()}}</div>
        </div>
        <div class="user-details">
          <div class="user-name" style="cursor:pointer;" (click)="viewProfile(r.from._id || r.from.id)">{{r.from.username}}</div>
          <div class="user-email">{{r.from.email}}</div>
        </div>
      </div>
      <div class="user-actions">
        <button class="btn" (click)="acceptRequest(r)">Accept</button>
        <button class="btn-secondary" (click)="rejectRequest(r)">Reject</button>
      </div>
    </div>
  </div>
  <div class="card">
  <h3 style="margin-top:0;">Suggested People</h3>
  <div *ngFor="let u of usersFiltered()" class="user-card">
      <div class="user-info">
        <div class="avatar-sm" style="cursor:pointer;overflow:hidden;" (click)="viewProfile(u._id || u.id)">
          <img *ngIf="u?.avatar" [src]="u.avatar" style="width:100%;height:100%;object-fit:cover;" alt="Avatar" />
          <div *ngIf="!u?.avatar" class="avatar avatar-sm">{{u.username[0].toUpperCase()}}</div>
        </div>
        <div class="user-details">
          <div class="user-name" style="cursor:pointer;" (click)="isFriend(u) ? chat(u) : viewProfile(u._id || u.id)">{{u.username}}</div>
          <div class="user-email">{{u.email}}</div>
        </div>
      </div>
        <div class="user-actions">
        <button *ngIf="hasIncomingRequest(u)" class="btn" (click)="acceptFromUser(u)">Accept</button>
        <button *ngIf="hasIncomingRequest(u)" class="btn-secondary" (click)="rejectFromUser(u)">Reject</button>
        <button *ngIf="!isFriend(u) && !hasPendingRequest(u) && !hasIncomingRequest(u)" class="btn" (click)="addFriend(u)">Add Friend</button>
        <button *ngIf="hasPendingRequest(u)" class="btn" disabled style="opacity:0.6;">Request Pending</button>
        <button *ngIf="isFriend(u)" class="btn-secondary" (click)="removeFriend(u)">Unfriend</button>
        <button class="btn-secondary" (click)="chat(u)">Chat</button>
      </div>
    </div>
  </div>
  `
})
export class FriendsComponent implements OnInit, OnDestroy {
  users: any[] = [];
  me: any = null;
  requests: any[] = [];
  sentRequests: any[] = [];
  private subscriptions = new Subscription();

  constructor(
    private api: ApiService,
    private router: Router,
    private auth: AuthService,
    private socketService: SocketService
  ) { }

  ngOnInit() {
    this.load();

    this.subscriptions.add(this.auth.auth$.subscribe(m => this.me = m));

    this.subscriptions.add(this.socketService.connected$.subscribe(() => {
      this.load();
    }));

    this.subscriptions.add(this.socketService.friendRequestReceived$.subscribe((data: any) => {
      if (data && data.from) {
        const fromId = this.idOf(data.from);
        if (!this.requests.some(r => this.idOf(r.from) === fromId)) {
          this.requests.push(data);
        }
        this.users = this.users.filter(u => this.idOf(u) !== fromId);
      }
    }));

    this.subscriptions.add(this.socketService.friendRequestAccepted$.subscribe((data: any) => {
      if (data.updatedUser) {
        this.auth.setAuth(data.updatedUser);
      }
      if (data.friend) {
        const friendId = this.idOf(data.friend);
        this.requests = this.requests.filter(r => this.idOf(r.from) !== friendId);
        this.sentRequests = this.sentRequests.filter(r => this.idOf(r.to) !== friendId);
        this.users = this.users.filter(u => this.idOf(u) !== friendId);
      } else {
        this.load(); // fallback
      }
    }));

    this.subscriptions.add(this.socketService.friendRequestRemoved$.subscribe((data: any) => {
      if (!data) return;
      const myId = this.idOf(this.me);
      if (data.requestTo === myId) {
        this.requests = this.requests.filter(r => this.idOf(r.from) !== data.requestFrom);
        this.api.listUsers().subscribe((res: any) => { this.users = res || []; });
      }
      if (data.requestFrom === myId) {
        this.sentRequests = this.sentRequests.filter(r => this.idOf(r.to) !== data.requestTo);
      }
    }));

    this.subscriptions.add(this.socketService.friendsUpdated$.subscribe((data: any) => {
      const user = data.user || data.updatedUser;
      if (user) {
        this.auth.setAuth(user);
        this.api.listUsers().subscribe((res: any) => { this.users = res || []; });
      }
    }));
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  private idOf(x: any) { if (!x) return null; return x._id || x.id || (typeof x === 'string' ? x : (x.toString ? x.toString() : null)); }

  load() {
    this.api.me().subscribe((m: any) => {
      this.me = m;
      this.auth.setAuth(m);
    });
    this.api.listUsers().subscribe((res: any) => {
      this.users = res;
    });
    this.api.getIncomingRequests().subscribe((res: any) => {
      this.requests = res;
    });
    this.api.getSentRequests().subscribe((res: any) => {
      this.sentRequests = res || [];
    }, () => {
      this.sentRequests = [];
    });
  }

  usersFiltered() {
    if (!this.users) return [];
    return this.users.filter(u => {
      if (!this.me || this.idOf(u) === this.idOf(this.me)) return false;
      if (this.isFriend(u)) return false;
      if (this.hasPendingRequest(u)) return false;
      if (this.hasIncomingRequest(u)) return false;
      return true;
    });
  }

  isFriend(u: any) {
    const uid = this.idOf(u);
    if (!uid || !this.me?.friends) return false;
    return this.me.friends.some((f: any) => this.idOf(f) === uid);
  }

  hasPendingRequest(u: any) {
    const uid = this.idOf(u);
    if (!uid || !this.sentRequests) return false;
    return this.sentRequests.some((r: any) => this.idOf(r.to) === uid && r.status === 'pending');
  }

  hasIncomingRequest(u: any) {
    const uid = this.idOf(u);
    if (!uid || !this.requests) return false;
    return this.requests.some((r: any) => this.idOf(r.from) === uid && r.status === 'pending');
  }

  addFriend(u: any) {
    this.api.sendFriendRequest(u._id || u.id).subscribe((res: any) => {
      // Optimistically update UI
      this.sentRequests.push({ to: u, status: 'pending', _id: res?._id || res?.id });
    }, (err) => alert('Failed to send request'));
  }

  acceptFromUser(u: any) {
    const uid = this.idOf(u);
    if (!uid) return;
    this.api.acceptFriendRequest(uid).subscribe((updatedMe: any) => {
      this.auth.setAuth(updatedMe);
    }, () => alert('Failed to accept'));
  }

  rejectFromUser(u: any) {
    const uid = this.idOf(u);
    if (!uid) return;
    this.api.rejectFriendRequest(uid).subscribe(() => {
      this.requests = this.requests.filter(r => this.idOf(r.from) !== uid);
    }, () => alert('Failed to reject'));
  }

  removeFriend(u: any) {
    this.api.toggleFriend(u._id || u.id).subscribe(() => {
      // relies on friendsUpdated socket event
    });
  }

  chat(u: any) { this.router.navigate(['/chat', u._id || u.id]); }

  acceptRequest(r: any) {
    const fromId = r.from._id || r.from.id;
    this.api.acceptFriendRequest(fromId).subscribe((updatedMe: any) => {
      this.auth.setAuth(updatedMe);
    }, () => alert('Failed to accept request'));
  }

  rejectRequest(r: any) {
    const fromId = r.from._id || r.from.id;
    this.api.rejectFriendRequest(fromId).subscribe(() => {
      this.requests = this.requests.filter(req => this.idOf(req.from) !== fromId);
    }, () => alert('Failed to reject request'));
  }

  viewProfile(id: string) { this.router.navigate(['/profile', id]); }
}