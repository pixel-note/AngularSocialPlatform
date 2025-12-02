import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  template: `
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
    <div class="card" style="max-width:420px;width:100%;margin:0 20px;">
      <h2 style="text-align:center;margin-top:0;">Welcome back</h2>
      <form (ngSubmit)="login()">
        <div class="form-group">
          <input class="input-field" [(ngModel)]="emailOrUsername" name="emailOrUsername" placeholder="Email or Username" required />
        </div>
        <div class="form-group">
          <input class="input-field" [(ngModel)]="password" name="password" placeholder="Password" type="password" required />
        </div>
        <button class="btn" type="submit" style="width:100%;margin-bottom:12px;">Login</button>
      </form>
      <p style="text-align:center;margin:0;">New here? <a routerLink="/signup" style="color:var(--primary);text-decoration:none;">Create an account</a></p>
    </div>
  </div>
  `
})
export class LoginComponent implements OnInit {
  emailOrUsername = '';
  password = '';
  constructor(private api: ApiService, private router: Router, private auth: AuthService) {}

  ngOnInit() {
    this.auth.isLoggedIn$.subscribe(logged => {
      if (logged) this.router.navigate(['/']);
    });
  }

  login() {
    this.api.login({ emailOrUsername: this.emailOrUsername, password: this.password }).subscribe({
      next: (res: any) => {
        this.auth.setToken(res.token, res.user);
        this.router.navigate(['/']);
      }, error: (err) => alert(err.error?.message || 'Login failed')
    });
  }
}
