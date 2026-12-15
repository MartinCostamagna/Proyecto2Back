import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      app: 'Mi Rutina',
      timestamp: new Date().toISOString(),
    };
  }
}
