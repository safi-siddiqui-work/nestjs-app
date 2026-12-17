import { Module } from '@nestjs/common';
import { UtilModule } from '../util/util.module.js';
import { ChallengesService } from './challenges.service.js';

@Module({
  imports: [UtilModule],
  exports: [ChallengesService],
  providers: [ChallengesService],
})
export class ChallengesModule {}
