import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { Roles } from '../../auth/auth.decorators.js';
import { CatalogQueryDto, CatalogStatusDto, PositionDto, TopicDto } from './admin-catalog.dto.js';
import { AdminCatalogService } from './admin-catalog.service.js';

@Roles('ADMIN')
@Controller('admin/catalog')
export class AdminCatalogController {
  constructor(private readonly catalog: AdminCatalogService) {}

  @Get('topics')
  topics(@Query() query: CatalogQueryDto) { return this.catalog.listTopics(query); }

  @Get('positions')
  positions(@Query() query: CatalogQueryDto) { return this.catalog.listPositions(query); }

  @Patch('topics/:id/status')
  topicStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CatalogStatusDto) { return this.catalog.setStatus('topics', id, dto.isActive); }

  @Patch('positions/:id/status')
  positionStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CatalogStatusDto) { return this.catalog.setStatus('positions', id, dto.isActive); }

  @Post('topics')
  createTopic(@Body() dto: TopicDto) { return this.catalog.saveTopic(dto); }

  @Put('topics/:id')
  updateTopic(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TopicDto) { return this.catalog.saveTopic(dto, id); }

  @Delete('topics/:id')
  @HttpCode(204)
  deleteTopic(@Param('id', ParseUUIDPipe) id: string) { return this.catalog.deleteTopic(id); }

  @Post('positions')
  createPosition(@Body() dto: PositionDto) { return this.catalog.savePosition(dto); }

  @Put('positions/:id')
  updatePosition(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PositionDto) { return this.catalog.savePosition(dto, id); }

  @Delete('positions/:id')
  @HttpCode(204)
  deletePosition(@Param('id', ParseUUIDPipe) id: string) { return this.catalog.deletePosition(id); }
}
