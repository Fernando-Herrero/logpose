import { Module } from '@nestjs/common';

import { UsersPersistenceModule } from '../users/users-persistence.module.js';
import { UploadController } from './upload.controller.js';
import { UploadService } from './upload.service.js';

@Module({
  imports: [UsersPersistenceModule],
  controllers: [UploadController],
  providers: [UploadService],
})
export class UploadModule {}
