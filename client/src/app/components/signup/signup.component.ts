import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  template: `
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
    <div class="card" style="max-width:520px;width:100%;margin:0 20px;">
      <h2 style="text-align:center;margin-top:0;">Create account</h2>
      <form (ngSubmit)="signup()">
        <div class="form-group">
          <input class="input-field" [(ngModel)]="username" name="username" placeholder="Username" required />
        </div>
        <div class="form-group">
          <input class="input-field" [(ngModel)]="email" name="email" placeholder="Email" required />
        </div>
        <div class="form-group">
          <input class="input-field" [(ngModel)]="password" name="password" placeholder="Password" type="password" required />
        </div>
        <button class="btn" type="submit" style="width:100%;margin-bottom:12px;">Sign Up</button>
      </form>
      <p style="text-align:center;margin:0;">Already have an account? <a routerLink="/login" style="color:var(--primary);text-decoration:none;">Login</a></p>
    </div>
  </div>
  `
})
export class SignupComponent implements OnInit {
  username = '';
  email = '';
  password = '';
  constructor(private api: ApiService, private router: Router, private auth: AuthService) {}

  ngOnInit() {
    this.auth.isLoggedIn$.subscribe(logged => {
      if (logged) this.router.navigate(['/']);
    });
  }

  signup() {
    this.api.register({ username: this.username, email: this.email, password: this.password }).subscribe({
      next: (res: any) => {
        this.auth.setToken(res.token, res.user);
        this.router.navigate(['/']);
      }, error: (err) => alert(err.error?.message || 'Sign up failed')
    });
  }
}
