import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient, public auth: AuthService) {}

  private headers() {
    const token = this.auth.getToken();
    let hdr = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (token) hdr = hdr.set('Authorization', `Bearer ${token}`);
    return { headers: hdr };
  }

  private multipartHeaders() {
    const token = this.auth.getToken();
    let hdr = new HttpHeaders();
    if (token) hdr = hdr.set('Authorization', `Bearer ${token}`);
    return { headers: hdr };
  }

  register(payload: any): Observable<any> { return this.http.post(`${environment.apiUrl}/auth/register`, payload); }
  login(payload: any): Observable<any> { return this.http.post(`${environment.apiUrl}/auth/login`, payload); }

  getPosts(): Observable<any> { return this.http.get(`${environment.apiUrl}/posts`, this.headers()); }
  createPost(payload: any): Observable<any> { return this.http.post(`${environment.apiUrl}/posts`, payload, this.headers()); }
  createPostWithImage(formData: FormData): Observable<any> { return this.http.post(`${environment.apiUrl}/posts`, formData, this.multipartHeaders()); }

  listUsers(): Observable<any> { return this.http.get(`${environment.apiUrl}/users`, this.headers()); }
  toggleFriend(id: string): Observable<any> { return this.http.put(`${environment.apiUrl}/users/${id}/friend`, {}, this.headers()); }
  me(): Observable<any> { return this.http.get(`${environment.apiUrl}/users/me`, this.headers()); }
  updateProfile(payload: any): Observable<any> { return this.http.put(`${environment.apiUrl}/users/profile`, payload, this.headers()); }
  updateProfileWithFile(formData: FormData): Observable<any> { return this.http.put(`${environment.apiUrl}/users/profile`, formData, this.multipartHeaders()); }

  getUserPosts(userId: string): Observable<any> { return this.http.get(`${environment.apiUrl}/posts/user/${userId}`, this.headers()); }
  getPost(postId: string): Observable<any> { return this.http.get(`${environment.apiUrl}/posts/${postId}`, this.headers()); }

  updatePostWithImage(postId: string, formData: FormData): Observable<any> { return this.http.put(`${environment.apiUrl}/posts/${postId}`, formData, this.multipartHeaders()); }
  deletePost(postId: string): Observable<any> { return this.http.delete(`${environment.apiUrl}/posts/${postId}`, this.headers()); }

  // Comments, reactions, share
  createCommentWithImage(postId: string, formData: FormData): Observable<any> { return this.http.post(`${environment.apiUrl}/posts/${postId}/comment`, formData, this.multipartHeaders()); }
  createComment(postId: string, payload: any): Observable<any> { return this.http.post(`${environment.apiUrl}/posts/${postId}/comment`, payload, this.headers()); }

  reactPost(postId: string): Observable<any> { return this.http.post(`${environment.apiUrl}/posts/${postId}/react`, {}, this.headers()); }

  sharePost(postId: string, payload?: any): Observable<any> { return this.http.post(`${environment.apiUrl}/posts/${postId}/share`, payload || {}, this.headers()); }

  // Notifications
  getNotifications(): Observable<any> { return this.http.get(`${environment.apiUrl}/notifications`, this.headers()); }
  deleteNotification(id: string): Observable<any> { return this.http.delete(`${environment.apiUrl}/notifications/${id}`, this.headers()); }
  deleteAllNotifications(): Observable<any> { return this.http.delete(`${environment.apiUrl}/notifications`, this.headers()); }

  getMessages(otherId: string): Observable<any> { return this.http.get(`${environment.apiUrl}/messages/${otherId}`, this.headers()); }
  sendMessage(payload: any): Observable<any> { return this.http.post(`${environment.apiUrl}/messages`, payload, this.headers()); }

  sendFriendRequest(id: string): Observable<any> { return this.http.post(`${environment.apiUrl}/users/${id}/friend-request`, {}, this.headers()); }
  getIncomingRequests(): Observable<any> { return this.http.get(`${environment.apiUrl}/users/requests/incoming`, this.headers()); }
  getSentRequests(): Observable<any> { return this.http.get(`${environment.apiUrl}/users/requests/sent`, this.headers()); }
  acceptFriendRequest(fromId: string): Observable<any> { return this.http.post(`${environment.apiUrl}/users/${fromId}/friend-request/accept`, {}, this.headers()); }
  rejectFriendRequest(fromId: string): Observable<any> { return this.http.post(`${environment.apiUrl}/users/${fromId}/friend-request/reject`, {}, this.headers()); }
  getUserById(userId: string): Observable<any> { return this.http.get(`${environment.apiUrl}/users/${userId}`, this.headers()); }
}

