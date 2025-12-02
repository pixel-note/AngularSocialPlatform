import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment';
import { Observable, Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { take } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket | null = null;

  // Subjects for broadcasting events
  private connected = new Subject<void>();
  private friendRequestReceived = new Subject<any>();
  private friendRequestAccepted = new Subject<any>();
  private friendRequestRemoved = new Subject<any>();
  private friendRequestRejected = new Subject<any>();
  private friendsUpdated = new Subject<any>();
  private notification = new Subject<any>();
  private newMessage = new Subject<any>();
  private postReacted = new Subject<any>();
  private newComment = new Subject<any>();

  // Observables for components to subscribe to
  public connected$ = this.connected.asObservable();
  public friendRequestReceived$ = this.friendRequestReceived.asObservable();
  public friendRequestAccepted$ = this.friendRequestAccepted.asObservable();
  public friendRequestRemoved$ = this.friendRequestRemoved.asObservable();
  public friendRequestRejected$ = this.friendRequestRejected.asObservable();
  public friendsUpdated$ = this.friendsUpdated.asObservable();
  public notification$ = this.notification.asObservable();
  public newMessage$ = this.newMessage.asObservable();
  public postReacted$ = this.postReacted.asObservable();
  public newComment$ = this.newComment.asObservable();

  constructor(private authService: AuthService) {}

  connect() {
    if (this.socket) return;

    this.authService.auth$.pipe(take(1)).subscribe(authData => {
      if (!authData) return;
      const userId = authData.id;
      
      this.socket = io(environment.apiUrl.replace('/api', ''), {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5
      });
  
      this.socket.on('connect', () => {
        this.register(userId);
        this.connected.next();
      });
  
      // Centralized event listeners
      this.socket.on('friendRequestReceived', (data) => this.friendRequestReceived.next(data));
      this.socket.on('friendRequestAccepted', (data) => this.friendRequestAccepted.next(data));
      this.socket.on('friendRequestRemoved', (data) => this.friendRequestRemoved.next(data));
      this.socket.on('friendRequestRejected', (data) => this.friendRequestRejected.next(data));
      this.socket.on('friendsUpdated', (data) => this.friendsUpdated.next(data));
      this.socket.on('notification', (data) => this.notification.next(data));
      this.socket.on('newMessage', (data) => this.newMessage.next(data));
      this.socket.on('postReacted', (data) => this.postReacted.next(data));
      this.socket.on('newComment', (data) => this.newComment.next(data));
      this.socket.on('error', (err) => console.error('Socket error:', err));
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  register(userId: string) {
    this.socket?.emit('register', userId);
  }

  // backwards compatibility for any component still using on()
  on(eventName: string): Observable<any> {
    return new Observable(observer => {
      this.socket?.on(eventName, data => {
        observer.next(data);
      });
    });
  }
}