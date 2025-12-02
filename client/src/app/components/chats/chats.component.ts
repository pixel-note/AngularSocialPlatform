import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { Router } from '@angular/router';

@Component({
  template: `
    <h2>Chats</h2>
    <div *ngIf="friends.length === 0" class="muted card">No friends yet</div>
    <div *ngFor="let f of friends" class="card chat-item" (click)="openChat(f._id || f.id)">
      <div style="display:flex;align-items:center;gap:12px;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div *ngIf="f.avatar" class="avatar-sm">
            <img [src]="f.avatar" style="width:100%;height:100%;object-fit:cover;" />
          </div>
          <div *ngIf="!f.avatar" class="avatar avatar-sm">{{f.username[0].toUpperCase()}}</div>
          <div>
            <div style="font-weight:600">{{f.username}}</div>
            <div class="muted" style="font-size:12px">Tap to chat</div>
          </div>
        </div>
        <div *ngIf="getUnreadCount(f._id || f.id) > 0" class="badge">{{getUnreadCount(f._id || f.id)}}</div>
      </div>
    </div>
  `
})
export class ChatsComponent implements OnInit {
  friends: any[] = [];
  
  constructor(private auth: AuthService, private chatService: ChatService, private router: Router) {}
  
  ngOnInit() {
    this.auth.auth$.subscribe((u: any) => this.friends = u?.friends || []);
  }
  
  openChat(id: string) { 
    this.chatService.clearUnread(id);
    this.router.navigate(['/chat', id]); 
  }
  
  getUnreadCount(userId: string): number {
    return this.chatService.getUnreadCount(userId);
  }
}

