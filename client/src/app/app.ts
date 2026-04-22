import { navbar } from './components/navbar/navbar.ts';

class App {
  constructor() {
    this.init();
  }

  init() {
    // App is initialized - navbar is auto-rendered by navbar.ts
  }
}

export const app = new App();
