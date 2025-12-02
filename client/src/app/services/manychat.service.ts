import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  private apiUrl = 'http://localhost:4000/api/chat';

  constructor(private http: HttpClient) { }

  sendMessage(text: string): Observable<any> {
    return this.http.post(this.apiUrl, { message: text });
  }
}
