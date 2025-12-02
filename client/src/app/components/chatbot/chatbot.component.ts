import { Component, OnInit, Input, Output, EventEmitter, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ChatbotService } from '../../services/manychat.service';

interface ChatMessage {
  text: string;
  isUser: boolean;
  timestamp: Date;
}

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.scss']
})
export class ChatbotComponent implements OnInit, AfterViewChecked {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  messages: ChatMessage[] = [];
  newMessage = '';
  isLoading = false;

  constructor(private chatbotService: ChatbotService) { }

  ngOnInit(): void {
    // Initial welcome message
    this.messages.push({
      text: 'Hello! How can I help you today?',
      isUser: false,
      timestamp: new Date()
    });
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) { }
  }

  sendMessage() {
    if (!this.newMessage.trim()) return;

    const text = this.newMessage;
    this.messages.push({
      text: text,
      isUser: true,
      timestamp: new Date()
    });
    this.newMessage = '';
    this.isLoading = true;

    // Call the backend API
    this.chatbotService.sendMessage(text).subscribe(
      res => {
        this.isLoading = false;
        this.messages.push({
          text: res.text || 'No response',
          isUser: false,
          timestamp: new Date()
        });
      },
      err => {
        this.isLoading = false;
        this.messages.push({
          text: 'Error connecting to AI. Please make sure the server is running and GEMINI_API_KEY is set.',
          isUser: false,
          timestamp: new Date()
        });
      }
    );
  }

  closeChat() {
    this.close.emit();
  }
}
