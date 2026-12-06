import { Module } from '@nestjs/common';
import { AdminCatalogController } from './admin-catalog.controller.js';
import { AdminCatalogService } from './admin-catalog.service.js';

@Module({ controllers: [AdminCatalogController], providers: [AdminCatalogService] })
export class AdminCatalogModule {}
