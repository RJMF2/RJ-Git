import { Injectable } from '@angular/core';

declare global {
  interface Window {
    api: any;
  }
}

@Injectable({
  providedIn: 'root',
})
export class GitService {
  constructor() {}

  public gitStatus() {
    return window.api.gitStatus();
  }

  public gitCommit(message: string) {
    return window.api.gitCommit(message);
  }
}
