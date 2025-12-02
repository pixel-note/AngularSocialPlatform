import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private loggedIn$ = new BehaviorSubject<boolean>(false);
  private authData = new BehaviorSubject<any>(null);
  public isLoggedIn$ = this.loggedIn$.asObservable();
  public auth$ = this.authData.asObservable();

  constructor() {
    const token = localStorage.getItem('token');
    const auth = localStorage.getItem('auth');
    this.loggedIn$.next(!!token);
    if (auth) this.authData.next(JSON.parse(auth));
  }

  setToken(token: string | null, user?: any) {
    if (token) {
      localStorage.setItem('token', token);
      if (user) {
        localStorage.setItem('auth', JSON.stringify(user));
        this.authData.next(user);
      }
      this.loggedIn$.next(true);
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('auth');
      this.authData.next(null);
      this.loggedIn$.next(false);
    }
  }

  setAuth(user: any) {
    localStorage.setItem('auth', JSON.stringify(user));
    this.authData.next(user);
  }

  getAuth() {
    return this.authData.getValue();
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  logout() {
    this.setToken(null);
    window.location.href = '/login';
  }
}
