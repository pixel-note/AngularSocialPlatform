import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  template: `
  <div *ngIf="!me" class="muted">Loading...</div>
  <div *ngIf="me">
    <!-- Banner -->
    <div style="position:relative;height:200px;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);border-radius:8px;margin-bottom:20px;overflow:hidden;">
      <img *ngIf="bannerPreview || me.banner" [src]="bannerPreview || me.banner" style="width:100%;height:100%;object-fit:cover;" alt="Banner" />
      <button *ngIf="editMode" class="btn" style="position:absolute;bottom:10px;right:10px;" (click)="triggerBannerUpload()">Change Banner</button>
      <input #bannerFileInput type="file" accept="image/*" (change)="onBannerSelect($event)" style="display:none;" />
    </div>

    <!-- Profile Header -->
    <div class="card" style="margin-bottom:20px;">
      <div style="display:flex;align-items:flex-start;gap:20px;margin-bottom:20px;">
        <div *ngIf="avatarPreview || me.avatar" style="width:100px;height:100px;border-radius:8px;overflow:hidden;background:var(--border);border:3px solid var(--bg-card);">
          <img [src]="avatarPreview || me.avatar" style="width:100%;height:100%;object-fit:cover;" alt="Avatar" />
        </div>
        <div *ngIf="!avatarPreview && !me.avatar" class="avatar" style="width:100px;height:100px;font-size:48px;border:3px solid var(--bg-card);">{{me.username?.[0]?.toUpperCase() || 'U'}}</div>
        
        <div style="flex:1;">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
            <div>
              <div style="font-weight:700;font-size:24px;">{{me.username}}</div>
              <div class="muted">{{me.email}}</div>
            </div>
            <!-- owner edit controls -->
            <ng-container *ngIf="isOwner">
              <button *ngIf="!editMode" class="btn" (click)="toggleEditMode()">Edit Profile</button>
              <button *ngIf="editMode" class="btn-secondary" (click)="toggleEditMode()">Cancel</button>
            </ng-container>
            <!-- viewing someone else's profile -->
            <ng-container *ngIf="!isOwner">
              <div *ngIf="incomingRequestsForProfile?.length > 0">
                <button class="btn-small" (click)="acceptRequestFromProfile()">Accept</button>
                <button class="btn-small" (click)="rejectRequestFromProfile()">Decline</button>
              </div>
              <div *ngIf="!(incomingRequestsForProfile?.length > 0)">
                <button *ngIf="currentUserId && (currentUserId !== (me._id || me.id)) && currentFriendsIds.indexOf(me._id || me.id) === -1" class="btn" (click)="sendFriendRequestToProfile()">Add Friend</button>
                <button *ngIf="currentUserId && currentFriendsIds.indexOf(me._id || me.id) !== -1" class="btn" (click)="toggleFriendOnProfile()">Unfriend</button>
              </div>
            </ng-container>
          </div>
          <div class="muted" style="margin-bottom:8px;">{{userPostCount}} posts</div>
          <div style="font-size:14px;">{{me.bio || 'No bio yet.'}}</div>
        </div>
      </div>

      <!-- Edit Mode -->
      <div *ngIf="editMode" style="border-top:1px solid var(--border);padding-top:16px;">
        <div class="form-group">
          <label>Profile Picture</label>
          <input type="file" accept="image/*" (change)="onAvatarSelect($event)" style="display:block;margin-bottom:8px;" />
        </div>
        <div class="form-group">
          <label>Bio</label>
          <textarea class="input-field" [(ngModel)]="editBio" name="bio" placeholder="Tell us about yourself..."></textarea>
        </div>
        <button class="btn" (click)="saveProfile()" [disabled]="loading" style="margin-right:8px;">{{ loading ? 'Saving...' : 'Save Changes' }}</button>
      </div>
    </div>

    <!-- Posts -->
    <h3 style="margin-bottom:12px;">Posts</h3>
    <div *ngIf="posts.length === 0" class="card muted">No posts yet</div>
    <div *ngFor="let p of posts" class="card">
      <div class="post-item">
        <div class="post-header" style="display:flex;align-items:center;gap:8px;">
          <div class="avatar-sm">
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
        </div>
      </div>
    </div>
  </div>
  `
})
export class ProfileComponent implements OnInit {
  @ViewChild('bannerFileInput') bannerFileInput!: ElementRef;

  me: any = null;
  posts: any[] = [];
  currentUserId: string | null = null;
  editMode = false;
  editBio = '';
  bio = '';
  avatarFile: File | null = null;
  bannerFile: File | null = null;
  avatarPreview: string | null = null;
  bannerPreview: string | null = null;
  loading = false;
  userPostCount = 0;
  // edit state for posts
  editingPostId: string | null = null;
  editContent = '';
  editImageFile: File | null = null;
  editImagePreview: string | null = null;
  currentFriendsIds: string[] = [];

  // viewing state
  isOwner = false;
  incomingRequestsForProfile: any[] = [];

  constructor(private api: ApiService, private auth: AuthService, private route: ActivatedRoute, private router: Router) { }

  ngOnInit() {
    const authRaw = localStorage.getItem('auth');
    if (authRaw) {
      try { const u = JSON.parse(authRaw); this.currentUserId = u.id || u._id || null; } catch { this.currentUserId = null; }
    }
    this.auth.auth$.subscribe((u: any) => {
      if (u) {
        this.currentUserId = u.id || u._id || this.currentUserId;
        this.currentFriendsIds = (u.friends || []).map((f: any) => f._id || f.id);
      }
    });

    // decide whether we are viewing our profile or someone else's
    this.route.paramMap.subscribe(params => {
      const routeId = params.get('id');
      if (routeId) {
        // viewing another user's profile
        this.api.getUserById(routeId).subscribe((res: any) => {
          this.me = res;
          this.isOwner = (this.currentUserId === (res.id || res._id));
          this.bio = res.bio || '';
          this.editBio = res.bio || '';
          this.loadPosts();
          this.checkIncomingRequestsForProfile();
        }, (err) => console.error('Error loading user', err));
      } else {
        this.loadProfile();
      }
    });
  }

  loadProfile() {
    this.api.me().subscribe(
      (res: any) => {
        this.me = res;
        this.bio = res.bio || '';
        this.editBio = res.bio || '';
        // load posts after profile is available
        this.isOwner = true;
        this.currentUserId = res.id || res._id || this.currentUserId;
        this.loadPosts();
      },
      (err) => console.error('Error loading profile', err)
    );
  }

  loadPosts() {
    // determine profile user id from the loaded profile object (me)
    const userId = this.me?._id || this.me?.id || null;
    if (!userId) return;
    this.api.getUserPosts(userId).subscribe(
      (res: any) => {
        this.posts = res;
        this.userPostCount = res.length;
      },
      (err) => console.error('Error loading posts', err)
    );
  }

  toggleEditMode() {
    this.editMode = !this.editMode;
    if (!this.editMode) {
      this.editBio = this.bio;
      this.avatarFile = null;
      this.bannerFile = null;
      this.avatarPreview = null;
      this.bannerPreview = null;
    }
  }

  onAvatarSelect(event: any) {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.avatarFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.avatarPreview = e.target?.result;
      };
      reader.readAsDataURL(file);
    }
  }

  onBannerSelect(event: any) {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.bannerFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.bannerPreview = e.target?.result;
      };
      reader.readAsDataURL(file);
    }
  }
  triggerBannerUpload() {
    this.bannerFileInput?.nativeElement?.click();
  }

  // Post editing helpers
  startEdit(post: any) {
    this.editingPostId = post._id || post.id;
    this.editContent = post.content;
    this.editImagePreview = post.image || null;
    this.editImageFile = null;
  }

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

  checkIncomingRequestsForProfile() {
    if (!this.currentUserId) return;
    this.api.getIncomingRequests().subscribe((reqs: any[]) => {
      this.incomingRequestsForProfile = reqs.filter(r => (r.from._id || r.from.id) === (this.me._id || this.me.id));
    }, () => { this.incomingRequestsForProfile = []; });
  }

  sendFriendRequestToProfile() {
    if (!this.me) return;
    this.api.sendFriendRequest(this.me._id || this.me.id).subscribe((res: any) => { alert('Request sent'); }, (err) => alert('Failed to send request'));
  }

  toggleFriendOnProfile() {
    if (!this.me) return;
    this.api.toggleFriend(this.me._id || this.me.id).subscribe((res: any) => {
      // refresh auth/me so sidebar updates
      this.api.me().subscribe((me: any) => {
        this.auth.setAuth(me);
        // update current friends list to remove unfriended user
        this.currentFriendsIds = (me.friends || []).map((f: any) => f._id || f.id);
        // reload this profile view
        this.loadProfile();
      });
    }, () => alert('Failed'));
  }

  acceptRequestFromProfile() {
    if (!this.me) return;
    this.api.acceptFriendRequest(this.me._id || this.me.id).subscribe((updatedMe: any) => { this.auth.setAuth(updatedMe); this.checkIncomingRequestsForProfile(); this.loadProfile(); }, () => alert('Failed'));
  }

  rejectRequestFromProfile() {
    if (!this.me) return;
    this.api.rejectFriendRequest(this.me._id || this.me.id).subscribe(() => { this.checkIncomingRequestsForProfile(); }, () => alert('Failed'));
  }

  saveEdit() {
    if (!this.editingPostId) return;
    const formData = new FormData();
    formData.append('content', this.editContent || '');
    if (this.editImageFile) formData.append('image', this.editImageFile);
    this.api.updatePostWithImage(this.editingPostId, formData).subscribe({ next: () => { this.cancelEdit(); this.loadPosts(); }, error: () => { alert('Failed to update post'); } });
  }

  deletePost(postId: string) {
    if (!confirm('Delete this post?')) return;
    this.api.deletePost(postId).subscribe({ next: () => this.loadPosts(), error: () => alert('Failed to delete post') });
  }

  viewProfile(id: string) { this.router.navigate(['/profile', id]); }

  saveProfile() {
    if (!this.me) return;
    this.loading = true;
    this.editMode = false;
    const formData = new FormData();
    formData.append('bio', this.editBio || '');
    if (this.avatarFile) {
      formData.append('avatar', this.avatarFile);
    }
    if (this.bannerFile) {
      formData.append('banner', this.bannerFile);
    }

    this.api.updateProfileWithFile(formData).subscribe(
      (res: any) => {
        this.loading = false;
        this.me = res;
        this.bio = res.bio || '';
        this.editBio = res.bio || '';
        this.auth.setAuth(res);
        this.avatarFile = null;
        this.bannerFile = null;
        this.avatarPreview = null;
        this.bannerPreview = null;
        // Reload profile to ensure all data persists on refresh
        setTimeout(() => this.loadProfile(), 500);
      },
      (err: any) => {
        this.loading = false;
        this.editMode = true;
        alert('Error: ' + (err?.error?.message || 'Failed to update profile'));
      }
    );
  }
}
