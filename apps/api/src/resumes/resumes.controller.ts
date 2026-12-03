import {
  ArgumentsHost,
  Body,
  Catch,
  Controller,
  Delete,
  ExceptionFilter,
  Get,
  HttpCode,
  PayloadTooLargeException,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { IsIn, IsObject } from 'class-validator';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { MAX_CV_BYTES, ResumesService, type UploadedFile as CvFile } from './resumes.service.js';

class UploadResumeDto {
  // Multipart fields arrive as strings; the user must explicitly consent to processing.
  @IsIn(['true'], { message: 'Bạn cần đồng ý cho hệ thống xử lý CV.' })
  consent!: string;
}

class ConfirmResumeDto {
  @IsObject()
  data!: Record<string, unknown>;
}

/** Multer rejects an oversized file with an English message; the user sees the limit in Vietnamese. */
@Catch(PayloadTooLargeException)
class CvTooLargeFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost): void {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(413)
      .json({ statusCode: 413, message: 'Tệp CV vượt quá 5 MB.', error: 'Payload Too Large' });
  }
}

@Roles('USER')
@Controller('resumes')
export class ResumesController {
  constructor(private readonly resumes: ResumesService) {}

  @Post()
  @UseFilters(CvTooLargeFilter)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_CV_BYTES, files: 1 } }))
  upload(@CurrentUser() user: AuthenticatedUser, @UploadedFile() file: CvFile | undefined, @Body() _dto: UploadResumeDto) {
    return this.resumes.upload(user.accountId, file);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.resumes.list(user.accountId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.get(user.accountId, id);
  }

  @Post(':id/analyze')
  @HttpCode(200)
  analyze(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.analyze(user.accountId, id);
  }

  @Post(':id/confirmations')
  confirm(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfirmResumeDto) {
    return this.resumes.confirm(user.accountId, id, dto.data);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.remove(user.accountId, id);
  }
}
