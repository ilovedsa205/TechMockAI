import { Controller, Get } from '@nestjs/common';

import { Public } from './auth/auth.decorators.js';
import { AppService } from './app.service.js';

@Public()
@Controller('health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHealth() {
    return this.appService.getHealth();
  }
}
