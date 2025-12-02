import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  template: `
  <h2>Feed</h2>
  <div class="card post-form">
    <form (ngSubmit)="addPost()">
      <textarea [(ngModel)]="content" name="content" placeholder="What's on your mind?" required></textarea>
      <div style="margin-top:8px;">
        <input type="file" accept="image/*" (change)="onImageSelect($event)" />
        <div *ngIf="imagePreview" style="margin-top:8px;width:100%;max-width:300px;border-radius:4px;overflow:hidden;">
          <img [src]="imagePreview" style="width:100%;height:auto;" alt="Preview" />
        </div>
        <div style="text-align:right;margin-top:8px;"><button class="btn" type="submit" [disabled]="loading">{{ loading ? 'Posting...' : 'Post' }}</button></div>
      </div>
    </form>
  <div *ngFor="let p of posts" class="card">
    <div class="post-item">
      <div class="post-header" style="display:flex;align-items:center;gap:8px;">
        <div class="avatar-sm" style="cursor:pointer;overflow:hidden;" (click)="viewProfile(p.author._id || p.author.id)">
          <img *ngIf="p.author.avatar" [src]="p.author.avatar" style="width:100%;height:100%;object-fit:cover;" alt="Avatar" />
          <div *ngIf="!p.author.avatar" class="avatar avatar-sm">{{p.author.username[0].toUpperCase()}}</div>
        </div>
        <div style="margin-left:6px;">
          <div class="user-name">{{p.author.username}}</div>
          <div class="muted">{{p.createdAt | date:'short'}}</div>
        </div>
        <div style="margin-left:auto;display:flex;gap:6px;">
          <button *ngIf="(p.author._id || p.author.id) === currentUserId && editingPostId !== (p._id || p.id)" class="btn-small" (click)="startEdit(p); $event.stopPropagation()">Edit</button>
          <button *ngIf="(p.author._id || p.author.id) === currentUserId" class="btn-small danger" (click)="deletePost(p._id || p.id); $event.stopPropagation()">Delete</button>
        </div>
      </div>

      <div class="post-body" style="margin-top:10px;text-align:left;">
        <div *ngIf="editingPostId === (p._id || p.id)">
          <textarea [(ngModel)]="editContent" name="editContent" style="width:100%;min-height:80px"></textarea>
          <div style="margin-top:8px;">
            <input type="file" accept="image/*" (change)="onEditImageSelect($event)" />
            <div *ngIf="editImagePreview" style="margin-top:8px;width:100%;max-width:300px;border-radius:4px;overflow:hidden;">
              <img [src]="editImagePreview" style="width:100%;height:auto;" alt="Preview" />
            </div>
            <div style="text-align:right;margin-top:8px;">
              <button class="btn" (click)="saveEdit()">Save</button>
              <button class="btn-secondary" (click)="cancelEdit()">Cancel</button>
            </div>
          </div>
        </div>
        <div *ngIf="editingPostId !== (p._id || p.id)">
          <p style="margin:0 0 8px 0;">{{p.content}}</p>
          <img *ngIf="p.image" [src]="p.image" class="post-image" />
        </div>
        <div *ngIf="p.comments?.length" style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">
          <div *ngFor="let c of p.comments" style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;">
            <div class="avatar-sm">
              <img *ngIf="c.author?.avatar" [src]="c.author.avatar" style="width:100%;height:100%;object-fit:cover;" />
              <div *ngIf="!c.author?.avatar" class="avatar avatar-sm">{{c.author?.username?.[0]?.toUpperCase() || 'U'}}</div>
            </div>
            <div>
              <div style="font-weight:600">{{c.author?.username}}</div>
              <div class="muted" style="font-size:12px">{{c.createdAt | date:'short'}}</div>
              <div style="margin-top:6px;">{{c.content}}</div>
              <img *ngIf="c.image" [src]="c.image" style="max-width:200px;margin-top:6px;border-radius:6px;" />
            </div>
          </div>
        </div>
      </div>
      
      <div class="post-actions" style="margin-top:8px;display:flex;gap:8px;align-items:center;">
        <button class="btn-small" (click)="toggleLike(p)">❤️ {{getReactionsCount(p)}}</button>
        <button class="btn-small" (click)="toggleCommentInput(p)">💬 Comment</button>
        <button class="btn-small" (click)="doShare(p)">🔁 Share</button>
      </div>

      <div *ngIf="commentBoxes[p._id || p.id]?.open" style="margin-top:8px;">
        <form (ngSubmit)="submitCommentForPost($event, p)">
          <input type="text" [(ngModel)]="commentBoxes[p._id || p.id].text" name="commentText{{p._id || p.id}}" placeholder="Write a comment..." style="width:100%;padding:8px;margin-bottom:6px;" />
          <input type="file" (change)="onCommentFileForPost($event, p._id || p.id)" />
          <div style="margin-top:6px;display:flex;gap:6px;">
            <button class="btn" type="submit">Post Comment</button>
            <button class="btn-secondary" type="button" (click)="toggleCommentInput(p)">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  </div>
  `
})
export class DashboardComponent implements OnInit {
  posts: any[] = [];
  // UI state for inline comment boxes and reactions
  commentBoxes: { [postId: string]: { open: boolean, text: string, file?: File } } = {};
  reactionsMap: { [postId: string]: number } = {};
  content = '';
  imageFile: File | null = null;
  imagePreview: string | null = null;
  loading = false;
  currentUserId: string | null = null;

  // edit state
  editingPostId: string | null = null;
  editContent = '';
  editImageFile: File | null = null;
  editImagePreview: string | null = null;

  constructor(private api: ApiService, private auth: AuthService, private router: Router) {
    const authRaw = localStorage.getItem('auth');
    if (authRaw) {
      try { const u = JSON.parse(authRaw); this.currentUserId = u.id || u._id || null; } catch { this.currentUserId = null; }
    }
    this.auth.auth$.subscribe((u: any) => {
      if (u) this.currentUserId = u.id || u._id || this.currentUserId;
    });
  }

  ngOnInit() { this.load(); }

  load() { 
    this.api.getPosts().subscribe((res: any) => this.posts = res); 
  }

  // Likes
  toggleLike(post: any) {
    const id = post._id || post.id;
    this.api.reactPost(id).subscribe({ next: (res: any) => {
      // update local count
      const count = (res.reactions || []).length;
      this.reactionsMap[id] = count;
      // update UI post object if present
      const idx = this.posts.findIndex(p => (p._id||p.id) === id);
      if (idx !== -1) this.posts[idx].reactions = res.reactions;
    }, error: () => alert('Failed to react') });
  }

  getReactionsCount(post: any): number {
    const id = post._id || post.id;
    if (this.reactionsMap[id] !== undefined) return this.reactionsMap[id];
    return (post.reactions && post.reactions.length) || 0;
  }

  // Comments
  toggleCommentInput(post: any) {
    const id = post._id || post.id;
    if (!this.commentBoxes[id]) this.commentBoxes[id] = { open: true, text: '' };
    else this.commentBoxes[id].open = !this.commentBoxes[id].open;
  }

  onCommentFileForPost(event: any, postId: string) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!this.commentBoxes[postId]) this.commentBoxes[postId] = { open: true, text: '' };
    this.commentBoxes[postId].file = file;
  }

  submitCommentForPost(e: Event, post: any) {
    e.preventDefault();
    const id = post._id || post.id;
    const box = this.commentBoxes[id];
    if (!box || !box.text) return alert('Comment cannot be empty');
    if (box.file) {
      const fd = new FormData();
      fd.append('content', box.text);
      fd.append('image', box.file);
      this.api.createCommentWithImage(id, fd).subscribe({ next: () => { this.toggleCommentInput(post); this.load(); alert('Comment posted'); }, error: () => alert('Failed to post comment') });
    } else {
      this.api.createComment(id, { content: box.text }).subscribe({ next: () => { this.toggleCommentInput(post); this.load(); alert('Comment posted'); }, error: () => alert('Failed to post comment') });
    }
  }

  // Share
  doShare(post: any) {
    const id = post._id || post.id;
    const content = prompt('Add a message to your share (optional)', `Shared: ${post.content}`);
    this.api.sharePost(id, { content }).subscribe({ next: () => alert('Post shared'), error: () => alert('Failed to share') });
  }

  onImageSelect(event: any) {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.imageFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target?.result;
      };
      reader.readAsDataURL(file);
    }
  }

  startEdit(post: any) {
    this.editingPostId = post._id || post.id;
    this.editContent = post.content;
    this.editImagePreview = post.image || null;
    this.editImageFile = null;
  }

  viewProfile(id: string) { this.router.navigate(['/profile', id]); }

  cancelEdit() {
    this.editingPostId = null;
    this.editContent = '';
    this.editImageFile = null;
    this.editImagePreview = null;
  }

  onEditImageSelect(event: any) {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.editImageFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => this.editImagePreview = e.target?.result;
      reader.readAsDataURL(file);
    }
  }

  saveEdit() {
    if (!this.editingPostId) return;
    const formData = new FormData();
    formData.append('content', this.editContent || '');
    if (this.editImageFile) formData.append('image', this.editImageFile);
    this.api.updatePostWithImage(this.editingPostId, formData).subscribe({ next: () => { this.cancelEdit(); this.load(); }, error: () => { alert('Failed to update post'); } });
  }

  deletePost(postId: string) {
    if (!confirm('Delete this post?')) return;
    this.api.deletePost(postId).subscribe({ next: () => this.load(), error: () => alert('Failed to delete post') });
  }

  addPost() { 
    if (!this.content) return;
    this.loading = true;
    const formData = new FormData();
    formData.append('content', this.content);
    if (this.imageFile) {
      formData.append('image', this.imageFile);
    }
    
    this.api.createPostWithImage(formData).subscribe({ 
      next: () => { 
        this.content = '';
        this.imageFile = null;
        this.imagePreview = null;
        this.loading = false;
        this.load(); 
      },
      error: () => {
        this.loading = false;
      }
    }); 
  }
}

