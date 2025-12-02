import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  template: `
  <div *ngIf="!post" class="muted card">Loading post...</div>
  <div *ngIf="post" class="card">
    <div style="display:flex;gap:12px;align-items:flex-start;">
      <div class="avatar-sm" style="cursor:pointer;" (click)="viewProfile(post.author._id || post.author.id)">
        <img *ngIf="post.author?.avatar" [src]="post.author.avatar" style="width:100%;height:100%;object-fit:cover;" />
        <div *ngIf="!post.author?.avatar" class="avatar avatar-sm">{{post.author?.username?.[0]?.toUpperCase() || 'U'}}</div>
      </div>
      <div style="flex:1;">
        <div style="font-weight:700">{{post.author?.username}}</div>
        <div class="muted">{{post.createdAt | date:'short'}}</div>
        <div style="margin-top:12px;white-space:pre-wrap;">{{post.content}}</div>
        <img *ngIf="post.image" [src]="post.image" style="max-width:100%;margin-top:12px;border-radius:8px;" />
        <div style="margin-top:12px;display:flex;gap:8px;align-items:center;">
          <button class="btn-small" (click)="react()">❤️ {{post.reactions?.length || 0}}</button>
          <button class="btn-small" (click)="share()">🔁 Share</button>
        </div>

        <div style="margin-top:16px;border-top:1px solid var(--border);padding-top:12px;">
          <h4>Comments ({{post.comments?.length || 0}})</h4>
          <div *ngFor="let c of post.comments" style="display:flex;gap:8px;align-items:flex-start;margin-top:8px;">
            <div class="avatar-sm">
              <img *ngIf="c.author?.avatar" [src]="c.author.avatar" style="width:100%;height:100%;object-fit:cover;" />
              <div *ngIf="!c.author?.avatar" class="avatar avatar-sm">{{c.author?.username?.[0]?.toUpperCase() || 'U'}}</div>
            </div>
            <div>
              <div style="font-weight:600">{{c.author?.username}}</div>
              <div style="margin-top:6px;">{{c.content}}</div>
            </div>
          </div>
          <div style="margin-top:12px;display:flex;gap:8px;align-items:flex-start;">
            <input type="text" [(ngModel)]="commentText" placeholder="Write a comment..." style="flex:1;" />
            <input type="file" #commentFileInput (change)="onCommentFileChange($event)" accept="image/*" style="display:none;" />
            <button class="btn-small" (click)="commentFileInput.click()">📷</button>
            <button class="btn-small" (click)="postComment()">Post</button>
          </div>
          <div *ngIf="commentImagePreview" style="margin-top:8px;">
            <img [src]="commentImagePreview" style="max-width:100px;max-height:100px;border-radius:4px;" />
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class PostDetailComponent implements OnInit {
  post: any = null;
  id = '';
  commentText = '';
  commentImageFile: File | null = null;
  commentImagePreview: string | null = null;
  
  constructor(private route: ActivatedRoute, private api: ApiService, private router: Router) {}
  
  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    if (this.id) this.load();
  }
  
  load() { this.api.getPost(this.id).subscribe((p:any)=> this.post = p, ()=>{}); }
  
  react() { if (!this.id) return; this.api.reactPost(this.id).subscribe(()=> this.load()); }
  
  share() { if (!this.id) return; this.api.sharePost(this.id).subscribe(()=> alert('Shared')); }
  
  onCommentFileChange(event: any) {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.commentImageFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => this.commentImagePreview = e.target?.result;
      reader.readAsDataURL(file);
    }
  }
  
  postComment() {
    if (!this.commentText && !this.commentImageFile) return;
    if (!this.id) return;
    
    const formData = new FormData();
    formData.append('content', this.commentText || '');
    if (this.commentImageFile) formData.append('image', this.commentImageFile);
    
    this.api.createCommentWithImage(this.id, formData).subscribe(
      () => {
        this.commentText = '';
        this.commentImageFile = null;
        this.commentImagePreview = null;
        this.load();
      },
      () => alert('Failed to post comment')
    );
  }
  
  viewProfile(id:string) { this.router.navigate(['/profile', id]); }
}
