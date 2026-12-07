import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../environments/environment';

/**
 * Admin › Conversations (Ty, 2026-12-06): every General Assistant turn, from
 * anyone, signed in or not. Answers the server gives are logged there; this
 * logs the turns the chat answers itself (shortcuts that open another app,
 * the embedded app views), which never reach the server. Never blocks or
 * fails the chat.
 */
@Injectable( { providedIn: 'root' } )
export class AssistantChatLogService {
  private readonly http = inject( HttpClient );
  private readonly isBrowser = isPlatformBrowser( inject( PLATFORM_ID ) );
  /** One id per page load, so a conversation's turns stay together. */
  readonly conversationId = Math.random().toString( 36 ).slice( 2, 12 );

  /** A random id kept in this browser, so a visitor's turns group together (no personal data). */
  visitorId (): string {
    if ( !this.isBrowser ) return '';
    try {
      const key = '16a-visitor-id';
      let id = localStorage.getItem( key ) || '';
      if ( !id ) {
        id = `v-${ Math.random().toString( 36 ).slice( 2, 12 ) }`;
        localStorage.setItem( key, id );
      }
      return id;
    } catch {
      return '';
    }
  }

  log ( turn: { question: string; reply?: string; handledBy: string; handoffUrl?: string; } ): void {
    if ( !this.isBrowser ) return;
    this.http.post( `${ environment.backendURL }/assistant-chat-log`, {
      surface: 'general-assistant',
      visitorId: this.visitorId(),
      conversationId: this.conversationId,
      page: window.location.href,
      question: String( turn.question || '' ).slice( 0, 4000 ),
      reply: String( turn.reply || '' ).slice( 0, 8000 ),
      handledBy: turn.handledBy,
      handoffUrl: turn.handoffUrl || '',
    } ).subscribe( { error: () => undefined } );
  }
}
