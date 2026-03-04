import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar__brand">ASVS Assistant</div>
        <nav class="topbar__nav">
          <a routerLink="/checklist" routerLinkActive="is-active">Checklist</a>
        </nav>
      </header>

      <main class="app-shell__main">
        <router-outlet />
      </main>
    </div>
  `,
  styleUrl: './app.css'
})
export class App {
  // Intentionnellement vide : la navigation vit dans le template.
}
