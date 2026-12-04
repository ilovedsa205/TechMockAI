import { Module } from '@nestjs/common';

import { AdminRubricsController } from './admin-rubrics.controller.js';
import { AdminRubricsService } from './admin-rubrics.service.js';

@Module({ controllers: [AdminRubricsController], providers: [AdminRubricsService] })
export class AdminRubricsModule {}
