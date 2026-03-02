import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GitService } from './Services/git-commit-commands.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  gitService = inject(GitService);
  protected readonly title = signal('RJ_Git');
  gitStatus() {
    this.gitService.gitStatus().then((res: any) => {
      console.log(res);
    });
  }
}
