import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, HostListener, Renderer2, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { ChatService } from '../../services/chat.service';

@Component({
  selector: 'app-chat',
  template: `
  <h2>Chat</h2>
  <div #messagesContainer class="card messages-container" style="overflow:auto;margin-bottom:12px;padding:12px;max-height:calc(100vh - 260px);">
    <div *ngFor="let m of messages" [class.message-item]="true" [ngClass]="{'sent': isSent(m), 'received': !isSent(m)}">
      <div style="display:flex;align-items:center;gap:8px;">
        <div class="avatar-sm" style="flex:0 0 36px;">
          <img *ngIf="m.from?.avatar" [src]="m.from.avatar" style="width:100%;height:100%;object-fit:cover;cursor:pointer;" (click)="viewProfile(m.from._id || m.from.id)" />
          <div *ngIf="!m.from?.avatar" class="avatar avatar-sm" style="cursor:pointer;" (click)="viewProfile(m.from._id || m.from.id)">{{m.from.username[0].toUpperCase()}}</div>
        </div>
        <strong style="cursor:pointer;" (click)="viewProfile(m.from._id || m.from.id)">{{m.from.username}}</strong>
      </div>
      <div style="margin-top:6px;">{{m.content}}</div>
      <div class="muted" style="font-size:11px;">{{m.createdAt | date:'short'}}</div>
    </div>
    <div *ngIf="messages.length === 0" class="muted">No messages yet. Start the conversation!</div>
  </div>
  <div class="card chat-form">
    <form (ngSubmit)="send()" style="display:flex;gap:8px;">
      <input [(ngModel)]="text" name="text" placeholder="Message..." required />
      <button class="btn" type="submit">Send</button>
    </form>
  </div>
  `
})
export class ChatComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  otherId = '';
  myId = '';
  messages: any[] = [];
  text = '';
  private pollInterval: any;
  constructor(private route: ActivatedRoute, private api: ApiService, private renderer: Renderer2, private chatService: ChatService) {}
  ngOnInit(){ 
    this.otherId = this.route.snapshot.paramMap.get('id') || ''; 
    this.chatService.setCurrentChatId(this.otherId);
    this.chatService.clearUnread(this.otherId);
    const authRaw = localStorage.getItem('auth');
    if (authRaw) {
      try { const u = JSON.parse(authRaw); this.myId = u.id || u._id || ''; } catch { this.myId = ''; }
    }
    this.load();
    this.pollInterval = setInterval(() => this.load(), 2000);
  }

  ngAfterViewInit() {
    // initial sizing and scroll
    this.adjustHeight();
    // ensure we scroll after initial load
    setTimeout(() => this.scrollToBottom(), 200);
  }

  @HostListener('window:resize') onResize() { this.adjustHeight(); }

  private adjustHeight() {
    if (!this.messagesContainer || !this.messagesContainer.nativeElement) return;
    const topbar = document.querySelector('.topbar') as HTMLElement | null;
    const topHeight = topbar ? topbar.clientHeight : 64;
    // approximate chat form + paddings (header, margins). Keep some buffer (120)
    const buffer = 140;
    const available = Math.max(200, window.innerHeight - topHeight - buffer);
    this.renderer.setStyle(this.messagesContainer.nativeElement, 'height', available + 'px');
  }

  load(){ 
    if(!this.otherId) return; 
    this.api.getMessages(this.otherId).subscribe((res:any)=>{
      this.messages = res || [];
      setTimeout(()=> this.scrollToBottom(), 50);
    });
  }

  isSent(m:any){ const fromId = m?.from?._id || m?.from?.id; return fromId === this.myId; }
  viewProfile(id: string) { if (!id) return; window.location.href = '/profile/' + id; }

  private scrollToBottom() {
    try {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    } catch (e) { /* ignore */ }
  }

  send(){ if(!this.text) return; this.api.sendMessage({ to: this.otherId, content: this.text }).subscribe(()=>{ this.text=''; this.load(); setTimeout(()=> this.scrollToBottom(), 100); }); }

  ngOnDestroy() { 
    this.chatService.setCurrentChatId(null);
    if (this.pollInterval) clearInterval(this.pollInterval); 
  }
}
