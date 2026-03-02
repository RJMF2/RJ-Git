import { Component, signal } from '@angular/core';
import { FileListComponent } from '../file-list/file-list';
import { CommitMessageComponent } from '../commit-message/commit-message';
import { DiffViewerComponent } from '../../diff/diff-viewer/diff-viewer';
import { FileEntry } from '../file-item/file-item';
import { DiffLineData } from '../../diff/diff-line/diff-line';

@Component({
  selector: 'app-changes-view',
  imports: [FileListComponent, CommitMessageComponent, DiffViewerComponent],
  template: `
    <div class="flex h-full">
      <!-- Left panel: file lists + commit message -->
      <div class="flex flex-col w-80 min-w-[280px] border-r border-border bg-bg-secondary overflow-hidden">
        <div class="flex-1 overflow-auto">
          <app-file-list
            title="Staged Changes"
            [files]="stagedFiles()"
            [selectedFile]="selectedFile()"
            actionLabel="Unstage All"
            (fileSelect)="selectFile($event)"
            (checkToggle)="toggleCheck('staged', $event)"
            (stageAll)="unstageAll()" />

          <app-file-list
            title="Unstaged Changes"
            [files]="unstagedFiles()"
            [selectedFile]="selectedFile()"
            actionLabel="Stage All"
            (fileSelect)="selectFile($event)"
            (checkToggle)="toggleCheck('unstaged', $event)"
            (stageAll)="stageAll()" />
        </div>

        <app-commit-message />
      </div>

      <!-- Right panel: diff viewer -->
      <div class="flex-1 p-3 overflow-hidden">
        <app-diff-viewer
          [fileName]="currentDiffFile()"
          [filePath]="currentDiffPath()"
          [lines]="diffLines()" />
      </div>
    </div>
  `,
})
export class ChangesViewComponent {
  selectedFile = signal('src/auth.ts');

  stagedFiles = signal<FileEntry[]>([
    { name: 'auth.ts', path: 'src/auth.ts', status: 'M', checked: true },
    { name: 'Header.js', path: 'components/Header.js', status: 'M', checked: true },
    { name: 'styles.css', path: 'styles.css', status: 'A', checked: true },
    { name: 'index.html', path: 'index.html', status: 'M', checked: true },
  ]);

  unstagedFiles = signal<FileEntry[]>([
    { name: 'users.js', path: 'api/users.js', status: 'M', checked: false },
    { name: 'README.md', path: 'README.md', status: 'M', checked: false },
    { name: 'logo.png', path: 'images/logo.png', status: 'A', checked: false },
  ]);

  currentDiffFile = signal('auth.ts');
  currentDiffPath = signal('src/');

  diffLines = signal<DiffLineData[]>([
    { type: 'header', content: '@@ -1,12 +1,18 @@' },
    { type: 'context', lineNumOld: 1, lineNumNew: 1, content: "import { Injectable } from '@angular/core';" },
    { type: 'context', lineNumOld: 2, lineNumNew: 2, content: "import { HttpClient } from '@angular/common/http';" },
    { type: 'add', lineNumNew: 3, content: "import { BehaviorSubject, Observable } from 'rxjs';" },
    { type: 'add', lineNumNew: 4, content: "import { tap } from 'rxjs/operators';" },
    { type: 'context', lineNumOld: 3, lineNumNew: 5, content: '' },
    { type: 'context', lineNumOld: 4, lineNumNew: 6, content: '@Injectable({' },
    { type: 'context', lineNumOld: 5, lineNumNew: 7, content: "  providedIn: 'root'" },
    { type: 'context', lineNumOld: 6, lineNumNew: 8, content: '})' },
    { type: 'remove', lineNumOld: 7, content: 'export class AuthService {' },
    { type: 'add', lineNumNew: 9, content: 'export class AuthenticationService {' },
    { type: 'add', lineNumNew: 10, content: '  private currentUser$ = new BehaviorSubject<User | null>(null);' },
    { type: 'add', lineNumNew: 11, content: '  private isAuthenticated$ = new BehaviorSubject<boolean>(false);' },
    { type: 'context', lineNumOld: 8, lineNumNew: 12, content: '' },
    { type: 'remove', lineNumOld: 9, content: '  constructor(private http: HttpClient) {}' },
    { type: 'add', lineNumNew: 13, content: '  constructor(' },
    { type: 'add', lineNumNew: 14, content: '    private http: HttpClient,' },
    { type: 'add', lineNumNew: 15, content: '    private tokenService: TokenService' },
    { type: 'add', lineNumNew: 16, content: '  ) {' },
    { type: 'add', lineNumNew: 17, content: '    this.checkStoredToken();' },
    { type: 'add', lineNumNew: 18, content: '  }' },
    { type: 'context', lineNumOld: 10, lineNumNew: 19, content: '' },
    { type: 'remove', lineNumOld: 11, content: '  login(credentials: any) {' },
    { type: 'remove', lineNumOld: 12, content: "    return this.http.post('/api/login', credentials);" },
    { type: 'add', lineNumNew: 20, content: '  login(credentials: LoginCredentials): Observable<AuthResponse> {' },
    { type: 'add', lineNumNew: 21, content: "    return this.http.post<AuthResponse>('/api/auth/login', credentials).pipe(" },
    { type: 'add', lineNumNew: 22, content: '      tap(response => {' },
    { type: 'add', lineNumNew: 23, content: '        this.tokenService.setToken(response.token);' },
    { type: 'add', lineNumNew: 24, content: '        this.currentUser$.next(response.user);' },
    { type: 'add', lineNumNew: 25, content: '        this.isAuthenticated$.next(true);' },
    { type: 'add', lineNumNew: 26, content: '      })' },
    { type: 'add', lineNumNew: 27, content: '    );' },
    { type: 'context', lineNumOld: 13, lineNumNew: 28, content: '  }' },
    { type: 'context', lineNumOld: 14, lineNumNew: 29, content: '}' },
  ]);

  selectFile(path: string) {
    this.selectedFile.set(path);
  }

  toggleCheck(section: 'staged' | 'unstaged', path: string) {
    const files = section === 'staged' ? this.stagedFiles : this.unstagedFiles;
    files.update(list =>
      list.map(f => f.path === path ? { ...f, checked: !f.checked } : f)
    );
  }

  stageAll() {}
  unstageAll() {}
}
